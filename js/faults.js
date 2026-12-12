import { faults, groupNames, risks, levels, filterFaults, estimate } from './fault-guide.js';
import { DEFAULT_RATE } from './storage.js';
import { uid } from './maintenance.js';
import { $, esc, fmt, form, button, options, val } from './ui.js';
import { icon } from './icons.js';

const symbols = { motor: 'cog', cooling: 'thermometer', chassis: 'disc-3', electric: 'zap' };
const priority = { stop: 'alta', soon: 'media', watch: 'baja' };
const filters = { query: '', group: '', level: '', risk: '' };
let lastCar = '';

function resetFilters() {
  for (const key of Object.keys(filters)) filters[key] = '';
}

function band(values, unit = '€') {
  return values.map(fmt).join('–') + ' ' + unit;
}

function category(f) {
  return `<span class="fault-type">${icon(symbols[f.group], 16)}${groupNames[f.group]}</span>`;
}

function badge(f) {
  return `<span class="badge fault-${f.risk}">${risks[f.risk]}</span>`;
}

function comparison(f, cost) {
  return `<span class="fault-prices">
    <span class="${cost.home ? 'at-home' : 'parts-only'}">
      <span>${icon(cost.home ? 'house' : 'box', 15)} ${cost.home ? 'En casa' : 'Materiales'}</span>
      <b>${band(cost.home || f.parts)}</b>
    </span>
    <span class="at-shop"><span>${icon('store', 15)} En taller</span><b>${band(cost.workshop)}</b></span>
  </span>`;
}

function card(f, v) {
  return `<button type="button" class="card fault-card" data-act="fault" data-id="${f.id}" aria-haspopup="dialog">
    <span class="row sp">${category(f)}${badge(f)}</span>
    <strong>${esc(f.title)}</strong>
    <span class="fault-symptom">${esc(f.symptom)}</span>
    ${comparison(f, estimate(f, v.labourRate))}
    <span class="row sp fault-bottom"><span>${levels[f.level]}</span><span>Ver reparación ${icon('chevron-right', 16)}</span></span>
  </button>`;
}

function rateButton(rate, id = '') {
  return button('faultRate', 'sliders-horizontal', fmt(rate) + ' €/h', id, 'btn sec sm fault-rate');
}

const pricingInfo = `<p>Precios orientativos en España con IVA. Usamos el mismo coste de recambios y consumibles en ambos casos. El total del taller añade las horas estimadas de comprobación y reparación a tu tarifa. La alineación, si procede, se suma una vez.</p>
<p>En casa se excluyen tu tiempo y las herramientas. En intervenciones de taller verás el coste de los materiales por separado. Los portes, las averías adicionales y las pruebas especiales se presupuestan aparte.</p>
<p>Confirma la causa y la referencia por bastidor antes de comprar. Los importes son estimaciones, sin actualización en tiempo real.</p>
<p class="fault-links"><a href="https://www.realoem.com/bmw/es/partgrp?id=CG11-EUR-05-1997-E36-BMW-316i_16" target="_blank" rel="noopener noreferrer">Despiece de referencia · RealOEM ${icon('arrow-up-right', 14)}</a></p>`;

export function faultsView({ v }) {
  if (v.id !== lastCar) {
    lastCar = v.id;
    resetFilters();
  }
  const different =
    v.car.body !== 'compact' || v.car.engine.toUpperCase().replace(/\s/g, '') !== 'M43B16';
  return `<div class="row sp fault-heading">
    <div><h1>Fallos típicos</h1><p class="mut">316i · E36 Compact · M43B16 · 1997</p></div>
    ${rateButton(v.labourRate)}</div>
    ${different ? '<p class="fault-caution">El coche activo tiene otra configuración. Esta guía se refiere al 316i Compact M43B16. Comprueba qué piezas y procedimientos son compatibles.</p>' : ''}
    <div class="fault-tools">
       <div class="fault-search">${icon('search', 19)}<input type="search" id="faultQuery" maxlength="120" value="${esc(filters.query)}" aria-label="Buscar por síntoma o pieza" placeholder="Busca un síntoma o una pieza…"></div>
       <select id="faultGroup" aria-label="Sistema">${options({ '': 'Sistema', ...groupNames, electric: 'Electricidad' }, filters.group)}</select>
       <select id="faultLevel" aria-label="Dificultad">${options({ '': 'Dificultad', diy: 'En casa', ...levels }, filters.level)}</select>
       <select id="faultRisk" aria-label="Urgencia">${options({ '': 'Urgencia', ...risks, soon: 'Pronto' }, filters.risk)}</select>
    </div>
    <div class="fault-caution">${icon('triangle-alert', 17)}<span>Si el motor se sobrecalienta, se enciende el testigo rojo de aceite o fallan los frenos o la dirección, detente en un lugar seguro, apaga el motor y pide asistencia.</span></div>
    <div class="fault-meta">
      <span id="faultCount" role="status"></span>
      <button type="button" data-act="resetFaults" class="textlink" id="resetFaults" hidden>Limpiar filtros</button>
      <button type="button" data-act="faultRate" class="textlink">${icon('circle-help', 15)} Costes y tarifa</button>
    </div>
    <div id="faultList" class="cards"></div>`;
}

