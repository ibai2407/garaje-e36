import * as THREE from 'three';

// Esquema visual del M43 longitudinal. Metros, morro +X, arriba +Y.
// Las ubicaciones y los tamaños son orientativos, sobre todo los de las piezas pequeñas.
const alloy = 0xb9c4cb;
const steel = 0x637384;
const iron = 0x3e4c57;
const rubber = 0x212933;
const gold = 0xc99747;
const red = 0xc74135;
const ivory = 0xe7e6d3;
const blue = 0x2d85b7;
const tau = Math.PI * 2;
const sides = [-1, 1];
const wheels = [-1.35, 1.35];
const cylinders = [1.035, 1.16, 1.285, 1.41];
const v = (xyz) => new THREE.Vector3(...xyz);

// La geometría estática de cada material se dibuja de una vez. Se mantienen los
// grupos de mantenimiento independientes para resaltar, seleccionar y separar.
function assembly() {
  const root = new THREE.Group();
  const batches = new Map();
  let current;

  function part(id, layer, pin) {
    current = new THREE.Group();
    current.name = id;
    current.userData = { layer, pin };
    root.add(current);
    batches.set(current, new Map());
  }

  function add(shape, color, position, angles) {
    if (angles) shape.rotateX(angles[0]).rotateY(angles[1]).rotateZ(angles[2]);
    if (position) shape.translate(...position);
    const group = batches.get(current);
    if (!group.has(color)) group.set(color, []);
    group.get(color).push(shape);
  }

  function box(pos, size, color, angles) {
    add(new THREE.BoxGeometry(...size), color, pos, angles);
  }

  // Borde redondeado para carcasas de fundición y depósitos. Las tapas son
  // geometría sin índice en Three, a diferencia de cajas, cilindros y manguitos.
  function housing(pos, [w, h, d], color, radius = 0.019) {
    const x = w / 2 - radius,
      y = d / 2 - radius;
    const profile = new THREE.Shape();
    profile.moveTo(-x + radius, -y);
    profile.lineTo(x - radius, -y);
    profile.quadraticCurveTo(x, -y, x, -y + radius);
    profile.lineTo(x, y - radius);
    profile.quadraticCurveTo(x, y, x - radius, y);
    profile.lineTo(-x + radius, y);
    profile.quadraticCurveTo(-x, y, -x, y - radius);
    profile.lineTo(-x, -y + radius);
    profile.quadraticCurveTo(-x, -y, -x + radius, -y);
    const depth = h - radius * 2;
    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth,
      curveSegments: 3,
      bevelSegments: 2,
      bevelSize: radius,
      bevelThickness: radius,
    });
    geometry.translate(0, 0, -depth / 2);
    add(geometry, color, pos, [-Math.PI / 2, 0, 0]);
  }

  function rod(a, b, radius, color, n = 10, endRadius = radius) {
    const direction = v(b).sub(v(a));
    const geometry = new THREE.CylinderGeometry(endRadius, radius, direction.length(), n);
    geometry.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
    );
    add(geometry, color, v(a).lerp(v(b), 0.5).toArray());
  }

  function round(pos, axis, radius, depth, color, n = 14, endRadius = radius) {
    const angles = { x: [0, 0, -Math.PI / 2], y: null, z: [Math.PI / 2, 0, 0] };
    add(new THREE.CylinderGeometry(endRadius, radius, depth, n), color, pos, angles[axis]);
  }

  function hose(points, r, color, segments = points.length * 3, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(v), closed);
    add(new THREE.TubeGeometry(path, segments, r, 7, closed), color);
  }

  function finish() {
    for (const [group, materials] of batches) {
      for (const [color, shapes] of materials) {
        const vertices = shapes.reduce((n, g) => n + g.attributes.position.count, 0);
        const positions = new Float32Array(vertices * 3);
        const normals = new Float32Array(vertices * 3);
        const indices = [];
        let offset = 0;
        for (const g of shapes) {
          positions.set(g.attributes.position.array, offset * 3);
          normals.set(g.attributes.normal.array, offset * 3);
          if (g.index) {
            for (const i of g.index.array) indices.push(offset + i);
          } else {
            for (let i = 0; i < g.attributes.position.count; i++) indices.push(offset + i);
          }
          offset += g.attributes.position.count;
          g.dispose();
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geom.setIndex(indices);
        const metal = [alloy, steel, iron, gold].includes(color);
        const mat = new THREE.MeshStandardMaterial({
          color,
          metalness: metal ? 0.62 : 0.04,
          roughness: metal ? 0.39 : 0.69,
        });
        group.add(new THREE.Mesh(geom, mat));
      }
    }
    return root;
  }
  return { part, add, box, housing, rod, round, hose, finish };
}

