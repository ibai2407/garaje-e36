import { icon } from './icons.js';
import { sorted, today, uid, setKm, dailyKm } from './maintenance.js';

const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const money = (n) => euro.format(n);
const fmt = (n, digits = 0) => n.toLocaleString('es-ES', { maximumFractionDigits: digits });
const monthName = (key) =>
  new Date(key + '-01T12:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
const monthKey = (year, month) => year + '-' + String(month).padStart(2, '0');
const byDate = (a, b) => a.date.localeCompare(b.date) || a.km - b.km;
const sum = (list, value) => list.reduce((total, entry) => total + value(entry), 0);
const amount = (list) => sum(list, (row) => Math.round((row.cost ?? 0) * 100)) / 100;

// Dos llenados delimitan cada tramo. Se incluye lo repostado en las paradas parciales.
export function fuelStats(records) {
  let start = null,
    liters = 0,
    distance = 0,
    consumed = 0;
  const rates = new Map();
  for (const entry of [...records].sort(byDate)) {
    if (start !== null) liters += entry.liters;
    if (!entry.full) continue;
    if (start !== null && entry.km > start) {
      distance += entry.km - start;
      consumed += liters;
      rates.set(entry.id, (liters * 100) / (entry.km - start));
    }
    start = entry.km;
    liters = 0;
  }
  return { rates, distance, average: distance ? (consumed * 100) / distance : null };
}

function escapeICS(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&');
}

// RFC 5545 limita cada línea física a 75 octetos, incluso con acentos y emojis.
function foldICS(line) {
  const utf8 = new TextEncoder();
  let folded = '',
    length = 0;
  for (const char of line) {
    const bytes = utf8.encode(char).length;
    if (length + bytes > 75) {
      folded += '\r\n ';
      length = 1;
    }
    length += bytes;
    folded += char;
  }
  return folded;
}

export function buildCalendar(carName, events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Garaje E36//Mantenimiento//ES',
    'CALSCALE:GREGORIAN',
  ];
  for (const { id, date, name, detail } of events) {
    const summary = escapeICS(carName + ' · ' + name);
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + escapeICS(id) + '@garaje-e36.local',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''),
      'SUMMARY:' + summary,
      'DESCRIPTION:' + escapeICS(detail),
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'TRIGGER:-P7D',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + summary,
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldICS).join('\r\n') + '\r\n';
}

const sections = { expenses: 'Gastos', fuel: 'Repostajes', calendar: 'Calendario', shopping: 'Compras' };
const sectionIcon = {
  expenses: 'chart-no-axes-column',
  fuel: 'fuel',
  calendar: 'calendar-days',
  shopping: 'shopping-cart',
};
let section = 'expenses';
let month = '',
  year = '',
  activeCar = null;
export function setSection(key) {
  if (Object.hasOwn(sections, key)) section = key;
}

export function extrasView(ctx) {
  if (activeCar !== ctx.v.id) {
    activeCar = ctx.v.id;
    month = today().slice(0, 7);
    year = month.slice(0, 4);
  }
  const render = { expenses, fuel, calendar, shopping }[section];
  return `<section class="x-app">
    <div class="x-nav" role="group" aria-label="Herramientas">
      ${Object.entries(sections)
        .map(
          ([key, title]) =>
            `<button data-act="xSelect" data-id="${key}" aria-pressed="${section === key}">${icon(sectionIcon[key], 17)}${title}</button>`
        )
        .join('')}
    </div>
    ${render(ctx)}
  </section>`;
}

function metric(title, value) {
  return `<div class="x-metric"><span class="mut">${title}</span><strong>${value}</strong></div>`;
}

function groupedExpenses({ history, fuel }) {
  const sums = new Map();
  for (const [type, records] of [
    ['service', history],
    ['fuel', fuel],
  ]) {
    for (const row of records) {
      const key = row.date.slice(0, 7);
      if (!sums.has(key)) sums.set(key, { service: 0, fuel: 0 });
      sums.get(key)[type] += Math.round((row.cost ?? 0) * 100);
    }
  }
  return sums;
}

