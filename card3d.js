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
  const h = document.querySelector('#stage'); if (!h || !h.contains(T.r.domElement)) return;
  const c = T.cur, o = T.to; if (T.auto) { o.th += .004; c.th += .004; }
  for (const k of ['th', 'ph', 'r', 'tx', 'ty', 'tz']) c[k] += (o[k] - c[k]) * .08;
  T.cam.position.set(c.tx + c.r * Math.cos(c.ph) * Math.cos(c.th), c.ty + c.r * Math.sin(c.ph), c.tz + c.r * Math.cos(c.ph) * Math.sin(c.th));
  T.cam.lookAt(c.tx, c.ty, c.tz);
  T.meshes.forEach(m => {
    const sel = m.userData.name === selected;
    m.material.emissiveIntensity = sel ? .95 : m.userData.lv === 'over' ? .35 + .35 * Math.sin(t / 280) : .25;
    m.scale.setScalar(sel ? 1.12 : 1);
  });
  T.r.render(T.sc, T.cam);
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
  if (!T.r) init3d();
  host.appendChild(T.r.domElement); resize3d(); paint3d();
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