function engine({ part, box, housing, round, rod, hose }) {
  // Cárter, bloque y filtro de aceite.
  part('oil', 'motor', [1.4, 0.695, 0.085]);
  housing([1.23, 0.392, 0], [0.557, 0.302, 0.306], iron);
  box([1.23, 0.235, 0], [0.578, 0.037, 0.33], steel);
  housing([1.286, 0.19, 0], [0.392, 0.079, 0.293], iron);
  round([1.481, 0.53, 0.221], 'y', 0.061, 0.167, alloy);
  round([1.481, 0.619, 0.221], 'y', 0.064, 0.028, rubber);
  round([1.481, 0.638, 0.221], 'y', 0.025, 0.02, alloy, 6);
  round([1.403, 0.708, 0.072], 'y', 0.044, 0.034, rubber);
  box([1.403, 0.726, 0.072], [0.061, 0.008, 0.015], gold);
  rod([1.263, 0.277, 0.136], [1.34, 0.592, 0.269], 0.008, steel);
  hose(
    [
      [1.34, 0.585, 0.269],
      [1.32, 0.62, 0.269],
      [1.343, 0.632, 0.269],
      [1.358, 0.617, 0.269],
    ],
    0.009,
    gold,
    14,
    true
  );

  // Culata, junta, nervios y tornillos de la tapa.
  part('gasket', 'motor', [1.192, 0.693, 0.07]);
  housing([1.23, 0.559, 0], [0.574, 0.088, 0.346], alloy);
  box([1.23, 0.608, 0], [0.594, 0.013, 0.369], gold);
  box([1.23, 0.625, 0], [0.584, 0.025, 0.362], steel);
  housing([1.23, 0.659, 0], [0.56, 0.055, 0.306], rubber);
  for (const z of [-0.118, -0.093, -0.068, -0.043, 0.081, 0.106]) {
    const short = z > 0;
    box([short ? 1.145 : 1.227, 0.689, z], [short ? 0.329 : 0.489, 0.01, 0.01], alloy);
  }
  // Letras en relieve. Sin texturas externas para que se lean al acercar la cámara.
  const strokes = [
    [
      [0, 0],
      [0, 1],
      [0.55, 1],
      [0.77, 0.88],
      [0.77, 0.64],
      [0.58, 0.5],
      [0, 0.5],
    ],
    [
      [0, 0],
      [0.53, 0],
      [0.72, 0.11],
      [0.72, 0.38],
      [0.58, 0.5],
    ],
    [
      [1.14, 1],
      [1.14, 0],
      [1.64, 0.75],
      [2.14, 0],
      [2.14, 1],
    ],
    [
      [2.52, 0],
      [2.75, 1],
      [3.03, 0.31],
      [3.32, 1],
      [3.55, 0],
    ],
  ];
  for (const stroke of strokes) {
    const points = stroke.map(([x, y]) => [1.099 + x * 0.064, 0.688, -0.012 + y * 0.06]);
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], 0.0046, alloy, 5);
  }
  for (const side of sides) {
    for (const x of [0.972, 1.136, 1.315, 1.484]) {
      round([x, 0.647, side * 0.163], 'y', 0.011, 0.019, alloy, 6);
    }
  }

  // Caja de filtro, manguito flexible y colector de admisión con cuatro ramales.
  part('air', 'motor', [1.775, 0.627, -0.5]);
  housing([1.773, 0.525, -0.509], [0.285, 0.166, 0.255], rubber);
  box([1.773, 0.598, -0.509], [0.301, 0.017, 0.268], steel);
  box([1.772, 0.619, -0.509], [0.27, 0.036, 0.233], rubber);
  for (let i = 0; i < 6; i++) box([1.772, 0.64, -0.6 + 0.036 * i], [0.235, 0.009, 0.014], iron);
  hose(
    [
      [1.91, 0.491, -0.51],
      [2, 0.503, -0.48],
      [2, 0.55, -0.391],
    ],
    0.044,
    rubber
  );
  hose(
    [
      [1.65, 0.56, -0.454],
      [1.562, 0.56, -0.436],
      [1.524, 0.56, -0.339],
      [1.445, 0.56, -0.302],
    ],
    0.055,
    rubber
  );
  for (const x of [1.48, 1.61]) round([x, 0.56, x < 1.5 ? -0.313 : -0.449], 'x', 0.059, 0.015, alloy);
  round([1.231, 0.549, -0.301], 'x', 0.082, 0.487, rubber, 18);
  for (const x of cylinders) {
    hose(
      [
        [x, 0.562, -0.151],
        [x, 0.643, -0.224],
        [x, 0.625, -0.308],
        [x, 0.545, -0.3],
      ],
      0.044,
      steel
    );
    round([x, 0.55, -0.3], 'x', 0.088, 0.018, iron);
  }

  part('plugs', 'electric', [1.157, 0.613, 0.197]);
  box([0.994, 0.535, 0.31], [0.143, 0.095, 0.091], rubber);
  cylinders.forEach((x, i) => {
    const z = 0.297 + i * 0.013;
    round([x, 0.594, 0.183], 'z', 0.024, 0.061, ivory, 10);
    round([x, 0.594, 0.213], 'z', 0.021, 0.034, rubber, 10);
    hose(
      [
        [x, 0.594, 0.223],
        [x, 0.629, 0.242],
        [1.012, 0.621 - i * 0.009, z],
        [0.949 + i * 0.03, 0.575, z],
      ],
      0.008,
      rubber
    );
  });

  // Transmisión por cadena en la cara delantera. Poleas y alternador por delante.
  part('chain', 'motor', [1.551, 0.607, 0.02]);
  const chain = [];
  for (const [y, radius, angle] of [
    [0.61, 0.068, 0],
    [0.35, 0.038, Math.PI],
  ]) {
    round([1.536, y, 0], 'x', radius, 0.033, steel, 24);
    round([1.561, y, 0], 'x', radius * 0.4, 0.03, alloy, 8);
    for (let i = 0; i <= 8; i++) {
      const t = angle + (Math.PI * i) / 8;
      const p = [1.543, y + radius * Math.sin(t), radius * Math.cos(t)];
      chain.push(p);
      round(p, 'x', 0.007, 0.025, gold, 6);
    }
  }
  for (let i = 0; i < chain.length; i++) rod(chain[i], chain[(i + 1) % chain.length], 0.008, steel, 6);

  part('belt', 'motor', [1.64, 0.382, 0.133]);
  for (const [y, z, r] of [
    [0.35, 0, 0.084],
    [0.426, -0.211, 0.059],
    [0.4, 0.218, 0.063],
    [0.53, 0.104, 0.04],
  ]) {
    round([1.605, y, z], 'x', r, 0.047, iron, 20);
    round([1.632, y, z], 'x', r * 0.8, 0.009, alloy, 16);
    round([1.643, y, z], 'x', 0.016, 0.016, steel, 6);
  }
  round([1.519, 0.427, -0.211], 'x', 0.083, 0.145, alloy);
  for (let i = 0; i < 5; i++) round([1.477 + i * 0.018, 0.427, -0.211], 'x', 0.085, 0.01, iron);
  const belt = [
    [0.27, 0.019],
    [0.346, 0.251],
    [0.39, 0.279],
    [0.45, 0.256],
    [0.566, 0.122],
    [0.548, 0.051],
    [0.453, -0.024],
    [0.485, -0.211],
    [0.438, -0.268],
    [0.374, -0.243],
    [0.268, -0.021],
  ];
  for (const x of [1.602, 1.615])
    hose(
      belt.map(([y, z]) => [x, y, z]),
      0.009,
      rubber,
      40,
      true
    );

  part('mounts', 'motor', [1.2, 0.301, 0.311]);
  box([1.215, 0.222, 0], [0.09, 0.074, 0.823], steel);
  for (const s of sides) {
    rod([1.215, 0.367, s * 0.129], [1.215, 0.338, s * 0.32], 0.037, steel);
    round([1.215, 0.299, s * 0.318], 'y', 0.061, 0.095, rubber);
    round([1.215, 0.351, s * 0.318], 'y', 0.06, 0.013, alloy);
    round([1.215, 0.367, s * 0.318], 'y', 0.017, 0.02, steel, 6);
  }
}

