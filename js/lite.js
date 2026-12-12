// Renderizador Canvas 2D para dispositivos sin WebGL. No requiere Three.js.
import { DEFAULTS } from './maintenance.js';

const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
};
const GLASS = [26, 40, 52],
  DARK = [22, 26, 30],
  SILVER = [176, 182, 190],
  GREY = [98, 110, 128];
const COL = { over: [229, 72, 63], soon: [240, 180, 41], ok: [76, 195, 138], unk: [120, 138, 170] };
const AX = {
  x: [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
  y: [
    [1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  z: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
};
function geometry(car) {
  const PAINT = car.color.match(/[a-f0-9]{2}/gi).map((x) => parseInt(x, 16));
  let OPT;
  const OUT = [];
  const mv = (c, d, k) => [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

  function add(v, c) {
    if (v.length === 4) {
      // trocear caras grandes para que el orden de dibujo sea correcto
      const l = [0, 1, 2, 3].map((i) => Math.hypot(...V.sub(v[(i + 1) % 4], v[i])));
      if (Math.max(...l) > 0.45) {
        const i = l[0] + l[2] >= l[1] + l[3] ? 0 : 1,
          j = (i + 1) % 4,
          k = (i + 2) % 4,
          m = (i + 3) % 4,
          a = mid(v[i], v[j]),
          b = mid(v[k], v[m]);
        add([v[i], a, b, v[m]], c);
        add([a, v[j], v[k], b], c);
        return;
      }
    }
    let nx = 0,
      ny = 0,
      nz = 0,
      cx = 0,
      cy = 0,
      cz = 0;
    const n = v.length;
    for (let i = 0; i < n; i++) {
      const p = v[i],
        q = v[(i + 1) % n];
      nx += (p[1] - q[1]) * (p[2] + q[2]);
      ny += (p[2] - q[2]) * (p[0] + q[0]);
      nz += (p[0] - q[0]) * (p[1] + q[1]);
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
    OUT.push({
      v,
      c,
      n: V.norm([nx, ny, nz]),
      k: OPT.k || 'in',
      p: OPT.p,
      cx: cx / n,
      cy: cy / n,
      cz: cz / n,
    });
  }
  const rect = (c, u, v, a, b) =>
    [
      [-a, -b],
      [a, -b],
      [a, b],
      [-a, b],
    ].map(([x, y]) => [
      c[0] + u[0] * x + v[0] * y,
      c[1] + u[1] * x + v[1] * y,
      c[2] + u[2] * x + v[2] * y,
    ]);
  const ring = (c, u, v, a, b, n) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 6.2832,
        x = Math.cos(t) * a,
        y = Math.sin(t) * b;
      return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y];
    });
  function loft(ra, rb, col) {
    const n = ra.length;
    for (let i = 0; i < n; i++) add([ra[i], ra[(i + 1) % n], rb[(i + 1) % n], rb[i]], col);
    add(ra, col);
    add(rb, col);
  }
  const box = (c, s, col = GREY) => {
    const [u, v] = AX.x;
    loft(
      rect([c[0] - s[0] / 2, c[1], c[2]], u, v, s[1] / 2, s[2] / 2),
      rect([c[0] + s[0] / 2, c[1], c[2]], u, v, s[1] / 2, s[2] / 2),
      col
    );
  };
  const cyl = (c, r, len, ax, col = GREY, n = 12, r2 = r) => {
    const [u, v, e] = AX[ax];
    loft(ring(mv(c, e, -len / 2), u, v, r, r, n), ring(mv(c, e, len / 2), u, v, r2, r2, n), col);
  };
  function bar(a, b, t, col = GREY) {
    const d = V.norm(V.sub(b, a)),
      u = V.norm(V.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = V.cross(d, u);
    loft(rect(a, u, v, t, t), rect(b, u, v, t, t), col);
  }
  const sph = (c, r, col = GREY) => {
    const R = [
      [-r, 0.001],
      [-0.6 * r, 0.85 * r],
      [0.6 * r, 0.85 * r],
      [r, 0.001],
    ].map(([y, a]) => ring(mv(c, [0, 1, 0], y), [1, 0, 0], [0, 0, 1], a, a, 8));
    for (let i = 0; i < 3; i++) loft(R[i], R[i + 1], col);
  };
  function extrude(P, z0, z1, ef, cap) {
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        e = ef(i);
      if (e) {
        OPT.k = e[1];
        add(
          [
            [p[0], p[1], z0],
            [q[0], q[1], z0],
            [q[0], q[1], z1],
            [p[0], p[1], z1],
          ],
          e[0]
        );
      }
    });
    // Los laterales también se subdividen para no ocultar cristales o molduras
    // con un polígono largo cuya profundidad media queda lejos de sus bordes.
    const bottom = P[0][1];
    OPT.k = cap[1];
    for (const z of [z0, z1]) {
      for (let i = 1; i < P.length; i++) {
        const [x0, y0] = P[i - 1],
          [x1, y1] = P[i];
        if (x1 === x0) continue;
        add(
          [
            [x0, bottom, z],
            [x0, y0, z],
            [x1, y1, z],
            [x1, bottom, z],
          ],
          cap[0]
        );
      }
    }
  }

  // Geometría sencilla del modelo original, indexada por los partId de DEFAULTS.
  const WH = [
    [1.35, 1],
    [1.35, -1],
    [-1.35, 1],
    [-1.35, -1],
  ];
  const PARTS = {
    oil: {
      g() {
        cyl([1.45, 0.38, 0.27], 0.045, 0.13, 'z');
        box([1.3, 0.22, 0], [0.5, 0.1, 0.36]);
      },
    },
    air: {
      g() {
        box([1.72, 0.92, 0.5], [0.3, 0.14, 0.22]);
        bar([1.72, 0.92, 0.5], [1.48, 0.9, 0.2], 0.04);
      },
    },
    fuel: {
      g() {
        cyl([-0.6, 0.26, 0.4], 0.05, 0.34, 'x');
      },
    },
    plugs: {
      g() {
        [1.17, 1.29, 1.41, 1.53].forEach((x) => cyl([x, 0.92, 0], 0.022, 0.14, 'y', GREY, 8));
      },
    },
    cabin: {
      g() {
        box([0.74, 0.8, 0], [0.12, 0.1, 0.5]);
      },
    },
    belt: {
      g() {
        cyl([1.66, 0.4, 0], 0.075, 0.03, 'x');
        cyl([1.66, 0.62, 0.22], 0.05, 0.03, 'x');
        bar([1.66, 0.4, 0], [1.66, 0.62, 0.22], 0.008);
        bar([1.66, 0.4, 0], [1.66, 0.56, -0.2], 0.008);
      },
    },
    brakeFluid: {
      g() {
        cyl([0.92, 0.78, 0.3], 0.11, 0.12, 'x');
        box([0.88, 0.92, 0.25], [0.07, 0.07, 0.1]);
      },
    },
    coolant: {
      g() {
        box([1.9, 0.52, 0.47], [0.08, 0.46, 0.06]);
        box([1.9, 0.52, -0.47], [0.08, 0.46, 0.06]);
        box([1.92, 0.52, 0], [0.03, 0.42, 0.86]);
        for (let i = 0; i < 12; i++) box([1.94, 0.52, -0.4 + i * 0.073], [0.012, 0.4, 0.012]);
        cyl([1.66, 0.94, -0.36], 0.07, 0.12, 'y');
        bar([1.66, 0.94, -0.36], [1.9, 0.72, -0.46], 0.012);
      },
    },
    gearbox: {
      g() {
        cyl([0.38, 0.38, 0], 0.1, 0.62, 'x', GREY, 12, 0.15);
      },
    },
    pads: {
      g() {
        WH.forEach(([x, s]) => box([x + 0.1, 0.42, s * 0.64], [0.12, 0.1, 0.06]));
      },
    },
    discs: {
      g() {
        WH.forEach(([x, s]) => {
          cyl([x, 0.3, s * 0.655], 0.19, 0.02, 'z', GREY, 16);
          cyl([x, 0.3, s * 0.62], 0.06, 0.06, 'z');
        });
      },
    },
    tires: {
      k: 'wheel',
      g() {
        WH.forEach(([x, s]) => cyl([x, 0.3, s * 0.77], 0.3, 0.19, 'z', GREY, 18));
      },
    },
    gasket: {
      g() {
        box([1.35, 0.84, 0], [0.52, 0.05, 0.36]);
        box([1.35, 0.815, 0], [0.56, 0.02, 0.4]);
      },
    },
    pump: {
      g() {
        cyl([1.6, 0.56, -0.2], 0.065, 0.09, 'x');
        cyl([1.66, 0.56, -0.2], 0.05, 0.03, 'x');
        box([1.5, 0.76, -0.28], [0.1, 0.07, 0.08]);
        bar([1.5, 0.76, -0.28], [1.9, 0.7, -0.42], 0.012);
      },
    },
    chain: {
      g() {
        box([1.61, 0.45, 0], [0.05, 0.42, 0.36]);
      },
    },
    battery: {
      g() {
        box([1.76, 0.8, -0.56], [0.24, 0.18, 0.17]);
        cyl([1.7, 0.91, -0.56], 0.015, 0.03, 'y');
        cyl([1.82, 0.91, -0.56], 0.015, 0.03, 'y');
      },
    },
    itv: {
      k: 'body',
      pin: [2.15, 0.31, 0],
      g() {
        box([2.15, 0.31, 0], [0.02, 0.12, 0.4]);
        box([-length - 0.018, 0.55, 0], [0.02, 0.12, 0.4]);
      },
    },
    arms: {
      g() {
        [1, -1].forEach((s) => {
          bar([1.2, 0.22, s * 0.28], [1.35, 0.2, s * 0.6], 0.02);
          bar([1.55, 0.22, s * 0.3], [1.35, 0.2, s * 0.6], 0.02);
          cyl([1.2, 0.22, s * 0.28], 0.03, 0.07, 'z');
          cyl([1.55, 0.22, s * 0.3], 0.03, 0.07, 'z');
        });
      },
    },
    steering: {
      g() {
        [1, -1].forEach((s) => {
          bar([1.52, 0.34, s * 0.2], [1.46, 0.34, s * 0.66], 0.014);
          sph([1.46, 0.34, s * 0.66], 0.035);
        });
      },
    },
    joints: {
      g() {
        [1, -1].forEach((s) => {
          sph([1.35, 0.2, s * 0.62], 0.045);
          cyl([1.35, 0.26, s * 0.64], 0.025, 0.1, 'y');
        });
      },
    },
    shocks: {
      g() {
        [1, -1].forEach((s) => {
          bar([1.35, 0.28, s * 0.66], [1.3, 0.92, s * 0.52], 0.022);
          cyl([1.32, 0.6, s * 0.6], 0.07, 0.34, 'y', GREY, 10);
          bar([-1.35, 0.3, s * 0.66], [-1.3, 0.8, s * 0.58], 0.022);
          cyl([-1.33, 0.55, s * 0.62], 0.06, 0.28, 'y', GREY, 10);
        });
      },
    },
    links: {
      g() {
        bar([1.58, 0.2, -0.46], [1.58, 0.2, 0.46], 0.02);
        [1, -1].forEach((s) => bar([1.58, 0.2, s * 0.46], [1.5, 0.4, s * 0.55], 0.012));
      },
    },
    exhaust: {
      g() {
        bar([1.2, 0.34, -0.2], [0.6, 0.24, -0.15], 0.03);
        bar([0.6, 0.24, -0.15], [-1, 0.22, -0.15], 0.03);
        bar([-1, 0.22, -0.15], [-1.6, 0.24, 0], 0.03);
        box([-1.75, 0.24, 0], [0.5, 0.13, 0.28]);
      },
    },
    mounts: {
      g() {
        [1, -1].forEach((s) => box([1.3, 0.34, s * 0.27], [0.1, 0.06, 0.06]));
      },
    },
    clutch: {
      g() {
        cyl([0.85, 0.4, 0], 0.19, 0.22, 'x');
      },
    },
    wipers: {
      k: 'body',
      g() {
        bar([0.81, 0.94, -0.6], [0.81, 0.94, 0], 0.012, DARK);
        bar([0.81, 0.94, 0.05], [0.81, 0.94, 0.6], 0.012, DARK);
      },
    },
    alignment: {
      g() {
        for (const s of [1, -1]) bar([1.13, 0.1, s * 0.57], [1.13, 0.1, s * 0.87], 0.012);
      },
    },
  };

  OPT = { k: 'body' };
  const touring = car.body === 'touring',
    cabrio = car.body === 'cabrio';
  const compact = car.body === 'compact',
    coupe = car.body === 'coupe';
  const length = compact ? 1.87 : 2.1;
  const roof = coupe || cabrio ? 1.285 : 1.34;
  const pillar = coupe || compact ? -0.58 : -0.32;
  const backEdge = touring ? -1.83 : compact ? -1.21 : -1.03;
  const end = touring ? -2.01 : compact ? -1.75 : -1.69;
  const LB = [
    [2.12, 0.24],
    [2.11, 0.46],
    [2.09, 0.63],
    [1, 0.84],
    [0.8, 0.88],
    [-length + 0.12, 0.88],
    [-length, 0.77],
    [-length - 0.01, 0.24],
  ];
  extrude(LB, -0.8, 0.8, (i) => (i === 7 ? null : [PAINT, 'body']), [PAINT, 'body']);
  const GH = [
    [0.86, 0.88],
    [0.23, roof],
    [backEdge, roof],
    [end, 0.88],
  ];
  if (!cabrio) {
    extrude(GH, -0.7, 0.7, (i) => (i === 3 ? null : i === 1 ? [PAINT, 'body'] : [GLASS, 'glass']), [
      PAINT,
      'body',
    ]);
  } else {
    OPT = { k: 'glass' };
    add(
      [
        [0.86, 0.88, -0.7],
        [0.23, roof, -0.7],
        [0.23, roof, 0.7],
        [0.86, 0.88, 0.7],
      ],
      GLASS
    );
    box([-0.45, 0.895, 0], [2.2, 0.03, 1.32], DARK);
    for (const z of [-0.35, 0.35]) {
      box([-0.32, 1, z], [0.12, 0.25, 0.48], DARK);
      box([-0.33, 1.17, z], [0.1, 0.14, 0.26], DARK);
    }
  }
  OPT = { k: 'body' };
  box([0.24, roof, 0], [0.041, 0.032, 1.42], PAINT);
  [-1, 1].forEach((s) => {
    if (!cabrio) {
      OPT = { k: 'glass' };
      add(
        [
          [0.71, 0.922],
          [0.232, roof - 0.045],
          [pillar + 0.04, roof - 0.045],
          [pillar + 0.04, 0.922],
        ].map(([x, y]) => [x, y, s * 0.705]),
        GLASS
      );
      const rear = touring ? -1.01 : backEdge + 0.09;
      const rearEnd = touring ? -1.04 : end + 0.19;
      add(
        [
          [pillar - 0.04, 0.922],
          [pillar - 0.04, roof - 0.045],
          [rear, roof - 0.045],
          [rearEnd, 0.922],
        ].map(([x, y]) => [x, y, s * 0.705]),
        GLASS
      );
      if (touring)
        add(
          [
            [-1.11, 0.922],
            [-1.11, roof - 0.045],
            [backEdge + 0.06, roof - 0.045],
            [end + 0.14, 0.922],
          ].map(([x, y]) => [x, y, s * 0.705]),
          GLASS
        );
    }
    OPT = { k: 'body' };
    bar([0.86, 0.88, s * 0.7], [0.23, roof, s * 0.7], 0.018, PAINT);
    if (!cabrio) box([pillar, (roof + 0.88) / 2, s * 0.709], [0.084, roof - 0.91, 0.017], DARK);
    OPT = { k: 'trim' };
    // Doble óptica, riñones, molduras y pilotos.
    box([2.09, 0.545, s * 0.505], [0.061, 0.14, 0.53], DARK);
    for (const z of [0.363, 0.535]) {
      cyl([2.129, 0.545, s * z], 0.063, 0.01, 'x', compact ? [55, 64, 69] : SILVER, 12);
      cyl([2.135, 0.545, s * z], 0.044, 0.01, 'x', compact ? [76, 87, 90] : [227, 235, 235], 12);
    }
    box([2.123, 0.54, s * 0.715], [0.035, 0.112, 0.1], [236, 149, 53]);
    box([2.105, 0.539, s * 0.112], [0.068, 0.143, 0.206], compact ? [9, 14, 18] : SILVER);
    box([2.144, 0.539, s * 0.112], [0.015, 0.124, 0.181], DARK);
    for (let stripe = 0; stripe < 6; stripe++)
      box([2.154, 0.54, s * (0.045 + stripe * 0.026)], [0.01, 0.12, 0.008], [68, 80, 85]);
    box([(2.1 - length) / 2, 0.53, s * 0.805], [length + 2, 0.045, 0.016], DARK);
    box([0, 0.264, s * 0.805], [2.12, 0.05, 0.016], DARK);
    for (const x of car.body === 'sedan' || car.body === 'touring'
      ? [0.68, -0.32, -1.15]
      : [0.68, -0.62]) {
      box([x, 0.69, s * 0.807], [0.012, 0.42, 0.009], DARK);
      if (x < 0) box([x + 0.12, 0.8, s * 0.81], [0.14, 0.033, 0.014], DARK);
    }

    box([-length, 0.661, s * 0.55], [0.045, 0.158, 0.438], DARK);
    box([-length - 0.032, 0.626, s * 0.55], [0.03, 0.078, 0.426], [190, 30, 34]);
    box([-length - 0.032, 0.698, s * 0.663], [0.03, 0.062, 0.2], [235, 125, 22]);
    box([-length - 0.032, 0.698, s * 0.446], [0.03, 0.062, 0.213], [221, 222, 215]);
    box([0.6, 0.99, s * 0.87], [0.1, 0.08, 0.14], PAINT);
  });
  box([2.08, 0.34, 0], [0.14, 0.14, 1.62], DARK);
  box([2.12, 0.238, 0], [0.08, 0.12, 1.56], compact ? [39, 48, 54] : PAINT);
  box([2.161, 0.242, 0], [0.012, 0.071, 0.86], DARK);
  box([-length + 0.02, 0.34, 0], [0.14, 0.16, 1.62], DARK);
  WH.forEach(([x, s]) => {
    OPT = { k: 'wheel' };
    cyl([x, 0.31, s * 0.805], 0.335, 0.004, 'z', [8, 10, 10], 16);
    cyl([x, 0.3, s * 0.85], 0.205, 0.014, 'z', SILVER, 20);
    cyl([x, 0.3, s * 0.862], 0.188, 0.014, 'z', [54, 60, 68], 20);
    cyl([x, 0.3, s * 0.894], 0.054, 0.01, 'z', SILVER, 14);
    cyl([x, 0.3, s * 0.9], 0.031, 0.01, 'z', [10, 30, 65], 14);
    cyl([x, 0.3, s * 0.875], 0.05, 0.02, 'z', DARK, 10);
    const count = { classic: 8, mesh: 15, sport: 5, radial: 15 }[car.rims] || 8;
    for (let i = 0; i < count; i++) {
      const t = (i * Math.PI * 2) / count + 0.3;
      bar(
        [x, 0.3, s * 0.876],
        [x + Math.cos(t) * 0.19, 0.3 + Math.sin(t) * 0.19, s * 0.876],
        car.rims === 'radial' ? 0.0105 : 0.016,
        SILVER
      );
    }
  });
  OPT = { k: 'in' };
  box([1.3, 0.45, 0], [0.56, 0.34, 0.44], [70, 80, 96]);
  box([1.3, 0.68, 0], [0.56, 0.12, 0.42], [70, 80, 96]);
  bar([0.1, 0.34, 0], [-1.45, 0.3, 0], 0.03, [70, 80, 96]);
  box([-1.55, 0.3, 0], [0.24, 0.18, 0.28], [70, 80, 96]);
  box([-0.95, 0.28, 0], [0.7, 0.16, 0.7], [70, 80, 96]);
  for (const [n, P] of Object.entries(PARTS)) {
    if (!P.g) continue;
    const s0 = OUT.length;
    OPT = { k: P.k || 'in', p: n };
    P.g();
    const fs = OUT.slice(s0);
    if (fs.some((q) => q.cz > 0.4) && fs.some((q) => q.cz < -0.4)) {
      const pos = fs.filter((q) => q.cz > 0.15),
        fr = pos.filter((q) => q.cx > 0);
      P.set = fr.length ? fr : pos;
    } else P.set = fs;
    P.pin =
      P.pin || [0, 1, 2].map((i) => P.set.reduce((a, q) => a + [q.cx, q.cy, q.cz][i], 0) / P.set.length);
  }
  if (car.lowered)
    for (const face of OUT) {
      if (['body', 'glass', 'trim'].includes(face.k))
        face.v = face.v.map(([x, y, z]) => [x, y - 0.052, z]);
    }
  return { faces: OUT, parts: PARTS };
}
const inPoly = (x, y, P) => {
  let r = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (
      P[i][1] > y !== P[j][1] > y &&
      x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
    )
      r = !r;
  return r;
};

const layers = {
  motor: ['oil', 'gasket', 'air', 'chain', 'belt', 'mounts', 'clutch', 'gearbox', 'fuel'],
  brakes: ['brakeFluid', 'discs', 'pads'],
  electric: ['battery', 'plugs'],
  suspension: ['tires', 'arms', 'steering', 'joints', 'shocks', 'links', 'alignment'],
  cooling: ['coolant', 'pump'],
  other: ['wipers', 'itv', 'exhaust', 'cabin'],
};

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const light = V.norm([-0.35, 0.75, 0.6]);

export function createLite(host, car, levels, onSelect) {
  const { faces, parts } = geometry(car);
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  canvas.setAttribute(
    'aria-label',
    'Vista 3D ligera. Arrastra para girar o usa los controles de cámara.'
  );
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas no disponible');
  host.replaceChildren(canvas);
  let frame = 0,
    angle = 0.74,
    elevation = 0.24,
    radius = 8.1,
    target = [0, 0.66, 0];
  let mode = 'exterior',
    focusId = null,
    width = 0,
    height = 0,
    picks = [],
    pins = [];
  let paused = false,
    spinning = false,
    disposed = false,
    last = 0;
  let visible = [],
    offsets = {};

  function paint(time) {
    frame = 0;
    if (disposed || document.hidden || paused || !width || !height) return;
    if (spinning) {
      if (last) angle += Math.min(0.06, (time - last) / 1000) * 0.36;
      last = time;
      draw();
    }
    const cy = Math.cos(angle),
      sy = Math.sin(angle),
      cp = Math.cos(elevation),
      sp = Math.sin(elevation);
    const f = Math.min(width * 1.55, height * 2.35);
    const rotate = ([x, y, z]) => {
      const b = x * sy + z * cy;
      return [x * cy - z * sy, y * cp - b * sp, y * sp + b * cp];
    };
    function project([x, y, z], [dx, dy, dz] = [0, 0, 0]) {
      const [u, v, w] = rotate([x + dx - target[0], y + dy - target[1], z + dz - target[2]]);
      const d = radius - w;
      if (d < 0.15) return null;
      return [width / 2 + (f * u) / d, height / 2 - (f * v) / d, w];
    }

    c.clearRect(0, 0, width, height);
    c.globalAlpha = 1;
    const exterior = mode === 'exterior',
      inside = mode === 'inside';
    if (exterior || inside) {
      const shadow = [
        [-2.25, 0, -0.96],
        [2.25, 0, -0.96],
        [2.25, 0, 0.96],
        [-2.25, 0, 0.96],
      ].map((p) => project(p));
      if (shadow.every(Boolean)) {
        c.save();
        c.filter = 'blur(8px)';
        c.fillStyle = 'rgba(0,4,10,.6)';
        c.beginPath();
        shadow.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.fill();
        c.restore();
      }
    }
    const list = [];
    for (const face of visible) {
      const points = face.v.map((v) => project(v, offsets[face.p]));
      if (points.includes(null)) continue;
      let z = points.reduce((sum, p) => sum + p[2], 0) / points.length;
      if (exterior) {
        const side = Math.sign(face.cz) * cy;
        if (face.k === 'wheel') z += side * 1.35;
        if (face.k === 'glass' && Math.abs(face.cz) > 0.7) z += side * 0.48;
        if (face.k === 'trim' && Math.abs(face.cz) > 0.8) z += side * 0.42;
        if (face.k === 'trim' && Math.abs(face.cx) > 1.95) z += Math.sign(face.cx) * sy * 0.24;
      }
      list.push({ face, points, z });
    }
    list.sort((a, b) => a.z - b.z);
    picks = [];
    pins = [];
    for (const { face, points } of list) {
      const { k, p } = face;
      const selected = p && p === focusId;
      const [a, b, d] = rotate(face.n);
      const diffuse = Math.abs(a * light[0] + b * light[1] + d * light[2]);
      const shade = 0.46 + 0.74 * diffuse;
      const specular = exterior && k === 'body' ? 45 * diffuse ** 4 : 0;
      const tint = selected ? [113, 210, 255] : COL[levels[p]];
      const color = exterior ? (p === 'tires' ? [26, 28, 32] : face.c) : tint || face.c;
      c.globalAlpha = exterior ? 1 : p === 'tires' ? 0.35 : p ? 1 : k === 'in' ? 0.28 : 0.08;
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = 'rgb(' + color.map((x) => Math.min(255, x * shade + specular) | 0).join(',') + ')';
      c.fill();
      c.strokeStyle = selected ? 'rgba(210,240,255,.55)' : c.fillStyle;
      c.lineWidth = 0.85;
      c.stroke();
      if (!exterior && p) picks.push({ points, id: p });
    }
    c.globalAlpha = 1;
    c.font = '13px system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const { partId: id, e } of DEFAULTS) {
      const lv = levels[id];
      if (!(id === focusId || (exterior && ['soon', 'over'].includes(lv)))) continue;
      const center = project(parts[id].pin, offsets[id]);
      if (!center) continue;
      const [x, y] = center;
      c.beginPath();
      c.arc(x, y, 13, 0, Math.PI * 2);
      c.fillStyle = 'rgb(' + (COL[lv] || COL.unk).join(',') + ')';
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.5;
      c.stroke();
      c.fillStyle = '#fff';
      c.fillText(e, x, y);
      pins.push({ x, y, id });
    }
  }

  function draw() {
    if (!frame && !disposed && !paused && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function look(center, horizontal, vertical, distance) {
    target = center;
    angle = horizontal;
    elevation = vertical;
    radius = distance;
    draw();
  }

  function setMode(next) {
    mode = next;
    focusId = null;
    const exterior = mode === 'exterior',
      exploded = mode === 'exploded';
    visible = faces.filter((q) =>
      exterior
        ? q.k !== 'in'
        : mode === 'inside'
          ? (q.k !== 'wheel' && q.k !== 'trim') || q.p
          : exploded
            ? q.p
            : layers[mode]?.includes(q.p)
    );
    offsets = {};
    if (exploded) {
      for (const [j, { partId: id }] of DEFAULTS.entries()) {
        const [x, y, z] = parts[id].pin;
        offsets[id] = [x * 0.22, (y - 0.35) * 1.5 + (j % 3) * 0.22, (z || (j % 2 ? -0.4 : 0.4)) * 0.8];
      }
    }
    if (['motor', 'cooling', 'electric'].includes(mode)) look([1.34, 0.5, 0], 0.78, 0.62, 4.2);
    else if (exterior && car.body === 'compact') look([0.21, 0.57, -0.13], 0.94, 0.235, 8.05);
    else if (exterior) look([0, 0.66, 0], 0.74, 0.23, 8.35);
    else if (exploded) look([0, 0.75, 0], 0.4, 0.48, 11.4);
    else look([0, 0.46, 0], 0.43, 0.47, 8.4);
  }

  function focus(id) {
    const center = parts[id]?.pin;
    if (!center) return;
    if (mode === 'exterior' || !visible.some((q) => q.p === id)) setMode('inside');
    focusId = id;
    const pin = center.map((v, i) => v + (offsets[id]?.[i] || 0));
    look(pin, Math.atan2(pin[0] > 0 ? 1 : -1, pin[2] < 0 ? -1.4 : 1.4), 0.56, 3.2);
    return mode;
  }

  function zoom(scale) {
    radius = clamp(radius * scale, 0.8, 22);
    draw();
  }

  function tap(e) {
    const bounds = canvas.getBoundingClientRect();
    const x = e.clientX - bounds.left,
      y = e.clientY - bounds.top;
    const pin = pins.find((p) => Math.hypot(p.x - x, p.y - y) < 20);
    if (pin) return onSelect(pin.id);
    for (let i = picks.length - 1; i >= 0; i--) {
      if (inPoly(x, y, picks[i].points)) return onSelect(picks[i].id);
    }
  }

  const fingers = new Map();
  let start = null;
  function separation() {
    const [a, b] = fingers.values();
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    start = fingers.size === 1 ? e : null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const distance = fingers.size === 2 ? separation() : 0;
    fingers.set(e.pointerId, e);
    if (distance) return zoom(distance / separation());
    if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 5) start = null;
    angle -= (e.clientX - old.clientX) * 0.01;
    elevation = clamp(elevation + (e.clientY - old.clientY) * 0.008, -0.08, 1.53);
    draw();
  });
  canvas.addEventListener('pointerup', (e) => {
    fingers.delete(e.pointerId);
    if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) <= 5) tap(e);
    start = null;
  });
  canvas.addEventListener('pointercancel', (e) => {
    fingers.delete(e.pointerId);
    start = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.001));
    },
    { passive: false }
  );

  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const visibility = () => {
    last = 0;
    draw();
  };
  document.addEventListener('visibilitychange', visibility);
  resize();
  setMode('exterior');
  return {
    setMode,
    focus,
    zoom,
    rotate() {
      spinning = !spinning;
      last = 0;
      draw();
      return spinning;
    },
    pause(value) {
      paused = value;
      last = 0;
      if (!paused) draw();
    },
    update(next) {
      levels = next;
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      canvas.remove();
    },
  };
}
