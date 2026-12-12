import { sorted } from './maintenance.js';
import { modes, inspector, priorities } from './views.js';
import { $, esc, button, sheet, closeSheet, toast, download, options } from './ui.js';
import { icon } from './icons.js';

let viewer,
  key,
  mode = 'exterior',
  tick = 0,
  selected = '',
  lite = false,
  spinning = false,
  open = false;
const host = document.createElement('div');
host.className = 'host';

export function leave() {
  tick++;
  viewer?.pause(true);
  document.body.classList.remove('wide');
}
function reset() {
  open = spinning = lite = false;
  selected = '';
  mode = 'exterior';
  viewer?.dispose();
  viewer = null;
  host.replaceChildren();
}
export async function mount(ctx) {
  const token = ++tick;
  const { v } = ctx;
  const next = JSON.stringify([v.id, v.car.body, v.car.color, v.car.rims, v.car.lowered]);
  if (key !== next) {
    reset();
    key = next;
  }
  const levels = Object.fromEntries(
    sorted(v)
      .reverse()
      .filter((x) => x.i.partId)
      .map((x) => [x.i.partId, x.s.lv])
  );
  $('viewport').append(host);
  if (!viewer) {
    host.innerHTML = '<p class="loading">Preparando el modelo…</p>';
    const onSelect = (id) => {
      const match = sorted(ctx.v).find(({ i }) => i.partId === id);
      if (match) pick(match.i.id, ctx);
      else toast('Esta pieza está fuera del plan');
    };
    try {
      const { createViewer } = await import('./viewer.js');
      if (token !== tick) return;
      viewer = createViewer(host, v.car, levels, onSelect);
    } catch (error) {
      console.warn('Visor ligero', error);
      const { createLite } = await import('./lite.js');
      if (token !== tick) return;
      host.replaceChildren();
      lite = true;
      viewer = createLite(host, v.car, levels, onSelect);
    }
    viewer.setMode(mode);
    if (selected) viewer.focus(v.items.find((i) => i.id === selected)?.partId);
  }
  viewer.update(levels);
  viewer.pause(false);
  sync(ctx);
}
function sync(ctx) {
  const studio = $('studio');
  if (!studio) return;
  $('lite').hidden = !lite;
  studio.querySelectorAll('.mode').forEach((btn) => {
    const active =
      btn.dataset.id === mode || (!btn.dataset.id && !['exterior', 'inside', 'motor'].includes(mode));
    btn.setAttribute('aria-pressed', active);
  });
  studio.querySelector('[data-act=rotate]').setAttribute('aria-pressed', spinning);
  const i = ctx.v.items.find((i) => i.id === selected);
  if (!i) selected = '';
  $('inspector').innerHTML = inspector(ctx.v, selected) || priorities(ctx.v);
  $('hint').innerHTML =
    mode === 'exterior' ? 'Arrastra para girar' : esc(i?.name || modes[mode]) + ' · Toca una pieza';
  studio.querySelector('[data-act=toggleOpen]')?.remove();
  if (!lite && mode === 'exterior')
    studio
      .querySelector('.scene-top>.row')
      .insertAdjacentHTML(
        'beforeend',
        button('toggleOpen', 'door-open', open ? 'Cerrar' : 'Abrir', '', 'glass')
      );
}
function setMode(m, ctx) {
  if (!Object.hasOwn(modes, m)) return;
  closeSheet();
  selected = '';
  mode = m;
  open = false;
  viewer?.setMode(m);
  sync(ctx);
}
function pick(id, ctx) {
  const item = ctx.v.items.find((i) => i.id === id);
  if (!item) return;
  if (ctx.tab !== 'home') ctx.go('home');
  if (!item.partId || mode === 'exterior') setMode(item.partId ? 'inside' : 'exterior', ctx);
  else closeSheet();
  selected = id;
  if (item.partId) {
    const view = viewer?.focus(item.partId);
    if (view) mode = view;
  }
  sync(ctx);
}
export const studioActions = {
  mode: setMode,
  pick,
  unpick: (_, ctx) => setMode(mode, ctx),
  resetcam(_, ctx) {
    if (spinning) spinning = viewer.rotate();
    setMode('exterior', ctx);
  },
  rotate(_, ctx) {
    if (viewer) spinning = viewer.rotate();
    sync(ctx);
  },
  toggleOpen(_, ctx) {
    if (viewer?.toggleOpen) open = viewer.toggleOpen();
    sync(ctx);
  },
  zoom(id) {
    viewer?.zoom(id === 'in' ? 0.8 : 1.25);
  },
  expand() {
    const wide = document.body.classList.toggle('wide');
    const btn = $('studio').querySelector('[data-act=expand]');
    btn.innerHTML = icon(wide ? 'minimize' : 'maximize');
    btn.title = wide ? 'Reducir visor' : 'Ampliar visor';
    btn.setAttribute('aria-label', btn.title);
  },
  layers(_, ctx) {
    sheet(`<h2>Explorar el coche</h2><p class="mut">Esquema orientativo del E36. Toca una pieza en las vistas interiores para ver su ficha.</p>
    <div class="acts">${Object.entries(modes)
      .filter(([k]) => !['exterior', 'inside', 'motor'].includes(k))
      .map(([k, v]) => button('mode', '', '' + v, k, k === mode ? 'btn sm' : 'btn sec sm'))
      .join('')}</div>
    <label for="jump">Enfocar una pieza</label><select id="jump"><option value="">Elige una pieza</option>
    ${options(Object.fromEntries(ctx.v.items.filter((i) => i.partId).map((i) => [i.id, i.name])))}</select>
    <div class="acts">${button('glb', 'download', 'Descargar exterior en GLB')}</div>`);
    $('jump').onchange = (e) => pick(e.target.value, ctx);
  },
  async glb(_, ctx) {
    const { exportModel } = await import('./viewer.js');
    download(
      await exportModel(ctx.v.car),
      'model/gltf-binary',
      ctx.v.car.body === 'compact' ? 'BMW-E36-Compact.glb' : 'BMW-E36.glb'
    );
  },
};
