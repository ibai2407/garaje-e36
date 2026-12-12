import * as THREE from 'three';
import { compactLook } from './compact.js';

// Parametric E36, in metres. X points to the nose, Y points up.
// Panels are sampled as continuous surfaces and batched per finish and hinge.
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const tau = Math.PI * 2;
const { sin, cos, abs, min, max } = Math;
function profile(x, knots) {
  for (let i = 1; i < knots.length; i++) {
    const [a, y] = knots[i - 1],
      [b, z] = knots[i];
    if (x <= b) return lerp(y, z, max(0, (x - a) / (b - a)));
  }
  return knots[knots.length - 1][1];
}

function panelBuilder(group, offset = [0, 0, 0]) {
  const batches = new Map();
  function add(mat, geom) {
    if (!batches.has(mat)) batches.set(mat, { p: [], n: [], i: [] });
    const { p, n, i } = batches.get(mat),
      count = p.length / 3;
    const pos = geom.attributes.position.array;
    for (let k = 0; k < pos.length; k++) p.push(pos[k] - offset[k % 3]);
    for (const v of geom.attributes.normal.array) n.push(v);
    if (geom.index) for (const j of geom.index.array) i.push(count + j);
    else for (let j = 0; j < pos.length / 3; j++) i.push(count + j);
    geom.dispose();
  }
  function patch(mat, nx, ny, f, surfaceNormal) {
    const pos = [],
      ix = [];
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= ny; j++) {
        const k = pos.length / 3,
          a = k + ny + 1;
        pos.push(...f(i / nx, j / ny));
        if (i < nx && j < ny) ix.push(k, a, k + 1, k + 1, a, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    if (surfaceNormal) {
      const normals = [];
      for (let k = 0; k < pos.length; k += 3) normals.push(...surfaceNormal(pos[k], pos[k + 1]));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    } else g.computeVertexNormals();
    add(mat, g);
  }
  function tube(mat, path, r = 0.005, smooth = false) {
    const pts = path.map((p) => new THREE.Vector3(...p));
    const curve = smooth ? new THREE.CatmullRomCurve3(pts) : new THREE.CurvePath();
    if (!smooth)
      for (let j = 1; j < pts.length; j++) curve.add(new THREE.LineCurve3(pts[j - 1], pts[j]));
    add(mat, new THREE.TubeGeometry(curve, max(2, (pts.length - 1) * (smooth ? 4 : 2)), r, 6));
  }
  function box(mat, p, size, r = 0, rotation = [0, 0, 0]) {
    const [x, y, z] = size;
    const g = new THREE.BoxGeometry(x, y, z, r ? 4 : 1, r ? 4 : 1, r ? 4 : 1);
    if (r) {
      const a = g.attributes.position,
        b = g.attributes.normal;
      const half = new THREE.Vector3(...size).multiplyScalar(0.5);
      const inner = half.clone().subScalar(min(r, x * 0.49, y * 0.49, z * 0.49));
      for (let i = 0; i < a.count; i++) {
        const d = new THREE.Vector3().fromBufferAttribute(a, i).divide(half);
        const point = d.clone().multiplyScalar(2).clampScalar(-1, 1).multiply(inner);
        const normal = d.clone().multiplyScalar(2);
        normal.sub(normal.clone().clampScalar(-1, 1)).normalize();
        point.addScaledVector(normal, half.x - inner.x);
        a.setXYZ(i, point.x, point.y, point.z);
        b.setXYZ(i, normal.x, normal.y, normal.z);
      }
    }
    add(
      mat,
      g
        .rotateX(rotation[0])
        .rotateY(rotation[1])
        .rotateZ(rotation[2])
        .translate(...p)
    );
  }
  function disc(mat, p, r, h, axis = 'z', segments = 32, angle = tau, start = 0) {
    const g = new THREE.CylinderGeometry(r, r, h, segments, 1, false, start, angle);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    add(mat, g.translate(...p));
  }
  function finish() {
    for (const [mat, { p, n, i }] of batches) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setIndex(i);
      group.add(new THREE.Mesh(g, mat));
    }
    batches.clear();
  }
  return { patch, tube, box, disc, finish };
}

