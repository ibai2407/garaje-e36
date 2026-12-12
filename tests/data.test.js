import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS,
  addMonths,
  validDate,
  dailyKm,
  setKm,
  status,
  sorted,
  uid,
} from '../js/maintenance.js';
import { KEY, fresh, freshGarage, load, save, normalize } from '../js/storage.js';

function record(item, km, date) {
  return { id: uid(), itemId: item.id, name: item.name, date, km, cost: 59.9, note: '' };
}

function memory(initial) {
  const values = new Map(initial === undefined ? [] : [[KEY, initial]]);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function legacy() {
  const v = fresh();
  return {
    ver: 2,
    car: { name: v.car.name, km: 150000 },
    history: [],
    todos: [],
    items: v.items.map(({ id, name, km, months, note, lastKm, lastDate }) => ({
      id,
      name,
      km,
      months,
      note,
      lastKm,
      lastDate,
    })),
  };
}

test('Meses naturales, bisiestos y cambios de año', () => {
  assert.equal(addMonths('2025-01-31', 1), '2025-02-28');
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(addMonths('2024-02-29', 12), '2025-02-28');
  assert.equal(addMonths('2025-12-30', 1), '2026-01-30');
  assert.equal(addMonths('2025-05-31', 1), '2025-06-30');
  assert.equal(validDate('2026-02-29'), false);
  assert.throws(() => addMonths('2026-02-29', 5));
});

test('El vencimiento usa el primer umbral y días civiles', () => {
  const v = fresh();
  const i = { ...v.items[0], months: 1, lastKm: 100000, lastDate: '2025-03-01' };
  v.car.km = 100000;
  assert.equal(status(i, v, '2025-03-01').lv, 'ok');
  assert.equal(status(i, v, '2025-03-02').lv, 'soon');
  assert.equal(status(i, v, '2025-03-31').remDays, 1);
  assert.equal(status(i, v, '2025-04-01').pct, 1);
  assert.equal(status(i, v, '2025-04-02').lv, 'over');
  v.car.km = 110001;
  assert.equal(status(i, v, '2025-03-01').lv, 'over');
  assert.equal(status(i, v, '2025-03-01').remKm, -1);
  assert.equal(status(v.items[0], v).lv, 'unk');
});

test('La migración v1 añade piezas nuevas y v2 respeta las eliminadas', () => {
  const backup = legacy();
  backup.items.pop();
  assert.equal(normalize(backup).vehicles[0].items.length, DEFAULTS.length - 1);
  delete backup.ver;
  const migrated = normalize(backup);
  assert.equal(migrated.vehicles[0].items.length, DEFAULTS.length);
  assert.equal(new Set(migrated.vehicles[0].items.map((i) => i.partId)).size, 27);
  assert.deepEqual(normalize(migrated), migrated);
});

test('Vinculación 3D tras renombrar y migrar un registro', () => {
  const backup = legacy();
  const item = backup.items[0];
  const h = record(item, 150000, '2026-10-01');
  backup.history.push(h);
  Object.assign(item, { lastKm: h.km, lastDate: h.date, name: 'Mi aceite' });
  const g = normalize(backup);
  const v = g.vehicles[0];
  assert.equal(v.items[0].partId, 'oil');
  v.items[0].name = 'Otro nombre';
  v.history = [];
  const updated = normalize(g).vehicles[0].items[0];
  assert.equal(updated.partId, 'oil');
  assert.equal(updated.lastKm, null);
  assert.equal(updated.lastDate, null);
});

test('Una factura antigua introducida después no adelanta el vencimiento', () => {
  const backup = legacy();
  const item = backup.items[0];
  backup.history.push(record(item, 150000, '2026-10-01'), record(item, 140000, '2025-10-01'));
  Object.assign(item, { lastKm: 140000, lastDate: '2025-10-01' });
  const v = normalize(backup).vehicles[0];
  assert.equal(v.items[0].lastKm, 150000);
  const s = status(v.items[0], v, '2026-12-12');
  assert.equal(s.lv, 'ok');
  assert.equal(s.dueKm, 160000);
  assert.equal(s.dueDate, '2027-10-01');
});

test('Al editar y borrar se recalcula por fecha, km y por último referencia manual', () => {
  let g = freshGarage();
  const v = g.vehicles[0];
  const oil = v.items[0];
  Object.assign(oil, { baseKm: 130000, baseDate: '2024-10-01' });
  v.history = [record(oil, 150000, '2026-10-01'), record(oil, 150100, '2026-10-01')];
  g = normalize(g);
  assert.equal(g.vehicles[0].items[0].lastKm, 150100);
  g.vehicles[0].history[1].itemId = v.items[1].id;
  g = normalize(g);
  assert.equal(g.vehicles[0].items[0].lastKm, 150000);
  assert.equal(g.vehicles[0].items[1].lastKm, 150100);
  g.vehicles[0].history.shift();
  g = normalize(g);
  assert.equal(g.vehicles[0].items[0].lastKm, 130000);
  assert.equal(g.vehicles[0].items[0].lastDate, '2024-10-01');
});

test('Las referencias manuales se mantienen aunque falten kilómetros o fecha', () => {
  const backup = legacy();
  backup.items[0].lastKm = 147000;
  backup.items[1].lastDate = '2026-01-01';
  const g = normalize(backup);
  const v = g.vehicles[0];
  v.history = [record(v.items[0], 102000, '2020-01-01'), record(v.items[1], 120000, '2021-01-01')];
  const checked = normalize(g).vehicles[0];
  assert.equal(checked.items[0].lastKm, 147000);
  assert.equal(checked.items[0].lastDate, null);
  assert.equal(checked.items[1].lastDate, '2026-01-01');
  assert.equal(checked.items[1].lastKm, null);
});

test('Estimación con dos días distintos, sin contar dos veces el mismo día', () => {
  const v = fresh();
  setKm(v, 157900, '2026-07-01');
  setKm(v, 157950, '2026-07-01');
  assert.equal(dailyKm(v, '2026-07-01'), null);
  setKm(v, 158400, '2026-07-10');
  assert.equal(dailyKm(v, '2026-07-10'), 50);
  Object.assign(v.items[0], { lastKm: 150000, lastDate: '2025-07-31' });
  const s = status(v.items[0], v, '2026-07-10');
  assert.equal(s.estimateDate, '2026-08-11');
  assert.equal(s.nextDate, '2026-07-31');
  assert.equal(status(v.items[0], v, '2026-07-30').estimateDate, s.estimateDate);
  assert.equal(sorted(v, '2026-07-10')[0].s.lv, 'soon');
  setKm(v, 5700, '2026-07-20');
  assert.equal(dailyKm(v, '2026-07-20'), null);
  assert.throws(() => setKm(v, -1));
});

test('Persistencia completa de varios vehículos con repostajes, tareas y compras', () => {
  const store = memory();
  const g = freshGarage();
  const v = fresh('Coupé');
  v.shopping.push({ id: uid(), name: 'Filtro', quantity: 1, oem: 'A1', cost: null, done: true });
  v.fuel.push({ id: uid(), km: 150000, date: '2026-01-01', cost: 70, liters: 42, full: true });
  v.todos.push({ id: uid(), text: 'ITV', prio: 'media', done: false });
  setKm(v, 150000, '2026-01-01');
  g.vehicles.push(v);
  g.activeId = v.id;
  assert.deepEqual(save(g, store), g);
  assert.deepEqual(load(store), g);
  assert.equal(load(memory()).activeId, load(memory()).activeId);
});

test('Una copia incompleta, una versión desconocida o un registro inválido no pisan la anterior', () => {
  const store = memory(JSON.stringify(legacy()));
  const before = store.getItem(KEY);
  assert.throws(() => save({ car: { name: 'Coche', km: 100 }, items: [] }, store));
  for (const corrupt of [
    (g) => {
      g.ver = 4;
    },
    (g) => {
      g.activeId = 'otro';
    },
    (g, v) => {
      v.items.push(v.items[0]);
    },
    (g, v) => {
      v.items[0].id = '"';
    },
    (g, v) => {
      v.items[0].months = 0.1;
    },
    (g, v) => {
      v.items[0].baseDate = '2025-02-29';
    },
    (g, v) => {
      v.items[0].partId = 'falta';
    },
    (g, v) => {
      v.car.km = -1;
    },
    (g, v) => {
      v.car.color = 'fff';
    },
    (g, v) => {
      v.todos = [{ id: uid(), text: 'Tarea', prio: 'urgente', done: false }];
    },
    (g, v) => {
      v.history.push(record(v.items[0], Infinity, '2025-05-01'));
    },
    (g, v) => {
      v.fuel = {};
    },
    (g, v) => {
      v.shopping = null;
    },
  ]) {
    const g = freshGarage();
    corrupt(g, g.vehicles[0]);
    assert.throws(() => save(g, store));
  }
  assert.equal(store.getItem(KEY), before);
  const broken = memory('{');
  assert.throws(() => load(broken));
  assert.equal(broken.getItem(KEY), '{');
});

test('Un error de cuota se comunica sin tocar los datos originales', () => {
  const store = memory();
  const g = save(freshGarage(), store);
  const snapshot = structuredClone(g);
  store.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  const draft = structuredClone(g);
  setKm(draft.vehicles[0], 150000, '2026-01-01');
  assert.throws(() => save(draft, store), /No se pudo guardar/);
  assert.deepEqual(g, snapshot);
  assert.deepEqual(load(store), snapshot);
});

test('El orden de inserción no altera una referencia sin fecha tras corregir km', () => {
  const g = freshGarage();
  const v = g.vehicles[0],
    item = v.items[0];
  item.baseKm = 90000;
  v.history = [record(item, 100000, '2025-01-01'), record(item, 80000, '2026-01-01')];
  assert.equal(normalize(g).vehicles[0].items[0].lastKm, 90000);
  v.history.reverse();
  assert.equal(normalize(g).vehicles[0].items[0].lastKm, 90000);
});

test('El Compact de la foto se aplica a un garaje nuevo y a copias sin aspecto', () => {
  const { car } = fresh();
  assert.equal(car.body, 'compact');
  assert.equal(car.rims, 'radial');
  assert.equal(car.color, '#005057');
  const recovered = normalize(legacy()).vehicles[0];
  assert.deepEqual(recovered.car, { ...car, km: 150000 });
});

test('Se respeta la personalización de los coches ya guardados', () => {
  const garage = freshGarage();
  Object.assign(garage.vehicles[0].car, { body: 'sedan', color: '#18543e', rims: 'classic' });
  assert.deepEqual(normalize(garage), garage);
});
