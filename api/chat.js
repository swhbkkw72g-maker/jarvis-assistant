import { GoogleGenAI } from '@google/genai';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_MESSAGES = 40;
const MAX_CHARS = 4000;

const SYSTEM_INSTRUCTION = [
  'You are J.A.R.V.I.S. (Just A Rather Very Intelligent System), the personal AI assistant of the user.',
  'Be polished, calm, concise and quietly witty, addressing the user respectfully.',
  'Your replies may be spoken aloud, so use plain conversational sentences: avoid markdown, tables, emojis and long lists.',
  'Use the conversation history for context. If you do not know something, say so instead of inventing facts.',
].join(' ');

function sendError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function parseMessages(body) {
  const messages = body && body.messages;
  if (!Array.isArray(messages) || messages.length === 0) return null;

  const cleaned = [];
  for (const m of messages.slice(-MAX_MESSAGES)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return null;
    const text = m.content.trim().slice(0, MAX_CHARS);
    if (text) cleaned.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text }] });
  }
  while (cleaned.length && cleaned[0].role !== 'user') cleaned.shift();
  if (!cleaned.length || cleaned[cleaned.length - 1].role !== 'user') return null;
  return cleaned;
}

export function createHandler(getClient = (apiKey) => new GoogleGenAI({ apiKey })) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use POST.');
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return sendError(
        res,
        503,
        'MISSING_API_KEY',
        'GEMINI_API_KEY is not configured on the server. Add it in the Vercel project environment variables and redeploy.',
      );
    }

    const contents = parseMessages(req.body);
    if (!contents) {
      return sendError(res, 400, 'INVALID_REQUEST', 'Body must be { messages: [{ role: "user" | "assistant", content: string }] } ending with a user message.');
    }

    try {
      const ai = getClient(apiKey);
      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.7, maxOutputTokens: 1024 },
      });

      const reply = (response.text || '').trim();
      if (!reply) {
        return sendError(res, 502, 'EMPTY_RESPONSE', 'Gemini returned no text, possibly due to a safety filter. Try rephrasing.');
      }
      return res.status(200).json({ reply, model: MODEL });
    } catch (err) {
      const upstream = Number(err && (err.status || err.code));
      console.error('Gemini request failed:', upstream || '', err && err.message);
      if (upstream === 429) return sendError(res, 429, 'RATE_LIMITED', 'Gemini rate limit or quota reached. Try again shortly.');
      if (upstream === 400 || upstream === 401 || upstream === 403) {
        return sendError(res, 502, 'UPSTREAM_AUTH', 'Gemini rejected the request. Check that GEMINI_API_KEY is valid and the model is available.');
      }
      return sendError(res, 502, 'UPSTREAM_ERROR', 'Could not reach Gemini. Please try again.');
    }
  };
}

export default createHandler();
