// Plan orientativo del 316i M43B16. Solo partId vincula cada tarea al modelo 3D.
export const DEFAULTS = [
  {
    partId: 'oil',
    name: 'Aceite de motor y filtro',
    km: 10000,
    months: 12,
    e: '🛢️',
    note: 'Sintético 10W-40 o 5W-40. Revisa el nivel con frecuencia.',
    why: 'Lubrica y enfría el motor por dentro. Con aceite viejo se desgasta mucho más rápido.',
  },
  {
    partId: 'air',
    name: 'Filtro de aire',
    km: 30000,
    months: 24,
    e: '💨',
    note: '',
    why: 'Deja pasar aire limpio al motor. Si está sucio, gasta más y rinde menos.',
  },
  {
    partId: 'fuel',
    name: 'Filtro de combustible',
    km: 40000,
    months: 36,
    e: '⛽',
    note: '',
    why: 'Retiene la suciedad de la gasolina antes de llegar a los inyectores.',
  },
  {
    partId: 'plugs',
    name: 'Bujías',
    km: 40000,
    months: 48,
    e: '⚡',
    note: 'Revisa electrodos y usa la referencia correcta del M43.',
    why: 'Encienden la mezcla en cada cilindro. Desgastadas: tirones y más consumo.',
  },
  {
    partId: 'cabin',
    name: 'Filtro de habitáculo',
    km: 15000,
    months: 12,
    e: '🌬️',
    note: '',
    why: 'Limpia el aire que respiras dentro del coche (polen, polvo).',
  },
  {
    partId: 'belt',
    name: 'Correa de accesorios',
    km: 60000,
    months: 60,
    e: '➰',
    note: 'Cámbiala si ves grietas o chirría.',
    why: 'Mueve alternador, dirección y bomba de agua. Si se rompe, el coche se para.',
  },
  {
    partId: 'brakeFluid',
    name: 'Líquido de frenos',
    km: null,
    months: 24,
    e: '🛑',
    note: 'Cada 2 años aunque no hagas km.',
    why: 'Absorbe humedad con el tiempo y frena peor. Se cambia por fecha, no por km.',
  },
  {
    partId: 'coolant',
    name: 'Refrigerante',
    km: 60000,
    months: 36,
    e: '🌡️',
    note: '',
    why: 'Es el líquido del radiador: evita que el motor se sobrecaliente y protege de la corrosión.',
  },
  {
    partId: 'gearbox',
    name: 'Aceite de caja de cambios',
    km: 60000,
    months: 60,
    e: '⚙️',
    note: '',
    why: 'Lubrica los engranajes de la caja. Hace que las marchas entren suaves.',
  },
  {
    partId: 'pads',
    name: 'Pastillas de freno (revisión)',
    km: 30000,
    months: 12,
    e: '🔶',
    note: 'Mide el grosor delante y detrás.',
    why: 'Es lo que roza para frenar. Mide el grosor: si queda poco, cámbialas ya. Revisa las 4 ruedas.',
  },
  {
    partId: 'discs',
    name: 'Discos de freno (revisión)',
    km: 60000,
    months: 24,
    e: '💿',
    note: '',
    why: 'Disco sobre el que frenan las pastillas. Revisa que no estén rayados, azulados ni vibren al frenar.',
  },
  {
    partId: 'tires',
    name: 'Neumáticos: rotación y presión',
    km: 10000,
    months: 12,
    e: '🛞',
    note: '',
    why: 'Presión correcta = menos consumo y más agarre. Rotarlos alarga su vida.',
  },
  {
    partId: 'gasket',
    name: 'Junta de tapa de balancines',
    km: 50000,
    months: 24,
    e: '💧',
    note: 'Fuga de aceite habitual en el M43. Revisa si hay humedad.',
    why: 'Sella la tapa del motor. En el M43 es típico que pierda aceite: mira si hay humedad.',
  },
  {
    partId: 'pump',
    name: 'Bomba de agua y termostato',
    km: 100000,
    months: 60,
    e: '🔄',
    note: '',
    why: 'Hacen circular el refrigerante y regulan la temperatura del motor.',
  },
  {
    partId: 'chain',
    name: 'Cadena de distribución (inspección)',
    km: 100000,
    months: null,
    e: '⛓️',
    note: 'El M43 lleva cadena, no correa. Atento a ruidos en frío.',
    why: 'Tu motor lleva cadena, no correa. Si suena a cascabel en frío, revísala.',
  },
  {
    partId: 'battery',
    name: 'Batería',
    km: null,
    months: 60,
    e: '🔋',
    note: '',
    why: 'Dura unos 5 años. Si arranca perezoso en frío, está cansada. Ubicación orientativa: en algunos Compact va en el maletero.',
  },
  {
    partId: 'itv',
    name: 'ITV / revisión técnica',
    km: null,
    months: 12,
    e: '📋',
    note: '',
    why: 'Inspección obligatoria. Llévala al día para no arriesgar multa.',
  },
  {
    partId: 'arms',
    name: 'Trapecios (brazos inferiores) y silentblocks',
    km: 40000,
    months: 24,
    e: '🦴',
    note: 'Busca holguras y gomas agrietadas.',
    why: 'Son los brazos que unen la rueda al chasis. Si las gomas (silentblocks) se rajan, el coche va vago, golpea y gasta neumáticos.',
  },
  {
    partId: 'steering',
    name: 'Rótulas de dirección (terminales)',
    km: 40000,
    months: 24,
    e: '🎯',
    note: 'Con el coche levantado, mueve la rueda a mano: no debe haber juego.',
    why: 'Unen la cremallera de la dirección con la rueda. Con holgura: volante impreciso, golpeteo y neumáticos desgastados a trozos.',
  },
  {
    partId: 'joints',
    name: 'Rótulas de suspensión',
    km: 40000,
    months: 24,
    e: '⚪',
    note: '',
    why: 'Articulación que deja girar y subir/bajar la rueda. Con juego: ruidos en baches y dirección imprecisa. Desgaste habitual en los E36.',
  },
  {
    partId: 'shocks',
    name: 'Amortiguadores y muelles',
    km: 80000,
    months: 60,
    e: '🔩',
    note: 'Mira si hay aceite en el amortiguador.',
    why: 'Mantienen la rueda pegada al suelo. Si rebota, cabecea al frenar o hay aceite en el amortiguador, toca cambiarlos.',
  },
  {
    partId: 'links',
    name: 'Bieletas de barra estabilizadora',
    km: 60000,
    months: 36,
    e: '🔗',
    note: '',
    why: 'Varillas que reducen el balanceo en curva. Cuando se desgastan suenan a golpeteo en baches.',
  },
  {
    partId: 'exhaust',
    name: 'Escape y silenciador',
    km: 60000,
    months: 24,
    e: '🔊',
    note: '',
    why: 'Saca los gases y reduce el ruido. Revisa óxido, agujeros, soportes sueltos y ruidos metálicos.',
  },
  {
    partId: 'mounts',
    name: 'Soportes de motor y caja',
    km: 80000,
    months: 48,
    e: '🧰',
    note: '',
    why: 'Gomas que sujetan motor y caja al chasis. Si se rompen: vibraciones y golpes al acelerar o soltar.',
  },
  {
    partId: 'clutch',
    name: 'Embrague',
    km: 100000,
    months: null,
    e: '🦶',
    note: 'Revisión: solo cámbialo si patina o falla.',
    why: 'Une motor y caja al pisar el pedal. Si patina, huele a quemado o el pedal queda raro, está al final.',
  },
  {
    partId: 'wipers',
    name: 'Escobillas limpiaparabrisas',
    km: null,
    months: 12,
    e: '🌧️',
    note: '',
    why: 'Cambiarlas cada año asegura visibilidad con lluvia. Si dejan rayas o chirrían, toca ya.',
  },
  {
    partId: 'alignment',
    name: 'Alineación de dirección',
    km: 20000,
    months: 12,
    e: '📐',
    note: 'Hazla tras cambiar rótulas o trapecios.',
    why: 'Hace que el coche vaya recto y no gaste las ruedas de un lado. Se revisa tras cambiar rótulas o trapecios, o tras un golpe.',
  },
];

