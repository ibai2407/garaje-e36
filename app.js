'use strict';
// Piezas del plan con su posición en el modelo 3D (coche mirando hacia +x).
// m = [forma, medidas, posición, rotación]  b=caja c=cilindro s=esfera t=aro
const H = Math.PI / 2;
const wheels = (x, z) => [x, .4, z];
const PARTS = {
  'Aceite de motor y filtro': {e: '🛢️', why: 'Lubrica y enfría el motor por dentro. Con aceite viejo se desgasta mucho más rápido.', m: [['b', [.9, .5, .6], [1.4, .55, 0]]]},
  'Filtro de aire': {e: '💨', why: 'Deja pasar aire limpio al motor. Si está sucio, gasta más y rinde menos.', m: [['b', [.3, .2, .3], [1.75, .95, .45]]]},
  'Filtro de combustible': {e: '⛽', why: 'Retiene la suciedad de la gasolina antes de llegar a los inyectores.', m: [['c', [.07, .5], [-.7, .3, .45], [0, 0, H]]]},
  'Bujías': {e: '⚡', why: 'Encienden la mezcla en cada cilindro. Desgastadas: tirones y más consumo.', m: [1.1, 1.25, 1.4, 1.55].map(x => ['c', [.04, .2], [x, .98, 0]])},
  'Filtro de habitáculo': {e: '🌬️', why: 'Limpia el aire que respiras dentro del coche (polen, polvo).', m: [['b', [.3, .15, .5], [.55, .95, 0]]]},
  'Correa de accesorios': {e: '➰', why: 'Mueve alternador, dirección y bomba de agua. Si se rompe, el coche se para.', m: [['t', [.22, .04], [2, .55, 0], [0, H, 0]]]},
  'Líquido de frenos': {e: '🛑', why: 'Absorbe humedad con el tiempo y frena peor. Se cambia por fecha, no por km.', m: [['b', [.15, .15, .2], [.95, .9, -.35]]]},
  'Refrigerante': {e: '🌡️', why: 'Evita que el motor se sobrecaliente y protege el radiador de la corrosión.', m: [['b', [.08, .5, 1.1], [2.12, .55, 0]]]},
  'Aceite de caja de cambios': {e: '⚙️', why: 'Lubrica los engranajes de la caja. Hace que las marchas entren suaves.', m: [['b', [.8, .35, .35], [.4, .35, 0]]]},
  'Pastillas de freno (revisión)': {e: '🔶', why: 'Es lo que roza para frenar. Mide el grosor: si queda poco, cámbialas ya.', m: [[1.35, .95], [1.35, -.95]].map(p => ['c', [.2, .05], wheels(...p), [H, 0, 0]])},
  'Discos de freno (revisión)': {e: '💿', why: 'Disco sobre el que frenan las pastillas. Revisa que no estén rayados ni vibren.', m: [[-1.35, .95], [-1.35, -.95]].map(p => ['c', [.2, .05], wheels(...p), [H, 0, 0]])},
  'Neumáticos: rotación y presión': {e: '🛞', why: 'Presión correcta = menos consumo y más agarre. Rotarlos alarga su vida.', m: [[1.35, .95], [1.35, -.95], [-1.35, .95], [-1.35, -.95]].map(p => ['t', [.3, .1], wheels(...p)])},
  'Junta de tapa de balancines': {e: '💧', why: 'Sella la tapa del motor. En el M43 es típico que pierda aceite: mira si hay humedad.', m: [['b', [.8, .06, .5], [1.4, .84, 0]]]},
  'Bomba de agua y termostato': {e: '🔄', why: 'Hacen circular el refrigerante y regulan la temperatura del motor.', m: [['s', [.14], [1.9, .7, -.3]]]},
  'Cadena de distribución (inspección)': {e: '⛓️', why: 'Tu motor lleva cadena, no correa. Si suena a cascabel en frío, revísala.', m: [['b', [.6, .3, .06], [1.4, .55, .34]]]},
  'Batería': {e: '🔋', why: 'Dura unos 5 años. Si arranca perezoso en frío, probablemente está cansada.', m: [['b', [.3, .25, .2], [1.9, .9, -.62]]]},
  'ITV / revisión técnica': {e: '📋', why: 'Inspección obligatoria. Llévala al día para no arriesgar multa.', m: [['b', [.04, .15, .4], [2.23, .3, 0]]]}
};
const COL = {over: 0xe5483f, soon: 0xf0b429, ok: 0x4cc38a, unk: 0x6b7a99};
const VIEWS = {all: {th: .6, ph: .42, r: 8, tx: 0, ty: .6, tz: 0}, motor: {th: .5, ph: .75, r: 3.6, tx: 1.5, ty: .65, tz: 0}, wheels: {th: 1.4, ph: .2, r: 5.5, tx: 0, ty: .4, tz: 0}};
let selected = null, T = {};

