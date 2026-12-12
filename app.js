'use strict';
// ===== Modelo 3D propio (Canvas 2D): sin librerías, sin internet, sin WebGL =====
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const GREEN = [24, 84, 62], GLASS = [26, 40, 52], DARK = [22, 26, 30], SILVER = [176, 182, 190], GREY = [98, 110, 128];
const COL = {over: [229, 72, 63], soon: [240, 180, 41], ok: [76, 195, 138], unk: [120, 138, 170]};
const AX = {x: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], y: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]]};
let OPT = {}, OUT = [], ALL = [], selected = null, T = {};
const mv = (c, d, k) => [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

function add(v, c) {
  if (v.length === 4) { // trocear caras grandes para que el orden de dibujo sea correcto
    const l = [0, 1, 2, 3].map(i => Math.hypot(...V.sub(v[(i + 1) % 4], v[i])));
    if (Math.max(...l) > .45) {
      const i = l[0] + l[2] >= l[1] + l[3] ? 0 : 1, j = (i + 1) % 4, k = (i + 2) % 4, m = (i + 3) % 4, a = mid(v[i], v[j]), b = mid(v[k], v[m]);
      add([v[i], a, b, v[m]], c); add([a, v[j], v[k], b], c); return;
    }
  }
  let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0; const n = v.length;
  for (let i = 0; i < n; i++) {
    const p = v[i], q = v[(i + 1) % n];
    nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    cx += p[0]; cy += p[1]; cz += p[2];
  }
  OUT.push({v, c, n: V.norm([nx, ny, nz]), k: OPT.k || 'in', p: OPT.p, cx: cx / n, cy: cy / n, cz: cz / n});
}
const rect = (c, u, v, a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y]);
const ring = (c, u, v, a, b, n) => Array.from({length: n}, (_, i) => { const t = i / n * 6.2832, x = Math.cos(t) * a, y = Math.sin(t) * b; return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y]; });
function loft(ra, rb, col) { const n = ra.length; for (let i = 0; i < n; i++) add([ra[i], ra[(i + 1) % n], rb[(i + 1) % n], rb[i]], col); add(ra, col); add(rb, col); }
const box = (c, s, col = GREY) => { const [u, v] = AX.x; loft(rect([c[0] - s[0] / 2, c[1], c[2]], u, v, s[1] / 2, s[2] / 2), rect([c[0] + s[0] / 2, c[1], c[2]], u, v, s[1] / 2, s[2] / 2), col); };
const cyl = (c, r, len, ax, col = GREY, n = 12, r2 = r) => { const [u, v, e] = AX[ax]; loft(ring(mv(c, e, -len / 2), u, v, r, r, n), ring(mv(c, e, len / 2), u, v, r2, r2, n), col); };
function bar(a, b, t, col = GREY) { const d = V.norm(V.sub(b, a)), u = V.norm(V.cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = V.cross(d, u); loft(rect(a, u, v, t, t), rect(b, u, v, t, t), col); }
const sph = (c, r, col = GREY) => { const R = [[-r, .001], [-.6 * r, .85 * r], [.6 * r, .85 * r], [r, .001]].map(([y, a]) => ring(mv(c, [0, 1, 0], y), [1, 0, 0], [0, 0, 1], a, a, 8)); for (let i = 0; i < 3; i++) loft(R[i], R[i + 1], col); };
function extrude(P, z0, z1, ef, cap) {
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], e = ef(i); if (e) { OPT.k = e[1]; add([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], e[0]); } });
  OPT.k = cap[1]; add(P.map(p => [p[0], p[1], z0]), cap[0]); add(P.map(p => [p[0], p[1], z1]), cap[0]);
}

