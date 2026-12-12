// La referencia temporal nunca se guarda en la galería ni se comparte con la IA.
export function bindPaint(form, onError) {
  const input = form.querySelector('#color');
  const output = form.querySelector('output');
  const update = (color) => {
    input.value = color;
    output.value = color.toUpperCase();
    for (const sample of form.querySelectorAll('[data-color]'))
      sample.setAttribute('aria-pressed', sample.dataset.color === color);
  };
  for (const sample of form.querySelectorAll('[data-color]'))
    sample.onclick = () => update(sample.dataset.color);
  input.oninput = () => update(input.value);
  update(input.value);
  const photo = form.querySelector('#paintFile');
  const canvas = form.querySelector('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  photo.onchange = async () => {
    const file = photo.files[0];
    if (!file) return;
    canvas.hidden = true;
    photo.value = '';
    if (file.size > 25 * 1024 * 1024) return onError('Elige una foto de hasta 25 MB');
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 1152 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.hidden = false;
      canvas.scrollIntoView({ block: 'nearest' });
    } catch {
      onError('No se pudo leer la foto. Prueba con JPEG o PNG.');
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) * canvas.width) / rect.width);
    const y = Math.floor(((e.clientY - rect.top) * canvas.height) / rect.height);
    const left = Math.max(0, x - 3),
      top = Math.max(0, y - 3);
    const pixels = ctx.getImageData(
      left,
      top,
      Math.min(7, canvas.width - left),
      Math.min(7, canvas.height - top)
    ).data;
    const rgb = [0, 0, 0];
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 128) continue;
      count++;
      for (let j = 0; j < 3; j++) rgb[j] += pixels[i + j];
    }
    if (!count) return;
    update(
      '#' +
        rgb
          .map((v) =>
            Math.round(v / count)
              .toString(16)
              .padStart(2, '0')
          )
          .join('')
    );
    onError('Color seleccionado · ' + output.value);
  };
}