export function mountFaults({ v }) {
  const show = () => {
    const rows = filterFaults(filters);
    $('resetFaults').hidden = !Object.values(filters).some(Boolean);
    $('faultCount').textContent =
      rows.length === faults.length
        ? rows.length + ' fichas'
        : rows.length + ' de ' + faults.length + ' fichas';
    $('faultList').innerHTML =
      rows.map((f) => card(f, v)).join('') ||
      `<div class="card empty"><h3>Sin coincidencias</h3><p>Prueba con «tirones», «temperatura» o «ventanilla», o quita algún filtro.</p>${button('resetFaults', 'rotate-ccw', 'Mostrar todas', '', 'btn sec sm')}</div>`;
  };
  for (const field of Object.keys(filters)) {
    const id = 'fault' + field[0].toUpperCase() + field.slice(1);
    $(id).addEventListener(field === 'query' ? 'input' : 'change', () => {
      filters[field] = val(id);
      show();
    });
  }
  show();
}

const list = (items) => items.map((row) => `<li>${esc(row)}</li>`).join('');
const byId = (id) => faults.find((f) => f.id === id);
const taskText = (f) => 'Revisar · ' + f.title;
function pending(v, f) {
  return v.todos.some((t) => !t.done && (t.faultId === f.id || t.text === taskText(f)));
}

function details(id, ctx) {
  const f = byId(id);
  if (!f) return;
  const { v } = ctx;
  const item = f.partId && v.items.find((i) => i.partId === f.partId);
  const cost = estimate(f, v.labourRate);
  ctx.sheet(`<article class="fault-detail" aria-label="Ficha de avería">
    <div class="row">${category(f)}${badge(f)}</div>
    <h2 id="faultTitle">${esc(f.title)}</h2>
    <p>${esc(f.symptom)}</p>
    <div class="fault-caution">${icon('triangle-alert', 18)}<span>${esc(f.warning)}</span></div>
    <div class="row sp"><h3>Coste aproximado</h3>${rateButton(v.labourRate, id)}</div>
    ${comparison(f, cost)}
    <div class="fault-breakdown">
      <div><span>Materiales</span><b>${band(f.parts)}</b></div>
      ${f.external ? `<div><span>Alineación</span><b>${band(f.external)}</b></div>` : ''}
      <div><span>Mano de obra · ${band(f.hours, 'h')}</span><b>${band(cost.labour)}</b></div>
    </div>
    <p class="note">${esc(f.materials)} ${cost.home ? 'El coste en casa excluye tu tiempo y las herramientas.' : 'Por seguridad, deja la reparación en manos de un taller.'}</p>
    <h3>Posible causa</h3><p>${esc(f.cause)}</p>
    <h3>Qué comprobar primero</h3><ul>${list(f.checks)}</ul>
    <h3>${cost.home ? 'Cómo repararlo' : 'Cómo lo repara el taller'}</h3>
    ${cost.home ? `<span class="fault-level">Dificultad · ${levels[f.level]}</span>` : ''}
    <p class="note"><b>Herramientas</b> · ${esc(f.tools)}</p>
    <ol>${list(f.steps)}</ol>
    ${cost.home ? '<p class="note">Consulta el manual de tu versión para los pares de apriete y el procedimiento completo. Si te faltan medios o experiencia, recurre a un profesional.</p>' : ''}
    ${item ? button('pick', 'box', 'Ver en 3D · ' + item.name, item.id, 'textlink fault-part') : ''}
    <div class="acts">
    ${pending(v, f) ? button('go', 'list-checks', 'Ver pendientes', 'todo') : button('faultTask', 'list-checks', 'Añadir a pendientes', id, 'btn sm')}
    ${button('faultRecord', 'history', 'Registrar reparación', id)}
    ${button('close', 'arrow-left', 'Volver a averías')}
    </div>
  </article>`);
  $('sheet').setAttribute('aria-labelledby', 'faultTitle');
}

function editRate(id, ctx) {
  form(
    'Costes y tarifa',
    `<p class="mut">Ajusta el precio de la mano de obra para <b>${esc(ctx.v.car.name)}</b>. La tarifa inicial de ${DEFAULT_RATE} €/h es un ejemplo.</p>
    <label>Precio por hora con IVA (€)<input type="number" name="labourRate" inputmode="decimal" min="1" max="300" step="0.01" value="${ctx.v.labourRate}" required></label>
    <div class="note fault-explainer">${pricingInfo}</div>`,
    ({ labourRate }) => {
      const ok = ctx.update(
        (v) => {
          v.labourRate = Number(labourRate);
        },
        id ? '' : 'Costes de taller actualizados'
      );
      if (ok && id) details(id, ctx);
    },
    '',
    'Recalcular'
  );
}

export const faultActions = {
  fault: details,
  viewTaskFault(id, ctx) {
    if (!byId(id)) return;
    ctx.go('faults');
    details(id, ctx);
  },
  faultRate: editRate,
  resetFaults(_, ctx) {
    resetFilters();
    ctx.render();
    $('faultQuery').focus({ preventScroll: true });
  },
  faultTask(id, ctx) {
    const f = byId(id);
    if (!f || pending(ctx.v, f)) return;
    ctx.update(
      (v) =>
        v.todos.push({
          id: uid(),
          faultId: f.id,
          text: taskText(f),
          prio: priority[f.risk],
          done: false,
        }),
      'Añadido a pendientes'
    );
  },
  faultRecord(id, ctx) {
    const f = byId(id);
    if (f) ctx.openRecord('', { name: f.title });
  },
};
