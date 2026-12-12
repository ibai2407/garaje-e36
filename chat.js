'use strict';
// Chat "Mecánico": usa la API de Anthropic con la clave del propio usuario (se guarda solo en su móvil).
const KEYK = 'garaje-e36-key', CHK = 'garaje-e36-chat', MODEL = 'claude-sonnet-5-5';
let CH = (() => { try { return JSON.parse(localStorage.getItem(CHK)) || []; } catch (e) { return []; } })();
let pend = [], busy = false, editKey = false;
const CHIPS = ['Hace un ruido raro al frenar', 'Tirones al acelerar', 'Se calienta el motor', 'Sale humo o huele raro', 'Me sale un testigo en el cuadro', 'Cuesta arrancar en frío', 'Pierde aceite o líquido'];

function persist() {
  try { localStorage.setItem(CHK, JSON.stringify(CH.slice(-40).map(m => ({r: m.r, t: m.t, n: m.n || (m.imgs ? m.imgs.length : 0), err: m.err})))); } catch (e) {}
}
function fmtMsg(t) {
  return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*] /gm, '• ').replace(/\n/g, '<br>');
}
function chatView() {
  const hasKey = !!localStorage.getItem(KEYK);
  if (!hasKey || editKey) return `<h2>🩺 Mecánico</h2>
  <div class="card guide"><b>Actívalo con tu clave de Anthropic</b>
  <p class="note" style="margin:8px 0">Este chat usa la API de Anthropic para entender tus fotos y síntomas. Necesitas tu propia clave (console.anthropic.com → API keys) y algo de saldo; se cobra aparte de tu suscripción a Claude, normalmente céntimos por consulta (mira precios en la consola).</p>
  <p class="note" style="margin:8px 0">La clave se guarda solo en este móvil. No la escribas nunca en el código ni en el repositorio de GitHub.</p>
  <label>Clave de API</label><input id="keyIn" type="password" placeholder="sk-ant-..." autocomplete="off">
  <div class="acts"><button class="btn" data-act="chatsavekey">Guardar clave</button>${hasKey ? '<button class="btn sec" data-act="chatcancelkey">Cancelar</button><button class="btn dng" data-act="chatdelkey">Borrar clave</button>' : ''}</div></div>`;
  return `<div class="row sp"><h2>🩺 Mecánico</h2><span class="row"><button class="btn sm sec" data-act="chatkey" aria-label="Clave">🔑</button><button class="btn sm sec" data-act="chatclear" aria-label="Borrar chat">🗑️</button></span></div>
  <div id="msgs" class="msgs"></div>
  <div id="chips" class="chips"></div>
  <div id="thumbs"></div>
  <div class="composer"><label class="btn sec attach" for="photo" aria-label="Adjuntar foto">📷</label><input id="photo" type="file" accept="image/*" multiple hidden>
  <textarea id="chatIn" rows="1" placeholder="Cuéntame qué le pasa al coche…"></textarea><button class="btn" data-act="chatsend">Enviar</button></div>`;
}
function drawChat() {
  const box = $('#msgs'); if (!box) return;
  box.innerHTML = (CH.length ? '' : '<div class="m a">👋 Hola, soy tu mecánico virtual. Cuéntame qué le pasa a tu E36: qué notas, cuándo ocurre y desde cuándo. Si puedes, adjunta fotos: testigos del cuadro, manchas o fugas, piezas gastadas o la zona de donde viene el ruido.</div>') +
    CH.map((m, i) => m.r === 'user'
      ? `<div class="m u">${(m.imgs || []).map(d => `<img src="${d}" alt="Foto adjunta">`).join('')}${m.n && !(m.imgs || []).length ? `<div class="mut">📷 ${m.n} foto(s) adjunta(s)</div>` : ''}${fmtMsg(m.t || '')}</div>`
      : `<div class="m a${m.err ? ' err' : ''}">${fmtMsg(m.t)}${m.err ? '' : `<div class="acts"><button class="btn sm sec" data-act="chat2todo" data-id="${i}">➕ A pendientes</button></div>`}</div>`).join('') +
    (busy ? '<div class="m a">🔧 Pensando…</div>' : '');
  $('#chips').innerHTML = CH.length ? '' : CHIPS.map(c => `<button data-act="chatchip" data-id="${esc(c)}">${esc(c)}</button>`).join('');
  drawThumbs();
  if (CH.length) box.lastElementChild.scrollIntoView({block: 'end'});
}
function drawThumbs() {
  const t = $('#thumbs'); if (t) t.innerHTML = pend.map((d, i) => `<span class="th"><img src="${d}" alt="Foto"><button data-act="rmphoto" data-id="${i}" aria-label="Quitar">✕</button></span>`).join('');
}
function shrink(file) {
  return new Promise((ok, ko) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .8)); };
    im.onerror = () => ko(new Error('Imagen no válida'));
    im.src = u;
  });
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'photo') return;
  for (const f of [...e.target.files]) { if (pend.length >= 4) { toast('Máximo 4 fotos por mensaje'); break; } try { pend.push(await shrink(f)); } catch (err) { toast('No se pudo leer una foto'); } }
  e.target.value = ''; drawThumbs();
});