function auxiliaries({ part, box, housing, round, hose }) {
  part('coolant', 'cooling', [1.874, 0.632, 0.407]);
  box([1.943, 0.432, 0], [0.05, 0.394, 0.774], iron);
  for (const z of [-0.396, 0.396]) box([1.942, 0.432, z], [0.067, 0.41, 0.05], rubber);
  for (let i = 0; i < 17; i++) box([1.971, 0.255 + i * 0.022, 0], [0.007, 0.008, 0.749], steel);
  for (let i = 0; i < 7; i++) box([1.976, 0.432, -0.35 + i * 0.116], [0.008, 0.391, 0.009], iron);
  for (const y of [0.22, 0.641]) box([1.942, y, 0], [0.072, 0.025, 0.831], rubber);
  housing([1.853, 0.524, 0.458], [0.121, 0.222, 0.131], ivory);
  box([1.853, 0.476, 0.458], [0.126, 0.008, 0.136], blue);
  round([1.853, 0.65, 0.458], 'y', 0.047, 0.035, rubber);
  round([1.853, 0.669, 0.458], 'y', 0.022, 0.004, gold);
  hose(
    [
      [1.564, 0.574, -0.171],
      [1.759, 0.579, -0.255],
      [1.833, 0.579, -0.377],
      [1.959, 0.579, -0.383],
    ],
    0.03,
    rubber
  );
  hose(
    [
      [1.537, 0.31, 0.123],
      [1.714, 0.269, 0.219],
      [1.811, 0.257, 0.358],
      [1.939, 0.262, 0.39],
    ],
    0.025,
    rubber
  );
  hose(
    [
      [1.855, 0.469, 0.459],
      [1.741, 0.435, 0.459],
      [1.629, 0.438, 0.338],
      [1.54, 0.456, 0.301],
    ],
    0.014,
    rubber
  );
  round([1.837, 0.433, 0], 'x', 0.054, 0.091, rubber);
  for (let i = 0; i < 9; i++) {
    const t = (i * tau) / 9;
    box([1.836, 0.433 + 0.109 * Math.cos(t), 0.109 * Math.sin(t)], [0.023, 0.149, 0.045], steel, [
      t + 0.14,
      0,
      0,
    ]);
  }

  part('pump', 'cooling', [1.63, 0.568, -0.11]);
  round([1.57, 0.451, -0.025], 'x', 0.06, 0.171, alloy);
  round([1.608, 0.451, -0.025], 'x', 0.057, 0.057, iron);
  round([1.656, 0.451, -0.025], 'x', 0.029, 0.015, steel);
  round([1.593, 0.53, -0.122], 'x', 0.046, 0.101, steel);
  hose(
    [
      [1.573, 0.444, -0.024],
      [1.573, 0.519, -0.078],
      [1.573, 0.566, -0.189],
    ],
    0.036,
    alloy
  );
  for (const s of sides) round([1.664, 0.45, -0.025 + s * 0.019], 'x', 0.008, 0.01, iron, 6);

  part('battery', 'electric', [0.987, 0.714, 0.508]);
  box([0.994, 0.585, 0.523], [0.238, 0.198, 0.18], rubber);
  box([0.994, 0.685, 0.523], [0.247, 0.025, 0.188], iron);
  box([0.994, 0.701, 0.552], [0.204, 0.007, 0.064], ivory);
  box([0.94, 0.706, 0.552], [0.087, 0.006, 0.054], blue);
  for (const s of sides) {
    const x = 0.994 + s * 0.082;
    const c = s < 0 ? rubber : red;
    round([x, 0.708, 0.472], 'y', 0.022, 0.03, alloy);
    box([x, 0.721, 0.472], [0.038, 0.017, 0.044], c);
    hose(
      [
        [x, 0.722, 0.476],
        [x, 0.721, 0.409],
        [x + s * 0.052, 0.7, 0.39],
        [x + s * 0.07, 0.523, 0.35],
      ],
      0.01,
      c
    );
  }

  part('brakeFluid', 'brakes', [1.036, 0.699, -0.461]);
  round([0.901, 0.544, -0.468], 'x', 0.127, 0.099, rubber, 22);
  round([0.949, 0.544, -0.468], 'x', 0.094, 0.032, iron, 22);
  round([1.038, 0.544, -0.468], 'x', 0.041, 0.16, alloy);
  housing([1.037, 0.626, -0.468], [0.13, 0.096, 0.102], ivory);
  round([1.037, 0.688, -0.468], 'y', 0.043, 0.033, gold);
  for (const s of sides) {
    hose(
      [
        [1.109, 0.542, -0.47 + 0.023 * s],
        [1.154, 0.49, -0.41 + 0.036 * s],
        [1.102, 0.36, -0.35 + 0.045 * s],
        [1.101, 0.292, -0.218 + 0.045 * s],
      ],
      0.006,
      alloy
    );
  }

  part('cabin', 'other', [0.791, 0.775, -0.014]);
  box([0.789, 0.763, 0], [0.133, 0.069, 0.514], rubber);
  for (let i = 0; i < 24; i++) box([0.79, 0.801, -0.228 + i * 0.02], [0.113, 0.015, 0.014], ivory);
  part('wipers', 'other', [0.8, 0.928, 0.308]);
  for (const z of [-0.345, 0.266]) {
    box([0.813, 0.932, z], [0.023, 0.016, 0.526], rubber, [0.011, -0.041, 0]);
    hose(
      [
        [0.862, 0.887, z + 0.191],
        [0.849, 0.905, z + 0.147],
        [0.815, 0.94, z],
      ],
      0.01,
      iron
    );
  }
  part('itv', 'other', [2.176, 0.367, 0]);
  box([2.169, 0.364, 0], [0.011, 0.107, 0.483], ivory);
  box([2.176, 0.364, 0.214], [0.008, 0.108, 0.048], blue);
}

