import { compactLook } from './compact.js';
import { DEFAULTS, addMonths, recalculate, uid, validDate } from './maintenance.js';

export const KEY = 'garaje-e36-v1';
const VERSION = 3;
export const DEFAULT_RATE = 55;
const CAR = {
  name: 'BMW 316i E36 (1997)',
  km: 0,
  engine: 'M43B16',
  ...compactLook,
};

function initialItem({ partId, name, km, months, note }) {
  return {
    id: uid(),
    partId,
    name,
    km,
    months,
    note,
    oem: '',
    baseKm: null,
    baseDate: null,
    lastKm: null,
    lastDate: null,
  };
}

export function fresh(name = CAR.name) {
  return {
    id: uid(),
    car: { ...CAR, name },
    items: DEFAULTS.map(initialItem),
    history: [],
    todos: [],
    readings: [],
    fuel: [],
    shopping: [],
    notified: '',
    labourRate: DEFAULT_RATE,
    guide: false,
  };
}

function single(vehicle) {
  return { ver: VERSION, activeId: vehicle.id, vehicles: [vehicle] };
}

export function freshGarage() {
  return single(fresh());
}

// Al leer JSON se reconstruye cada registro a partir de sus campos conocidos.
// Ningún dato importado se guarda hasta haber validado el garaje completo.
function check(valid, field) {
  if (!valid) throw new Error('Dato no válido en ' + field);
}

function object(value, field) {
  check(value && typeof value === 'object' && !Array.isArray(value), field);
  return value;
}

function text(value, field, limit = 20000, required = false) {
  check(typeof value === 'string' && value.length <= limit && (!required || value.trim()), field);
  return value;
}

function id(value, field) {
  check(typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(value), field);
  return value;
}

function choice(value, options, field) {
  check(options.includes(value), field);
  return value;
}

function bool(value, field) {
  return choice(value, [true, false], field);
}

function date(value, field) {
  check(validDate(value), field);
  return value;
}

function number(value, field, { min = 0, max = 999999999, decimal = false } = {}) {
  check(
    (decimal ? Number.isFinite(value) : Number.isSafeInteger(value)) && value >= min && value <= max,
    field
  );
  return value;
}

function collection(data, field, convert, key = 'id') {
  check(Array.isArray(data), field);
  const seen = new Set();
  return data.map((record, i) => {
    const path = field + ' ' + (i + 1);
    const row = convert(object(record, path), path);
    check(!seen.has(row[key]), path + ' (duplicado)');
    seen.add(row[key]);
    return row;
  });
}

function car(data) {
  const raw = object(data, 'vehículo');
  const {
    engine = CAR.engine,
    body = CAR.body,
    rims = CAR.rims,
    color = CAR.color,
    lowered = false,
  } = raw;
  check(typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color), 'color de carrocería');
  return {
    name: text(raw.name, 'nombre del coche', 255, true),
    km: number(raw.km, 'kilometraje'),
    engine: text(engine, 'motor', 255),
    body: choice(body, ['sedan', 'coupe', 'compact', 'touring', 'cabrio'], 'carrocería'),
    rims: choice(rims, ['classic', 'sport', 'mesh', 'radial'], 'llantas'),
    color,
    lowered: bool(lowered, 'suspensión'),
  };
}

function reading(r, field) {
  return { date: date(r.date, field + ' · fecha'), km: number(r.km, field + ' · km') };
}

function history(r, field) {
  return {
    id: id(r.id, field),
    ...reading(r, field),
    itemId: r.itemId == null ? null : id(r.itemId, field + ' · pieza'),
    name: text(r.name, field + ' · trabajo', 255, true),
    cost: r.cost == null ? null : number(r.cost, field + ' · coste', { decimal: true }),
    note: text(r.note ?? '', field + ' · notas'),
  };
}

function todo(r, field) {
  return {
    id: id(r.id, field),
    done: bool(r.done, field),
    text: text(r.text, field + ' · descripción', 20000, true),
    ...(r.faultId == null ? {} : { faultId: id(r.faultId, field + ' · avería') }),
    prio: choice(r.prio, ['alta', 'media', 'baja'], field + ' · prioridad'),
  };
}

function fuel(r, field) {
  return {
    id: id(r.id, field),
    ...reading(r, field),
    full: bool(r.full, field),
    liters: number(r.liters, field + ' · litros', { decimal: true, min: 0.001 }),
    cost: number(r.cost, field + ' · coste', { decimal: true }),
  };
}

function purchase(r, field) {
  return {
    id: id(r.id, field),
    done: bool(r.done, field),
    name: text(r.name, field + ' · nombre', 80, true),
    quantity: number(r.quantity, field + ' · cantidad', { min: 1, max: 999 }),
    cost: r.cost == null ? null : number(r.cost, field + ' · coste', { decimal: true }),
    oem: text(r.oem ?? '', field + ' · referencia', 60),
  };
}

