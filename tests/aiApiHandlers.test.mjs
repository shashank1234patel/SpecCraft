import assert from 'node:assert/strict';
import test from 'node:test';
import chatHandler from '../api/ai/chat.js';
import sectionHandler from '../api/ai/analyze-project-section.js';
import statusHandler from '../api/ai/status.js';

function responseRecorder() {
  return {
    headers: {},
    code: 200,
    payload: null,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.code = code; return this; },
    json(payload) { this.payload = payload; return this; },
  };
}

test('AI status, chat method guard, and analysis section validation remain available', async () => {
  const status = responseRecorder();
  statusHandler({ method: 'GET' }, status);
  assert.equal(status.code, 200);
  assert.equal(typeof status.payload.configured, 'boolean');

  const chat = responseRecorder();
  await chatHandler({ method: 'GET' }, chat);
  assert.equal(chat.code, 405);
  assert.equal(chat.headers.Allow, 'POST');

  const section = responseRecorder();
  await sectionHandler({ method: 'POST', body: { section: 'unknown', input: {} } }, section);
  assert.equal(section.code, 400);
  assert.match(section.payload.error, /Unknown analysis section/);
});
