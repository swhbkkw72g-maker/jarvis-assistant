import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../api/chat.js';

function mockRes() {
  return {
    statusCode: 200, body: undefined, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

const msgs = [
  { role: 'user', content: 'Hi' },
  { role: 'assistant', content: 'Good day.' },
  { role: 'user', content: 'What did I just say?' },
];

test('rejects non-POST', async () => {
  const res = mockRes();
  await createHandler()({ method: 'GET' }, res);
  assert.equal(res.statusCode, 405);
});

test('returns clear error when GEMINI_API_KEY is missing', async () => {
  delete process.env.GEMINI_API_KEY;
  const res = mockRes();
  await createHandler()({ method: 'POST', body: { messages: msgs } }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.error.code, 'MISSING_API_KEY');
});

test('validates body', async () => {
  process.env.GEMINI_API_KEY = 'test';
  const res = mockRes();
  await createHandler()({ method: 'POST', body: { messages: [{ role: 'assistant', content: 'x' }] } }, res);
  assert.equal(res.statusCode, 400);
});

test('sends full history to Gemini and returns its text', async () => {
  process.env.GEMINI_API_KEY = 'test';
  let seen;
  const fake = () => ({ models: { generateContent: async (a) => { seen = a; return { text: 'You said hi.' }; } } });
  const res = mockRes();
  await createHandler(fake)({ method: 'POST', body: { messages: msgs } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.reply, 'You said hi.');
  assert.deepEqual(seen.contents.map((c) => c.role), ['user', 'model', 'user']);
});

test('maps upstream 429', async () => {
  process.env.GEMINI_API_KEY = 'test';
  const fake = () => ({ models: { generateContent: async () => { throw Object.assign(new Error('quota'), { status: 429 }); } } });
  const res = mockRes();
  await createHandler(fake)({ method: 'POST', body: { messages: msgs } }, res);
  assert.equal(res.statusCode, 429);
});
