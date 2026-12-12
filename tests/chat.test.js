import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cancelChat,
  chatActions,
  chatView,
  migrateChat,
  mountChat,
  parseObd,
  resetChat,
} from '../js/chat.js';
import { fresh } from '../js/storage.js';

test('OBD lee modo 03 con y sin contador CAN y rechaza respuestas incompletas', () => {
  assert.deepEqual(parseObd('03\rSEARCHING...\r43 03 00 01 71 00 00\r>'), ['P0300', 'P0171']);
  assert.deepEqual(parseObd('43 02 03 00 01 71\r>'), ['P0300', 'P0171']);
  assert.deepEqual(parseObd('43000000000000\r>'), []);
  assert.throws(() => parseObd('NO DATA\r>'), /no compatible/);
  assert.throws(() => parseObd('43 02 03 00\r>'), /incompleta/);
});

// Cada prueba usa memoria aislada y sustituye la petición antes de activar la IA.
function fixture(t) {
  const elements = {};
  const storage = Object.create({
    getItem(k) {
      return this[k] ?? null;
    },
    setItem(k, v) {
      this[k] = v;
    },
    removeItem(k) {
      delete this[k];
    },
  });
  const calls = [];
  const env = {
    localStorage: storage,
    requestAnimationFrame() {},
    document: { getElementById: (id) => (elements[id] ??= {}) },
    fetch: async (url, opts) => {
      calls.push(JSON.parse(opts.body));
      return Response.json({
        usage: { input_tokens: 500, output_tokens: 50 },
        content: [
          {
            type: 'tool_use',
            name: 'orientacion',
            input: {
              t: 'Posible fallo',
              task: 'Revisión',
              prio: 'alta',
              checks: ['Consultar al taller'],
            },
          },
        ],
      });
    },
  };
  for (const [k, value] of Object.entries(env)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, { configurable: true, writable: true, value });
    t.after(() => (original ? Object.defineProperty(globalThis, k, original) : delete globalThis[k]));
  }
  resetChat();
  t.after(cancelChat);
  const ctx = {
    v: fresh('BMW de prueba'),
    val: (id) => elements[id].value,
    esc: String,
    fmt: String,
    isCurrent: () => true,
    render() {
      mountChat(ctx);
    },
    toast() {},
    closeSheet() {},
  };
  function activate() {
    ctx.render();
    elements.keyIn = { value: 'sk-prueba' };
    elements.aiModel = { value: 'claude-sonnet-4-6' };
    elements.aiInput = { valueAsNumber: 3 };
    elements.aiOutput = { valueAsNumber: 15 };
    chatActions.chatsavekey('', ctx);
  }
  return { ctx, storage, calls, elements, activate };
}

test('la migración conserva el texto, descarta fotos y credenciales y permite borrar por coche', (t) => {
  const { ctx, storage } = fixture(t);
  storage.setItem('garaje-e36-key', 'clave-antigua');
  storage.setItem(
    'garaje-e36-chat',
    JSON.stringify([{ r: 'user', t: 'Mi consulta', imgs: ['foto-privada'] }])
  );
  migrateChat(ctx.v.id);
  assert.match(chatView(ctx), /Mi consulta/);
  assert.doesNotMatch(JSON.stringify(storage), /clave-antigua|foto-privada/);
  assert.doesNotMatch(chatView({ ...ctx, v: fresh() }), /Mi consulta/);
  storage.setItem('otro', 'preservar');
  resetChat(ctx.v.id);
  assert.doesNotMatch(chatView(ctx), /Mi consulta/);
  assert.deepEqual(Object.keys(storage), ['otro']);
});

test('solo envía contexto con consentimiento por mensaje y no persiste la clave', async (t) => {
  const { ctx, elements, calls, storage, activate } = fixture(t);
  activate();
  const send = async (value) => {
    elements.chatIn.value = value;
    elements.chatIn.oninput();
    await chatActions.chatsend('', ctx);
  };
  await send('Falla al arrancar');
  assert.doesNotMatch(JSON.stringify(calls[0]), /BMW de prueba/);
  assert.match(chatView(ctx), /550 tokens/);
  assert.doesNotMatch(JSON.stringify(storage), /sk-prueba/);
  for (const id of ['aiShare', 'aiPrevious']) {
    elements[id].checked = true;
    elements[id].oninput();
  }
  await send('En frío');
  assert.match(JSON.stringify(calls[1]), /BMW de prueba/);
  assert.equal(calls[1].messages.length, 3);
  await send('Otro tema');
  assert.doesNotMatch(JSON.stringify(calls[2]), /BMW de prueba|arrancar/);
  assert.equal(calls[2].messages.length, 1);
});

test('una respuesta tardía no recupera datos tras borrar el chat', async (t) => {
  const { ctx, elements, storage, activate } = fixture(t);
  activate();
  elements.chatIn.value = 'Pregunta en curso';
  elements.chatIn.oninput();
  const pending = chatActions.chatsend('', ctx);
  resetChat();
  await pending;
  assert.equal(Object.keys(storage).length, 0);
  assert.doesNotMatch(chatView(ctx), /Pregunta en curso|Posible fallo/);
  assert.match(chatView(ctx), /Activar con clave/);
});