// ---- Piezas: emoji, explicación sencilla y forma 3D reconocible ----
const WH = [[1.35, 1], [1.35, -1], [-1.35, 1], [-1.35, -1]];
const PARTS = {
  'Aceite de motor y filtro': {e: '🛢️', why: 'Lubrica y enfría el motor por dentro. Con aceite viejo se desgasta mucho más rápido.', g() { cyl([1.45, .38, .27], .045, .13, 'z'); box([1.30, .22, 0], [.5, .1, .36]); }},
  'Filtro de aire': {e: '💨', why: 'Deja pasar aire limpio al motor. Si está sucio, gasta más y rinde menos.', g() { box([1.72, .92, .5], [.3, .14, .22]); bar([1.72, .92, .5], [1.48, .9, .2], .04); }},
  'Filtro de combustible': {e: '⛽', why: 'Retiene la suciedad de la gasolina antes de llegar a los inyectores.', g() { cyl([-.6, .26, .4], .05, .34, 'x'); }},
  'Bujías': {e: '⚡', why: 'Encienden la mezcla en cada cilindro. Desgastadas: tirones y más consumo.', g() { [1.17, 1.29, 1.41, 1.53].forEach(x => cyl([x, .92, 0], .022, .14, 'y', GREY, 8)); }},
  'Filtro de habitáculo': {e: '🌬️', why: 'Limpia el aire que respiras dentro del coche (polen, polvo).', g() { box([.74, .8, 0], [.12, .1, .5]); }},
  'Correa de accesorios': {e: '➰', why: 'Mueve alternador, dirección y bomba de agua. Si se rompe, el coche se para.', g() { cyl([1.66, .4, 0], .075, .03, 'x'); cyl([1.66, .62, .22], .05, .03, 'x'); bar([1.66, .4, 0], [1.66, .62, .22], .008); bar([1.66, .4, 0], [1.66, .56, -.2], .008); }},
  'Líquido de frenos': {e: '🛑', why: 'Absorbe humedad con el tiempo y frena peor. Se cambia por fecha, no por km.', g() { cyl([.92, .78, .3], .11, .12, 'x'); box([.88, .92, .25], [.07, .07, .1]); }},
  'Refrigerante': {e: '🌡️', why: 'Es el líquido del radiador: evita que el motor se sobrecaliente y protege de la corrosión.', g() {
    box([1.9, .52, .47], [.08, .46, .06]); box([1.9, .52, -.47], [.08, .46, .06]); box([1.92, .52, 0], [.03, .42, .86]);
    for (let i = 0; i < 12; i++) box([1.94, .52, -.4 + i * .073], [.012, .4, .012]);
    cyl([1.66, .94, -.36], .07, .12, 'y'); bar([1.66, .94, -.36], [1.9, .72, -.46], .012); }},
  'Aceite de caja de cambios': {e: '⚙️', why: 'Lubrica los engranajes de la caja. Hace que las marchas entren suaves.', g() { cyl([.38, .38, 0], .1, .62, 'x', GREY, 12, .15); }},
  'Pastillas de freno (revisión)': {e: '🔶', why: 'Es lo que roza para frenar. Mide el grosor: si queda poco, cámbialas ya. Revisa las 4 ruedas.', g() { WH.forEach(([x, s]) => box([x + .1, .42, s * .64], [.12, .1, .06])); }},
  'Discos de freno (revisión)': {e: '💿', why: 'Disco sobre el que frenan las pastillas. Revisa que no estén rayados, azulados ni vibren al frenar.', g() { WH.forEach(([x, s]) => { cyl([x, .3, s * .655], .19, .02, 'z', GREY, 16); cyl([x, .3, s * .62], .06, .06, 'z'); }); }},
  'Neumáticos: rotación y presión': {e: '🛞', k: 'wheel', why: 'Presión correcta = menos consumo y más agarre. Rotarlos alarga su vida.', g() { WH.forEach(([x, s]) => cyl([x, .3, s * .77], .3, .19, 'z', GREY, 18)); }},
  'Junta de tapa de balancines': {e: '💧', why: 'Sella la tapa del motor. En el M43 es típico que pierda aceite: mira si hay humedad.', g() { box([1.35, .84, 0], [.52, .05, .36]); box([1.35, .815, 0], [.56, .02, .4]); }},
  'Bomba de agua y termostato': {e: '🔄', why: 'Hacen circular el refrigerante y regulan la temperatura del motor.', g() { cyl([1.6, .56, -.2], .065, .09, 'x'); cyl([1.66, .56, -.2], .05, .03, 'x'); box([1.5, .76, -.28], [.1, .07, .08]); bar([1.5, .76, -.28], [1.9, .7, -.42], .012); }},
  'Cadena de distribución (inspección)': {e: '⛓️', why: 'Tu motor lleva cadena, no correa. Si suena a cascabel en frío, revísala.', g() { box([1.61, .45, 0], [.05, .42, .36]); }},
  'Batería': {e: '🔋', why: 'Dura unos 5 años. Si arranca perezoso en frío, está cansada. Ubicación orientativa: en algunos Compact va en el maletero.', g() { box([1.76, .8, -.56], [.24, .18, .17]); cyl([1.7, .91, -.56], .015, .03, 'y'); cyl([1.82, .91, -.56], .015, .03, 'y'); }},
  'ITV / revisión técnica': {e: '📋', k: 'body', pin: [2.15, .31, 0], why: 'Inspección obligatoria. Llévala al día para no arriesgar multa.', g() { box([2.15, .31, 0], [.02, .12, .4]); box([-2.12, .52, 0], [.02, .12, .4]); }},
  'Trapecios (brazos inferiores) y silentblocks': {e: '🦴', why: 'Son los brazos que unen la rueda al chasis. Si las gomas (silentblocks) se rajan, el coche va vago, golpea y gasta neumáticos.', g() { [1, -1].forEach(s => { bar([1.2, .22, s * .28], [1.35, .2, s * .6], .02); bar([1.55, .22, s * .3], [1.35, .2, s * .6], .02); cyl([1.2, .22, s * .28], .03, .07, 'z'); cyl([1.55, .22, s * .3], .03, .07, 'z'); }); }},
  'Rótulas de dirección (terminales)': {e: '🎯', why: 'Unen la cremallera de la dirección con la rueda. Con holgura: volante impreciso, golpeteo y neumáticos desgastados a trozos.', g() { [1, -1].forEach(s => { bar([1.52, .34, s * .2], [1.46, .34, s * .66], .014); sph([1.46, .34, s * .66], .035); }); }},
  'Rótulas de suspensión': {e: '⚪', why: 'Articulación que deja girar y subir/bajar la rueda. Con juego: ruidos en baches y dirección imprecisa. Desgaste habitual en los E36.', g() { [1, -1].forEach(s => { sph([1.35, .2, s * .62], .045); cyl([1.35, .26, s * .64], .025, .1, 'y'); }); }},
  'Amortiguadores y muelles': {e: '🔩', why: 'Mantienen la rueda pegada al suelo. Si rebota, cabecea al frenar o hay aceite en el amortiguador, toca cambiarlos.', g() { [1, -1].forEach(s => { bar([1.35, .28, s * .66], [1.3, .92, s * .52], .022); cyl([1.32, .6, s * .6], .07, .34, 'y', GREY, 10); bar([-1.35, .3, s * .66], [-1.3, .8, s * .58], .022); cyl([-1.33, .55, s * .62], .06, .28, 'y', GREY, 10); }); }},
  'Bieletas de barra estabilizadora': {e: '🔗', why: 'Varillas que reducen el balanceo en curva. Cuando se desgastan suenan a golpeteo en baches.', g() { bar([1.58, .2, -.46], [1.58, .2, .46], .02); [1, -1].forEach(s => bar([1.58, .2, s * .46], [1.5, .4, s * .55], .012)); }},
  'Escape y silenciador': {e: '🔊', why: 'Saca los gases y reduce el ruido. Revisa óxido, agujeros, soportes sueltos y ruidos metálicos.', g() { bar([1.2, .34, -.2], [.6, .24, -.15], .03); bar([.6, .24, -.15], [-1, .22, -.15], .03); bar([-1, .22, -.15], [-1.6, .24, 0], .03); box([-1.75, .24, 0], [.5, .13, .28]); }},
  'Soportes de motor y caja': {e: '🧰', why: 'Gomas que sujetan motor y caja al chasis. Si se rompen: vibraciones y golpes al acelerar o soltar.', g() { [1, -1].forEach(s => box([1.3, .34, s * .27], [.1, .06, .06])); }},
  'Embrague': {e: '🦶', why: 'Une motor y caja al pisar el pedal. Si patina, huele a quemado o el pedal queda raro, está al final.', g() { cyl([.85, .4, 0], .19, .22, 'x'); }},
  'Escobillas limpiaparabrisas': {e: '🌧️', k: 'body', why: 'Cambiarlas cada año asegura visibilidad con lluvia. Si dejan rayas o chirrían, toca ya.', g() { bar([.81, .94, -.6], [.81, .94, 0], .012, DARK); bar([.81, .94, .05], [.81, .94, .6], .012, DARK); }},
  'Alineación de dirección': {e: '📐', why: 'Hace que el coche vaya recto y no gaste las ruedas de un lado. Se revisa tras cambiar rótulas o trapecios, o tras un golpe.'}
};