function init3d() {
  const sc = T.sc = new THREE.Scene();
  T.cam = new THREE.PerspectiveCamera(40, 1, .1, 60);
  const r = T.r = new THREE.WebGLRenderer({antialias: true, alpha: true});
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  sc.add(new THREE.HemisphereLight(0xffffff, 0x334055, .9));
  const dl = new THREE.DirectionalLight(0xffffff, .8); dl.position.set(3, 6, 4); sc.add(dl);
  sc.add(new THREE.GridHelper(12, 24, 0x3a4760, 0x2d3950));
  // Carrocería translúcida (rayos X) para ver las piezas por dentro
  const bm = new THREE.MeshStandardMaterial({color: 0x8fb3e8, transparent: true, opacity: .14, depthWrite: false});
  const lm = new THREE.LineBasicMaterial({color: 0x8fb3e8, transparent: true, opacity: .55});
  [[[4.4, .5, 1.7], [0, .6, 0]], [[2, .55, 1.5], [-.35, 1.1, 0]]].forEach(([s, p]) => {
    const g = new THREE.BoxGeometry(...s), m = new THREE.Mesh(g, bm), l = new THREE.LineSegments(new THREE.EdgesGeometry(g), lm);
    m.position.set(...p); l.position.set(...p); sc.add(m, l);
  });
  T.meshes = [];
  for (const [name, P] of Object.entries(PARTS)) {
    P.ms = P.m.map(([t, s, p, rot]) => {
      const g = t === 'b' ? new THREE.BoxGeometry(...s) : t === 'c' ? new THREE.CylinderGeometry(s[0], s[0], s[1], 20) : t === 's' ? new THREE.SphereGeometry(s[0], 16, 12) : new THREE.TorusGeometry(s[0], s[1], 10, 28);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({roughness: .5, emissiveIntensity: .25}));
      m.position.set(...p); if (rot) m.rotation.set(...rot); m.userData.name = name; sc.add(m); T.meshes.push(m); return m;
    });
  }
  T.cur = {...VIEWS.all}; T.to = {...VIEWS.all}; T.auto = true;
  const el = r.domElement; el.style.touchAction = 'pan-y';
  let drag = false, lx = 0, sx = 0, sy = 0, moved = 0;
  el.addEventListener('pointerdown', e => { drag = true; lx = sx = e.clientX; sy = e.clientY; moved = 0; T.auto = false; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; moved += Math.abs(dx); T.to.th -= dx * .01; T.cur.th -= dx * .01; });
  el.addEventListener('pointerup', e => { drag = false; if (moved < 6 && Math.abs(e.clientY - sy) < 6) tap3d(e); });
  el.addEventListener('pointercancel', () => drag = false);
  addEventListener('resize', resize3d);
  requestAnimationFrame(loop);
}
function resize3d() {
  const h = document.querySelector('#stage'); if (!h || !T.r) return;
  const w = h.clientWidth || 340; T.r.setSize(w, 300); T.cam.aspect = w / 300; T.cam.updateProjectionMatrix();
}
function loop(t) {
  requestAnimationFrame(loop);
  const h = document.querySelector('#stage'); if (T.dead || !T.r || !h || !h.contains(T.r.domElement)) return;
  const c = T.cur, o = T.to; if (T.auto) { o.th += .004; c.th += .004; }
  for (const k of ['th', 'ph', 'r', 'tx', 'ty', 'tz']) c[k] += (o[k] - c[k]) * .08;
  T.cam.position.set(c.tx + c.r * Math.cos(c.ph) * Math.cos(c.th), c.ty + c.r * Math.sin(c.ph), c.tz + c.r * Math.cos(c.ph) * Math.sin(c.th));
  T.cam.lookAt(c.tx, c.ty, c.tz);
  T.meshes.forEach(m => {
    const sel = m.userData.name === selected;
    m.material.emissiveIntensity = sel ? .95 : m.userData.lv === 'over' ? .35 + .35 * Math.sin(t / 280) : .25;
    m.scale.setScalar(sel ? 1.12 : 1);
  });
  try { T.r.render(T.sc, T.cam); } catch (e) { T.dead = true; h.innerHTML = '<div class="empty">⚠️ Error del 3D: ' + esc(e && e.message || e) + '</div>'; }
}
function paint3d() {
  for (const it of S.items) {
    const P = PARTS[it.name]; if (!P || !P.ms) continue;
    const lv = status(it).lv;
    P.ms.forEach(m => { m.material.color.setHex(COL[lv]); m.material.emissive.setHex(COL[lv]); m.userData.lv = lv; });
  }
}
function mount3d() {
  const host = document.querySelector('#stage'); if (!host) return;
  if (typeof THREE === 'undefined') { host.innerHTML = '<div class="empty">No se pudo cargar el modelo 3D (necesita internet la primera vez). Usa la pestaña Piezas.</div>'; return; }
  try { if (!T.r) init3d(); host.appendChild(T.r.domElement); resize3d(); paint3d(); }
  catch (e) { T.r = null; host.innerHTML = '<div class="empty">⚠️ No se pudo iniciar el 3D en este navegador.<br><span class="mut">' + esc(e && e.message || e) + '</span><br>Puedes seguir usando «Qué hacer ahora» y la pestaña Piezas.</div>'; }
}
const near = (to, cur) => cur + ((to - cur + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
function setView(id) { if (!T.r) return; T.auto = false; const v = VIEWS[id]; T.to = {...v, th: near(v.th, T.cur.th)}; }
function focusPart(name) {
  const P = PARTS[name]; if (!T.r || !P || !P.ms) return;
  const p = P.ms.reduce((a, m) => a.add(m.position), new THREE.Vector3()).multiplyScalar(1 / P.ms.length);
  T.auto = false; T.to = {th: near(p.x > 1 ? .5 : 1.1, T.cur.th), ph: .55, r: 4.2, tx: p.x, ty: p.y, tz: p.z};
}
function tap3d(e) {
  const b = T.r.domElement.getBoundingClientRect(), rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), T.cam);
  const hit = rc.intersectObjects(T.meshes)[0]; if (!hit) return;
  selected = hit.object.userData.name; focusPart(selected);
  document.querySelector('#pinfo').innerHTML = partInfoHtml(selected);
}
function partInfoHtml(name) {
  const it = S.items.find(i => i.name === name);
  return it ? itemCard({i: it, s: status(it)}) : '<div class="empty">👆 Toca una pieza coloreada del coche para ver qué es y cuándo toca.</div>';
}
function pickItem(id) {
  const it = S.items.find(i => i.id === id); if (!it) return;
  selected = it.name; render(); scrollTo(0, 0); focusPart(it.name);
}
'use strict';
// Si falta car3d.js o chat.js en el repositorio, la app sigue funcionando y avisa.
if (typeof PARTS === 'undefined') globalThis.PARTS = {};
if (typeof selected === 'undefined') globalThis.selected = null;
if (typeof partInfoHtml === 'undefined') globalThis.partInfoHtml = () => '<div class="empty">⚠️ Falta subir car3d.js al repositorio.</div>';
if (typeof mount3d === 'undefined') globalThis.mount3d = () => { const h = document.querySelector('#stage'); if (h) h.innerHTML = '<div class="empty">⚠️ Falta car3d.js: sin él no se ve el coche 3D.</div>'; };
if (typeof setView === 'undefined') globalThis.setView = () => {};
if (typeof pickItem === 'undefined') globalThis.pickItem = () => {};
if (typeof chatActions === 'undefined') globalThis.chatActions = {};
if (typeof chatView === 'undefined') globalThis.chatView = () => '<div class="empty">⚠️ Falta subir chat.js al repositorio.</div>';
if (typeof drawChat === 'undefined') globalThis.drawChat = () => {};
const KEY = 'garaje-e36-v1';
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = n => Number(n).toLocaleString('es-ES');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const fdate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('es-ES', {day:'numeric', month:'short', year:'numeric'}) : '—';

