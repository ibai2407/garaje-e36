import { compactLook } from './compact.js';
import { bindPaint } from './paint.js';
import { DEFAULTS, today, uid, setKm } from './maintenance.js';
import { fresh } from './storage.js';
import { button, esc, form, fmt, options, $, toast } from './ui.js';

export const bodies = {
  sedan: 'Berlina',
  coupe: 'Coupé',
  compact: 'Compact',
  touring: 'Touring',
  cabrio: 'Cabrio',
};
const rims = { classic: 'Clásica', sport: 'Deportiva', mesh: 'Multirradio', radial: 'Radial plata' };
const field = (label, name, value, attrs = '') =>
  `<label>${label}<input name="${name}" id="${name}" value="${esc(value)}" ${attrs}></label>`;
const num = (value) => (value === '' ? null : Number(value));
const kmField = (label, value, name = 'km', attrs = 'required', min = 0) =>
  field(
    label,
    name,
    value,
    'type="number" min="' + min + '" max="999999999" inputmode="numeric" ' + attrs
  );
const dateField = (label, value, required = 'required') =>
  field(label, 'date', value, 'type="date" min="1000-01-01" max="' + today() + '" ' + required);
const notes = (value) =>
  `<label>Notas<textarea name="note" maxlength="20000" rows="2">${esc(value)}</textarea></label>`;
const checkOdo = (car, km) =>
  km >= car.km ||
  confirm(`El contador bajará de ${fmt(car.km)} a ${fmt(km)} km. ¿Confirmas la corrección?`);

export function odometer(ctx) {
  form(
    'Actualizar kilometraje',
    kmField('Kilómetros actuales', ctx.v.car.km || '') +
      '<p class="note">Las lecturas de distintos días permiten calcular cuándo te tocará la próxima revisión.</p>',
    (d) => {
      if (checkOdo(ctx.v.car, +d.km)) ctx.update((v) => setKm(v, +d.km), 'Kilometraje actualizado');
    },
    '',
    'Actualizar'
  );
}
export function carEditor(ctx, add = false) {
  const v = add ? fresh() : ctx.v,
    c = v.car;
  const colors = [
    compactLook.color,
    '#18543e',
    '#10151f',
    '#163665',
    '#7c9baa',
    '#971e27',
    '#c2c7ca',
    '#eeeae2',
    '#503554',
  ];
  form(
    add ? 'Añadir coche' : 'Personalizar coche',
    `
    ${field('Nombre', 'name', c.name, 'required maxlength="255"')}
    <div class="two">${field('Motor', 'engine', c.engine, 'maxlength="255"')}
    ${kmField('Kilómetros', c.km)}</div>
    <div class="acts">
      <button type="button" class="btn sec sm" id="compactLook">Aplicar estilo de mi Compact</button>
    </div>
    <div class="two"><label>Carrocería<select name="body">${options(bodies, c.body)}</select></label>
    <label>Llantas<select name="rims">${options(rims, c.rims)}</select></label></div>
    <label for="color">Pintura · <output></output></label><div class="swatches">
    ${colors.map((col) => `<button type="button" style="background:${col}" aria-label="Color ${col}" data-color="${col}"></button>`).join('')}
    <input id="color" name="color" aria-label="Color personalizado" type="color" value="${c.color}"></div>
    <details class="paint">
      <summary>Tomar el color de una foto</summary>
      <p class="note">Elige una foto y toca una zona de pintura sin reflejos. El tono es aproximado. Solo guardamos el color en este dispositivo.</p>
      <label>Foto de referencia<input type="file" id="paintFile" accept="image/*"></label>
      <canvas hidden aria-label="Muestra de pintura"></canvas>
    </details>
    <label class="row"><input type="checkbox" name="lowered" ${c.lowered ? 'checked' : ''}> Suspensión rebajada</label>
    <p class="note">Modelo orientativo del E36. El plan inicial corresponde al 316i M43B16. Ajusta cada intervalo al manual de tu coche.</p>`,
    (d) => {
      if (!d.name.trim()) return toast('Indica el nombre del coche');
      if (!checkOdo(c, +d.km)) return;
      const apply = (vehicle) => {
        if (+d.km !== vehicle.car.km) setKm(vehicle, +d.km);
        Object.assign(vehicle.car, {
          name: d.name.trim(),
          engine: d.engine.trim(),
          body: d.body,
          rims: d.rims,
          color: d.color,
          lowered: !!d.lowered,
        });
      };
      if (!add) return ctx.update(apply, 'Coche actualizado');
      apply(v);
      if (ctx.replaceGarage({ ...ctx.garage, activeId: v.id, vehicles: [...ctx.garage.vehicles, v] }))
        ctx.go('home');
    }
  );
  bindPaint($('editor'), toast);
  $('compactLook').onclick = () => {
    const fields = $('editor').elements;
    fields.body.value = compactLook.body;
    fields.rims.value = compactLook.rims;
    fields.lowered.checked = compactLook.lowered;
    fields.color.value = compactLook.color;
    fields.color.dispatchEvent(new Event('input'));
  };
}