const byName = new Map(DEFAULTS.map((d) => [d.name, d.partId]));
const partIds = DEFAULTS.map((d) => d.partId);

function plan(rows, records, version) {
  const old = version < VERSION;
  const byItem = new Map();
  for (const r of records) {
    if (!byItem.has(r.itemId)) byItem.set(r.itemId, []);
    byItem.get(r.itemId).push(r);
  }
  const items = collection(rows, 'pieza', (r, field) => {
    const itemId = id(r.id, field);
    const name = text(r.name, field + ' · nombre', 255, true);
    const km = r.km == null ? null : number(r.km, field + ' · intervalo en km', { min: 1 });
    const months = r.months == null ? null : number(r.months, field + ' · meses', { min: 1, max: 1200 });
    check(km || months, field + ' · falta el intervalo');
    const lastKm = r.lastKm == null ? null : number(r.lastKm, field + ' · último cambio');
    const lastDate = r.lastDate == null ? null : date(r.lastDate, field + ' · última fecha');
    let { partId = null, baseKm = null, baseDate = null } = r;
    if (old) {
      // v1/v2 copiaban los valores del último registro en la pieza. No
      // convertir esa copia en una referencia manual que sobreviva al borrado.
      const linked = byItem.get(itemId) ?? [];
      if (!linked.some((h) => h.km === lastKm && h.date === lastDate)) {
        baseKm = lastKm;
        baseDate = lastDate;
      }
      partId = byName.get(name) ?? byName.get(linked.find((h) => byName.has(h.name))?.name) ?? null;
    }
    if (partId != null) choice(partId, partIds, field + ' · vínculo 3D');
    if (baseKm != null) number(baseKm, field + ' · km de referencia');
    if (baseDate != null) date(baseDate, field + ' · fecha de referencia');
    return {
      id: itemId,
      partId,
      name,
      km,
      months,
      baseKm,
      baseDate,
      note: text(r.note ?? '', field + ' · notas'),
      oem: text(r.oem ?? '', field + ' · referencia', 255),
    };
  });

  // La versión 1 no incluía todos los elementos. No reponer elementos
  // eliminados expresamente en las versiones posteriores.
  if (version === 1) {
    const linked = new Set(items.map((i) => i.partId));
    for (const d of DEFAULTS) if (!linked.has(d.partId)) items.push(initialItem(d));
  }
  return items;
}

function vehicle(raw, version) {
  const old = version < VERSION;
  const records = collection(raw.history, 'historial', history);
  const items = plan(raw.items, records, version);
  const result = recalculate({
    id: old ? 'e36-legacy' : id(raw.id, 'identificador del coche'),
    car: car(raw.car),
    history: records,
    items,
    todos: collection(raw.todos, 'pendiente', todo),
    readings: collection(old ? [] : raw.readings, 'lectura', reading, 'date'),
    fuel: collection(old ? [] : raw.fuel, 'repostaje', fuel),
    shopping: collection(old ? [] : raw.shopping, 'compra', purchase),
    notified: raw.notified === '' || raw.notified == null ? '' : date(raw.notified, 'último aviso'),
    labourRate: number(
      raw.labourRate === undefined ? DEFAULT_RATE : raw.labourRate,
      'tarifa de taller',
      { min: 1, max: 300, decimal: true }
    ),
    guide: bool(raw.guide ?? false, 'guía'),
  });
  // Evitar guardar una fecha que impida calcular los vencimientos al iniciar.
  for (const i of items) if (i.lastDate && i.months) addMonths(i.lastDate, i.months);
  return result;
}

export function normalize(data) {
  object(data, 'garaje');
  const version = data.ver === undefined ? 1 : data.ver;
  if (version === 1 || version === 2) return single(vehicle(data, version));
  if (version !== VERSION) throw new Error('Versión de copia incompatible con este garaje');
  const vehicles = collection(data.vehicles, 'coche', (r) => vehicle(r, version));
  check(
    vehicles.some((v) => v.id === data.activeId),
    'vehículo seleccionado'
  );
  return { ver: VERSION, activeId: data.activeId, vehicles };
}

export function load(storage = globalThis.localStorage) {
  const raw = storage.getItem(KEY);
  // El álbum puede utilizarse antes de la primera escritura del garaje.
  if (raw === null) return single({ ...fresh(), id: 'e36-default' });
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('Los datos guardados no contienen JSON válido');
  }
  return normalize(data);
}

export function save(garage, storage = globalThis.localStorage) {
  const next = normalize(garage);
  // Un único setItem conserva la versión previa si se supera la cuota.
  try {
    storage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw new Error('No se pudo guardar. Comprueba el espacio y los permisos del navegador.');
  }
  return next;
}
