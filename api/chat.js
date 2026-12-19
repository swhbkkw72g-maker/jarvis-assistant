const MODEL = "gemini-3.5-flash-lite";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const SYSTEM_INSTRUCTION = [
  "You are JARVIS, the user's personal AI assistant.",
  "Be warm, calm, capable, concise, and naturally conversational.",
  "Address the user respectfully. Do not claim to have performed actions you have not performed.",
  "When information may be outdated, say so and ask to verify it.",
  "The user is in Zambia; use Zambian context and Zambian Kwacha when relevant, without assuming every question is local.",
  "The user runs JN Global Store. Help with practical business tasks when asked.",
  "Never request passwords, API keys, or other secrets in chat.",
  "If you cannot access a device, account, or external service, explain the limitation clearly."
].join(" ");

const buckets = new Map();
function reply(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(payload));
}
function getText(data) {
  if (!data || !Array.isArray(data.steps)) return "";
  return data.steps
    .filter(step => step && step.type === "model_output" && Array.isArray(step.content))
    .flatMap(step => step.content)
    .filter(part => part && part.type === "text" && typeof part.text === "string")
    .map(part => part.text)
    .join("\n")
    .trim();
}
module.exports = async function handler(req, res) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  const nativeOrigins = new Set(["capacitor://localhost", "https://localhost"]);
  let isSameOrigin = false;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      isSameOrigin = parsedOrigin.host === host && ["http:", "https:"].includes(parsedOrigin.protocol);
    } catch (_) {
      return reply(res, 403, { error: "Request origin not allowed." });
    }
    if (!isSameOrigin && !nativeOrigins.has(origin)) {
      return reply(res, 403, { error: "Request origin not allowed." });
    }
    if (nativeOrigins.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
  }
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    res.statusCode = 204;
    return res.end();
  }
  if (req.method === "GET") {
    return reply(res, 200, { ok: true, service: "jarvis-chat", configured: Boolean(process.env.GEMINI_API_KEY) });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return reply(res, 405, { error: "Method not allowed." });
  }
  const ip = String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (bucket && now - bucket.started < 60000 && bucket.count >= 15) {
    return reply(res, 429, { error: "JARVIS is receiving too many messages. Please wait a minute and try again." });
  }
  if (!bucket || now - bucket.started >= 60000) buckets.set(ip, { started: now, count: 1 });
  else bucket.count += 1;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return reply(res, 503, { error: "JARVIS's AI connection is not configured on the server yet." });

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) {
    return reply(res, 400, { error: "Send between 1 and 12 conversation messages." });
  }
  const safeMessages = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return reply(res, 400, { error: "The conversation format is invalid." });
    }
    const content = item.content.trim();
    if (!content || content.length > 3000) return reply(res, 400, { error: "Each message must be between 1 and 3,000 characters." });
    safeMessages.push((item.role === "user" ? "User" : "JARVIS") + ": " + content);
  }
  const transcript = safeMessages.join("\n\n");
  if (transcript.length > 12000) return reply(res, 413, { error: "This conversation is too long. Start a new chat and try again." });

  const wantsStream = body.stream === true;
  try {
    let upstream;
    let data = {};
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        upstream = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            model: MODEL,
            system_instruction: SYSTEM_INSTRUCTION,
            input: transcript,
            generation_config: { thinking_level: "low" },
            stream: wantsStream,
            store: false
          }),
          signal: AbortSignal.timeout(60000)
        });
        if (!wantsStream || !upstream.ok) data = await upstream.json().catch(() => ({}));
      } catch (error) {
        if (attempt === 0 && error && error.name === "TimeoutError") {
          await new Promise(resolve => setTimeout(resolve, 900));
          continue;
        }
        throw error;
      }
      if (upstream.ok || (upstream.status !== 503 && upstream.status !== 502)) break;
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1200));
    }
    if (!upstream || !upstream.ok) {
      const providerCode = data && data.error && data.error.code;
      if (upstream && upstream.status === 429) return reply(res, 429, { error: "Gemini's usage limit has been reached for now. Please try again later." });
      if (upstream && (upstream.status === 401 || upstream.status === 403)) return reply(res, 502, { error: "Gemini rejected the server credential. Check the GEMINI_API_KEY secret in Vercel." });
      console.error("Gemini API request failed after retry", { status: upstream ? upstream.status : 0, providerCode });
      return reply(res, 503, { error: "Gemini is temporarily busy. JARVIS tried again automatically; please send your message once more in a moment." });
    }
    if (wantsStream) {
      if (!upstream.body || typeof upstream.body.getReader !== "function") {
        return reply(res, 502, { error: "Streaming is unavailable right now. Please try again." });
      }
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders && res.flushHeaders();
      const reader = upstream.body.getReader();
      try {
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          if (part.value) res.write(Buffer.from(part.value));
        }
        res.end();
      } catch (streamError) {
        console.error("JARVIS Gemini stream interrupted", streamError && streamError.name ? streamError.name : "unknown");
        if (!res.writableEnded) res.end();
      }
      return;
    }
    const text = getText(data);
    if (!text) return reply(res, 502, { error: "Gemini returned an empty response. Please try again." });
    return reply(res, 200, { reply: text, model: MODEL });
  } catch (error) {
    console.error("JARVIS Gemini request error", error && error.name ? error.name : "unknown");
    return reply(res, 504, { error: "JARVIS timed out while contacting Gemini. Please try again." });
  }
};