export function record(ctx, itemId = '', defaults = {}, recordId = '') {
  const { v } = ctx;
  const previous = v.history.find((r) => r.id === recordId);
  const old = previous || defaults;
  const members = Object.fromEntries(v.items.map((i) => [i.id, i.name]));
  form(
    previous ? 'Editar trabajo' : itemId ? 'Registrar mantenimiento' : 'Nuevo registro',
    `
    <label>Pieza del plan<select id="itemId" name="itemId"><option value="">Otro trabajo</option>${options(members, previous?.itemId || itemId)}</select></label>
    <div id="customName">${field('Descripción', 'name', old.name, 'maxlength="255"')}</div>
    <div class="two">${kmField('Kilómetros', old.km ?? (v.car.km || ''))}${dateField('Fecha', old.date || today())}</div>
    ${field('Coste en euros (opcional)', 'cost', old.cost, 'type="number" min="0" step=".01" inputmode="decimal"')}
    ${notes(old.note)}
    <p class="note">Puedes añadir la factura desde el historial después de guardar.</p>`,
    (d) => {
      const name = members[d.itemId] || d.name.trim();
      if (!name) return toast('Escribe una descripción');
      const entry = {
        id: previous?.id ?? uid(),
        name,
        itemId: d.itemId || null,
        date: d.date,
        km: +d.km,
        cost: num(d.cost),
        note: d.note.trim(),
      };
      ctx.update((car) => {
        if (previous) car.history[car.history.findIndex((r) => r.id === recordId)] = entry;
        else car.history.push(entry);
        if (entry.km > car.car.km) car.car.km = entry.km;
      }, 'Trabajo guardado en el historial');
    },
    previous ? button('delrec', 'trash-2', 'Eliminar', recordId, 'btn dng sm') : ''
  );
  const fieldVisibility = () => {
    $('customName').hidden = !!$('itemId').value;
  };
  $('itemId').onchange = fieldVisibility;
  fieldVisibility();
}

export function item(ctx, id = '', defaults = {}) {
  const it = ctx.v.items.find((i) => i.id === id) || defaults;
  form(
    id ? 'Editar pieza' : 'Nueva pieza',
    `
    ${field('Nombre', 'name', it.name, 'required maxlength="255"')}
    <div class="two">${kmField('Cada (km)', it.km, 'km', '', 1)}
    ${field('Cada (meses)', 'months', it.months, 'type="number" inputmode="numeric" min="1" max="1200"')}</div>
    <label>Vínculo con el modelo<select name="partId"><option value="">Sin vínculo</option>${options(Object.fromEntries(DEFAULTS.map((p) => [p.partId, p.name])), it.partId)}</select></label>
    ${field('Referencia OEM (opcional)', 'oem', it.oem, 'maxlength="255"')}
    <h3>Último cambio manual</h3>
    <p class="mut">Para trabajos sin factura registrada. Se utiliza el dato más reciente entre esta referencia y el historial.</p>
    <div class="two">${kmField('Kilómetros', it.baseKm, 'baseKm', '')}${dateField('Fecha', it.baseDate, '')}</div>
    ${notes(it.note)}`,
    (d) => {
      if (!d.name.trim() || (!num(d.km) && !num(d.months)))
        return toast('Indica el nombre y al menos un intervalo positivo');
      if (d.baseKm && +d.baseKm > ctx.v.car.km && ctx.v.car.km)
        return toast('Actualiza primero los km del coche');
      const obj = {
        id: id || uid(),
        name: d.name.trim(),
        partId: d.partId || null,
        km: num(d.km),
        months: num(d.months),
        baseKm: num(d.baseKm),
        baseDate: d.date || null,
        note: d.note.trim(),
        oem: d.oem.trim(),
      };
      ctx.update((v) => {
        if (id) v.items[v.items.findIndex((i) => i.id === id)] = obj;
        else v.items.push(obj);
        if (obj.baseKm > v.car.km) v.car.km = obj.baseKm;
      }, 'Pieza guardada');
    },
    id ? button('delitem', 'trash-2', 'Eliminar', id, 'btn dng sm') : ''
  );
}

export function todo(ctx, id) {
  const t = ctx.v.todos.find((t) => t.id === id);
  form(
    t ? 'Editar pendiente' : 'Nuevo pendiente',
    `
    <label>Descripción<textarea maxlength="20000" name="text" required>${esc(t?.text)}</textarea></label>
    <label>Prioridad<select name="prio">${options({ alta: 'Alta', media: 'Media', baja: 'Baja' }, t?.prio || 'media')}</select></label>`,
    (d) => {
      if (!d.text.trim()) return toast('Describe la tarea');
      ctx.update((v) => {
        const row = { text: d.text.trim(), prio: d.prio };
        if (t)
          Object.assign(
            v.todos.find((t) => t.id === id),
            row
          );
        else v.todos.push({ ...row, id: uid(), done: false });
      }, 'Pendiente guardado');
    },
    t ? button('deltodo', 'trash-2', 'Eliminar', id, 'btn dng sm') : ''
  );
}