export function uid() {
  // randomUUID requiere HTTPS. getRandomValues también funciona en una LAN.
  if (crypto.randomUUID) return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

const DAY = 86_400_000;
const iso = (date) => date.toISOString().slice(0, 10);
const daysBetween = (start, end) => (Date.parse(end) - Date.parse(start)) / DAY;
const fmt = (value) => value.toLocaleString('es-ES');

export function today(date = new Date()) {
  return iso(new Date(date.getTime() - date.getTimezoneOffset() * 60_000));
}

export function validDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= '1000-01-01' &&
    Number.isFinite(Date.parse(value)) &&
    iso(new Date(value)) === value
  );
}

// Las fechas se tratan como días civiles. La aritmética en UTC evita saltos por horario de verano.
export function addMonths(date, months) {
  if (!validDate(date) || !Number.isInteger(months)) throw new Error('Fecha o intervalo no válido');
  const end = new Date(date);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + months + 1, 0);
  end.setUTCDate(Math.min(day, end.getUTCDate()));
  if (!(end.getUTCFullYear() >= 1000 && end.getUTCFullYear() <= 9999)) {
    throw new Error('El vencimiento queda fuera del calendario');
  }
  return iso(end);
}

// Solo para lecturas reales del contador. Un trabajo antiguo no es una lectura de hoy.
export function setKm(vehicle, km, date = today()) {
  if (!Number.isSafeInteger(km) || km < 0 || !validDate(date)) {
    throw new Error('Indica un kilometraje entero y una fecha válida');
  }
  const reading = vehicle.readings.find((r) => r.date === date);
  if (reading) reading.km = km;
  else vehicle.readings.push({ date, km });
  vehicle.car.km = km;
}