// Plan orientativo para BMW 316i E36 (motor M43B16, cadena de distribución). Edítalo a tu gusto.
const DEFAULTS = [
  ['Aceite de motor y filtro', 10000, 12, 'Sintético 10W-40 o 5W-40. Revisa el nivel con frecuencia.'],
  ['Filtro de aire', 30000, 24, ''],
  ['Filtro de combustible', 40000, 36, ''],
  ['Bujías', 40000, 48, 'Revisa electrodos y usa la referencia correcta del M43.'],
  ['Filtro de habitáculo', 15000, 12, ''],
  ['Correa de accesorios', 60000, 60, 'Cámbiala si ves grietas o chirría.'],
  ['Líquido de frenos', null, 24, 'Cada 2 años aunque no hagas km.'],
  ['Refrigerante', 60000, 36, ''],
  ['Aceite de caja de cambios', 60000, 60, ''],
  ['Pastillas de freno (revisión)', 30000, 12, 'Mide el grosor delante y detrás.'],
  ['Discos de freno (revisión)', 60000, 24, ''],
  ['Neumáticos: rotación y presión', 10000, 12, ''],
  ['Junta de tapa de balancines', 50000, 24, 'Fuga de aceite habitual en el M43. Revisa si hay humedad.'],
  ['Bomba de agua y termostato', 100000, 60, ''],
  ['Cadena de distribución (inspección)', 100000, null, 'El M43 lleva cadena, no correa. Atento a ruidos en frío.'],
  ['Batería', null, 60, ''],
  ['ITV / revisión técnica', null, 12, '']
];