function expenses({ v, fdate, esc }) {
  const months = groupedExpenses(v);
  const years = [...new Set([today().slice(0, 4), ...Array.from(months.keys(), (k) => k.slice(0, 4))])]
    .sort()
    .reverse();
  if (!years.includes(year)) year = years[0];
  const bars = Array.from({ length: 12 }, (_, index) => {
    const key = monthKey(year, index + 1);
    const { service, fuel } = months.get(key) ?? { service: 0, fuel: 0 };
    return { key, service: service / 100, fuel: fuel / 100, total: (service + fuel) / 100 };
  });
  const peak = Math.max(1, ...bars.map((b) => b.total));
  const serviceTotal = sum(bars, (b) => b.service);
  const fuelTotal = sum(bars, (b) => b.fuel);
  const records = [
    ...v.history.map((h) => ({ ...h, label: h.name })),
    ...v.fuel.map((f) => ({ ...f, label: 'Repostaje · ' + fmt(f.liters, 3) + ' L' })),
  ]
    .filter((r) => r.date.startsWith(year))
    .sort((a, b) => byDate(b, a));
  return `<div class="row sp"><h2>Gastos</h2>
      <select id="xYear" aria-label="Año del informe">${years.map((y) => `<option ${year === y ? 'selected' : ''}>${y}</option>`).join('')}</select>
    </div>
    <div class="card x-summary">
      <span class="mut">Total en ${year}</span>
      <strong class="x-total">${money(serviceTotal + fuelTotal)}</strong>
      <div class="x-split">
        ${metric('<i class="x-service"></i>Taller y otros', money(serviceTotal))}
        ${metric('<i class="x-fuel"></i>Combustible', money(fuelTotal))}
      </div>
      <div class="x-chart" role="group" aria-label="Desglose mensual en euros">
        ${bars
          .map(
            (b) => `<button data-act="xBreakdown" data-id="${b.key}"
              title="${monthName(b.key)} · ${money(b.total)}" aria-label="${monthName(b.key)} · ${money(b.total)}">
            <span class="x-track"><span class="x-fuel" style="height:${(b.fuel / peak) * 100}%"></span><span class="x-service" style="height:${(b.service / peak) * 100}%"></span></span>
            <span>${monthName(b.key).slice(0, 1)}</span>
          </button>`
          )
          .join('')}
      </div>
      <p class="note">${records.length ? 'Toca un mes para ver los movimientos.' : 'Añade un trabajo al historial o registra tu primer repostaje para ver los gastos.'}</p>
    </div>
    <div class="acts">
      <button class="btn sm" data-act="xFuel">${icon('plus', 16)} Repostaje</button>
      <button class="btn sm sec" data-act="xPrint">${icon('printer', 16)} Imprimir / PDF</button>
    </div>
    <p class="note">El informe incluye todo el historial. Elige «Guardar como PDF» al imprimir.</p>
    ${
      records.length
        ? `<h3>Últimos movimientos de ${year}</h3>
      <div class="card">${records
        .slice(0, 5)
        .map(
          (r) => `<div class="x-line">
        <div>${esc(r.label)}<div class="mut">${fdate(r.date)} · ${fmt(r.km)} km</div></div>
        <b>${r.cost == null ? '—' : money(r.cost)}</b></div>`
        )
        .join('')}</div>`
        : ''
    }`;
}

function breakdown(key, { v, esc, sheet, fdate }) {
  const service = v.history.filter((h) => h.date.startsWith(key));
  const fuel = v.fuel.filter((f) => f.date.startsWith(key));
  const rows = [...service, ...fuel].sort(byDate);
  sheet(`<h2 class="x-cap">${monthName(key)}</h2>
    <div class="x-split">
      ${metric('Taller y otros', money(amount(service)))}
      ${metric('Combustible', money(amount(fuel)))}
    </div>
    ${
      rows.length
        ? rows
            .map(
              (r) => `<div class="x-line">
      <div>${esc(r.name ?? 'Repostaje')}<div class="mut">${fdate(r.date)} · ${fmt(r.km)} km</div></div>
      <b>${r.cost == null ? '—' : money(r.cost)}</b></div>`
            )
            .join('')
        : '<p class="empty">Ningún movimiento este mes.</p>'
    }
    <div class="acts"><button data-act="close" class="btn sec">Cerrar</button></div>`);
}

