import { DEFAULTS, sorted, status, dailyKm } from './maintenance.js';
import { bodies } from './forms.js';
import { esc, fmt, fdate, money, button, tool, options } from './ui.js';
import { icon } from './icons.js';
import { faults } from './fault-guide.js';
import { backupView } from './media.js';

const labels = { over: 'Vencidos', soon: 'Próximos', ok: 'Al día', unk: 'Sin registrar' };
const symbols = { over: 'circle-alert', soon: 'clock-3', ok: 'circle-check', unk: 'circle-dashed' };
export const modes = {
  exterior: 'Exterior',
  inside: 'Por dentro',
  motor: 'Motor',
  brakes: 'Frenos',
  suspension: 'Suspensión',
  electric: 'Eléctrico',
  cooling: 'Refrigeración',
  other: 'Otros',
  exploded: 'Despiece',
};
const glyph = {
  oil: 'droplet',
  air: 'wind',
  fuel: 'fuel',
  plugs: 'zap',
  cabin: 'fan',
  battery: 'battery',
  coolant: 'thermometer',
  discs: 'disc-3',
  tires: 'disc-3',
  itv: 'clipboard-list',
  pads: 'disc-3',
  gearbox: 'cog',
  belt: 'rotate-ccw',
};
const nav = {
  home: ['car-front', 'Mi coche'],
  plan: ['wrench', 'Plan'],
  faults: ['stethoscope', 'Averías'],
  log: ['history', 'Historial'],
  chat: ['messages-square', 'Mecánico'],
  more: ['layout-grid', 'Más'],
};
export function header(ctx) {
  const { tab, v } = ctx;
  const tabs = Object.entries(nav)
    .map(
      ([k, [ico, label]]) =>
        `<button data-act="go" data-tab="${k}" data-id="${k}" ${(nav[tab] ? tab : 'more') === k ? 'aria-current="page"' : ''}>${icon(ico)}${label}</button>`
    )
    .join('');
  const top = `<div class="topin"><button class="brand" data-act="go" data-id="home" aria-label="Garaje E36, inicio">
    <i class="stripes"><i></i><i></i><i></i></i>GARAJE <em>E36</em></button>
    <div class="row">${tab === 'home' ? '' : button('odo', 'gauge', fmt(v.car.km) + ' km', '', 'odo-mini')}
    ${tool('go', 'settings', 'Ajustes', 'set')}</div></div>`;
  return { tabs, top };
}
function tag(s) {
  return `<span class="badge ${s.lv}">${s.txt}</span>`;
}
function title(name, actions = '') {
  return `<div class="row sp page-title"><h2>${esc(name)}</h2>${actions}</div>`;
}
function statCards(all) {
  return `<div class="stats">${Object.entries(labels)
    .map(
      ([k, label]) =>
        `<button data-act="filter" data-id="${k}" class="stat ${k}">${icon(symbols[k])}
    <strong>${all.filter((x) => x.s.lv === k).length}</strong><span>${label}</span></button>`
    )
    .join('')}</div>`;
}
export function inspector(v, id) {
  const i = v.items.find((i) => i.id === id);
  if (!i) return '';
  const s = status(i, v),
    meta = DEFAULTS.find((d) => d.partId === i.partId);
  return `<section class="inspector"><div class="row sp"><span class="eyebrow">Pieza seleccionada</span>${tool('unpick', 'x', 'Cerrar pieza')}</div>
    <h2>${esc(i.name)}</h2>${tag(s)} <p class="note">${esc(meta?.why || i.note)}</p>
    <hr><p>${esc(s.det)}</p><p class="mut">${interval(i)}</p>
    <div class="acts">${button('done', 'check', 'Registrar cambio', i.id, 'btn')}${button('edit', 'pencil', 'Editar', i.id)}</div></section>`;
}
function interval(i) {
  return (
    'Cada ' +
    [i.km ? fmt(i.km) + ' km' : '', i.months ? i.months + (i.months === 1 ? ' mes' : ' meses') : '']
      .filter(Boolean)
      .join(' o ')
  );
}
function partRow({ i, s }) {
  return `<button class="part-row" data-act="pick" data-id="${i.id}">
  <span class="glyph ${s.lv}">${icon(glyph[i.partId] || 'wrench')}</span>
  <span><b>${esc(i.name)}</b><small>${s.lv === 'unk' ? interval(i) : esc(s.det)}</small></span>${icon('chevron-right', 17)}</button>`;
}
export function priorities(v) {
  const list = sorted(v);
  const known = list.filter((x) => x.s.rank < 2);
  const count = v.items.length - list.filter((x) => x.s.lv === 'unk').length;
  return `<section class="priorities"><div class="row sp"><h2>${known.length ? 'Próximas revisiones' : 'Mantenimiento'}</h2>
  ${button('go', 'arrow-up-right', 'Ver plan', 'plan', 'textlink')}</div>
  <p class="mut">${count} de ${v.items.length} piezas con datos</p>
  <div class="bar"><i style="width:${(100 * count) / (list.length || 1)}%"></i></div>
  ${!v.car.km ? `<button class="first" data-act="odo">${icon('gauge')}<span>Añade el kilometraje<small>Activa los avisos por distancia</small></span>${icon('plus', 18)}</button>` : ''}
  ${
    list
      .slice(0, v.car.km ? 4 : 3)
      .map(partRow)
      .join('') || button('edit', 'plus', 'Nueva pieza')
  }
  ${button('newrec', 'plus', 'Registrar trabajo', '', 'btn full')}</section>`;
}
export function home({ v }) {
  const { car } = v,
    all = sorted(v);
  const open = v.todos.filter((t) => !t.done).length;
  const daily = dailyKm(v);
  return `<div class="carhead"><div><div class="eyebrow">${esc([bodies[car.body], car.engine].filter(Boolean).join('  ·  '))}</div>
    <h1><button data-act="garage">${esc(car.name)} ${icon('chevron-down', 22)}</button></h1></div>
    <button class="odo" data-act="odo" aria-label="Actualizar kilometraje">${icon('gauge', 22)}<b>${fmt(car.km)}</b> km ${icon('pencil', 15)}</button></div>
    <div class="dashboard"><section class="studio" id="studio" aria-label="Visor 3D">
      <div id="viewport"></div><div class="scene-top"><div class="row">
      ${button('customize', 'sliders-horizontal', 'Personalizar', '', 'glass')}
      <span class="eyebrow" id="lite" hidden>Vista ligera</span></div>
      <div class="row">${tool('resetcam', 'rotate-ccw', 'Restablecer vista')}${tool('expand', 'maximize', 'Ampliar visor')}</div></div>
      <div class="scene-side">${tool('zoom', 'plus', 'Acercar', 'in')}${tool('zoom', 'minus', 'Alejar', 'out')}${tool('rotate', 'rotate-3d', 'Giro automático')}</div>
      <div class="scene-bottom"><span id="hint">Arrastra para girar</span><div class="scenetools">
      ${button('mode', 'car-front', 'Exterior', 'exterior', 'mode')}${button('mode', 'layers', 'Por dentro', 'inside', 'mode')}
      ${button('mode', 'cog', 'Motor', 'motor', 'mode')}${button('layers', 'boxes', 'Más', '', 'mode')}
      </div></div>
    </section>
    <aside id="inspector" class="card">${priorities(v)}</aside></div>
    <div class="row sp subhead"><h2>Estado del plan</h2>${daily ? `<span class="mut">≈ ${fmt(Math.round(daily))} km/día</span>` : ''}</div>
    ${statCards(all)}
    <div class="shortcuts">${[
      ['todo', 'list-checks', 'Pendientes' + (open ? ' (' + open + ')' : '')],
      ['calendar', 'calendar-days', 'Calendario'],
      ['fuel', 'fuel', 'Repostajes'],
      ['expenses', 'chart-no-axes-column', 'Gastos'],
    ]
      .map(([key, ico, label]) => button('go', ico, label, key, 'shortcut'))
      .join('')}</div>`;
}
function piece({ i, s }) {
  const meta = DEFAULTS.find((d) => d.partId === i.partId);
  return `<article class="card piece ${s.lv}"><div class="row sp"><b>${esc(i.name)}</b>${tag(s)}</div>
  <div class="bar"><i style="width:${Math.round(100 * s.pct)}%"></i></div>
  <div>${esc(s.det)}</div><p class="mut">${interval(i)}</p>
  ${i.lastDate || i.lastKm != null ? `<p class="mut">Último cambio · ${[i.lastDate ? fdate(i.lastDate) : '', i.lastKm != null ? fmt(i.lastKm) + ' km' : ''].filter(Boolean).join(' · ')}</p>` : ''}
  ${s.nextDate && s.lv !== 'over' ? `<p class="note">${s.nextDate === s.estimateDate ? 'Estimación' : 'Vencimiento'} · ${fdate(s.nextDate)}</p>` : ''}
  <details><summary>Detalles y recambios</summary>
  ${[meta?.why, i.note, i.oem ? 'OEM · ' + i.oem : '']
    .filter(Boolean)
    .map((t) => `<p class="note">${esc(t)}</p>`)
    .join('')}
  <div class="acts">${i.partId ? button('pick', 'box', 'Ver en 3D', i.id) : ''}${button('xPart', 'shopping-cart', 'A compras', i.id)}
  ${button('records', 'history', 'Historial', i.id)}</div></details>
  <div class="acts">${button('done', 'check', 'Marcar hecho', i.id, 'btn sm')}${button('edit', 'pencil', 'Editar', i.id)}</div></article>`;
}
export function plan({ v, filter }) {
  return (
    title('Plan de mantenimiento', button('edit', 'plus', 'Pieza', '', 'btn sm')) +
    `<div class="filters"><label>Buscar<input type="search" id="search" placeholder="Pieza o referencia OEM"></label>
    <label>Estado<select id="filter">${options({ '': 'Todos', ...labels }, filter)}</select></label></div>
    <div class="cards" id="results"></div>`
  );
}
export function results(v, query, filter) {
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const list = sorted(v).filter(
    ({ s, i }) =>
      (!filter || s.lv === filter) && normalize(i.name + ' ' + i.oem).includes(normalize(query.trim()))
  );
  return list.map(piece).join('') || '<p class="empty">Ninguna pieza coincide con la búsqueda.</p>';
}
export function log({ v, recordFilter }) {
  const rows = v.history
    .filter((r) => !recordFilter || r.itemId === recordFilter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km);
  return (
    title('Historial', button('newrec', 'plus', 'Registro', recordFilter, 'btn sm')) +
    `
    <div class="row sp logline"><span class="mut">${rows.length} registros · ${money(rows.reduce((sum, r) => sum + (r.cost || 0), 0))}</span>
      ${recordFilter ? button('go', '', 'Ver todos', 'log') : button('xPrint', 'printer', 'PDF')}</div>
    ${recordFilter ? `<h3>${esc(v.items.find((i) => i.id === recordFilter)?.name)}</h3>` : ''}
    ${
      rows
        .map(
          (
            r
          ) => `<article class="card"><div class="row sp"><b>${esc(r.name)}</b><strong>${r.cost != null ? money(r.cost) : ''}</strong></div>
      <p class="mut">${fdate(r.date)} · ${fmt(r.km)} km</p><p class="note">${esc(r.note)}</p><div class="acts">
      ${button('record', 'pencil', 'Editar', r.id)}${button('receipt', 'camera', 'Factura y fotos', r.id)}</div></article>`
        )
        .join('') || '<p class="empty">Registra un trabajo para empezar tu historial.</p>'
    }`
  );
}
export function todo({ v }) {
  const rank = { alta: 0, media: 1, baja: 2 };
  return (
    title('Pendientes', button('task', 'plus', 'Añadir', '', 'btn sm')) +
    ([...v.todos]
      .sort((a, b) => a.done - b.done || rank[a.prio] - rank[b.prio])
      .map(
        (t) => `<article class="card task ${t.done ? 'done' : ''}">
    <input type="checkbox" aria-label="Hecho" data-act="toggle" data-id="${t.id}" ${t.done ? 'checked' : ''}>
    <div><p>${esc(t.text)}</p><small>Prioridad ${t.prio}</small>
    ${t.faultId && faults.some((f) => f.id === t.faultId) ? button('viewTaskFault', 'stethoscope', 'Ver avería', t.faultId, 'textlink') : ''}</div>${tool('task', 'pencil', 'Editar pendiente', t.id)}</article>`
      )
      .join('') || '<p class="empty">No tienes tareas pendientes.</p>')
  );
}
export function more() {
  const links = [
    ['todo', 'list-checks', 'Pendientes'],
    ['calendar', 'calendar-days', 'Calendario'],
    ['expenses', 'chart-no-axes-column', 'Gastos'],
    ['fuel', 'fuel', 'Repostajes'],
    ['shopping', 'shopping-cart', 'Recambios'],
    ['media', 'images', 'Galería y facturas'],
    ['garage', 'car-front', 'Mis coches'],
    ['set', 'settings', 'Ajustes y copias'],
  ];
  return (
    title('Mi garaje') +
    `<div class="cards">${links.map(([k, ico, label]) => `<button class="card entry" data-act="${k === 'garage' ? k : 'go'}" data-id="${k}">${icon(ico, 23)}${label}${icon('chevron-right', 18)}</button>`).join('')}</div>`
  );
}
export function settings({ v, garage }) {
  const permission = window.Notification?.permission;
  return (
    title('Ajustes') +
    `<section class="card"><h3>${esc(v.car.name)}</h3>
    <p class="mut">${esc(v.car.engine)} · ${bodies[v.car.body]} · ${fmt(v.car.km)} km</p>
    <div class="acts">${button('customize', 'sliders-horizontal', 'Personalizar')}${button('garage', 'car-front', 'Mis coches')}${button('glb', 'download', 'Modelo .glb')}</div></section>
    <section class="card"><h3>Avisos de mantenimiento</h3>
    <p class="mut">Se comprueban al abrir la aplicación y al actualizar el kilometraje. Para recibir recordatorios con la app cerrada, importa el archivo .ics en tu calendario.</p>
    <div class="acts">${permission === 'default' ? button('notify', 'clock-3', 'Activar avisos') : `<span class="mut">${permission === 'granted' ? 'Permiso concedido' : permission === 'denied' ? 'Permiso bloqueado' : 'Avisos del navegador no disponibles'}</span>`}
    ${button('go', 'calendar-days', 'Calendario', 'calendar')}</div></section>
    ${backupView()}
    <section class="card"><h3>Datos locales</h3><p class="mut">El borrado incluye las fotos y las conversaciones de este navegador. Las copias externas se conservan.</p>
    <div class="acts">${garage.vehicles.length > 1 ? button('delcar', 'trash-2', 'Eliminar este coche', v.id, 'btn dng sm') : ''}
    ${button('reset', 'trash-2', 'Borrar todo', '', 'btn dng sm')}</div></section>`
  );
}
