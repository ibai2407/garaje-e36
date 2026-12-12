import { engineFaults } from './faults-engine.js';
import { coolingFaults } from './faults-cooling.js';
import { chassisFaults } from './faults-chassis.js';
import { electricFaults } from './faults-electric.js';

export const faults = [...engineFaults, ...coolingFaults, ...chassisFaults, ...electricFaults];
export const groupNames = {
  motor: 'Motor',
  cooling: 'Refrigeración',
  chassis: 'Chasis y frenos',
  electric: 'Electricidad e interior',
};
export const levels = { easy: 'Fácil', medium: 'Intermedia', advanced: 'Avanzada', shop: 'Solo taller' };
export const risks = { stop: 'Detente', soon: 'Revisar pronto', watch: 'Vigilar' };

// Las piezas y los trabajos externos se cuentan una sola vez. Las horas son de taller.
// Redondear al final de cada extremo evita ocultar parte de la horquilla.
export function estimate(fault, rate) {
  const { parts, hours, external = [0, 0] } = fault;
  const materials = parts.map((value, i) => value + external[i]);
  const labour = [Math.floor(hours[0] * rate + 1e-8), Math.ceil(hours[1] * rate - 1e-8)];
  return {
    home: fault.level === 'shop' ? null : materials,
    workshop: materials.map((value, i) => value + labour[i]),
    labour,
  };
}

function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const index = faults.map((fault) => ({
  fault,
  description: normalize([fault.title, fault.symptom, fault.terms, groupNames[fault.group]].join(' ')),
}));
const filler = new Set([
  'el',
  'la',
  'los',
  'las',
  'un',
  'una',
  'mi',
  'me',
  'se',
  'de',
  'del',
  'en',
  'con',
  'al',
  'por',
  'que',
  'y',
  'a',
  'es',
  'coche',
  'e36',
  'cuando',
  'mucho',
  'hace',
  '316i',
  'bmw',
]);

export function filterFaults({ query = '', group = '', level = '', risk = '' } = {}) {
  const words = normalize(query)
    .split(' ')
    .filter((token) => token && !filler.has(token));
  return index
    .filter(
      ({ fault, description }) =>
        (!group || fault.group === group) &&
        (!risk || fault.risk === risk) &&
        (!level || (level === 'diy' ? fault.level !== 'shop' : fault.level === level)) &&
        words.every((word) =>
          word.length <= 2 ? description.split(' ').includes(word) : description.includes(word)
        )
    )
    .map((row) => row.fault);
}