function fresh() {
  return {
    car: {name: 'BMW 316i E36 (1997)', km: 0},
    items: DEFAULTS.map(d => ({id: uid(), name: d[0], km: d[1], months: d[2], note: d[3], lastKm: null, lastDate: null})),
    history: [], todos: [], notified: ''
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.items && s.car) return s; } catch (e) {}
  return fresh();
}
let S = load();
let tab = 'home';
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar en este navegador'); }
}

// ---------- Estado de cada pieza ----------
function status(it) {
  if (it.lastKm == null && !it.lastDate) return {lv: 'unk', rank: 2, rem: Infinity, txt: 'Sin registrar', pct: 0, det: 'Registra cuándo la hiciste por última vez'};
  let remKm = null, remDays = null, pcts = [];
  if (it.km && it.lastKm != null) { remKm = it.lastKm + it.km - S.car.km; pcts.push((it.km - remKm) / it.km); }
  if (it.months && it.lastDate) {
    const d = new Date(it.lastDate + 'T00:00:00'); d.setMonth(d.getMonth() + it.months);
    const t = new Date(today() + 'T00:00:00');
    remDays = Math.round((d - t) / 864e5);
    pcts.push(1 - remDays / (it.months * 30.4));
  }
  if (remKm == null && remDays == null) return {lv: 'unk', rank: 2, rem: Infinity, txt: 'Sin datos', pct: 0, det: 'Faltan km o fecha del último cambio'};
  const over = (remKm != null && remKm < 0) || (remDays != null && remDays < 0);
  const soon = (remKm != null && remKm <= 1000) || (remDays != null && remDays <= 30);
  const lv = over ? 'over' : soon ? 'soon' : 'ok';
  const parts = [];
  if (remKm != null) parts.push(remKm < 0 ? `Pasado ${fmt(-remKm)} km` : `Faltan ${fmt(remKm)} km`);
  if (remDays != null) parts.push(remDays < 0 ? `${-remDays} días de retraso` : `${remDays} días`);
  const txt = over ? 'Vencido' : soon ? 'Pronto' : 'Al día';
  return {lv, rank: over ? 0 : soon ? 1 : 3, rem: remKm ?? remDays * 1000, txt, pct: Math.max(0, Math.min(1, Math.max(...pcts))), det: parts.join(' · ')};
}
const sorted = () => S.items.map(i => ({i, s: status(i)})).sort((a, b) => a.s.rank - b.s.rank || a.s.rem - b.s.rem);