function buildAll() {
  OUT = []; OPT = {k: 'body'};
  const LB = [[2.08, .24], [2.12, .46], [1.98, .62], [1, .86], [.8, .9], [-1.98, .9], [-2.1, .74], [-2.1, .26]];
  extrude(LB, -.8, .8, i => i === 7 ? null : [GREEN, 'body'], [GREEN, 'body']);
  const GH = [[.86, .9], [.26, 1.3], [-1.14, 1.34], [-1.92, .96], [-2, .9]];
  extrude(GH, -.68, .68, i => i === 4 ? null : i === 0 || i === 2 ? [GLASS, 'glass'] : [GREEN, 'body'], [GREEN, 'body']);
  [-1, 1].forEach(s => {
    OPT = {k: 'glass'};
    add([[.66, .96], [.31, 1.23], [-.3, 1.255], [-.3, .96]].map(p => [p[0], p[1], s * .683]), GLASS);
    add([[-.42, .96], [-.42, 1.265], [-1.12, 1.3], [-1.8, .97]].map(p => [p[0], p[1], s * .683]), GLASS);
    OPT = {k: 'body'};
    box([2.07, .53, s * .58], [.08, .1, .3], [228, 230, 218]); box([2.1, .5, s * .1], [.05, .09, .16], DARK);
    box([-2.1, .66, s * .62], [.04, .12, .34], [190, 30, 34]); box([.6, .99, s * .87], [.1, .08, .14], GREEN);
  });
  box([2.08, .34, 0], [.14, .14, 1.62], DARK); box([-2.08, .34, 0], [.14, .16, 1.62], DARK);
  WH.forEach(([x, s]) => {
    OPT = {k: 'wheel'};
    cyl([x, .31, s * .805], .335, .004, 'z', [8, 10, 10], 16); cyl([x, .3, s * .862], .2, .02, 'z', [54, 60, 68], 16); cyl([x, .3, s * .875], .05, .02, 'z', DARK, 10);
    for (let i = 0; i < 5; i++) { const t = i * 1.2566 + .3; bar([x, .3, s * .876], [x + Math.cos(t) * .19, .3 + Math.sin(t) * .19, s * .876], .016, SILVER); }
  });
  OPT = {k: 'in'};
  box([1.3, .45, 0], [.56, .34, .44], [70, 80, 96]); box([1.3, .68, 0], [.56, .12, .42], [70, 80, 96]);
  bar([.1, .34, 0], [-1.45, .3, 0], .03, [70, 80, 96]); box([-1.55, .3, 0], [.24, .18, .28], [70, 80, 96]); box([-.95, .28, 0], [.7, .16, .7], [70, 80, 96]);
  for (const [n, P] of Object.entries(PARTS)) {
    if (!P.g) continue;
    const s0 = OUT.length; OPT = {k: P.k || 'in', p: n}; P.g();
    const fs = OUT.slice(s0);
    if (fs.some(q => q.cz > .4) && fs.some(q => q.cz < -.4)) { const pos = fs.filter(q => q.cz > .15), fr = pos.filter(q => q.cx > 0); P.set = fr.length ? fr : pos; } else P.set = fs;
    P.pin = P.pin || [0, 1, 2].map(i => P.set.reduce((a, q) => a + [q.cx, q.cy, q.cz][i], 0) / P.set.length);
  }
  return OUT;
}

