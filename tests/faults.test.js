import test from 'node:test';
import assert from 'node:assert/strict';
import { faults, groupNames, levels, risks, estimate, filterFaults } from '../js/fault-guide.js';
import { DEFAULTS } from '../js/maintenance.js';
import { fresh, freshGarage, normalize } from '../js/storage.js';

const ids = (rows) => rows.map((row) => row.id).sort();

function checkRange(values, name) {
  assert.ok(Array.isArray(values), name);
  assert.equal(values.length, 2, name);
  assert.ok(
    values.every((n) => Number.isFinite(n) && n >= 0),
    name
  );
  assert.ok(values[0] <= values[1], name);
}

test('Cada avería tiene una ficha completa, un identificador único y filtros válidos', () => {
  assert.ok(faults.length > 0);
  assert.equal(new Set(ids(faults)).size, faults.length);
  for (const entry of faults) {
    assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const [key, values] of [
      ['group', groupNames],
      ['level', levels],
      ['risk', risks],
    ]) {
      assert.ok(Object.hasOwn(values, entry[key]), entry.id + ' · ' + key);
    }
    for (const key of ['title', 'symptom', 'terms', 'cause', 'warning', 'materials', 'tools']) {
      assert.ok(typeof entry[key] === 'string' && entry[key].trim(), entry.id + ' · ' + key);
    }
    for (const key of ['checks', 'steps']) {
      const rows = entry[key];
      assert.ok(Array.isArray(rows) && rows.length >= 2, entry.id + ' · ' + key);
      assert.ok(
        rows.every((row) => typeof row === 'string' && row.trim()),
        entry.id + ' · ' + key
      );
    }
    checkRange(entry.parts, entry.id + ' · materiales');
    checkRange(entry.hours, entry.id + ' · horas');
    if (entry.external !== undefined) checkRange(entry.external, entry.id + ' · externos');
  }
});

test('Los enlaces al plan usan identificadores de piezas existentes', () => {
  const partIds = new Set(DEFAULTS.map((p) => p.partId));
  assert.ok(faults.some((f) => f.partId));
  for (const f of faults) {
    assert.ok(f.partId === null || partIds.has(f.partId), f.id + ' · ' + f.partId);
  }
});

test('El coste en casa excluye la mano de obra y ambos totales incluyen trabajos externos', () => {
  const example = { level: 'medium', parts: [20, 50], hours: [1, 2] };
  const basic = estimate(example, 55);
  assert.deepEqual(basic.home, [20, 50]);
  assert.deepEqual(basic.labour, [55, 110]);
  assert.deepEqual(basic.workshop, [75, 160]);
  const extra = { ...example, external: [40, 80] };
  const aligned = estimate(extra, 55);
  assert.deepEqual(aligned.home, [60, 130]);
  assert.deepEqual(aligned.labour, [55, 110]);
  assert.deepEqual(aligned.workshop, [115, 240]);
  const shop = estimate({ ...extra, level: 'shop' }, 55);
  assert.equal(shop.home, null);
  assert.deepEqual(shop.workshop, aligned.workshop);
});

test('Las horas y tarifas decimales se redondean hacia fuera en el presupuesto total', () => {
  const job = { level: 'easy', parts: [15, 30], hours: [0.5, 1.25] };
  // 15 + 26,25 = 41,25 y 30 + 65,625 = 95,625.
  assert.deepEqual(estimate(job, 52.5).workshop, [41, 96]);
  assert.deepEqual(estimate(job, 52.5).home, [15, 30]);
  assert.deepEqual(estimate(job, 60).workshop, [45, 105]);
  // El error de coma flotante de 1,1 × 50 no debe sumar un euro de más.
  assert.deepEqual(estimate({ ...job, hours: [0.5, 1.1] }, 50).workshop, [40, 85]);
});