// ---------- Utilidades UI ----------
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }
function sheet(html) { $('#sheet').innerHTML = html; $('#veil').hidden = false; }
function closeSheet() { $('#veil').hidden = true; }
const val = id => $('#' + id).value;

function itemCard({i, s}, actions = true) {
  const km = i.km ? `cada ${fmt(i.km)} km` : '', mo = i.months ? `cada ${i.months} meses` : '';
  const last = (i.lastKm != null || i.lastDate) ? `Último: ${i.lastKm != null ? fmt(i.lastKm) + ' km' : ''}${i.lastKm != null && i.lastDate ? ' · ' : ''}${i.lastDate ? fdate(i.lastDate) : ''}` : '';
  return `<div class="card ${s.lv}">
    <div class="row sp"><span class="name">${(PARTS[i.name] || {}).e || '🔧'} ${esc(i.name)}</span><span class="badge">${s.txt}</span></div>
    <div class="bar"><i style="width:${Math.round(s.pct * 100)}%"></i></div>
    <div>${esc(s.det)}</div>
    <div class="mut">${[km, mo].filter(Boolean).join(' o ')}${last ? '<br>' + last : ''}</div>
    ${(PARTS[i.name] || {}).why ? `<div class="note">💡 ${esc(PARTS[i.name].why)}</div>` : ''}${i.note ? `<div class="note">${esc(i.note)}</div>` : ''}
    ${actions ? `<div class="acts"><button class="btn sm" data-act="done" data-id="${i.id}">Marcar hecho</button><button class="btn sm sec" data-act="edit" data-id="${i.id}">Editar</button></div>` : ''}
  </div>`;
}

// ---------- Vistas ----------
function render() {
  $('#carName').textContent = S.car.name;
  $('#odoVal').textContent = fmt(S.car.km);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#view').innerHTML = {home, plan, todo, log, set, chat: chatView}[tab]();
  if (tab === 'home') mount3d();
  if (tab === 'chat') drawChat();
}

function home() {
  const all = sorted(), c = k => all.filter(x => x.s.lv === k).length;
  const over = c('over'), soon = c('soon'), unk = c('unk');
  let msg, cls = '';
  if (!S.car.km) { msg = '👉 Primero: toca el contador de arriba y pon los km de tu coche'; cls = 'w'; }
  else if (over) msg = `🔴 ${over} ${over > 1 ? 'cosas necesitan' : 'cosa necesita'} atención ya`;
  else if (soon) { msg = `🟡 ${soon} para pronto`; cls = 'w'; }
  else if (unk) { msg = `⚪ ${unk} piezas sin registrar: toca una en el coche y márcala`; cls = 'w'; }
  else { msg = '🟢 Todo al día con tu E36'; cls = 'g'; }
  if (!selected || !S.items.find(i => i.name === selected)) selected = all[0] ? all[0].i.name : null;
  const guide = S.guide ? '' : `<div class="card guide"><b>Así funciona</b><ol><li>🔢 Toca el contador de arriba y pon tus km.</li><li>👆 Toca una pieza del coche: verás qué es y cuándo toca.</li><li>✅ Pulsa «Marcar hecho» al cambiarla. El color se actualiza solo.</li></ol><button class="btn sm" data-act="hideguide">Entendido</button></div>`;
  const rows = all.filter(x => x.s.rank < 2).slice(0, 4).map(x => `<button class="card ${x.s.lv} prio" data-act="pick" data-id="${x.i.id}"><span>${(PARTS[x.i.name] || {}).e || '🔧'} <b>${esc(x.i.name)}</b><br><span class="mut">${esc(x.s.det)}</span></span><span class="badge">${x.s.txt}</span></button>`).join('');
  const open = S.todos.filter(t => !t.done).length;
  return `<div class="alert ${cls}"><b>${msg}</b></div>${guide}
  <div class="stage"><div id="stage"></div><div class="hint">↔ Desliza para girar</div>
  <div class="views"><button data-act="view" data-id="all">🚗 Coche</button><button data-act="view" data-id="motor">🔩 Motor</button><button data-act="view" data-id="wheels">🛞 Ruedas</button></div></div>
  <div class="legend"><span><i style="background:#e5483f"></i>Vencido</span><span><i style="background:#f0b429"></i>Pronto</span><span><i style="background:#4cc38a"></i>Al día</span><span><i style="background:#6b7a99"></i>Sin registrar</span></div>
  <div id="pinfo">${partInfoHtml(selected)}</div>
  ${rows ? '<h3>Qué hacer ahora</h3>' + rows : ''}
  ${open ? `<div class="mut" style="margin-top:8px">📝 Tienes ${open} ${open > 1 ? 'pendientes abiertos' : 'pendiente abierto'}.</div>` : ''}`;
}

