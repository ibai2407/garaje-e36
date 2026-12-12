import { studioMap } from './reflections.js';
import * as T from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { buildCar } from './model.js';
import { buildParts } from './parts.js';

const states = { ok: 0x47d7ac, soon: 0xffae35, over: 0xff524b };
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const origin = new T.Vector3(0.13, 0.51, -0.1);

function floorShadow() {
  const img = document.createElement('canvas');
  img.width = 512;
  img.height = 256;
  const c = img.getContext('2d');
  // Sombra suave del chasis y puntos de contacto más densos bajo cada rueda.
  const pixels = c.createImageData(512, 256);
  for (let row = 0; row < 256; row++) {
    for (let col = 0; col < 512; col++) {
      const x = ((col - 256) * 5.4) / 512,
        z = ((row - 128) * 2.7) / 256;
      const d = Math.hypot(Math.max(0, Math.abs(x - 0.055) - 1.68), Math.max(0, Math.abs(z) - 0.44));
      const body = 0.92 * (1 - T.MathUtils.smoothstep(d, 0.055, 0.74));
      const contact = Math.exp(
        -(((Math.abs(x) - 1.35) / 0.26) ** 2 + ((Math.abs(z) - 0.75) / 0.147) ** 2)
      );
      pixels.data[4 * (row * 512 + col) + 3] = 255 * (body + (1 - body) * contact);
    }
  }
  c.putImageData(pixels, 0, 0);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(5.4, 2.7),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(img), transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

function release(group) {
  group.traverse((mesh) => {
    mesh.geometry?.dispose();
    if (mesh.material) {
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  });
  group.removeFromParent();
}

export function createViewer(host, car, levels, onSelect) {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true }))
    throw Error('WebGL 2 no disponible');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio || 1)));
  canvas.setAttribute(
    'aria-label',
    'Vista 3D del coche. Arrastra para girar o usa los controles de cámara.'
  );
  host.replaceChildren(canvas);
  const scene = new T.Scene();
  const compact = car.body === 'compact';
  const camera = new T.PerspectiveCamera(29, 1, 0.04, 70);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 0.7;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.52;
  const pmrem = new T.PMREMGenerator(renderer);
  const room = compact ? null : new RoomEnvironment();
  const studio = compact ? studioMap(pmrem) : pmrem.fromScene(room, 0.03);
  scene.environment = studio.texture;
  scene.environmentIntensity = compact ? 0.65 : 0.9;

  room?.dispose();
  pmrem.dispose();
  const key = new T.DirectionalLight(0xfff8ef, compact ? 1.15 : 2);
  key.position.set(4, 7, 3);
  const edge = new T.DirectionalLight(0xd0e4ff, compact ? 1.54 : 2.25);
  if (compact) edge.position.set(-4, 5, 1.3);
  else edge.position.set(-4, 3, -4);
  const shadow = floorShadow();
  const skin = buildCar(car),
    parts = buildParts();
  scene.add(
    key,
    edge,
    new T.HemisphereLight(0xe4f0ff, 0xa9b8cb, compact ? 0.56 : 1.14),
    shadow,
    skin,
    parts
  );
  const ghost = new T.MeshBasicMaterial({
    color: 0x9eceed,
    transparent: true,
    opacity: 0.035,
    depthWrite: false,
  });
  const originals = new Map(),
    baseColors = new Map();
  skin.traverse((obj) => {
    if (obj.isMesh) originals.set(obj, obj.material);
  });
  parts.traverse((obj) => {
    if (obj.isMesh) baseColors.set(obj.material, obj.material.color.clone());
  });
  const hinges = skin.userData.hinges;
  let mode = 'exterior',
    focusId = null,
    opened = false,
    progress = 0,
    spinning = false,
    frame = 0,
    last = 0,
    paused = false,
    disposed = false;
  function paint(time) {
    frame = 0;
    if (paused || disposed || document.hidden) {
      last = 0;
      return;
    }
    const elapsed = last ? Math.min((time - last) / 1000, 0.06) : 0;
    last = time;
    if (spinning) {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new T.Vector3(0, 1, 0), elapsed * 0.36);
      camera.position.copy(offset.add(controls.target));
      controls.update();
    }
    const moving = progress !== Number(opened);
    if (moving) {
      progress = reduce.matches
        ? Number(opened)
        : T.MathUtils.clamp(progress + (opened ? 1 : -1) * elapsed * 2, 0, 1);
      const ease = progress * progress * (3 - 2 * progress);
      for (const h of hinges) h.object.rotation[h.axis] = h.angle * ease;
      if (mode === 'exterior') parts.visible = progress > 0;
    }
    renderer.render(scene, camera);
    if (spinning || moving) draw();
    else last = 0;
  }
  function draw() {
    if (!frame && !disposed && !paused && !document.hidden) frame = requestAnimationFrame(paint);
  }
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(
      2 *
        Math.atan(
          Math.max(0.211, 0.319 / camera.aspect) * (compact && mode === 'exterior' && !opened ? 1.53 : 1)
        )
    );
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const visibility = () => {
    last = 0;
    draw();
  };
  document.addEventListener('visibilitychange', visibility);
  controls.addEventListener('change', draw);

  function exteriorAngle() {
    // Tres cuartos delantero, con una perspectiva más próxima que la vista de berlina.
    if (compact) look(new T.Vector3(0.295, 0.397, -0.26), [4.25, 1.13, 3.16]);
    else look(origin, [5.45, 1.85, 5.9]);
  }
  function look(target, delta) {
    camera.position.copy(target).add(new T.Vector3(...delta));
    controls.target.copy(target);
    controls.update();
    draw();
  }
  function tint() {
    for (const g of parts.children)
      g.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        m.color.copy(baseColors.get(m));
        const color = states[levels[g.name]];
        if (mode !== 'exterior' && color) m.color.lerp(new T.Color(color), 0.75);
        if (focusId === g.name) m.color.lerp(new T.Color(0x71d2ff), 0.84);
      });
  }
  function setMode(next) {
    mode = next;
    focusId = null;
    opened = false;
    progress = 0;
    resize();
    for (const h of hinges) h.object.rotation[h.axis] = 0;
    const exterior = mode === 'exterior',
      exploded = mode === 'exploded';
    for (const [mesh, material] of originals) mesh.material = exterior ? material : ghost;
    skin.traverse((o) => {
      if (o.name === 'wheel') o.visible = exterior;
    });
    skin.visible = exterior || mode === 'inside';
    shadow.visible = !exploded;
    parts.visible = !exterior;
    for (const [j, g] of parts.children.entries()) {
      g.visible = exterior
        ? [
            'oil',
            'air',
            'plugs',
            'cabin',
            'belt',
            'brakeFluid',
            'coolant',
            'gasket',
            'pump',
            'chain',
            'battery',
            'mounts',
          ].includes(g.name)
        : mode === 'inside' || exploded || g.userData.layer === mode;
      const [x, y, z] = g.userData.pin || [0, 0, 0];
      g.position.set(0, 0, 0);
      if (exploded)
        g.position.set(x * 0.24, (y - 0.35) * 1.5 + (j % 3) * 0.22, (z || (j % 2 ? -0.4 : 0.4)) * 0.8);
    }
    tint();
    if (['motor', 'cooling', 'electric'].includes(mode))
      look(new T.Vector3(1.34, 0.5, 0), [2.4, 2.5, 2.38]);
    else if (exterior) exteriorAngle();
    else if (exploded) look(new T.Vector3(0, 0.71, 0), [4, 5.3, 9.3]);
    else look(new T.Vector3(0, 0.46, 0), [3, 3.8, 6.6]);
  }
  function focus(id) {
    const g = parts.children.find((c) => c.name === id);
    if (!g?.userData.pin) return;
    if (!parts.visible || !g.visible || mode === 'exterior') setMode('inside');
    focusId = id;
    tint();
    const pin = new T.Vector3(...g.userData.pin).add(g.position);
    look(pin, [pin.x > 0 ? 1.62 : -1.62, 1.75, pin.z < 0 ? -2.25 : 2.25]);
    return mode;
  }
  const ray = new T.Raycaster();
  let start;
  canvas.addEventListener('pointerdown', (e) => {
    start = e.isPrimary ? [e.clientX, e.clientY] : null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!start || mode === 'exterior' || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5)
      return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 },
      camera
    );
    let obj = ray.intersectObjects(
      parts.children.filter((g) => g.visible),
      true
    )[0]?.object;
    while (obj && obj.parent !== parts) obj = obj.parent;
    if (obj) onSelect(obj.name);
  });
  setMode('exterior');
  return {
    setMode,
    focus,
    toggleOpen() {
      opened = !opened;
      resize();
      if (opened) look(new T.Vector3(0.13, 0.78, 0), [6.35, 2.52, 6.6]);
      else exteriorAngle();
      draw();
      return opened;
    },
    rotate() {
      spinning = !spinning;
      last = 0;
      draw();
      return spinning;
    },
    zoom(scale) {
      camera.position.sub(controls.target).multiplyScalar(scale).add(controls.target);
      controls.update();
      draw();
    },
    pause(value) {
      paused = value;
      last = 0;
      if (!paused) draw();
    },
    update(next) {
      levels = next;
      tint();
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      controls.dispose();
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      for (const [mesh, m] of originals) mesh.material = m;
      release(scene);
      ghost.dispose();
      studio.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export async function exportModel(options) {
  const { GLTFExporter } = await import('../vendor/GLTFExporter.js');
  const model = buildCar(options);
  model.userData = {};
  try {
    return await new GLTFExporter().parseAsync(model, { binary: true });
  } finally {
    release(model);
  }
}
