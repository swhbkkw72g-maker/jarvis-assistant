const MODEL = "openai/gpt-6-astra";
const ENDPOINT = "https://ai-gateway.vercel.sh/v1/chat/completions";

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const token = req.headers["x-vercel-oidc-token"];
  if (!token) {
    res.status(503).json({
      ok: false,
      error: "Vercel did not provide an OIDC token to this deployment."
    });
    return;
  }

  try {
    const upstream = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "You are JARVIS. Reply warmly and concisely."
          },
          {
            role: "user",
            content: "This is a connection test. Reply with exactly: JARVIS OpenAI connection successful."
          }
        ],
        max_tokens: 40
      }),
      signal: AbortSignal.timeout(30000)
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("JARVIS OpenAI smoke test failed", {
        status: upstream.status,
        code: data && data.error && data.error.code
      });
      res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502).json({
        ok: false,
        model: MODEL,
        status: upstream.status,
        error: data && data.error && data.error.message
          ? data.error.message
          : "AI Gateway request failed."
      });
      return;
    }

    const answer = data && data.choices && data.choices[0] &&
      data.choices[0].message && data.choices[0].message.content;
    res.status(200).json({
      ok: Boolean(answer),
      provider: "OpenAI via Vercel AI Gateway",
      model: MODEL,
      reply: typeof answer === "string" ? answer : ""
    });
  } catch (error) {
    console.error("JARVIS OpenAI smoke test connection error", error && error.name);
    res.status(502).json({
      ok: false,
      error: "Could not complete the OpenAI connection test."
    });
  }
};