function plan() {
  return `<div class="row sp"><h2>Piezas y plan</h2><button class="btn sm" data-act="newitem">+ Nueva</button></div>` + sorted().map(x => itemCard(x)).join('');
}

function todo() {
  const list = [...S.todos].sort((a, b) => a.done - b.done || ['alta', 'media', 'baja'].indexOf(a.prio) - ['alta', 'media', 'baja'].indexOf(b.prio));
  return `<h2>Pendientes</h2>
  <div class="card" style="border-color:var(--blue)">
    <input id="tText" placeholder="Ej: cambiar rótula delantera izquierda" maxlength="120">
    <div class="row" style="margin-top:8px"><select id="tPrio"><option value="alta">Prioridad alta</option><option value="media" selected>Prioridad media</option><option value="baja">Prioridad baja</option></select>
    <button class="btn" data-act="addtodo">Añadir</button></div>
  </div>` + (list.length ? list.map(t => `<div class="card p-${t.prio}"><div class="todo ${t.done ? 'done' : ''}">
    <input type="checkbox" data-act="toggle" data-id="${t.id}" ${t.done ? 'checked' : ''} aria-label="Hecho">
    <div class="t">${esc(t.text)}<div class="mut">Prioridad ${t.prio}</div></div>
    <button class="x" data-act="deltodo" data-id="${t.id}" aria-label="Borrar">✕</button></div></div>`).join('') : '<div class="empty">Sin pendientes. Apunta aquí lo que quieras arreglar o revisar.</div>');
}

function log() {
  const h = [...S.history].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.km - a.km);
  const total = h.reduce((n, x) => n + (Number(x.cost) || 0), 0);
  return `<div class="row sp"><h2>Historial</h2><button class="btn sm" data-act="newrec">+ Registro</button></div>
  ${h.length ? `<div class="mut" style="margin-bottom:10px">${h.length} registros · gastado en total: <b>${fmt(total)} €</b></div>` : ''}` +
  (h.length ? h.map(x => `<div class="card ok"><div class="row sp"><span class="name">${esc(x.name)}</span><button class="x" data-act="delrec" data-id="${x.id}" aria-label="Borrar">✕</button></div>
    <div class="mut">${fdate(x.date)} · ${fmt(x.km)} km${x.cost ? ' · ' + fmt(x.cost) + ' €' : ''}</div>${x.note ? `<div class="note">${esc(x.note)}</div>` : ''}</div>`).join('')
  : '<div class="empty">Aún no hay registros. Cada vez que marques una pieza como hecha, quedará aquí.</div>');
}

function set() {
  const perm = 'Notification' in window ? Notification.permission : 'none';
  return `<h2>Mi coche</h2>
  <label>Nombre</label><input id="cName" value="${esc(S.car.name)}">
  <label>Kilometraje actual</label><input id="cKm" type="number" inputmode="numeric" value="${S.car.km}">
  <div class="acts"><button class="btn" data-act="savecar">Guardar</button></div>
  <h3>Avisos</h3>
  <div class="note" style="margin-top:0">Los avisos aparecen al abrir la app. Si activas las notificaciones, también te avisará al abrirla (una vez al día) cuando haya algo vencido o próximo.</div>
  <div class="acts"><button class="btn sec" data-act="notif" ${perm === 'granted' || perm === 'none' ? 'disabled' : ''}>${perm === 'granted' ? 'Notificaciones activadas' : perm === 'denied' ? 'Bloqueadas en el navegador' : perm === 'none' ? 'No disponibles aquí' : 'Activar notificaciones'}</button></div>
  <h3>Copia de seguridad</h3>
  <div class="note" style="margin-top:0">Tus datos se guardan solo en este móvil. Descarga una copia de vez en cuando.</div>
  <div class="acts"><button class="btn sec" data-act="export">Exportar</button><button class="btn sec" data-act="import">Importar</button></div>
  <h3>Zona peligrosa</h3>
  <button class="btn dng" data-act="reset">Borrar todo y empezar de cero</button>`;
}

