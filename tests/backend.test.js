import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../backend/worker.js';
import { chatActions, chatView, mountChat } from '../js/chat.js';
import { fresh } from '../js/storage.js';

const origin = 'https://garaje.example';
const token = 'a'.repeat(48);
const env = {
  ANTHROPIC_API_KEY: 'sk-ant-prueba',
  MECHANIC_TOKEN: token,
  MECHANIC_TOKEN_EXPIRES: Math.floor(Date.now() / 1000) + 3600,
  RATE_LIMITER: { limit: async () => ({ success: true }) },
};
const data = {
  model: 'claude-sonnet-4-6',
  max_tokens: 1600,
  system: 'Ayuda',
  messages: [{ role: 'user', content: 'Consulta' }],
  tools: [{ name: 'orientacion', input_schema: { type: 'object' } }],
  tool_choice: { type: 'tool', name: 'orientacion' },
};
const request = (params = {}, headers = {}) =>
  new Request(origin + '/api/mechanic', {
    method: 'POST',
    headers: {
      origin,
      authorization: 'Bearer ' + token,
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ ...data, ...params }),
  });
function stub(t, name, value) {
  const prop = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, configurable: true });
  t.after(() => (prop ? Object.defineProperty(globalThis, name, prop) : delete globalThis[name]));
}

test('el servidor deniega sin credenciales válidas, origen correcto, límites y modelo permitido', async (t) => {
  let count = 0;
  stub(t, 'fetch', () => {
    count++;
    throw Error();
  });
  for (const [req, settings, status] of [
    [request({}, { authorization: 'Bearer otro' }), env, 401],
    [request({}, { origin: 'https://otro.example' }), env, 403],
    [request(), { ...env, ANTHROPIC_API_KEY: '' }, 503],
    [request(), { ...env, MECHANIC_TOKEN_EXPIRES: 1 }, 401],
    [request(), { ...env, RATE_LIMITER: undefined }, 503],
    [
      request(),
      {
        ...env,
        RATE_LIMITER: {
          limit: () => {
            throw Error();
          },
        },
      },
      503,
    ],
    [request(), { ...env, RATE_LIMITER: { limit: () => ({ success: false }) } }, 429],
    [request({ model: 'otro' }), env, 400],
    [request({ max_tokens: 1700 }), env, 400],
    [request({ system: 'a'.repeat(8 * 1024 * 1024) }), env, 413],
  ])
    assert.equal((await worker.fetch(req, settings)).status, status);
  assert.equal(count, 0);
});

test('la sesión privada envía el código al mismo origen y solo el servidor usa la clave de Anthropic', async (t) => {
  const fields = {};
  stub(t, 'document', { getElementById: (name) => (fields[name] ??= {}) });
  stub(t, 'location', { protocol: 'https:' });
  stub(t, 'localStorage', { getItem: () => null, setItem: () => {} });
  stub(t, 'requestAnimationFrame', () => {});
  const calls = [];
  stub(t, 'fetch', async (url, opts) => {
    calls.push({ url, opts });
    if (url === '/api/mechanic')
      return worker.fetch(
        new Request(origin + url, {
          ...opts,
          headers: { ...opts.headers, origin },
        }),
        env
      );
    return Response.json({ content: [{ type: 'text', text: 'Respuesta simulada' }] });
  });
  const errors = [];
  const ctx = {
    v: fresh(),
    val: (id) => fields[id].value,
    toast: (msg) => errors.push(msg),
    render() {},
    closeSheet() {},
    isCurrent: () => true,
    fmt: String,
    esc: String,
  };
  mountChat(ctx);
  fields.aiBackend = { value: 'server' };
  fields.keyIn = { value: 'sk-ant-' + token };
  chatActions.chatsavekey('', ctx);
  assert.match(errors[0], /código temporal/);
  fields.keyIn.value = token;
  fields.aiModel = { value: data.model };
  fields.aiInput = { valueAsNumber: 3 };
  fields.aiOutput = { valueAsNumber: 15 };
  chatActions.chatsavekey('', ctx);
  fields.chatIn.value = 'Consulta';
  fields.chatIn.oninput();
  await chatActions.chatsend('', ctx);
  assert.match(chatView(ctx), /Respuesta simulada/);
  assert.equal(calls[0].url, '/api/mechanic');
  assert.equal(calls[0].opts.headers.authorization, 'Bearer ' + token);
  assert.equal(calls[0].opts.headers['x-api-key'], undefined);
  assert.equal(calls[1].url, 'https://api.anthropic.com/v1/messages');
  assert.equal(calls[1].opts.headers['x-api-key'], env.ANTHROPIC_API_KEY);
  assert.equal(calls[1].opts.headers.authorization, undefined);
});