export function buildCar(options = {}) {
  const { body, rims, color, lowered } = { ...compactLook, ...options };
  const wagon = body === 'touring',
    compact = body === 'compact',
    cab = body === 'cabrio';
  const twoDoor = ['compact', 'cabrio', 'coupe'].includes(body);
  const car = new THREE.Group(),
    shell = new THREE.Group();
  car.name = 'E36';
  car.add(shell);
  shell.position.y = lowered ? -0.045 : 0;
  car.userData.hinges = [];
  const hinged = (name, p, axis, angle) => {
    const object = new THREE.Group();
    object.name = name;
    object.position.set(...p);
    shell.add(object);
    car.userData.hinges.push({ object, axis, angle });
    return panelBuilder(object, p);
  };
  const make = (color, metalness = 0.1, roughness = 0.4, overrides = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: THREE.DoubleSide,
      ...overrides,
    });
  const paint = compact
    ? new THREE.MeshPhysicalMaterial({
        color,
        side: THREE.DoubleSide,
        metalness: 0.74,
        roughness: 0.177,
        clearcoat: 0.36,
        clearcoatRoughness: 0.104,
        envMapIntensity: 0.72,
      })
    : make(color, 0.45, 0.217);
  const skirt = compact ? make(0x282e34, 0.09, 0.58) : paint;
  const black = make(0x12161a, 0.05, 0.58),
    gap = make(0x06080a, 0.05, 0.68);
  const trim = make(0x23272b, 0.13, 0.43),
    tyre = make(0x1b1d21, 0.05, 0.79);
  const leather = make(compact ? 0x18202a : 0x323336, 0, 0.79),
    lining = make(0x1f2428, 0, 0.68);
  const chrome = make(0xd0d5da, 0.73, 0.19),
    alloy = make(0xc3c8d1, 0.58, 0.29);
  const glass = make(0x1d303e, 0.26, 0.185, {
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    envMapIntensity: 0.74,
  });
  const quarterGlass = compact
    ? make(0x08121b, 0.34, 0.163, {
        transparent: true,
        opacity: 0.955,
        depthWrite: false,
        envMapIntensity: 0.35,
      })
    : glass;
  const windscreen = compact
    ? make(0x10232a, 0.4, 0.115, {
        transparent: true,
        opacity: 0.71,
        depthWrite: false,
        envMapIntensity: 0.89,
      })
    : glass;
  const white = make(0xf4f5ea, 0.13, 0.35),
    blue = make(0x1f81d4, 0.13, 0.23);
  const amber = make(0xd9680d, 0.29, 0.26),
    red = make(0xab0915, 0.27, 0.25);
  const reflector = make(0xc3c8ce, 0.86, 0.14);
  const lampCore = make(0x758087, 0.56, 0.27);
  const lens = make(0xe4eff7, 0.22, 0.21, { transparent: true, opacity: 0.22, depthWrite: false });
  const b = panelBuilder(shell);
  const front = 2.084,
    rear = compact ? -1.875 : -2.1;
  const top = body === 'coupe' || cab ? 1.343 : 1.381;
  const base = (x) =>
    profile(x, [
      [rear, 0.889],
      [-1.67, 0.947],
      [-1.2, 0.942],
      [-0.25, 0.913],
      [0.8, 0.865],
      [1.36, 0.812],
      [1.84, 0.751],
      [front, 0.709],
    ]);
  const width = (x) =>
    profile(x, [
      [rear, 0.758],
      [rear + 0.08, 0.82],
      [rear + 0.23, 0.845],
      [-1.38, 0.858],
      [-0.77, 0.85],
      [0.77, 0.85],
      [1.35, 0.86],
      [1.84, 0.836],
      [2, 0.804],
      [front, 0.737],
    ]);
  const skin = (x, y) =>
    width(x) +
    profile(y, [
      [0.13, -0.045],
      [0.185, -0.011],
      [0.215, -0.01],
      [0.23, -0.025],
      [0.3, -0.011],
      [0.51, 0],
      [0.57, -0.006],
      [base(x) - 0.105, -0.011],
      [base(x) - 0.09, -0.006],
      [base(x) - 0.04, -0.024],
      [base(x), -0.056],
    ]);
  // End surfaces wrap into the front wings and rear quarters.
  const bow = (z, dir) => (dir > 0 ? 0.066 : 0.035) * (1 - (abs(z) / 0.71) ** 2);
  const edge = (x, y, z) =>
    x + (x > 0 ? 1 : -1) * bow(z, x) * max(0, 1 - abs(x - (x > 0 ? front : rear)) / 0.26);
  const nose = (y, z) => front + bow(z, 1) - 0.13 * (y - 0.66);
  const tail = (y, z) => rear - bow(z, -1);
  const pillar = twoDoor ? -0.58 : -0.238;
  const hinge = 0.79;
  const archR = 0.357,
    hubY = 0.309;
  const windowZ = (x, y) => 0.781 - (y - base(x)) * 0.363;
  const roofFront = twoDoor ? 0.161 : 0.207,
    roofRear = wagon ? -1.819 : compact ? -1.122 : -0.939;
  const rearFoot = wagon ? rear + 0.035 : compact ? rear + 0.228 : -1.683;
  const archSide = (x, y, s, d = 0) => [x, y, s * (skin(x, y) + d)];
  const sidePoint = (x, y, s, d = 0) => [x, y, s * (windowZ(x, y) + d)];
  const badge = (builder, p, r, axis) => {
    const [x, y, z] = p;
    const step = (h) => (axis === 'y' ? [x, y + h, z] : [x - h, y, z]);
    builder.disc(chrome, p, r, 0.009, axis);
    builder.disc(gap, step(0.004), r * 0.935, 0.006, axis);
    builder.disc(white, step(0.008), r * 0.66, 0.003, axis);
    for (const a of [0, Math.PI])
      builder.disc(blue, step(0.01), r * 0.66, 0.003, axis, 10, Math.PI / 2, a);
  };

  function wing(target, x0, x1, s, arch = null) {
    // At the cutout the body follows a semicircle and a short vertical return.
    function sample(t) {
      if (arch === null) return [lerp(x0, x1, t), 0.173];
      const a = (1 - t) * Math.PI;
      return [arch + archR * cos(a), hubY + archR * sin(a)];
    }
    const steps = arch === null ? 14 : 40;
    const point = (u, v) => {
      const [x, y] = sample(u);
      const h = base(x),
        yy = lerp(y, h, v);
      const distance = Math.hypot(abs(x) - 1.35, max(0, yy - hubY));
      const flare = 0.012 * max(0, 1 - (distance - archR) / 0.095) ** 2;
      return archSide(x, yy, s, flare);
    };
    // Las normales se calculan sobre la superficie de la aleta. La densidad
    // de triángulos varía mucho cerca de los extremos del paso de rueda.
    const wingZ = (x, y) => {
      const dist = Math.hypot(abs(x) - 1.35, max(0, y - hubY));
      return s * (skin(x, y) + 0.012 * max(0, 1 - (dist - archR) / 0.095) ** 2);
    };
    const normal = compact
      ? (x, y) => {
          const h = 0.012;
          const dx = wingZ(x + h, y) - wingZ(x - h, y);
          const dy = wingZ(x, y + h) - wingZ(x, y - h);
          const scale = Math.hypot(dx, dy, 2 * h);
          return [-dx / scale, -dy / scale, (2 * h) / scale];
        }
      : undefined;
    if (compact && arch === null && x0 !== rear && x1 !== front) {
      // Faldones sin pintar, con el mismo remate que la parte inferior del paragolpes.
      const split = (u) => (0.286 - 0.173) / (base(sample(u)[0]) - 0.173);
      target.patch(skirt, steps, 5, (u, v) => point(u, v * split(u)));
      target.patch(paint, steps, 17, (u, v) => point(u, lerp(split(u), 1, v)), normal);
    } else target.patch(paint, steps, 18, point, normal);
    target.patch(paint, steps, 3, (u, v) => {
      const [x] = sample(u);
      return mix(point(u, 1), [x, base(x) + 0.009, s * (width(x) - 0.087)], v);
    });
    if (arch !== null) {
      target.patch(black, steps, 1, (u, v) => {
        const p = point(u, 0);
        return mix(p, [p[0], p[1], s * 0.555], v);
      });
      target.tube(
        paint,
        Array.from({ length: steps + 1 }, (_, i) => point(i / steps, 0)),
        0.011
      );
      for (const x of [x0, x1])
        target.tube(paint, [archSide(x, 0.18, s), archSide(x, hubY, s, 0.012)], 0.01);
      // Full-height wheel wells, clipped to stop at the chassis.
      target.patch(black, steps, 1, (u, v) => {
        const [x, y] = sample(u);
        return [x, lerp(0.184, y, v), s * 0.557];
      });
    } else {
      const bumper = x0 === rear || x1 === front;
      const strip = (x) => (bumper ? 0.442 : (compact ? 0.502 : 0.47) - 0.025 * x);
      target.patch(trim, 18, 5, (u, v) => {
        const x = lerp(x0, x1, u),
          y = strip(x) + (v - 0.5) * (bumper ? 0.096 : 0.061);
        return archSide(x, y, s, (bumper ? 0.014 : 0.009) + 0.011 * sin(v * Math.PI));
      });
      if (!bumper)
        target.tube(black, [archSide(x0, 0.195, s, 0.005), archSide(x1, 0.195, s, 0.005)], 0.014);
    }
  }

  for (const s of [-1, 1]) {
    const door = hinged(s > 0 ? 'door-left' : 'door-right', [hinge, 0.555, s * 0.798], 'y', s * 1.05);
    const rearEdge = -1.35 + archR,
      forwardEdge = 1.35 - archR;
    wing(b, rear, -1.35 - archR, s);
    wing(b, -1.35 - archR, rearEdge, s, -1.35);
    wing(b, rearEdge, pillar, s);
    wing(door, pillar, hinge, s);
    wing(b, hinge, forwardEdge, s);
    wing(b, forwardEdge, 1.35 + archR, s, 1.35);
    wing(b, 1.35 + archR, front, s);
    // Door cards, shut lines, separate handles and a low sill.
    door.patch(lining, 4, 4, (u, v) => {
      const x = lerp(pillar, hinge, u);
      return [x, lerp(0.22, base(x), v), s * 0.751];
    });
    const centerX = (pillar + hinge) * 0.5;
    door.box(leather, [centerX, 0.553, s * 0.749], [hinge - pillar - 0.1, 0.371, 0.038], 0.017);
    door.box(black, [centerX, 0.539, s * 0.714], [0.362, 0.069, 0.083], 0.023);
    door.tube(
      trim,
      [
        [centerX + 0.14, 0.51, s * 0.702],
        [centerX + 0.2, 0.571, s * 0.698],
        [centerX + 0.257, 0.68, s * 0.72],
      ],
      0.018,
      true
    );
    door.box(chrome, [centerX + 0.112, 0.685, s * 0.723], [0.095, 0.019, 0.015], 0.006);
    door.disc(black, [hinge - 0.164, 0.368, s * 0.73], 0.077, 0.018);
    for (const x of [pillar, hinge]) {
      door.patch(paint, 16, 1, (u, v) => {
        const y = lerp(0.181, base(x), u);
        return mix(archSide(x, y, s), [x, y, s * 0.751], v);
      });
      door.tube(
        gap,
        Array.from({ length: 13 }, (_, i) => archSide(x, lerp(0.209, base(x), i / 12), s, 0.002)),
        0.005
      );
    }
    b.box(skirt, [0, 0.184, s * 0.797], [1.99, 0.052, 0.09], 0.019);
    if (!twoDoor)
      b.tube(
        gap,
        [
          [-1.23, 0.936],
          [-1.22, 0.84],
          [-1.16, 0.71],
          [-1.105, 0.581],
          [-0.99, 0.393],
          [-0.94, 0.229],
        ].map(([x, y]) => archSide(x, y, s, 0.007)),
        0.005,
        true
      );
    const handle = (panel, x) => {
      const y = base(x) - (compact ? 0.105 : 0.171),
        z = s * (skin(x, y) + 0.006);
      panel.box(black, [x, y, z], [0.164, 0.052, 0.025], 0.013);
      panel.box(trim, [x, y + 0.009, z + s * 0.014], [0.141, 0.023, 0.016], 0.007);
      panel.disc(chrome, [x + 0.06, y - 0.008, z + s * 0.016], 0.006, 0.005, 'z', 8);
    };
    handle(door, pillar + 0.132);
    if (!twoDoor) handle(b, -1.04);
    b.box(
      amber,
      [0.917, compact ? 0.565 : 0.659, s * (skin(0.917, compact ? 0.565 : 0.659) + 0.005)],
      compact ? [0.088, 0.024, 0.021] : [0.066, 0.029, 0.019],
      0.008
    );
    // Side glazing and Hofmeister kink.
    const drawWindow = (target, lt, rt, rb, lb, kink = false) => {
      const at = (u, v) => {
        const [x, y] = mix(mix(lt, rt, u), mix(lb, rb, u), v);
        return sidePoint(x, y, s);
      };
      // La ventanilla delantera del lado visible está bajada en la referencia.
      if (!compact || kink || s < 0) target.patch(kink ? quarterGlass : glass, 12, 5, at);
      for (const j of [0, 1]) {
        target.tube(
          black,
          Array.from({ length: 11 }, (_, i) => at(i / 10, j)),
          0.013
        );
        if (j === 0 && kink) continue;
        target.tube(
          black,
          Array.from({ length: 6 }, (_, i) => at(j, i / 5)),
          0.014
        );
      }
    };
    const q = top - 0.055,
      a = base(hinge) + 0.025;
    drawWindow(
      door,
      [pillar + 0.022, q],
      [roofFront - 0.017, q - 0.018],
      [hinge - 0.055, a],
      [pillar + 0.022, base(pillar) + 0.02]
    );
    if (!cab) {
      const back = wagon ? -1.869 : compact ? -1.47 : -1.286;
      const backTop = wagon ? roofRear + 0.099 : roofRear + 0.079;
      const kinkY = base(back) + 0.098;
      const lower = [back + 0.086, base(back) + 0.017];
      drawWindow(
        b,
        [backTop, q - 0.013],
        [pillar - 0.045, q],
        [pillar - 0.045, base(pillar) + 0.017],
        lower,
        true
      );
      b.patch(quarterGlass, 4, 5, (u, v) => {
        const [x, y] = mix(mix([backTop, q - 0.013], lower, v), [back, kinkY], u);
        return sidePoint(x, y, s);
      });
      const hoodLine = [[backTop, q - 0.013], [back, kinkY], lower];
      b.tube(
        black,
        hoodLine.map(([x, y]) => sidePoint(x, y, s, 0.004)),
        0.016
      );
      if (wagon) {
        b.tube(
          paint,
          [sidePoint(-1.203, base(-1.203) + 0.01, s, 0.012), sidePoint(-1.193, q - 0.003, s, 0.007)],
          0.035
        );
        b.tube(
          trim,
          [
            [-1.733, 1.376, 0.511 * s],
            [-1.629, 1.431, 0.511 * s],
            [-1.488, 1.436, 0.511 * s],
            [-0.202, 1.436, 0.504 * s],
            [-0.112, 1.428, 0.507 * s],
            [0.004, 1.376, 0.51 * s],
          ],
          0.016,
          true
        );
      }
      if (!twoDoor || wagon) {
        const x = wagon ? -1.14 : -0.987;
        b.tube(
          black,
          [sidePoint(x, base(x) + 0.018, s, 0.008), sidePoint(x - 0.005, q - 0.012, s, 0.008)],
          0.018
        );
      }
      b.patch(black, 1, 4, (u, v) =>
        sidePoint(lerp(pillar - 0.055, pillar + 0.012, u), lerp(base(pillar), q, v), s, 0.002)
      );
      // C-pillar and rear quarter panel.
      b.patch(paint, 8, 7, (u, v) => {
        const [x, y] = mix(
          mix([rearFoot, base(rearFoot) + 0.01], [roofRear, top - 0.038], v),
          mix([back, kinkY], [backTop, q - 0.013], v),
          u
        );
        return sidePoint(x, y, s, -0.004);
      });
      b.patch(paint, 8, 4, (u, v) => {
        const [x, y] = mix(
          mix([rearFoot, base(rearFoot) + 0.01], [back, kinkY], v),
          mix(lower, [back, kinkY], v),
          u
        );
        return sidePoint(x, y, s, -0.002);
      });
      b.patch(paint, 14, 5, (u, v) => {
        const x = lerp(roofRear, roofFront, u);
        const y = lerp(lerp(q - 0.017, q - 0.021, u), top - 0.038 - u * 0.009, v);
        return sidePoint(x, y, s, 0.014 * sin(Math.PI * v));
      });
      b.tube(
        paint,
        [
          [roofRear, top - 0.038],
          [roofFront, top - 0.047],
        ].map(([x, y]) => sidePoint(x, y, s)),
        0.014
      );
      b.tube(
        black,
        [sidePoint(roofRear + 0.02, top - 0.067, s, 0.009), sidePoint(roofFront, top - 0.077, s, 0.009)],
        0.008
      );
    } else {
      b.box(lining, [-0.965, 0.951, s * 0.6], [0.782, 0.044, 0.28], 0.022);
    }
    const ax = (u) => mix([hinge + 0.058, a - 0.011], [roofFront, top - 0.045], u);
    b.tube(
      paint,
      Array.from({ length: 9 }, (_, i) => sidePoint(...ax(i / 8), s)),
      0.037
    );
    b.tube(
      black,
      Array.from({ length: 9 }, (_, i) => sidePoint(...ax(i / 8), s, 0.021)),
      0.015
    );
    for (const [panel, l, h] of [
      [b, rearFoot, pillar],
      [door, pillar, hinge],
    ]) {
      panel.patch(trim, 15, 2, (u, v) => {
        const x = lerp(l, h, u);
        return mix(
          [x, base(x) + 0.007, s * (width(x) - 0.086)],
          sidePoint(x, base(x) + 0.022, s, 0.018),
          v
        );
      });
      panel.tube(
        black,
        Array.from({ length: 15 }, (_, i) => {
          const x = lerp(l, h, i / 14);
          return sidePoint(x, base(x) + 0.014, s, 0.015);
        }),
        0.009
      );
    }
    // Side mirror and triangular mounting shoe.
    door.patch(black, 2, 2, (u, v) => {
      const [x, y] = mix([lerp(0.561, 0.752, u), a], [0.582, a + 0.111], v);
      return sidePoint(x, y, s, 0.012);
    });
    door.tube(
      black,
      [
        [0.627, a + 0.035, 0.778 * s],
        [0.613, a + 0.06, 0.915 * s],
      ],
      0.028
    );
    door.box(black, [0.603, a + 0.092, 0.932 * s], [0.117, 0.106, 0.197], 0.046, [0, s * -0.17, 0]);
    door.box(
      paint,
      [0.623, a + 0.103, 0.931 * s],
      compact ? [0.112, 0.11, 0.201] : [0.102, 0.098, 0.197],
      compact ? 0.033 : 0.043,
      [0, s * -0.17, 0]
    );
    door.box(lampCore, [0.548, a + 0.093, 0.932 * s], [0.011, 0.076, 0.148], 0.004, [0, s * -0.17, 0]);
    door.finish();
    // Cabin, split headrests and steering column.
    for (const x of [-0.02, -0.829]) {
      b.box(leather, [x, 0.459, 0.386 * s], [0.455, 0.152, 0.482], 0.058);
      b.box(leather, [x - 0.184, 0.715, 0.386 * s], [0.148, 0.55, 0.47], 0.07, [0, 0, 0.165]);
      b.box(leather, [x - 0.236, 1.046, 0.386 * s], [0.131, 0.183, 0.263], 0.061, [0, 0, 0.09]);
      b.box(lining, [x - 0.23, 0.971, 0.386 * s], [0.06, 0.082, 0.182]);
    }
  }
  b.box(lining, [0, 0.221, 0], [1.981, 0.072, 1.527], 0.024);
  b.box(black, [0.651, 0.769, 0], [0.319, 0.219, 1.491], 0.096);
  b.box(trim, [-0.096, 0.45, 0], [1.182, 0.239, 0.23], 0.038);
  b.tube(
    black,
    Array.from({ length: 33 }, (_, i) => [
      0.342 - 0.067 * sin((i * tau) / 32),
      0.799 + 0.163 * sin((i * tau) / 32),
      -0.376 + 0.177 * cos((i * tau) / 32),
    ]),
    0.018
  );
  b.box(black, [0.378, 0.8, -0.376], [0.071, 0.102, 0.164], 0.034);
  b.box(lining, [-1.493, 0.783, 0], [0.685, 0.205, 1.45], 0.04);

  if (compact) {
    // Retrovisor interior, parasoles y tablero visibles por la ventanilla abierta.
    b.tube(
      black,
      [
        [0.307, 1.281, 0],
        [0.219, 1.226, 0],
      ],
      0.013
    );
    b.box(black, [0.215, 1.213, 0], [0.041, 0.066, 0.235], 0.019, [0, 0.06, 0]);
    b.box(lampCore, [0.191, 1.213, 0], [0.008, 0.052, 0.213], 0.003, [0, 0.06, 0]);
    for (const s of [-1, 1]) {
      b.box(lining, [0.072, 1.297, s * 0.354], [0.162, 0.026, 0.356], 0.011);
      b.box(black, [0.522, 0.788, s * 0.588], [0.056, 0.066, 0.16], 0.015);
      for (let j = 0; j < 4; j++)
        b.box(trim, [0.491, 0.768 + j * 0.013, s * 0.588], [0.009, 0.007, 0.13]);
      b.box(black, [-0.59, 1.01, s * 0.647], [0.036, 0.56, 0.027], 0.01, [0, 0, -0.06]);
      b.tube(
        black,
        [
          [0.394, 0.703, s * 0.618],
          [0.367, 0.717, s * 0.229],
        ],
        0.013
      );
    }
    b.box(trim, [0.139, 0.595, 0], [0.04, 0.115, 0.038], 0.012, [0, 0, -0.08]);
    b.box(black, [0.142, 0.656, 0], [0.059, 0.063, 0.056], 0.022);
  }
  // Crown of the roof and curved front/rear screens.
  const roofPoint = (u, v) => {
    const z = 2 * v - 1,
      x = lerp(roofRear, roofFront, u) + (compact ? 0.044 * (1 - z * z) * (2 * u - 1) : 0),
      y = top - 0.038 - u * 0.009;
    return [
      x,
      y + (compact ? 0.04 : 0.031) * (1 - z * z) + (compact ? 0.023 : 0.011) * sin(u * Math.PI),
      z * windowZ(x, y),
    ];
  };
  if (!cab) {
    b.patch(paint, 17, 20, roofPoint);
    for (const v of [0.031, 0.969])
      b.tube(
        trim,
        Array.from({ length: 14 }, (_, i) => roofPoint(i / 13, v)),
        0.006
      );
  }
  for (const u of cab ? [1] : [0, 1]) {
    const x = u ? hinge + 0.058 : rearFoot;
    const wind = (t, v) => {
      const z = 2 * v - 1;
      const point = mix([x, base(x) + 0.015, z * windowZ(x, base(x) + 0.014)], roofPoint(u, v), t);
      point[0] += (u ? 1 : -1) * (0.039 * sin(Math.PI * t) + 0.046 * (1 - t)) * (1 - z * z);
      point[1] += 0.011 * (1 - z * z) * (1 - t);
      return point;
    };
    b.patch(u ? windscreen : quarterGlass, 14, 28, wind);
    for (const edge of [0, 1]) {
      b.tube(
        black,
        Array.from({ length: 17 }, (_, i) => wind(edge, i / 16)),
        cab && edge ? 0.024 : 0.014
      );
      b.tube(
        black,
        Array.from({ length: 9 }, (_, i) => wind(i / 8, edge)),
        0.015
      );
    }
    if (compact && !u) {
      // Brazo del limpia trasero y línea de junta del portón.
      const rearWiper = (a, v) => {
        const p = wind(a, v);
        p[0] -= 0.014;
        return p;
      };
      b.disc(black, rearWiper(0.09, 0.49), 0.028, 0.031, 'x', 12);
      b.tube(black, [rearWiper(0.09, 0.49), rearWiper(0.179, 0.39), rearWiper(0.175, 0.255)], 0.013);
      b.tube(
        trim,
        Array.from({ length: 10 }, (_, i) => rearWiper(0.171, 0.134 + 0.03 * i)),
        0.011
      );
      b.tube(
        gap,
        Array.from({ length: 19 }, (_, i) => lid(rear + 0.032, (i - 9) / 9)),
        0.005
      );
    }
    if (u)
      for (const start of [0.068, 0.495]) {
        b.tube(black, [wind(0.035, start + 0.28), wind(0.083, start + 0.091), wind(0.08, start)], 0.008);
        b.tube(
          trim,
          Array.from({ length: 9 }, (_, i) => wind(0.085, start + i * 0.0435)),
          0.009
        );
      }
  }
  const hood = hinged('hood', [0.877, 0.885, 0], 'z', 1.084);
  function lid(x, z) {
    const y = base(x) + 0.009 + 0.028 * (1 - z * z);
    const w = width(x) - 0.087;
    return [edge(x, y, z * w), y, z * w];
  }
  for (const s of [-1, 1]) {
    const cutoff = (x) => lerp(0.758, 0.867, (x - 0.858) / (front - 0.858));
    const hoodPoint = (u, v) => {
      const x = lerp(0.858, front, u),
        z = lerp(0, cutoff(x), v);
      const p = lid(x, s * z);
      const ridge = compact ? 0.485 - u * 0.102 : 0.13 + u * 0.247;
      p[1] += 0.011 * max(0, 1 - abs(z - ridge) * 10);
      return p;
    };
    hood.patch(paint, 17, 30, hoodPoint);
    // Moulded acoustic pad and stiffening ribs on the inside of the bonnet.
    const underside = (u, v) => {
      const p = hoodPoint(lerp(0.086, 0.905, u), v * (0.882 + 0.035 * sin(Math.PI * u)));
      p[1] -= 0.019;
      return p;
    };
    hood.patch(lining, 15, 12, underside);
    for (const t of [0, 1]) {
      hood.tube(
        trim,
        Array.from({ length: 11 }, (_, i) => underside(i / 10, t)),
        0.011
      );
      hood.tube(
        trim,
        Array.from({ length: 11 }, (_, i) => underside(t, i / 10)),
        0.011
      );
    }
    hood.tube(
      trim,
      Array.from({ length: 12 }, (_, i) => underside(i / 11, 0.92 - (0.82 * i) / 11)),
      0.009
    );
    hood.tube(
      gap,
      Array.from({ length: 17 }, (_, i) => hoodPoint(i / 16, 1)),
      0.0055
    );
    b.patch(paint, 17, 5, (u, v) => {
      const x = lerp(0.858, front, u);
      return lid(x, s * lerp(cutoff(x), 1, v));
    });
    hood.tube(black, [hoodPoint(0, 0), hoodPoint(0, 1)], 0.006);
    hood.tube(
      gap,
      Array.from({ length: 15 }, (_, i) => hoodPoint(1, i / 14)),
      0.005
    );
  }
  badge(hood, [2.016, 0.765, 0], 0.046, 'y');
  hood.finish();
  b.patch(paint, 16, 14, (u, v) => lid(lerp(rear, rearFoot, u), 2 * v - 1));
  b.box(black, [1.503, 0.263, 0], [1.239, 0.077, 1.232], 0.03);
  for (const s of [-1, 1]) {
    b.box(black, [1.367, 0.542, 0.562 * s], [1.102, 0.301, 0.073], 0.03);
    b.box(trim, [1.313, 0.683, 0.536 * s], [0.342, 0.091, 0.202], 0.03);
  }
  // End panels and wraparound bumper mouldings.
  // The Compact has a graphite valance, blank fog-lamp apertures and black grilles.
  const valance = compact ? make(0x212932, 0.16, 0.52) : paint;
  const kidneyFrame = compact ? make(0x030507, 0.6, 0.35) : chrome;
  const headlight = compact
    ? make(0x344245, 0.26, 0.16, {
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
        envMapIntensity: 0.46,
      })
    : lens;
  const blinker = compact ? make(0xa44204, 0.21, 0.26) : amber;
  const fascia = (dir, y, z, offset = 0) => [(dir > 0 ? nose : tail)(y, z) + dir * offset, y, z];
  const band = (mat, dir, y0, y1, z0, z1, offset, convex = 0) => {
    b.patch(mat, 20, 5, (u, v) =>
      fascia(dir, lerp(y0, y1, v), lerp(z0, z1, u), offset + convex * sin(v * Math.PI))
    );
  };
  for (const d of [1, -1]) {
    const x = d === 1 ? front : rear,
      y0 = base(x) + 0.008;
    b.patch(paint, 26, 10, (u, v) => {
      const y = lerp(0.179, y0, v),
        z = (2 * u - 1) * skin(x, y);
      const p = fascia(d, y, z);
      const side = abs(z) / skin(x, y);
      p[0] = lerp(p[0], x, side ** 14);
      p[1] += 0.028 * (1 - (2 * u - 1) ** 2) * v ** 16;
      return p;
    });
    const depth = (y) =>
      profile(y, [
        [0.146, 0.029],
        [0.173, 0.034],
        [0.186, 0.026],
        [0.201, 0.024],
        [0.214, 0.03],
        [0.293, 0.029],
        [0.347, 0.041],
        [0.366, 0.05],
        [0.384, 0.047],
        [0.394, 0.048],
        [0.405, 0.058],
        [0.452, 0.064],
        [0.477, 0.059],
        [0.493, 0.048],
        [0.511, 0.044],
        [0.521, 0.023],
        [0.528, 0.002],
      ]);
    for (const [a, c, mat] of [
      [0.146, 0.19, black],
      [0.19, 0.391, d === 1 ? valance : paint],
      [0.391, 0.493, trim],
      [0.493, 0.526, paint],
    ]) {
      b.patch(mat, 44, 7, (u, v) => {
        const y = lerp(a, c, v),
          side = abs(2 * u - 1);
        const z = lerp(-1, 1, u) * (width(x) + 0.005 + (mat === trim ? 0.019 : 0));
        const p = fascia(d, y, z, depth(y));
        p[0] = lerp(p[0], x, side ** 18);
        return p;
      });
    }
    band(gap, d, 0.518, 0.536, -0.713, 0.713, 0.008);
    for (const s of [-1, 1]) {
      const z = width(x) * s;
      if (compact && d === 1) {
        // Continue the unpainted lower bumper round to the wheel arch.
        b.patch(valance, 15, 8, (u, v) => {
          const xx = lerp(front, 1.35 + archR, u);
          const y = lerp(0.184, 0.394, v);
          const flare = 0.014 * max(0, 1 - (xx - 1.35 - archR) / 0.095) ** 2;
          const p = archSide(xx, y, s, 0.01 + flare + 0.004 * sin(Math.PI * v));
          p[2] = lerp(s * (width(front) + 0.005), p[2], min(1, u * 7));
          return p;
        });
      }
      b.patch(black, 12, 2, (u, v) => {
        const xx = lerp(x, d * 1.707, u);
        return [xx, 0.147 + 0.039 * v, s * (width(xx) - 0.005 + 0.012 * v)];
      });
      b.patch(black, 8, 2, (u, v) => [lerp(x, d * 1.707, u), 0.163, lerp(0, z, v)]);
    }
  }
  band(compact ? gap : black, 1, 0.215, 0.347, -0.416, 0.416, 0.043);
  for (let i = 0; i < 5; i++) {
    const y = 0.224 + i * 0.028;
    band(trim, 1, y, y + 0.009, -0.404, 0.404, 0.048, 0.004);
  }
  for (const s of [-1, 1]) {
    // Recessed fog lamps and cooling ducts.
    const inset = (y, z, h, w, offset, m) => {
      const a = s * z;
      b.box(m, [nose(y, a) + offset, y, a], [0.018, h, w], min(0.009, h / 3), [0, s * 0.181, 0]);
    };
    if (compact) {
      // Aberturas enrasadas que acompañan la curvatura del faldón de serie.
      const duct = (mat, h, w, offset) => {
        b.patch(mat, 14, 7, (u, v) => {
          const y = 0.281 + h * (v - 0.5);
          const z = s * (0.516 + (u - 0.5) * w * (1 - 0.055 * (2 * v - 1) ** 6));
          const p = fascia(1, y, z, 0.029 + 0.012 * max(0, (y - 0.293) / 0.054) + offset);
          p[0] = lerp(p[0], front, (abs(z) / (width(front) + 0.005)) ** 18);
          return p;
        });
      };
      duct(trim, 0.102, 0.2, 0.004);
      duct(gap, 0.086, 0.185, 0.006);
      band(black, 1, 0.246, 0.316, s * 0.468, s * 0.475, 0.038);
    } else {
      inset(0.276, 0.47, 0.108, 0.076, 0.038, black);
      inset(0.276, 0.598, 0.118, 0.165, 0.037, trim);
      inset(0.276, 0.598, 0.086, 0.14, 0.046, lampCore);
      for (let i = 0; i < 9; i++) inset(0.276, 0.536 + 0.015 * i, 0.079, 0.003, 0.055, chrome);
      inset(0.284, 0.707, 0.08, 0.019, 0.016, trim);
    }
    // Paired rounded kidney frames, slightly broader along the top edge.
    const kidney = (u, size, depth) => {
      const round = (x) => Math.sign(x) * abs(x) ** (compact ? 0.38 : 0.48);
      const a = tau * u,
        y = round(sin(a)),
        z = round(cos(a));
      if (compact) {
        return fascia(
          1,
          0.635 + 0.091 * size * y,
          s * (0.128 + 0.12 * size * z * (1 + 0.022 * y)),
          depth
        );
      }
      return fascia(1, 0.632 + 0.074 * size * y, s * (0.13 + 0.113 * size * z * (1 + 0.06 * y)), depth);
    };
    b.patch(gap, 36, 1, (u, v) => kidney(u, 0.99 * v, 0.014));
    b.patch(kidneyFrame, 36, 6, (u, v) => kidney(u, 0.859 + 0.16 * v, 0.023 + 0.008 * sin(v * Math.PI)));
    b.patch(trim, 36, 2, (u, v) => kidney(u, 0.857, 0.016 + 0.007 * v));
    for (let i = 0; i < 8; i++) {
      const z = s * (0.05 + i * 0.023),
        x = nose(0.633, z) + 0.021;
      b.box(
        compact ? black : trim,
        [x, 0.633, z],
        [0.015, (compact ? 0.133 : 0.104) + (i > 0 && i < 7 ? 0.017 : 0), 0.009],
        0.002,
        [0, 0, 0.115]
      );
    }
    // A dark rectangular housing, two circular reflectors and a fluted cover.
    const lamp = (u, v, offset) => {
      const z = lerp(0.263, 0.66, u),
        y = compact
          ? lerp(0.555 + 0.004 * u, 0.724 - 0.018 * u, v)
          : lerp(0.561 + 0.008 * u, 0.703 - 0.008 * u, v);
      return fascia(1, y, z * s, offset);
    };
    b.patch(black, 18, 3, (u, v) => lamp(u, v, 0.013));
    for (const z of [0.365, 0.551]) {
      const cent = lamp((z - 0.263) / 0.397, 0.506, 0.017);
      const ring = (r, k, depth, mat) => {
        b.patch(mat, 32, 1, (u, v) => {
          const a = tau * u,
            rad = lerp(r, k, v),
            y = cent[1] + rad * sin(a),
            zz = cent[2] + rad * cos(a);
          return fascia(1, y, zz, depth);
        });
      };
      ring(0, 0.06, 0.018, gap);
      ring(0.053, 0.06, 0.021, compact ? trim : reflector);
      b.patch(reflector, 28, 5, (u, v) => {
        const a = tau * u,
          rad = 0.012 + 0.041 * v;
        return fascia(
          1,
          cent[1] + rad * sin(a),
          cent[2] + rad * cos(a),
          0.019 + 0.013 * v * v + (compact ? 0.0007 * sin(12 * a) * v : 0)
        );
      });
      ring(0.016, 0.019, 0.027, compact ? trim : chrome);
      ring(0.001, 0.016, 0.026, lampCore);
      ring(0.001, 0.005, 0.028, compact ? reflector : white);
    }
    b.patch(headlight, 18, compact ? 4 : 2, (u, v) =>
      lamp(u, v, 0.035 + (compact ? 0.003 * sin(Math.PI * v) : 0))
    );
    for (let i = 0; i < 27; i++) {
      const u = (i + 0.45) / 27;
      b.patch(compact ? headlight : lens, 1, 1, (t, v) =>
        lamp(u + 0.004 * t, lerp(0.054, 0.946, v), compact ? 0.039 : 0.037)
      );
    }
    b.tube(gap, [lamp(0, 0, 0.021), lamp(0.5, 0, 0.021), lamp(1, 0, 0.021)], 0.006);
    b.tube(gap, [lamp(0, 1, 0.021), lamp(0.5, 1, 0.021), lamp(1, 1, 0.021)], 0.006);
    const signal = (u, v, offset) => {
      const y = compact ? 0.559 + 0.145 * v - 0.015 * u * u * v : 0.57 + 0.122 * v,
        z = 0.661 + u * 0.077;
      const p = fascia(1, y, s * z, compact ? 0.035 - 0.017 * u : 0.018);
      p[0] -= 0.036 * u * u;
      p[2] += s * (0.033 * u + 0.014 * v * u + offset);
      return p;
    };
    b.patch(blinker, 10, 3, (u, v) => signal(u, v, 0));
    if (compact) {
      b.patch(amber, 24, 5, (u, v) => {
        const point = signal(0.57 + 0.3 * v * cos(tau * u), 0.426 + 0.24 * v * sin(tau * u), 0.002);
        point[0] += 0.001 + 0.005 * (1 - v * v);
        return point;
      });
    }
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.32) / 8;
      b.patch(lens, 1, 1, (t, v) => signal(u + 0.026 * t, lerp(0.075, 0.925, v), 0.003));
    }
    for (let j = 0; j < 7; j++) {
      const u = (j + 0.55) / 7;
      b.patch(lens, 1, 1, (t, v) => {
        const p = signal(1, v, 0.004);
        return mix(p, archSide((compact ? 1.976 : 1.947) + 0.026 * v, p[1], s, 0.021), u + t * 0.028);
      });
    }
    b.patch(blinker, 6, 3, (u, v) => {
      const p = signal(1, v, 0);
      return mix(p, archSide((compact ? 1.976 : 1.947) + 0.026 * v, p[1], s, 0.017), u);
    });
    for (const v of [0, 1]) {
      const p = signal(1, v, 0);
      b.tube(
        black,
        [
          signal(0, v, 0),
          signal(0.55, v, 0),
          p,
          archSide((compact ? 1.976 : 1.947) + 0.026 * v, p[1], s, 0.018),
        ],
        0.005
      );
    }
    b.tube(black, [signal(0, 0, 0), signal(0, 1, 0)], 0.005);
    // Rear light cluster following the rear quarter curve.
    const taillight = (u, v, offset) => {
      const y = lerp(0.611 + 0.018 * u, 0.796 + 0.007 * u, v);
      if (u <= 0.8) return fascia(-1, y, s * lerp(0.369, 0.754, u / 0.8), offset);
      const side = lerp(rear, rear + 0.152, (u - 0.8) * 5);
      const p = archSide(side, y, s, offset * 0.52);
      p[0] -= 0.014 * (1 - u) * 5;
      return p;
    };
    for (const [u0, u1, v0, v1, mat] of [
      [0, 1, 0, 1, gap],
      [0.016, 0.983, 0.043, 0.522, red],
      [0.016, 0.272, 0.554, 0.963, white],
      [0.275, 0.613, 0.554, 0.963, red],
      [0.618, 0.983, 0.554, 0.963, amber],
    ]) {
      b.patch(mat, 16, 3, (u, v) =>
        taillight(lerp(u0, u1, u), lerp(v0, v1, v), mat === gap ? 0.009 : 0.019)
      );
    }
    for (const v of [0.203, 0.372, 0.691, 0.874])
      b.patch(lens, 24, 1, (u, k) => taillight(u, lerp(v, v + 0.015, k), 0.022));
    b.tube(
      gap,
      [fascia(-1, 0.582, 0.349 * s, 0.008), fascia(-1, 0.842, 0.358 * s, 0.006), lid(rear, 0.675 * s)],
      0.005
    );
    b.tube(
      gap,
      [lid(rear, 0.675 * s), lid(lerp(rear, rearFoot, 0.54), 0.742 * s), lid(rearFoot, 0.793 * s)],
      0.005
    );
    b.box(red, [tail(0.327, 0.546 * s) - 0.038, 0.32, s * 0.546], [0.02, 0.04, 0.166], 0.009, [
      0,
      -s * 0.083,
      0,
    ]);
  }
  badge(b, [rear - 0.041, 0.835, 0], 0.044, 'x');
  b.box(trim, [rear - 0.058, 0.746, 0], [0.052, 0.032, 0.372], 0.01);
  b.disc(chrome, [rear - 0.014, 0.168, -0.491], 0.04, 0.144, 'x', 18);
  b.disc(gap, [rear - 0.087, 0.168, -0.491], 0.034, 0.009, 'x', 18);

  // Fictional display plate. Built from strokes, never from a real number.
  for (const d of [-1, 1]) {
    const x = d > 0 ? nose(0.43, 0) + 0.064 : tail(0.644, 0) - 0.022,
      y = d > 0 ? 0.435 : 0.648;
    b.box(black, [x, y, 0], [0.023, 0.13, 0.546], 0.01);
    b.box(white, [x + d * 0.013, y, 0], [0.014, 0.109, 0.516], 0.005);
    b.box(blue, [x + d * 0.021, y, 0.238 * d], [0.003, 0.103, 0.036]);
    const letters = ['abcde', 'abcfg', 'abcdef'];
    const strokes = {
      a: [0, 1, 1, 1],
      b: [0, 0.5, 1, 0.5],
      c: [0, 0, 1, 0],
      d: [0, 0.5, 0, 1],
      e: [0, 0, 0, 0.5],
      f: [1, 0, 1, 0.5],
      g: [1, 0.5, 1, 1],
    };
    for (const [i, symbol] of letters.entries()) {
      for (const char of symbol) {
        const [u, v, k, l] = strokes[char];
        b.box(
          gap,
          [
            x + d * 0.022,
            y + 0.074 * ((v + l) * 0.5 - 0.5),
            d * (0.077 - i * 0.061 - 0.041 * (u + k) * 0.5),
          ],
          [0.005, 0.009 + 0.074 * abs(v - l), 0.009 + 0.041 * abs(u - k)]
        );
      }
    }
  }
  b.finish();

  // A single wheel assembly is instanced by cloning its meshes, sharing buffers.
  const wheel = new THREE.Group(),
    w = panelBuilder(wheel);
  wheel.name = 'wheel';
  const revolve = (mat, sections, steps = 48) => {
    w.patch(mat, steps, sections.length - 1, (u, v) => {
      const [r, z] = sections[Math.round(v * (sections.length - 1))];
      return [cos(u * tau) * r, sin(u * tau) * r, z];
    });
  };
  const radial = rims === 'radial';
  const lip = radial ? 0.216 : rims === 'sport' ? 0.228 : rims === 'mesh' ? 0.214 : 0.202;
  if (radial) {
    // Rounded tread shoulders and circumferential grooves under the fenders.
    const tread = [
      [lip, -0.094],
      [0.26, -0.105],
      [0.293, -0.096],
      [0.309, -0.088],
      [0.315, -0.074],
    ];
    for (const z of [-0.056, -0.019, 0.019, 0.056]) {
      tread.push([0.315, z - 0.005], [0.308, z - 0.003], [0.308, z + 0.003], [0.315, z + 0.005]);
    }
    tread.push(
      [0.315, 0.074],
      [0.311, 0.086],
      [0.303, 0.094],
      [0.28, 0.104],
      [0.25, 0.107],
      [0.226, 0.104],
      [lip, 0.096]
    );
    revolve(black, tread, 72);
    const shoulder = [
      [0.3152, 0.061],
      [0.3152, 0.074],
      [0.3112, 0.086],
      [0.3032, 0.094],
      [0.292, 0.099],
      [0.289, 0.1],
    ];
    for (let n = 0; n < 64; n++) {
      w.patch(gap, 1, 5, (u, v) => {
        const [r, z] = shoulder[Math.round(v * 5)];
        const a = (n * tau) / 64 + 0.012 * u + 0.034 * v;
        return [r * cos(a), r * sin(a), z];
      });
    }
  } else {
    revolve(tyre, [
      [lip, -0.101],
      [0.258, -0.107],
      [0.293, -0.095],
      [0.312, -0.084],
      [0.3148, -0.068],
      [0.3148, 0.068],
      [0.312, 0.084],
      [0.293, 0.095],
      [0.264, 0.107],
      [lip + 0.011, 0.106],
      [lip, 0.095],
    ]);
    for (const z of [-0.059, -0.023, 0.023, 0.059])
      revolve(gap, [
        [0.315, z - 0.003],
        [0.315, z + 0.003],
      ]);
  }
  revolve(black, [
    [0.28, 0.101],
    [0.282, 0.104],
    [0.285, 0.101],
  ]);
  revolve(tyre, [
    [lip + 0.007, 0.102],
    [lip + 0.011, 0.11],
    [lip + 0.014, 0.102],
  ]);
  if (!radial)
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48;
      w.patch(trim, 1, 1, (u, v) => {
        const angle = a + 0.011 * u + 0.02 * v,
          r = 0.313 - 0.016 * v;
        return [r * cos(angle), r * sin(angle), 0.081 + 0.016 * v];
      });
    }
  revolve(trim, [
    [lip, -0.094],
    [lip - 0.007, -0.091],
    [lip - 0.015, 0.079],
    [lip - 0.007, 0.089],
  ]);
  const silver = radial ? make(0x92979d, 0.7, 0.32) : alloy;
  revolve(radial ? silver : chrome, [
    [lip - 0.023, 0.082],
    [lip - 0.009, 0.097],
    [lip - 0.003, 0.107],
    [lip + 0.002, 0.106],
    [lip + 0.004, 0.097],
  ]);
  w.disc(black, [0, 0, 0.026], lip - 0.006, 0.015, 'z', 48);
  w.disc(trim, [0, 0, 0.045], 0.157, 0.013);
  revolve(
    radial ? lampCore : alloy,
    [
      [0.104, 0.052],
      [0.144, 0.052],
    ],
    40
  );
  w.box(rims === 'sport' ? red : trim, [0.118, 0, 0.058], [0.074, 0.136, 0.024], 0.01);
  if (radial) {
    // Fifteen straight spokes taper out of the recessed hub. Each section
    // describes radius, centre height and half-width of the polished face.
    const sections = [
      [0.063, 0.083, 0.016],
      [0.076, 0.085, 0.014],
      [0.094, 0.089, 0.011],
      [0.134, 0.098, 0.0105],
      [0.172, 0.103, 0.0115],
      [0.193, 0.103, 0.0125],
      [0.201, 0.101, 0.016],
      [0.21, 0.098, 0.018],
    ];
    const bevel = [
      [-1.25, -0.019],
      [-1, -0.004],
      [-0.77, -0.0007],
      [0, 0],
      [0.77, -0.0007],
      [1, -0.004],
      [1.25, -0.019],
    ];
    for (let i = 0; i < 15; i++) {
      const angle = (tau * (i + 0.5)) / 15;
      w.patch(silver, sections.length - 1, bevel.length - 1, (u, v) => {
        const [r, z, width] = sections[Math.round(u * (sections.length - 1))];
        const [offset, dz] = bevel[Math.round(v * (bevel.length - 1))];
        return [
          r * cos(angle) - width * offset * sin(angle),
          r * sin(angle) + width * offset * cos(angle),
          z + dz,
        ];
      });
    }
    revolve(
      alloy,
      [
        [lip - 0.006, 0.106],
        [lip - 0.003, 0.108],
        [lip + 0.002, 0.107],
      ],
      72
    );
    revolve(silver, [
      [0.035, 0.084],
      [0.051, 0.08],
      [0.063, 0.0845],
      [0.069, 0.0845],
      [0.074, 0.076],
      [0.075, 0.056],
    ]);
    w.disc(silver, [0, 0, 0.069], 0.063, 0.023);
    w.disc(black, [0, 0, 0.085], 0.034, 0.011);
    w.disc(white, [0, 0, 0.091], 0.022, 0.003);
    for (const a of [0, Math.PI]) w.disc(blue, [0, 0, 0.093], 0.022, 0.002, 'z', 10, Math.PI / 2, a);
    for (let i = 0; i < 5; i++) {
      const t = (i * tau) / 5,
        x = 0.055 * cos(t),
        y = 0.055 * sin(t);
      w.disc(gap, [x, y, 0.082], 0.012, 0.005, 'z', 14);
      w.disc(lampCore, [x, y, 0.085], 0.0085, 0.005, 'z', 6);
    }
    w.disc(black, [0.195, 0, 0.094], 0.0055, 0.024, 'z', 8);
  } else {
    const spoke = (a, tip, rootWidth, tipWidth) => {
      const point = (u, v, side) => {
        const r = lerp(0.043, lip - 0.012, u),
          theta = lerp(a, tip, u);
        const dist = (v - 0.5) * lerp(rootWidth, tipWidth, u);
        const z = lerp(0.091, 0.087, u) + 0.011 * sin(u * Math.PI) - 0.017 * side;
        return [r * cos(theta) + dist * sin(theta), r * sin(theta) - dist * cos(theta), z];
      };
      w.patch(alloy, 5, 1, (u, v) => point(u, v, 0));
      for (const v of [0, 1]) w.patch(chrome, 4, 1, (u, k) => point(u, v, k));
    };
    const count = rims === 'sport' ? 5 : rims === 'mesh' ? 15 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + 0.324;
      if (rims === 'mesh') {
        spoke(a, a + 0.308, 0.012, 0.008);
        spoke(a, a - 0.308, 0.012, 0.008);
      } else if (rims === 'sport') {
        spoke(a, a + 0.136, 0.039, 0.026);
        spoke(a, a - 0.136, 0.039, 0.026);
      } else spoke(a, a + 0.046, 0.039, 0.045);
    }
    w.disc(alloy, [0, 0, 0.082], 0.076, 0.029);
    w.disc(black, [0, 0, 0.102], 0.033, 0.013);
    w.disc(white, [0, 0, 0.11], 0.022, 0.006);
    for (const a of [0, Math.PI]) w.disc(blue, [0, 0, 0.114], 0.022, 0.003, 'z', 10, Math.PI / 2, a);
    for (let i = 0; i < 5; i++) {
      const t = (i * tau) / 5,
        x = 0.053 * cos(t),
        y = 0.053 * sin(t);
      w.disc(black, [x, y, 0.097], 0.013, 0.003, 'z', 10);
      w.disc(chrome, [x, y, 0.101], 0.008, 0.005, 'z', 6);
    }
  }
  w.finish();
  for (const s of [-1, 1])
    for (const x of [-1.35, 1.35]) {
      const instance = wheel.clone();
      instance.position.set(x, 0.315, s * 0.75);
      if (s < 0) instance.rotation.y = Math.PI;
      car.add(instance);
    }
  return car;
}