// ---------- Formularios ----------
function doneSheet(id) {
  const it = S.items.find(i => i.id === id);
  sheet(`<h2>${esc(it.name)}</h2><div class="mut">Indica cuándo la hiciste</div>
  <div class="two"><div><label>Kilómetros</label><input id="fKm" type="number" inputmode="numeric" value="${S.car.km || ''}"></div>
  <div><label>Fecha</label><input id="fDate" type="date" value="${today()}"></div></div>
  <label>Coste (€, opcional)</label><input id="fCost" type="number" inputmode="decimal" step="0.01">
  <label>Notas (marca, referencia, taller…)</label><textarea id="fNote"></textarea>
  <div class="acts"><button class="btn" data-act="savedone" data-id="${id}">Guardar</button><button class="btn sec" data-act="close">Cancelar</button></div>`);
}
function recSheet() {
  sheet(`<h2>Nuevo registro</h2>
  <label>Pieza del plan (opcional)</label><select id="fItem"><option value="">Otro trabajo</option>${S.items.map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select>
  <label>Descripción (si es otro trabajo)</label><input id="fName" maxlength="80">
  <div class="two"><div><label>Kilómetros</label><input id="fKm" type="number" inputmode="numeric" value="${S.car.km || ''}"></div>
  <div><label>Fecha</label><input id="fDate" type="date" value="${today()}"></div></div>
  <label>Coste (€, opcional)</label><input id="fCost" type="number" inputmode="decimal" step="0.01">
  <label>Notas</label><textarea id="fNote"></textarea>
  <div class="acts"><button class="btn" data-act="saverec">Guardar</button><button class="btn sec" data-act="close">Cancelar</button></div>`);
}
function itemSheet(id) {
  const it = S.items.find(i => i.id === id) || {name: '', km: '', months: '', note: ''};
  sheet(`<h2>${id ? 'Editar pieza' : 'Nueva pieza'}</h2>
  <label>Nombre</label><input id="iName" value="${esc(it.name)}" maxlength="80">
  <div class="two"><div><label>Cada (km)</label><input id="iKm" type="number" inputmode="numeric" value="${it.km || ''}"></div>
  <div><label>Cada (meses)</label><input id="iMo" type="number" inputmode="numeric" value="${it.months || ''}"></div></div>
  <div class="two"><div><label>Último cambio (km)</label><input id="iLKm" type="number" inputmode="numeric" value="${it.lastKm ?? ''}"></div>
  <div><label>Última fecha</label><input id="iLDate" type="date" value="${it.lastDate || ''}"></div></div>
  <label>Notas</label><textarea id="iNote">${esc(it.note)}</textarea>
  <div class="acts"><button class="btn" data-act="saveitem" data-id="${id || ''}">Guardar</button><button class="btn sec" data-act="close">Cancelar</button>${id ? `<button class="btn dng" data-act="delitem" data-id="${id}">Eliminar</button>` : ''}</div>`);
}
function kmSheet() {
  sheet(`<h2>Kilometraje actual</h2><label>Lo que marca el cuentakilómetros</label>
  <input id="fKm" type="number" inputmode="numeric" value="${S.car.km || ''}">
  <div class="acts"><button class="btn" data-act="savekm">Actualizar</button><button class="btn sec" data-act="close">Cancelar</button></div>`);
  setTimeout(() => $('#fKm').focus(), 50);
}

// ---------- Acciones ----------
const num = v => v === '' || v == null ? null : Math.max(0, Number(v));
function setKm(k) { if (k != null && !isNaN(k)) S.car.km = k; }