function mileageTrend(vehicle, now) {
  // Conservamos una lectura por día. Si se ha corregido el contador a la
  // baja solo sirve el tramo de lecturas posterior a la corrección.
  const readings = [...vehicle.readings, ...vehicle.fuel, ...vehicle.history]
    .filter((r) => r.date <= now)
    .sort((a, b) => a.date.localeCompare(b.date) || a.km - b.km);
  const last = readings.at(-1);
  if (!last || !last.km) return null;
  let first = last;
  for (let n = readings.length - 2; n >= 0; --n) {
    const prev = readings[n];
    if (prev.km > first.km) break;
    if (prev.date !== first.date) first = prev;
  }
  if (last.km === first.km || last.date === first.date) return null;
  // No desplazar la previsión un día cada vez que se abre la app.
  return {
    pace: (last.km - first.km) / daysBetween(first.date, last.date),
    date: last.km === vehicle.car.km ? last.date : now,
  };
}

export function dailyKm(vehicle, now = today()) {
  return mileageTrend(vehicle, now)?.pace ?? null;
}

// La fecha manda. En un mismo día, o si la referencia manual no lleva fecha,
// desempata el contador. No mezclar fecha y km de mantenimientos diferentes.
function moreRecent(a, b) {
  if (a.date && b.date && a.date !== b.date) return a.date > b.date;
  return a.km >= (b.km ?? -1);
}

export function recalculate(vehicle) {
  const latest = new Map();
  for (const record of vehicle.history) {
    if (!record.itemId) continue;
    const previous = latest.get(record.itemId);
    if (!previous || moreRecent(record, previous)) latest.set(record.itemId, record);
  }
  for (const item of vehicle.items) {
    const base = { km: item.baseKm, date: item.baseDate };
    const last = latest.get(item.id);
    const record = last && moreRecent(last, base) ? last : base;
    item.lastKm = record.km ?? null;
    item.lastDate = record.date ?? null;
  }
  return vehicle;
}

function forecast(remKm, trend) {
  if (!trend || remKm == null) return null;
  const time = Date.parse(trend.date) + Math.ceil(Math.max(0, remKm) / trend.pace) * DAY;
  return time <= Date.parse('9999-12-31') ? iso(new Date(time)) : null;
}

export function status(item, vehicle, now = today(), trend = mileageTrend(vehicle, now)) {
  const dueKm = item.km && item.lastKm != null ? item.lastKm + item.km : null;
  const dueDate = item.months && item.lastDate ? addMonths(item.lastDate, item.months) : null;
  const remKm = dueKm == null ? null : dueKm - vehicle.car.km;
  const remDays = dueDate ? daysBetween(now, dueDate) : null;
  const estimateDate = forecast(remKm, trend);
  const nextDate = [dueDate, estimateDate].filter(Boolean).sort()[0] ?? null;
  const details = { dueKm, dueDate, remKm, remDays, estimateDate, nextDate };

  if (remKm == null && remDays == null) {
    const empty = item.lastKm == null && !item.lastDate;
    return {
      ...details,
      lv: 'unk',
      rank: 2,
      rem: Infinity,
      pct: 0,
      txt: empty ? 'Sin registrar' : 'Sin datos',
      det: empty ? 'Registra el último cambio' : 'Faltan km o fecha del último cambio',
    };
  }
  const parts = [];
  let progress = 0;
  if (remKm != null) {
    progress = Math.max(progress, 1 - remKm / item.km);
    parts.push(
      remKm < 0
        ? 'Pasado ' + fmt(-remKm) + ' km'
        : remKm === 0
          ? 'Toca ahora'
          : 'Faltan ' + fmt(remKm) + ' km'
    );
  }
  if (remDays != null) {
    progress = Math.max(progress, 1 - remDays / daysBetween(item.lastDate, dueDate));
    parts.push(
      remDays < 0
        ? -remDays + (remDays === -1 ? ' día de retraso' : ' días de retraso')
        : remDays === 0
          ? 'Vence hoy'
          : remDays + (remDays === 1 ? ' día' : ' días')
    );
  }
  // Comparar proporciones del margen de aviso, no mezclar días con km.
  const rem = Math.min((remKm ?? Infinity) / 1000, (remDays ?? Infinity) / 30);
  const [lv, rank, txt] =
    rem < 0 ? ['over', 0, 'Vencido'] : rem <= 1 ? ['soon', 1, 'Pronto'] : ['ok', 3, 'Al día'];
  return { ...details, lv, rank, rem, txt, pct: Math.min(1, progress), det: parts.join(' · ') };
}

export function sorted(vehicle, now = today()) {
  const trend = mileageTrend(vehicle, now);
  return vehicle.items
    .map((i) => ({ i, s: status(i, vehicle, now, trend) }))
    .sort((a, b) => a.s.rank - b.s.rank || a.s.rem - b.s.rem);
}