export function mountExtras(ctx) {
  document.getElementById('xYear')?.addEventListener('change', (event) => {
    year = event.target.value;
    ctx.go('extras');
    document.getElementById('xYear')?.focus();
  });
}

function fuel({ v, esc, fdate }) {
  const { distance, rates, average } = fuelStats(v.fuel);
  const rows = [...v.fuel].sort((a, b) => byDate(b, a));
  return `<div class="row sp"><h2>Repostajes</h2><button class="btn sm" data-act="xFuel">${icon('plus', 16)} Repostaje</button></div>
    <div class="card x-summary">
      <span class="mut">Consumo medio · ${fmt(distance)} km medidos</span>
      <strong class="x-total">${average == null ? '—' : fmt(average, 2)} <small>L/100 km</small></strong>
      <div class="x-split">
        ${metric(
          'Litros totales',
          fmt(
            sum(rows, (r) => r.liters),
            2
          ) + ' L'
        )}
        ${metric('Gasto total', money(amount(rows)))}
      </div>
      <p class="note">El consumo se mide entre dos llenados completos. Incluye los repostajes parciales intermedios.</p>
    </div>
    ${
      rows.length
        ? rows
            .map(
              (r) => `<div class="card">
        <div class="x-line"><div><b>${fmt(r.liters, 3)} L</b> · ${r.full ? 'Lleno' : 'Parcial'}
          <div class="mut">${fdate(r.date)} · ${fmt(r.km)} km</div></div>
          <div class="x-right"><b>${money(r.cost)}</b><div class="mut">${fmt(r.cost / r.liters, 3)} €/L</div></div></div>
        ${rates.has(r.id) ? `<p class="note">Desde el lleno anterior · ${fmt(rates.get(r.id), 2)} L/100 km</p>` : ''}
        <div class="acts"><button class="btn sm sec" data-act="xFuel" data-id="${esc(r.id)}">Editar</button>
          <button class="btn sm dng" data-act="xDeleteFuel" data-id="${esc(r.id)}">Eliminar</button></div>
      </div>`
            )
            .join('')
        : '<p class="empty">Registra la fecha, los litros y el importe del primer repostaje.</p>'
    }`;
}

// En los formularios se valida con HTML antes de entregar un borrador a update.
function editForm(ctx, title, fields, submit) {
  ctx.sheet(`<h2>${title}</h2><form id="xForm">
    ${fields}
    <div class="acts"><button class="btn" type="submit">Guardar</button>
    <button class="btn sec" type="button" data-act="close">Cancelar</button></div></form>`);
  const form = document.getElementById('xForm');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit(Object.fromEntries(new FormData(form)));
  });
}

function upsert(list, row) {
  const index = list.findIndex((entry) => entry.id === row.id);
  if (index < 0) list.push(row);
  else list[index] = row;
}

function editFuel(id, ctx) {
  const old = ctx.v.fuel.find((f) => f.id === id);
  editForm(
    ctx,
    old ? 'Editar repostaje' : 'Nuevo repostaje',
    `
    <div class="two x-fields">
      <label>Fecha<input type="date" name="date" value="${old?.date ?? today()}" max="${today()}" required></label>
      <label>Kilómetros<input type="number" inputmode="numeric" name="km" min="0" max="9999999" value="${old?.km ?? (ctx.v.car.km || '')}" required></label>
    </div>
    <div class="two x-fields">
      <label>Litros<input type="number" inputmode="decimal" name="liters" min="0.001" max="999" step="0.001" value="${old?.liters ?? ''}" required></label>
      <label>Importe total (€)<input type="number" inputmode="decimal" name="cost" min="0" max="999999" step="0.01" value="${old?.cost ?? ''}" required></label>
    </div>
    <label class="x-check"><input name="full" type="checkbox" ${(old?.full ?? true) ? 'checked' : ''}>Llené el depósito</label>
    <p class="note">Una lectura superior actualizará el cuentakilómetros del coche.</p>`,
    (data) => {
      const row = {
        id: old?.id ?? uid(),
        date: data.date,
        km: Number(data.km),
        liters: Number(data.liters),
        cost: Number(data.cost),
        full: !!data.full,
      };
      const conflict = ctx.v.fuel.some(
        (f) =>
          f.id !== row.id &&
          (f.km === row.km ||
            (f.date < row.date && f.km > row.km) ||
            (f.date > row.date && f.km < row.km))
      );
      if (conflict) return ctx.toast('Comprueba la fecha y los km respecto a los otros repostajes');
      ctx.update((v) => {
        upsert(v.fuel, row);
        if (row.km > v.car.km) setKm(v, row.km, row.date);
      }, 'Repostaje guardado');
    }
  );
}