// ---- Cámara, dibujo e interacción ----
const VIEWS = {all: {th: .6, ph: .22, r: 7.6, tx: 0, ty: .6, tz: 0}, motor: {th: .5, ph: .55, r: 3.4, tx: 1.4, ty: .6, tz: 0}, wheels: {th: 1.3, ph: .12, r: 4.8, tx: .1, ty: .3, tz: 0}};
const near = (to, cur) => cur + ((to - cur + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
function init3d() {
  ALL = buildAll();
  const cv = T.cv = document.createElement('canvas'); T.ctx = cv.getContext('2d');
  cv.style.cssText = 'display:block;width:100%;height:300px;touch-action:pan-y';
  T.c = {...VIEWS.all}; T.to = {...VIEWS.all}; T.auto = true; T.xray = false; T.lv = {}; T.pins = []; T.drawn = []; T.t = 0;
  let drag = false, lx = 0, sx = 0, sy = 0, moved = 0;
  cv.addEventListener('pointerdown', e => { drag = true; lx = sx = e.clientX; sy = e.clientY; moved = 0; T.auto = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; moved += Math.abs(dx); T.to.th -= dx * .01; T.c.th -= dx * .01; });
  cv.addEventListener('pointerup', e => { drag = false; if (moved < 6 && Math.abs(e.clientY - sy) < 6) tap3d(e); });
  cv.addEventListener('pointercancel', () => drag = false);
  addEventListener('resize', resize3d);
  requestAnimationFrame(loop);
}
function resize3d() {
  const h = document.querySelector('#stage'); if (!h || !T.cv) return;
  const d = Math.min(window.devicePixelRatio || 1, 2); T.w = h.clientWidth || 340; T.h = 300;
  T.cv.width = T.w * d; T.cv.height = T.h * d; T.ctx.setTransform(d, 0, 0, d, 0, 0);
}
function mount3d() {
  const host = document.querySelector('#stage'); if (!host) return;
  try {
    if (!T.cv) init3d();
    T.lv = {}; for (const n in PARTS) { const it = S.items.find(i => i.name === n); if (it) T.lv[n] = status(it).lv; }
    host.appendChild(T.cv); resize3d();
  } catch (e) { T.dead = true; host.innerHTML = '<div class="empty">⚠️ No se pudo dibujar el coche: ' + esc(e && e.message || e) + '</div>'; }
}
function loop(t) {
  requestAnimationFrame(loop);
  const h = document.querySelector('#stage'); if (T.dead || !T.cv || !h || !h.contains(T.cv)) return;
  T.t = t; const c = T.c, o = T.to; if (T.auto) { o.th += .004; c.th += .004; }
  for (const k of ['th', 'ph', 'r', 'tx', 'ty', 'tz']) c[k] += (o[k] - c[k]) * .09;
  try { draw(); } catch (e) { T.dead = true; h.innerHTML = '<div class="empty">⚠️ Error del 3D: ' + esc(e && e.message || e) + '</div>'; }
}
function draw() {
  const c = T.ctx, W = T.w, H = T.h, k = T.c, cy = Math.cos(k.th), sy = Math.sin(k.th), cp = Math.cos(k.ph), sp = Math.sin(k.ph), f = W * 1.5;
  const rv = (x, y, z) => { const a = x * cy - z * sy, b = x * sy + z * cy; return [a, y * cp - b * sp, y * sp + b * cp]; };
  const pr = p => { const v = rv(p[0] - k.tx, p[1] - k.ty, p[2] - k.tz), d = k.r - v[2]; return d < .3 ? null : [W / 2 + f * v[0] / d, H / 2 - f * v[1] / d, v[2]]; };
  c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.lineWidth = 1; c.strokeStyle = 'rgba(120,140,175,.2)';
  for (let i = -4; i <= 4; i++) for (const [a, b] of [[[i * .7, 0, -3], [i * .7, 0, 3]], [[-3, 0, i * .7], [3, 0, i * .7]]]) { const p = pr(a), q = pr(b); if (p && q) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); } }
  const sh = [[-2.3, 0, -1], [2.3, 0, -1], [2.3, 0, 1], [-2.3, 0, 1]].map(pr);
  if (sh.every(Boolean)) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); sh.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.fill(); }
  const L = [], Ld = V.norm([-.35, .75, .6]);
  for (const q of ALL) {
    if (!T.xray && q.k === 'in') continue;
    const pts = []; let z = 0, ok = true;
    for (const v of q.v) { const p = pr(v); if (!p) { ok = false; break; } pts.push(p); z += p[2]; }
    if (!ok) continue;
    z /= pts.length;
    if (q.k === 'wheel' && Math.abs(q.cz) > .3) z += Math.sign(q.cz) * cy * cp > 0 ? 1.2 : -1.2;
    L.push({q, pts, z});
  }
  L.sort((a, b) => a.z - b.z);
  T.drawn = [];
  for (const {q, pts} of L) {
    const lv = q.p && T.lv[q.p], sel = q.p && q.p === selected, nv = rv(q.n[0], q.n[1], q.n[2]), d = Math.abs(nv[0] * Ld[0] + nv[1] * Ld[1] + nv[2] * Ld[2]);
    let col = q.c, al = 1;
    if (T.xray) {
      if (q.k === 'body') al = .1; else if (q.k === 'glass') al = .07; else if (q.k === 'wheel') al = .4;
      if (lv && q.k !== 'body') col = COL[lv]; else if (q.k === 'in') al = .6;
      if (q.p) T.drawn.push({pts, p: q.p});
    } else if (q.k === 'glass') al = .92; else if (q.p && q.k === 'wheel') col = [26, 28, 32];
    let s = .32 + .8 * d; if (lv === 'over' && T.xray && q.k !== 'wheel') s *= 1 + .18 * Math.sin(T.t / 260); if (sel) s += .3;
    const sp2 = q.k === 'body' && !T.xray ? 36 * Math.pow(d, 4) : 0, rgb = col.map(x => Math.min(255, x * s + sp2) | 0).join(',');
    c.globalAlpha = al; c.fillStyle = c.strokeStyle = 'rgb(' + rgb + ')';
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
    if (q.k === 'in' && T.xray) { c.strokeStyle = sel ? '#fff' : 'rgba(0,0,0,.4)'; c.lineWidth = sel ? 2 : .7; } else c.lineWidth = .8;
    c.stroke();
  }
  c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '13px system-ui'; T.pins = [];
  for (const n in PARTS) {
    const P = PARTS[n], lv = T.lv[n]; if (!lv || !P.pin) continue;
    if (!(n === selected || (!T.xray && (lv === 'over' || lv === 'soon')))) continue;
    const p = pr(P.pin); if (!p) continue;
    const r = (n === selected ? 15 : 12) * (lv === 'over' ? 1 + .12 * Math.sin(T.t / 250) : 1);
    c.beginPath(); c.arc(p[0], p[1], r, 0, 6.2832); c.fillStyle = 'rgb(' + COL[lv] + ')'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
    c.fillStyle = '#fff'; c.fillText(P.e, p[0], p[1] + 1); T.pins.push({n, x: p[0], y: p[1]});
  }
}
const inPoly = (x, y, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
function tap3d(e) {
  const b = T.cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const hit = T.pins.map(p => [Math.hypot(p.x - x, p.y - y), p.n]).filter(a => a[0] < 22).sort((a, b) => a[0] - b[0])[0];
  let name = hit && hit[1];
  if (!name && T.xray) for (let i = T.drawn.length - 1; i >= 0; i--) if (inPoly(x, y, T.drawn[i].pts)) { name = T.drawn[i].p; break; }
  if (name) { selected = name; focusPart(name); const pi = document.querySelector('#pinfo'); if (pi) pi.innerHTML = partInfoHtml(name); }
}
function setView(id) {
  if (!T.cv) return; T.auto = false;
  if (id === 'xray') { T.xray = !T.xray; return; }
  T.xray = id !== 'all'; T.to = {...VIEWS[id], th: near(VIEWS[id].th, T.c.th)};
}
function focusPart(name) {
  const P = PARTS[name]; if (!T.cv || !P || !P.pin) return;
  T.auto = false; T.xray = true; T.to = {th: near(P.pin[0] > 1 ? .5 : 1.1, T.c.th), ph: .5, r: 3.2, tx: P.pin[0], ty: P.pin[1], tz: P.pin[2] * .6};
}
function partInfoHtml(name) {
  const it = S.items.find(i => i.name === name);
  return it ? itemCard({i: it, s: status(it)}) : '<div class="empty">👆 Pulsa «Por dentro» y toca una pieza del coche para ver qué es y cuándo toca.</div>';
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
  ['ITV / revisión técnica', null, 12, ''],
  ['Trapecios (brazos inferiores) y silentblocks', 40000, 24, 'Busca holguras y gomas agrietadas.'],
  ['Rótulas de dirección (terminales)', 40000, 24, 'Con el coche levantado, mueve la rueda a mano: no debe haber juego.'],
  ['Rótulas de suspensión', 40000, 24, ''],
  ['Amortiguadores y muelles', 80000, 60, 'Mira si hay aceite en el amortiguador.'],
  ['Bieletas de barra estabilizadora', 60000, 36, ''],
  ['Escape y silenciador', 60000, 24, ''],
  ['Soportes de motor y caja', 80000, 48, ''],
  ['Embrague', 100000, null, 'Revisión: solo cámbialo si patina o falla.'],
  ['Escobillas limpiaparabrisas', null, 12, ''],
  ['Alineación de dirección', 20000, 12, 'Hazla tras cambiar rótulas o trapecios.']
];

function fresh() {
  return {
    car: {name: 'BMW 316i E36 (1997)', km: 0},
    items: DEFAULTS.map(d => ({id: uid(), name: d[0], km: d[1], months: d[2], note: d[3], lastKm: null, lastDate: null})),
    history: [], todos: [], notified: '', ver: 2
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.items && s.car) { if ((s.ver || 1) < 2) { DEFAULTS.forEach(d => { if (!s.items.some(i => i.name === d[0])) s.items.push({id: uid(), name: d[0], km: d[1], months: d[2], note: d[3], lastKm: null, lastDate: null}); }); s.ver = 2; } return s; } } catch (e) {}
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
  else if (unk) { msg = `⚪ ${unk} piezas sin registrar: pulsa 🔍 Por dentro, toca una y márcala`; cls = 'w'; }
  else { msg = '🟢 Todo al día con tu E36'; cls = 'g'; }
  if (!selected || !S.items.find(i => i.name === selected)) selected = all[0] ? all[0].i.name : null;
  const guide = S.guide ? '' : `<div class="card guide"><b>Así funciona</b><ol><li>🔢 Toca el contador de arriba y pon tus km.</li><li>🔍 Pulsa «Por dentro» y toca una pieza: verás qué es, cómo es y cuándo toca.</li><li>✅ Pulsa «Marcar hecho» al cambiarla. El color se actualiza solo.</li></ol><button class="btn sm" data-act="hideguide">Entendido</button></div>`;
  const rows = all.filter(x => x.s.rank < 2).slice(0, 4).map(x => `<button class="card ${x.s.lv} prio" data-act="pick" data-id="${x.i.id}"><span>${(PARTS[x.i.name] || {}).e || '🔧'} <b>${esc(x.i.name)}</b><br><span class="mut">${esc(x.s.det)}</span></span><span class="badge">${x.s.txt}</span></button>`).join('');
  const open = S.todos.filter(t => !t.done).length;
  return `<div class="alert ${cls}"><b>${msg}</b></div>${guide}
  <div class="stage"><div id="stage"></div><div class="hint">↔ Gira con el dedo</div>
  <div class="views"><button data-act="view" data-id="all">🚗 Exterior</button><button data-act="view" data-id="xray">🔍 Por dentro</button><button data-act="view" data-id="motor">🔩 Motor</button><button data-act="view" data-id="wheels">🛞 Ruedas</button></div></div>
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