function powertrain({ part, round, box, housing, rod, hose }) {
  part('clutch', 'motor', [0.844, 0.38, 0.126]);
  round([0.874, 0.356, 0], 'x', 0.15, 0.043, iron, 24);
  round([0.833, 0.356, 0], 'x', 0.145, 0.046, alloy, 24);
  round([0.813, 0.356, 0], 'x', 0.13, 0.026, steel, 24);
  round([0.922, 0.356, 0], 'x', 0.1, 0.066, alloy, 16);
  for (let i = 0; i < 10; i++) {
    const t = (i * tau) / 10;
    box([0.85, 0.356 + 0.143 * Math.cos(t), 0.143 * Math.sin(t)], [0.052, 0.019, 0.025], iron, [
      t,
      0,
      0,
    ]);
  }

  part('gearbox', 'motor', [0.511, 0.394, 0.1]);
  round([0.684, 0.356, 0], 'x', 0.105, 0.233, steel, 14, 0.161);
  round([0.405, 0.351, 0], 'x', 0.075, 0.35, alloy, 14, 0.109);
  for (const x of [0.247, 0.331, 0.415, 0.499, 0.57]) {
    round([x, 0.351, 0], 'x', 0.084 + (x - 0.247) * 0.112, 0.02, steel, 14);
  }
  round([-0.468, 0.32, 0], 'x', 0.038, 1.428, iron);
  for (const x of [0.176, -0.51, -1.148]) round([x, 0.321, 0], 'x', 0.064, 0.074, steel);
  round([-1.322, 0.319, 0], 'x', 0.138, 0.299, iron, 16, 0.089);
  round([-1.35, 0.315, 0], 'z', 0.113, 0.307, steel, 16);
  round([-1.35, 0.315, 0], 'z', 0.029, 1.364, alloy);
  for (const s of sides) {
    for (const z of [0.188, 0.594]) round([-1.35, 0.315, z * s], 'z', 0.051, 0.091, iron);
  }

  part('fuel', 'motor', [-0.533, 0.251, -0.372]);
  for (const s of sides) {
    housing([-0.921, 0.274, s * 0.25], [0.462, 0.158, 0.368], iron, 0.039);
    box([-0.928, 0.273, s * 0.275], [0.478, 0.178, 0.042], steel);
  }
  round([-0.531, 0.234, -0.379], 'x', 0.048, 0.237, alloy);
  for (const x of [-0.636, -0.425]) round([x, 0.234, -0.379], 'x', 0.051, 0.014, steel);
  rod([-0.733, 0.234, -0.379], [1.06, 0.234, -0.379], 0.009, alloy);
  hose(
    [
      [1.06, 0.234, -0.379],
      [1.04, 0.282, -0.372],
      [0.957, 0.454, -0.229],
      [1.426, 0.481, -0.201],
    ],
    0.01,
    steel
  );

  part('exhaust', 'other', [-1.834, 0.26, -0.337]);
  cylinders.forEach((x, i) => {
    hose(
      [
        [x, 0.496, 0.154],
        [x, 0.466, 0.21 + i * 0.026],
        [1.003, 0.349, 0.282 + i * 0.019],
        [0.859, 0.262, 0.265],
      ],
      0.024,
      steel
    );
  });
  hose(
    [
      [0.869, 0.265, 0.267],
      [0.573, 0.209, 0.241],
      [-0.137, 0.189, 0.208],
      [-0.516, 0.178, 0.119],
      [-0.949, 0.138, 0.034],
      [-1.277, 0.155, -0.195],
      [-1.588, 0.216, -0.311],
    ],
    0.032,
    alloy,
    26
  );
  round([0.126, 0.197, 0.228], 'x', 0.072, 0.341, steel, 16);
  round([0.32, 0.197, 0.228], 'x', 0.071, 0.06, alloy, 16, 0.033);
  round([-0.072, 0.197, 0.228], 'x', 0.033, 0.06, alloy, 16, 0.071);
  housing([-1.833, 0.221, -0.331], [0.513, 0.138, 0.225], alloy);
  for (const x of [-1.621, -2.046]) box([x, 0.221, -0.331], [0.029, 0.148, 0.235], steel);
  round([-2.14, 0.217, -0.356], 'x', 0.041, 0.14, steel, 16);
  round([-2.211, 0.217, -0.356], 'x', 0.034, 0.005, rubber, 16);
}