function scheduled(v) {
  return sorted(v)
    .filter(({ s }) => s.nextDate)
    .map(({ i, s }) => {
      const forecast = s.nextDate === s.estimateDate && s.nextDate !== s.dueDate;
      const context = forecast ? 'Estimación por kilometraje' : 'Plazo por fecha';
      return {
        id: v.id + '-' + i.id,
        itemId: i.id,
        name: i.name,
        date: s.nextDate,
        detail: context + ' · ' + s.det,
        status: s.lv,
        forecast,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

function calendar({ v, esc, fdate }) {
  const events = scheduled(v);
  const inMonth = events.filter((e) => e.date.startsWith(month));
  const now = today();
  const next = events.find((e) => e.date >= now);
  const [y, m] = month.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const rate = dailyKm(v);
  const upcoming = events.filter((e) => e.date >= now).length;
  return `<div class="row sp"><h2>Calendario</h2>
      <button class="btn sm sec" data-act="xIcs" ${upcoming ? '' : 'disabled'}>${icon('download', 16)} Exportar .ics</button></div>
    <div class="card">
      <div class="x-cal-nav">
        <button data-act="xMonth" data-id="-1" aria-label="Mes anterior" ${y <= 1000 && m === 1 ? 'disabled' : ''}>‹</button>
        <b class="x-cap">${monthName(month)}</b>
        <button data-act="xMonth" data-id="1" aria-label="Mes siguiente" ${y >= 9999 && m === 12 ? 'disabled' : ''}>›</button>
      </div>
      <div class="x-grid" aria-hidden="true">
        ${[...'LMXJVSD'].map((d) => `<small>${d}</small>`).join('')}
        ${Array.from({ length: days }, (_, i) => {
          const key = month + '-' + String(i + 1).padStart(2, '0');
          const hits = inMonth.filter((e) => e.date === key);
          return `<span class="${key === now ? 'x-now' : ''} ${hits.length ? 'x-mark' : ''} ${key < now ? 'x-past' : ''}"
            ${i ? '' : `style="grid-column:${first + 1}"`}>${i + 1}</span>`;
        }).join('')}
      </div>
      <div class="acts">
        <button class="btn sm sec" data-act="xMonth" data-id="${now.slice(0, 7)}">Hoy</button>
        ${next && !next.date.startsWith(month) ? `<button class="btn sm sec" data-act="xMonth" data-id="${next.date.slice(0, 7)}">Próximo · ${fdate(next.date)}</button>` : ''}
      </div>
    </div>
    <p class="note">${
      rate
        ? `Ritmo medio de ${fmt(rate, 1)} km/día. Los plazos por kilometraje son estimaciones.`
        : 'Para estimar plazos por kilometraje, registra lecturas en días distintos.'
    }
      ${upcoming ? `El archivo incluye ${upcoming} ${upcoming === 1 ? 'aviso' : 'avisos'} con recordatorio 7 días antes. Las fechas exportadas son fijas.` : ''}</p>
    <h3>Vencimientos del mes</h3>
    ${
      inMonth.length
        ? inMonth
            .map(
              (
                r
              ) => `<button class="card x-event ${r.status}" data-act="xItem" data-id="${esc(r.itemId)}">
      <span class="x-date">${Number(r.date.slice(8))}</span>
      <span><b>${esc(r.name)}</b><span class="mut">${esc(r.detail)}</span></span><span aria-hidden="true">›</span></button>`
            )
            .join('')
        : `<div class="empty">${events.length ? 'Este mes no hay vencimientos.' : 'Anota el último mantenimiento en el plan para calcular los plazos.'}</div>`
    }
    ${
      events.some((e) => !e.date.startsWith(month))
        ? `<h3>Otros meses</h3>
      <div class="card">${[...new Set(events.map((e) => e.date.slice(0, 7)))]
        .filter((key) => key !== month)
        .map(
          (key) =>
            `<button class="x-line x-month" data-act="xMonth" data-id="${key}"><span class="x-cap">${monthName(key)}</span>
        <span class="mut">${events.filter((e) => e.date.startsWith(key)).length} ›</span></button>`
        )
        .join('')}</div>`
        : ''
    }`;
}

function downloadCalendar(_, ctx) {
  const now = today();
  const upcoming = scheduled(ctx.v).filter((e) => e.date >= now);
  if (!upcoming.length) return ctx.toast('No hay fechas próximas para exportar');
  const link = document.createElement('a');
  const ics = buildCalendar(ctx.v.car.name, upcoming);
  link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  link.download = 'mantenimiento-' + now + '.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function shopping({ v, esc }) {
  const rows = [...v.shopping].sort((a, b) => Number(a.done) - Number(b.done));
  const pending = rows.filter((r) => !r.done);
  const subtotal = sum(pending, (r) => r.quantity * Math.round((r.cost ?? 0) * 100)) / 100;
  const unknown = pending.filter((r) => r.cost == null).length;
  return `<div class="row sp"><h2>Recambios</h2><button class="btn sm" data-act="xPart">${icon('plus', 16)} Añadir</button></div>
    <div class="card x-summary">
      <span class="mut">Por comprar · ${sum(pending, (r) => r.quantity)} uds.</span>
      <strong class="x-total">${money(subtotal)}</strong>
      <p class="note">${unknown ? `Hay ${unknown} referencias sin precio. ` : ''}Esta lista es un presupuesto. Registra el coste real en el historial para sumarlo a los gastos.</p>
    </div>
    ${
      rows.length
        ? rows
            .map(
              (r) => `<div class="card">
      <div class="x-line">
        <div><b class="${r.done ? 'x-bought' : ''}">${esc(r.name)}</b><div class="mut">${r.oem ? 'OEM · ' + esc(r.oem) : 'Sin referencia OEM'}</div></div>
        <div class="x-right"><b>${r.cost == null ? '—' : money(r.cost * r.quantity)}</b>
          <div class="mut">${r.quantity} uds.${r.cost == null ? '' : ' × ' + money(r.cost)}</div></div>
      </div>
      <div class="acts">
        <button class="btn sm ${r.done ? 'sec' : ''}" data-act="xBought" data-id="${esc(r.id)}">${r.done ? '✓ Comprado · Deshacer' : 'Marcar comprado'}</button>
        <button class="btn sm sec" data-act="xPart" data-id="${esc(r.id)}">Editar</button>
        <button class="btn sm dng" data-act="xDeletePart" data-id="${esc(r.id)}">Eliminar</button>
      </div></div>`
            )
            .join('')
        : '<p class="empty">Guarda recambios, referencias OEM y precios para tu próxima compra.</p>'
    }`;
}

function editPart(id, ctx) {
  const old = ctx.v.shopping.find((r) => r.id === id);
  const plan = ctx.v.items.find((i) => i.id === id);
  editForm(
    ctx,
    old ? 'Editar recambio' : 'Añadir recambio',
    `
    <label>Recambio<input name="name" list="xNames" maxlength="80" required value="${ctx.esc(old?.name ?? plan?.name?.slice(0, 80) ?? '')}"></label>
    <datalist id="xNames">${ctx.v.items.map((i) => `<option value="${ctx.esc(i.name)}"></option>`).join('')}</datalist>
    <label>Referencia OEM (opcional)<input name="oem" maxlength="60" value="${ctx.esc(old?.oem ?? plan?.oem?.slice(0, 60) ?? '')}"></label>
    <div class="two x-fields">
      <label>Unidades<input name="quantity" type="number" inputmode="numeric" min="1" max="999" value="${old?.quantity ?? 1}" required></label>
      <label>Precio por ud. (€)<input name="cost" type="number" inputmode="decimal" step="0.01" min="0" max="9999999" value="${old?.cost ?? ''}"></label>
    </div>
    <p class="note">Comprueba la referencia según el bastidor de tu coche antes de comprar.</p>`,
    (data) => {
      if (!data.name.trim()) return ctx.toast('Indica el recambio');
      const row = {
        id: old?.id ?? uid(),
        name: data.name.trim(),
        oem: data.oem.trim(),
        quantity: Number(data.quantity),
        cost: data.cost === '' ? null : Number(data.cost),
        done: old?.done ?? false,
      };
      ctx.update((v) => upsert(v.shopping, row), 'Recambio guardado');
    }
  );
  if (!old) {
    const fields = document.getElementById('xForm').elements;
    fields.namedItem('name').addEventListener('change', (event) => {
      const item = ctx.v.items.find((i) => i.name === event.target.value);
      if (item?.oem && !fields.oem.value) fields.oem.value = item.oem.slice(0, 60);
    });
  }
}

function printReport(_, { v, esc, fdate, toast }) {
  if (typeof window.print !== 'function') return toast('Tu navegador no admite impresión');
  document.getElementById('xReport')?.remove();
  const report = document.createElement('article');
  report.id = 'xReport';
  const table = (headings, rows) =>
    rows.length
      ? `
    <table><thead><tr>${headings.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((cells) => `<tr>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      : '<p>Sin registros.</p>';
  const all = sorted(v);
  report.innerHTML = `
    <header>GARAJE E36 · INFORME DE MANTENIMIENTO</header>
    <h1>${esc(v.car.name)}</h1>
    <p>${fmt(v.car.km)} km · ${fdate(today())}</p>
    <h2>Historial · ${money(amount(v.history))}</h2>
    ${table(
      ['Fecha', 'Trabajo', 'Km', 'Notas', 'Coste'],
      [...v.history]
        .sort(byDate)
        .reverse()
        .map((r) => [
          fdate(r.date),
          r.name,
          fmt(r.km),
          r.note || '—',
          r.cost == null ? '—' : money(r.cost),
        ])
    )}
    <h2>Combustible · ${money(amount(v.fuel))}</h2>
    ${table(
      ['Fecha', 'Litros', 'Km', 'Depósito', 'Coste'],
      [...v.fuel]
        .sort(byDate)
        .reverse()
        .map((r) => [
          fdate(r.date),
          fmt(r.liters, 3),
          fmt(r.km),
          r.full ? 'Lleno' : 'Parcial',
          money(r.cost),
        ])
    )}
    <h2>Plan de mantenimiento</h2>
    ${table(
      ['Pieza', 'Estado', 'Plazo', 'Próxima fecha¹'],
      all.map(({ i, s }) => [i.name, s.txt, s.det, s.nextDate ? fdate(s.nextDate) : '—'])
    )}
    <p>¹ Los plazos por kilometraje son estimaciones al ritmo de uso actual.</p>`;
  document.body.append(report);
  window.addEventListener('afterprint', () => report.remove(), { once: true });
  window.print();
}

export const extraActions = {
  xPrint: printReport,
  xBreakdown: breakdown,
  xFuel: editFuel,
  xPart: editPart,
  xIcs: downloadCalendar,
  xItem(id, ctx) {
    ctx.openItem(id);
  },
  xSelect(key, ctx) {
    setSection(key);
    ctx.go('extras');
  },
  xMonth(key, ctx) {
    if (key === '1' || key === '-1') {
      const [y, m] = month.split('-').map(Number);
      const date = new Date(y, m - 1 + Number(key), 1);
      month = monthKey(date.getFullYear(), date.getMonth() + 1);
    } else if (/^\d{4}-(0[1-9]|1[012])$/.test(key)) month = key;
    ctx.go('extras');
  },
  xDeleteFuel(id, ctx) {
    if (confirm('¿Eliminar el repostaje? Se conservará la lectura del cuentakilómetros.')) {
      ctx.update((v) => {
        v.fuel = v.fuel.filter((r) => r.id !== id);
      }, 'Repostaje eliminado');
    }
  },
  xBought(id, ctx) {
    ctx.update((v) => {
      const row = v.shopping.find((r) => r.id === id);
      row.done = !row.done;
    }, 'Lista actualizada');
  },
  xDeletePart(id, ctx) {
    if (confirm('¿Eliminar este recambio de la lista?')) {
      ctx.update((v) => {
        v.shopping = v.shopping.filter((r) => r.id !== id);
      }, 'Recambio eliminado');
    }
  },
};