function system() {
  const st = sorted().filter(x => x.s.lv === 'over' || x.s.lv === 'soon').map(x => `- ${x.i.name}: ${x.s.txt} (${x.s.det})`).join('\n') || '- Nada vencido ni próximo';
  const last = [...S.history].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6).map(h => `- ${h.name}: ${h.km} km, ${h.date}`).join('\n') || '- Sin registros';
  const todo = S.todos.filter(t => !t.done).map(t => `- ${t.text}`).join('\n') || '- Ninguno';
  return `Eres un mecánico experto en BMW Serie 3 E36, hablando con el dueño de un 316i de 1997 (motor M43B16, 1.6 litros, cadena de distribución). Responde siempre en español, con frases cortas y claras para leer en el móvil, sin jerga innecesaria.
Cuando describa un problema: 1) si falta información clave, haz como mucho 2 o 3 preguntas concretas; 2) da las causas probables ordenadas de más a menos probable; 3) indica comprobaciones que pueda hacer él mismo y cómo; 4) dice la urgencia con 🔴 no conduzcas, 🟡 arréglalo pronto o 🟢 puede esperar; 5) estima dificultad y si conviene taller. Si mandan fotos, describe qué ves antes de concluir y di si la foto no basta.
Sé honesto: si no estás seguro, dilo. No inventes referencias de piezas ni precios exactos. En frenos, dirección, humo, sobrecalentamiento o fugas de combustible, prioriza la seguridad y recomienda parar o ir a taller.
Datos del coche ahora mismo:
Kilometraje: ${S.car.km} km
Mantenimientos vencidos o próximos:
${st}
Últimos trabajos:
${last}
Pendientes apuntados:
${todo}`;
}
async function ask() {
  const msgs = [];
  CH.filter(m => !m.err).slice(-20).forEach(m => {
    const c = (m.imgs || []).map(d => ({type: 'image', source: {type: 'base64', media_type: 'image/jpeg', data: d.split(',')[1]}}));
    const note = m.n && !(m.imgs || []).length ? ` [adjuntó ${m.n} foto(s) en su momento]` : '';
    c.push({type: 'text', text: (m.t || 'Mira estas fotos.') + note});
    const last = msgs[msgs.length - 1];
    if (last && last.role === m.r) last.content.push(...c); else msgs.push({role: m.r, content: c});
  });
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-api-key': localStorage.getItem(KEYK), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'},
    body: JSON.stringify({model: MODEL, max_tokens: 1500, system: system(), messages: msgs})
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 401 ? 'La clave no es válida. Pulsa 🔑 para cambiarla.' : res.status === 429 ? 'Demasiadas peticiones o sin saldo. Revisa tu cuenta de Anthropic.' : (d.error && d.error.message) || `Error ${res.status}`);
  return d.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
}
async function sendChat() {
  const ta = $('#chatIn'); if (!ta || busy) return;
  const t = ta.value.trim(); if (!t && !pend.length) return;
  CH.push({r: 'user', t, imgs: pend, n: pend.length}); pend = []; ta.value = ''; busy = true; drawChat();
  try { CH.push({r: 'assistant', t: await ask()}); } catch (e) { CH.push({r: 'assistant', t: '⚠️ ' + (e.message === 'Failed to fetch' ? 'Sin conexión o bloqueado por el navegador.' : e.message), err: true}); }
  busy = false; persist(); drawChat();
}

const chatActions = {
  chatsend: sendChat,
  chatkey() { editKey = true; render(); },
  chatcancelkey() { editKey = false; render(); },
  chatsavekey() { const k = val('keyIn').trim(); if (!k.startsWith('sk-')) return toast('La clave debe empezar por sk-'); localStorage.setItem(KEYK, k); editKey = false; render(); toast('Clave guardada'); },
  chatdelkey() { localStorage.removeItem(KEYK); editKey = false; render(); toast('Clave borrada'); },
  chatclear() { if (confirm('¿Borrar toda la conversación?')) { CH = []; pend = []; persist(); drawChat(); } },
  chatchip(text) { const ta = $('#chatIn'); ta.value = text + '. '; ta.focus(); },
  rmphoto(i) { pend.splice(+i, 1); drawThumbs(); },
  chat2todo(i) {
    let u = null; for (let j = +i - 1; j >= 0; j--) if (CH[j].r === 'user') { u = CH[j]; break; }
    const t = ((u && u.t) || 'Revisar problema del chat').slice(0, 110);
    S.todos.push({id: uid(), text: 'Revisar: ' + t, prio: 'media', done: false}); save(); toast('Añadido a pendientes');
  }
};