function chassis({ part, add, box, round, rod, hose }) {
  // Sección de neumático hueca para ver discos y pinzas sin la llanta exterior.
  part('tires', 'suspension', [1.35, 0.59, 0.759]);
  const profile = [
    [0.203, -0.082],
    [0.221, -0.094],
    [0.269, -0.103],
    [0.3, -0.092],
    [0.314, -0.077],
    [0.315, -0.047],
    [0.307, -0.045],
    [0.307, -0.04],
    [0.315, -0.038],
    [0.315, -0.005],
    [0.307, -0.003],
    [0.307, 0.003],
    [0.315, 0.005],
    [0.315, 0.038],
    [0.307, 0.04],
    [0.307, 0.045],
    [0.315, 0.047],
    [0.314, 0.077],
    [0.3, 0.092],
    [0.269, 0.103],
    [0.221, 0.094],
    [0.203, 0.082],
    [0.203, -0.082],
  ].map((p) => new THREE.Vector2(...p));
  for (const x of wheels)
    for (const s of sides) {
      add(new THREE.LatheGeometry(profile, 40), rubber, [x, 0.315, 0.75 * s], [Math.PI / 2, 0, 0]);
    }

  part('discs', 'brakes', [1.35, 0.312, 0.773]);
  for (const x of wheels)
    for (const s of sides) {
      round([x, 0.315, 0.724 * s], 'z', x > 0 ? 0.144 : 0.137, 0.024, alloy, 32);
      round([x, 0.315, 0.727 * s], 'z', 0.079, 0.062, steel, 24);
      round([x, 0.315, 0.756 * s], 'z', 0.039, 0.048, iron, 20);
      for (let i = 0; i < 5; i++) {
        const t = (i * tau) / 5;
        round(
          [x + 0.059 * Math.cos(t), 0.315 + 0.059 * Math.sin(t), 0.758 * s],
          'z',
          0.009,
          0.028,
          alloy,
          6
        );
      }
    }

  part('pads', 'brakes', [1.237, 0.369, 0.764]);
  for (const x of wheels)
    for (const s of sides) {
      const dir = -Math.sign(x);
      for (const z of [0.701, 0.747])
        box([x + dir * 0.109, 0.353, s * z], [0.052, 0.121, 0.018], iron, [0, 0, -dir * 0.3]);
      box([x + dir * 0.135, 0.36, s * 0.722], [0.044, 0.111, 0.093], red, [0, 0, -dir * 0.3]);
      for (const y of [0.336, 0.378]) round([x + dir * 0.118, y, 0.724 * s], 'z', 0.028, 0.107, red);
      hose(
        [
          [x + dir * 0.127, 0.368, s * 0.689],
          [x + dir * 0.145, 0.417, s * 0.593],
          [x + dir * 0.08, 0.459, s * 0.557],
        ],
        0.008,
        rubber
      );
    }

  part('arms', 'suspension', [1.137, 0.206, 0.482]);
  for (const x of wheels)
    for (const s of sides) {
      const p = [x, 0.207, 0.612 * s];
      const a = [x - 0.35, 0.211, 0.353 * s];
      const b = [x + 0.074, 0.224, 0.226 * s];
      rod(a, b, 0.031, steel);
      rod(a, p, 0.036, steel);
      rod(b, p, 0.035, steel);
      for (const point of [a, b]) {
        round(point, 'y', 0.053, 0.061, iron);
        round(point, 'y', 0.026, 0.068, alloy);
      }
      if (x < 0) rod([x, 0.37, 0.255 * s], [x, 0.352, 0.614 * s], 0.026, steel);
    }

  part('joints', 'suspension', [1.35, 0.262, 0.619]);
  for (const x of wheels)
    for (const s of sides) {
      round([x, 0.232, 0.619 * s], 'y', 0.049, 0.066, rubber, 12, 0.028);
      round([x, 0.255, 0.619 * s], 'y', 0.022, 0.14, alloy);
      round([x, 0.315, 0.652 * s], 'z', 0.059, 0.132, steel);
    }

  part('steering', 'suspension', [1.479, 0.313, 0.554]);
  round([1.489, 0.299, 0], 'z', 0.032, 0.911, iron);
  rod([1.489, 0.299, -0.314], [0.46, 0.773, -0.411], 0.019, iron);
  for (const s of sides) {
    rod([1.489, 0.299, 0.431 * s], [1.427, 0.307, 0.653 * s], 0.015, alloy);
    round([1.427, 0.307, 0.653 * s], 'y', 0.032, 0.063, steel, 10);
    for (let i = 0; i < 6; i++) {
      round(
        [1.489 - 0.003 * i, 0.299, (0.369 + 0.018 * i) * s],
        'z',
        0.042 - i * 0.0035,
        0.012,
        rubber,
        10
      );
    }
  }

  part('shocks', 'suspension', [1.311, 0.643, 0.554]);
  for (const x of wheels)
    for (const s of sides) {
      // Suspensión delantera con muelle concéntrico. Detrás, muelle separado.
      const front = x > 0;
      const top = [x - 0.051, front ? 0.742 : 0.718, 0.524 * s];
      const base = [x, 0.299, 0.618 * s];
      const c = v(base).lerp(v(top), 0.51).toArray();
      rod(base, c, 0.036, gold);
      rod(c, top, 0.017, alloy);
      round(top, 'y', 0.084, 0.036, steel, 18);
      round([top[0], top[1] + 0.02, top[2]], 'y', 0.036, 0.031, rubber, 12);
      const start = front ? v(base).lerp(v(top), 0.39) : v([x + 0.036, 0.232, 0.388 * s]);
      const end = front ? v(top).add(new THREE.Vector3(0, -0.048, 0)) : v([x, 0.572, 0.375 * s]);
      for (const point of [start, end]) round(point.toArray(), 'y', 0.079, 0.015, iron);
      const spring = Array.from({ length: 61 }, (_, i) => {
        const angle = (tau * i) / 12;
        const p = start.clone().lerp(end, i / 60);
        return [p.x + 0.064 * Math.cos(angle), p.y, p.z + 0.064 * Math.sin(angle)];
      });
      hose(spring, 0.011, blue, 60);
    }

  part('links', 'suspension', [1.562, 0.245, 0.476]);
  for (const x of wheels) {
    const m = x + 0.24;
    hose(
      [
        [x + 0.043, 0.24, -0.54],
        [m, 0.202, -0.428],
        [m, 0.204, 0],
        [m, 0.202, 0.428],
        [x + 0.043, 0.24, 0.54],
      ],
      0.018,
      red
    );
    for (const s of sides) {
      rod([x + 0.043, 0.24, 0.54 * s], [x + 0.025, 0.387, 0.592 * s], 0.012, alloy);
      round([x + 0.043, 0.24, 0.54 * s], 'z', 0.026, 0.051, steel, 10);
    }
  }

  // Ajustes de convergencia en los tirantes delanteros.
  part('alignment', 'suspension', [1.462, 0.302, 0.535]);
  for (const s of sides) {
    rod([1.473, 0.301, 0.486 * s], [1.443, 0.305, 0.591 * s], 0.023, steel, 6);
    rod([1.457, 0.303, 0.541 * s], [1.452, 0.304, 0.56 * s], 0.027, alloy, 6);
  }
}

export function buildParts() {
  const builder = assembly();
  engine(builder);
  auxiliaries(builder);
  powertrain(builder);
  chassis(builder);
  return builder.finish();
}
