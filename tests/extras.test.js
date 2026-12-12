import test from 'node:test';
import assert from 'node:assert/strict';
import { fuelStats, buildCalendar } from '../js/extras.js';

const records = [
  { id: 'a', date: '2025-01-01', km: 1000, liters: 12, full: false },
  { id: 'b', date: '2025-01-01', km: 1400, liters: 39, full: true },
  { id: 'c', date: '2025-01-02', km: 1600, liters: 10, full: false },
  { id: 'd', date: '2025-01-02', km: 1900, liters: 30, full: true },
  { id: 'e', date: '2025-01-03', km: 2100, liters: 20, full: true },
  { id: 'f', date: '2025-01-04', km: 2140, liters: 3, full: false },
];

test('No muestra un consumo ficticio antes del segundo lleno', () => {
  for (const list of [[], records.slice(0, 3)]) {
    const { average, distance, rates } = fuelStats(list);
    assert.equal(average, null);
    assert.equal(distance, 0);
    assert.equal(rates.size, 0);
  }
});

test('El consumo agrega paradas parciales entre llenos y pondera los tramos por distancia', () => {
  const shuffled = [...records].reverse();
  const result = fuelStats(shuffled);
  assert.equal(result.distance, 700);
  assert.equal(result.average, (60 * 100) / 700);
  assert.deepEqual(
    [...result.rates],
    [
      ['d', 8],
      ['e', 10],
    ]
  );
  assert.equal(shuffled[0].id, 'f');
});

test('El calendario usa fechas civiles, recordatorios y plegado UTF-8 según RFC 5545', () => {
  const name = 'Revisión · 🚗'.repeat(12);
  const event = { id: 'abc-3', date: '2028-02-29', name, detail: 'taller; prueba, A\\B\nRevisión' };
  const calendar = buildCalendar('BMW', [event]);
  const lines = calendar.split('\r\n');
  assert.ok(lines.every((line) => Buffer.byteLength(line) <= 75));
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.equal(lines.at(-2), 'END:VCALENDAR');
  assert.equal(lines.at(-1), '');
  const logical = calendar.replaceAll('\r\n ', '').split('\r\n');
  assert.ok(logical.includes('UID:abc-3@garaje-e36.local'));
  assert.ok(logical.includes('DTSTART;VALUE=DATE:20280229'));
  assert.ok(logical.includes('SUMMARY:BMW · ' + name));
  assert.ok(logical.includes('DESCRIPTION:taller\\; prueba\\, A\\\\B\\nRevisión'));
  assert.ok(logical.includes('TRIGGER:-P7D'));
});