test('Ninguna intervención reservada al taller ofrece un precio para hacerla en casa', () => {
  for (const f of faults) {
    const costs = estimate(f, 55);
    checkRange(costs.workshop, f.id);
    checkRange(costs.labour, f.id);
    if (f.level === 'shop') assert.equal(costs.home, null, f.id);
    else checkRange(costs.home, f.id);
  }
});

test('La búsqueda tolera tildes, espacios, mayúsculas y orden distinto de las palabras', () => {
  const found = ids(filterFaults({ query: '  DIRECCION    rotula  ' }));
  assert.ok(found.includes('terminal-direccion'));
  assert.deepEqual(found, ids(filterFaults({ query: 'rótula dirección' })));
  assert.deepEqual(found, ids(filterFaults({ query: 'la rótula de dirección de mi BMW 316i' })));
  assert.ok(ids(filterFaults({ query: 'ventanilla torcida' })).includes('patines-elevalunas'));
  assert.ok(ids(filterFaults({ query: 'guibo' })).includes('flector-transmision'));
  assert.deepEqual(filterFaults({ query: 'guibo xyz987inexistente' }), []);
});

test('Los filtros de grupo, dificultad y urgencia se combinan sin perder fichas', () => {
  assert.deepEqual(ids(filterFaults({})), ids(faults));
  for (const key of ['group', 'level', 'risk']) {
    for (const value of new Set(faults.map((f) => f[key]))) {
      assert.deepEqual(ids(filterFaults({ [key]: value })), ids(faults.filter((f) => f[key] === value)));
    }
  }
  const diy = faults.filter((f) => f.level !== 'shop');
  assert.ok(diy.length > 0 && diy.length < faults.length);
  assert.deepEqual(ids(filterFaults({ level: 'diy' })), ids(diy));
  const options = { query: 'rotula direccion', group: 'chassis', level: 'shop', risk: 'stop' };
  assert.ok(ids(filterFaults(options)).includes('terminal-direccion'));
  assert.deepEqual(filterFaults({ ...options, level: 'diy' }), []);
});

test('La tarifa se conserva por vehículo y las copias anteriores reciben 55 €/h', () => {
  const garage = freshGarage();
  const first = garage.vehicles[0];
  assert.equal(first.labourRate, 55);
  delete first.labourRate;
  assert.equal(normalize(garage).vehicles[0].labourRate, 55);
  const old = { ver: 2, car: { name: 'BMW 316i', km: 185000 }, items: [], history: [], todos: [] };
  assert.equal(normalize(old).vehicles[0].labourRate, 55);
  first.labourRate = 48.25;
  garage.vehicles.push({ ...fresh('Otro coche'), labourRate: 70 });
  assert.deepEqual(
    normalize(JSON.parse(JSON.stringify(garage))).vehicles.map((v) => v.labourRate),
    [48.25, 70]
  );
});

test('La validación de la tarifa admite de 1 a 300 €/h y rechaza valores erróneos', () => {
  const garage = freshGarage();
  for (const value of [1, 55.75, 300]) {
    garage.vehicles[0].labourRate = value;
    assert.equal(normalize(garage).vehicles[0].labourRate, value);
  }
  for (const value of [-1, 0, 0.99, 300.01, Infinity, NaN, '55']) {
    garage.vehicles[0].labourRate = value;
    assert.throws(() => normalize(garage));
  }
});

test('Las expresiones habituales conducen a fallos relevantes y respetan la negación', () => {
  for (const [query, id] of [
    ['el coche pierde aceite', 'junta-balancines'],
    ['techo caído', 'techo-descolgado'],
    ['se calienta en un atasco', 'viscoso-ventilador'],
    ['la ventana no sube', 'patines-elevalunas'],
    ['no arranca en caliente', 'sensor-ciguenal'],
  ])
    assert.ok(ids(filterFaults({ query })).includes(id), query);
  assert.ok(!ids(filterFaults({ query: 'no arranca' })).includes('sensor-abs-rueda'));
});
