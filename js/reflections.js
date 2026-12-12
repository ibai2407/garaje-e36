import * as T from 'three';

// Iluminación de estudio para esmalte metalizado. Las franjas se reflejan en la
// chapa y el cristal al girar el coche, sin fotos ni texturas descargadas.
export function studioMap(generator) {
  const width = 512,
    height = 256;
  const data = new Float32Array(width * height * 4);
  const smooth = (x, start, end) => T.MathUtils.smoothstep(x, start, end);
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    const y = Math.sin(lat),
      r = Math.cos(lat);
    for (let i = 0; i < width; i++) {
      const index = (j * width + i) * 4;
      const a = ((i + 0.5) / width - 0.5) * Math.PI * 2;
      const x = r * Math.cos(a),
        z = r * Math.sin(a);
      const stripe = (mid, w, fade) => 1 - smooth(Math.abs(mid), w, w + fade);
      const ceiling = 0.08 + 0.59 * smooth(y, 0.12, 1);
      const ground = 0.17 * stripe(y + 0.47, 0.17, 0.22);
      const softbox = 5.7 * stripe(y - 0.672 - 0.22 * x, 0.009, 0.019) * smooth(-z, 0.01, 0.35);
      const far = 4.3 * stripe(x + 0.27, 0.056, 0.055) * smooth(y, 0.5, 0.75);
      const top = 5 * stripe(y - 0.885, 0.02, 0.055) * smooth(z, -0.4, 0.15);
      const strip = 4.6 * stripe(z - 0.555 + 0.095 * x, 0.047, 0.056) * smooth(y, -0.28, 0.17);
      const rim = 3.6 * stripe(y - 0.19, 0.032, 0.066) * smooth(x, -0.1, 0.55);
      const light = softbox + far + top + strip + rim;
      data[index] = ground + ceiling * 0.59 + light * 0.83;
      data[index + 1] = ground + ceiling * 0.85 + light;
      data[index + 2] = ground * 1.12 + ceiling + light * 1.08;
      data[index + 3] = 1;
    }
  }
  const map = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  const result = generator.fromEquirectangular(map);
  map.dispose();
  return result;
}