const actions = {
  ...chatActions,
  close: closeSheet,
  view: id => setView(id),
  pick: id => pickItem(id),
  hideguide() { S.guide = true; save(); render(); },
  done: id => doneSheet(id),
  edit: id => itemSheet(id),
  newitem: () => itemSheet(''),
  newrec: recSheet,
  savedone(id) {
    const it = S.items.find(i => i.id === id), km = num(val('fKm')), date = val('fDate') || today();
    if (km == null) return toast('Indica los kilómetros');
    it.lastKm = km; it.lastDate = date; setKm(Math.max(km, S.car.km));
    S.history.push({id: uid(), itemId: id, name: it.name, km, date, cost: num(val('fCost')), note: val('fNote').trim()});
    save(); closeSheet(); render(); toast('Registrado: ' + it.name);
  },
  saverec() {
    const sel = S.items.find(i => i.id === val('fItem')), name = sel ? sel.name : val('fName').trim(), km = num(val('fKm')), date = val('fDate') || today();
    if (!name) return toast('Elige una pieza o escribe una descripción');
    if (km == null) return toast('Indica los kilómetros');
    if (sel) { sel.lastKm = km; sel.lastDate = date; }
    setKm(Math.max(km, S.car.km));
    S.history.push({id: uid(), itemId: sel ? sel.id : null, name, km, date, cost: num(val('fCost')), note: val('fNote').trim()});
    save(); closeSheet(); render(); toast('Registro guardado');
  },
  saveitem(id) {
    const name = val('iName').trim(); if (!name) return toast('Escribe un nombre');
    const km = num(val('iKm')) || null, months = num(val('iMo')) || null;
    if (!km && !months) return toast('Indica un intervalo en km o meses');
    const d = {name, km, months, lastKm: num(val('iLKm')), lastDate: val('iLDate') || null, note: val('iNote').trim()};
    if (id) Object.assign(S.items.find(i => i.id === id), d); else S.items.push({id: uid(), ...d});
    save(); closeSheet(); render(); toast('Pieza guardada');
  },
  delitem(id) { if (confirm('¿Eliminar esta pieza del plan?')) { S.items = S.items.filter(i => i.id !== id); save(); closeSheet(); render(); } },
  delrec(id) { if (confirm('¿Borrar este registro? No cambia el estado de la pieza.')) { S.history = S.history.filter(h => h.id !== id); save(); render(); } },
  addtodo() {
    const t = val('tText').trim(); if (!t) return toast('Escribe qué hay pendiente');
    S.todos.push({id: uid(), text: t, prio: val('tPrio'), done: false}); save(); render();
  },
  toggle(id) { const t = S.todos.find(x => x.id === id); t.done = !t.done; save(); render(); },
  deltodo(id) { S.todos = S.todos.filter(t => t.id !== id); save(); render(); },
  savekm() { const k = num(val('fKm')); if (k == null) return toast('Indica los km'); setKm(k); save(); closeSheet(); render(); notify(); toast('Kilometraje actualizado'); },
  savecar() { S.car.name = val('cName').trim() || 'Mi BMW E36'; setKm(num(val('cKm'))); save(); render(); notify(); toast('Guardado'); },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], {type: 'application/json'}));
    a.download = `garaje-e36-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  import() { $('#file').click(); },
  reset() { if (confirm('Se borrarán todos tus datos de este móvil. ¿Continuar?')) { S = fresh(); save(); render(); toast('Datos reiniciados'); } },
  notif() { Notification.requestPermission().then(() => { render(); notify(); }); }
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (t && !(t.type === 'checkbox')) { actions[t.dataset.act](t.dataset.id); return; }
  const tb = e.target.closest('#tabs button'); if (tb) { tab = tb.dataset.tab; render(); scrollTo(0, 0); return; }
  if (e.target.closest('#odoBtn')) kmSheet();
  if (e.target.id === 'veil') closeSheet();
});
document.addEventListener('change', e => { if (e.target.dataset.act === 'toggle') actions.toggle(e.target.dataset.id); });
$('#file').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try { const d = JSON.parse(r.result); if (!d.items || !d.car) throw 0; if (confirm('Esto reemplaza tus datos actuales. ¿Continuar?')) { S = d; save(); render(); toast('Copia importada'); } }
    catch (err) { toast('Archivo no válido'); }
  };
  r.readAsText(f); e.target.value = '';
});

// ---------- Notificaciones (al abrir la app) ----------
function notify() {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted' || S.notified === today()) return;
    const hot = sorted().filter(x => x.s.rank < 2); if (!hot.length) return;
    S.notified = today(); save();
    new Notification('Garaje E36', {body: hot.slice(0, 4).map(x => `${x.i.name}: ${x.s.txt.toLowerCase()}`).join('\n')});
  } catch (e) {}
}

render();
notify();