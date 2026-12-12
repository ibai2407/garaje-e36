// Adaptador privado para Cloudflare Workers. No expone la clave de Anthropic al navegador.
const MAX_BYTES = 8 * 1024 * 1024;
const MODELS = ['claude-haiku-4-5-20251001', 'claude-sonnet-4-6'];
const headers = { 'cache-control': 'no-store', 'content-type': 'application/json' };
const fail = (status) => new Response('{}', { status, headers });

function matchesToken(value, token) {
  const expected = 'Bearer ' + token;
  if (!value || value.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= value.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

async function parse(request) {
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0,
    json = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(json + decoder.decode());
    bytes += value.byteLength;
    if (bytes > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    json += decoder.decode(value, { stream: true });
  }
}

function allowed({ model, max_tokens, system, messages, tools, tool_choice }) {
  if (
    !MODELS.includes(model) ||
    !Number.isInteger(max_tokens) ||
    max_tokens < 1 ||
    max_tokens > 1600 ||
    typeof system !== 'string' ||
    system.length > 2000 ||
    !Array.isArray(messages) ||
    !messages.length ||
    messages.length > 9 ||
    !Array.isArray(tools) ||
    tools.length !== 1 ||
    !['factura', 'orientacion'].includes(tools[0]?.name) ||
    tool_choice?.type !== 'tool' ||
    tool_choice.name !== tools[0].name ||
    JSON.stringify(tools).length > 5000 ||
    Object.hasOwn(tools[0], 'type')
  )
    return false;
  let chars = 0,
    photos = 0;
  for (const msg of messages) {
    if (!['user', 'assistant'].includes(msg?.role)) return false;
    if (typeof msg.content === 'string') chars += msg.content.length;
    else if (Array.isArray(msg.content) && msg.content.length <= 6) {
      for (const block of msg.content) {
        if (block?.type === 'text' && typeof block.text === 'string') chars += block.text.length;
        else if (
          block?.type === 'image' &&
          block.source?.type === 'base64' &&
          block.source.media_type === 'image/jpeg' &&
          typeof block.source.data === 'string'
        )
          photos++;
        else return false;
      }
    } else return false;
  }
  return photos <= 4 && chars <= 85000;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/mechanic' || url.search) return fail(404);
    if (request.method !== 'POST') return fail(405);
    if (url.protocol !== 'https:' || request.headers.get('origin') !== url.origin) return fail(403);
    if (!request.body || request.headers.get('content-type')?.split(';')[0] !== 'application/json')
      return fail(415);
    if (
      !/^sk-ant-[!-~]+$/.test(env.ANTHROPIC_API_KEY ?? '') ||
      !/^(?!sk-)[A-Za-z0-9_-]{32,128}$/.test(env.MECHANIC_TOKEN ?? '') ||
      !Number.isSafeInteger(Number(env.MECHANIC_TOKEN_EXPIRES)) ||
      !env.RATE_LIMITER?.limit
    )
      return fail(503);
    if (
      Date.now() >= Number(env.MECHANIC_TOKEN_EXPIRES) * 1000 ||
      !matchesToken(request.headers.get('authorization'), env.MECHANIC_TOKEN)
    )
      return fail(401);
    try {
      const rate = await env.RATE_LIMITER.limit({ key: 'mechanic' });
      if (rate?.success !== true) return fail(429);
    } catch {
      return fail(503);
    }
    let body;
    try {
      body = await parse(request);
      if (body === null) return fail(413);
      if (!allowed(body)) return fail(400);
    } catch {
      return fail(400);
    }
    const { model, max_tokens, system, messages, tools } = body;
    try {
      const upstream = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens,
          system,
          messages,
          tools,
          tool_choice: { type: 'tool', name: tools[0].name },
        }),
      });
      if (!upstream.ok) return fail(upstream.status === 401 ? 502 : upstream.status);
      return new Response(upstream.body, { headers });
    } catch {
      return fail(502);
    }
  },
};
