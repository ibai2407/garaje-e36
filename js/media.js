import { normalize } from './storage.js';
import { uid, today, validDate } from './maintenance.js';

const MAX_BACKUP = 128 * 1024 * 1024;
const MAX_SIDE = 1920;
const STORAGE_ERROR = 'No se pudo acceder a las fotos. Revisa los permisos y el espacio disponible.';
const INVALID = 'La copia contiene fotos o datos no válidos.';
let album = null;
let undo = null;
let revision = 0;
let working = false;
let activeDav = null;
const versions = new Map();

// La galería solo lee miniaturas. Metadatos y originales comparten transacción.
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('garaje-e36-media', 1);
    req.onupgradeneeded = () => {
      const metadata = req.result.createObjectStore('photos', { keyPath: 'id' });
      metadata.createIndex('byVehicle', 'vehicleId');
      req.result.createObjectStore('images');
    };
    req.onerror = req.onblocked = () => reject(new Error(STORAGE_ERROR));
    req.onsuccess = () => resolve(req.result);
  });
}

async function transaction(mode, start) {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(['photos', 'images'], mode);
      tx.onabort = () => reject(new Error(STORAGE_ERROR));
      tx.oncomplete = () => {
        if (mode === 'readwrite') revision++;
        resolve(result?.());
      };
      let result;
      try {
        result = start(tx.objectStore('photos'), tx.objectStore('images'), tx);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

export function clearMedia(vehicleId = null) {
  undo = album = null;
  activeDav?.abort();
  versions.clear();
  for (const id of ['media-user', 'media-pass', 'media-url']) {
    const field = document.getElementById(id);
    if (field) field.value = '';
  }
  revision++;
  return transaction('readwrite', (photos, images) => {
    if (!vehicleId) {
      photos.clear();
      images.clear();
      return;
    }
    const lookup = photos.index('byVehicle').openKeyCursor(vehicleId);
    lookup.onsuccess = () => {
      const cursor = lookup.result;
      if (!cursor) return;
      photos.delete(cursor.primaryKey);
      images.delete(cursor.primaryKey);
      cursor.continue();
    };
  });
}

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error de lectura de la imagen.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

function resized(image, side) {
  const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Al importar una foto se elimina la ubicación. Una copia ya procesada conserva su calidad.
async function processImage(blob, restore = false) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(blob.type) || blob.size > 25 * 1024 * 1024) {
    throw new Error('Elige fotos compatibles de hasta 25 MB, por ejemplo JPG o PNG.');
  }
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  try {
    await image.decode();
    if (restore && Math.max(image.naturalWidth, image.naturalHeight) > MAX_SIDE) throw new Error();
    const thumb = resized(image, 360).toDataURL('image/jpeg', 0.75);
    if (!restore) {
      blob = await new Promise((resolve) =>
        resized(image, MAX_SIDE).toBlob(resolve, 'image/jpeg', 0.88)
      );
      if (!blob) throw new Error();
    }
    return { thumb, blob };
  } catch {
    throw new Error('No se pudo leer una imagen. Comprueba el formato del archivo.');
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

function report(ctx, message) {
  const status = document.getElementById('media-status');
  if (status) status.textContent = message;
  ctx.toast(message);
}

async function run(ctx, operation) {
  if (working) return ctx.toast('Espera a que termine la operación en curso.');
  working = true;
  try {
    await operation();
  } catch (error) {
    report(ctx, error instanceof DOMException ? STORAGE_ERROR : error.message);
  } finally {
    working = false;
  }
}

export function openGallery(recordId, ctx) {
  album = { vehicleId: ctx.v.id, recordId };
  ctx.go('media');
}

function selectedRecord(v) {
  return album?.vehicleId === v.id && v.history.find((h) => h.id === album.recordId);
}

function recordOptions({ v, esc, fdate }, selected) {
  return [...v.history]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      (h) =>
        `<option value="${esc(h.id)}"${h.id === selected ? ' selected' : ''}>${esc(h.name)} · ${fdate(h.date)}</option>`
    )
    .join('');
}

export function mediaView(ctx) {
  const record = selectedRecord(ctx.v);
  return `<div class="row sp"><h2>Galería</h2>
    <button class="btn sm" data-act="mediaAdd">+ Añadir fotos</button></div>
    <input id="media-file" type="file" accept="image/*" multiple hidden>
    <label for="media-album">Fotos del coche o facturas de un trabajo</label>
    <select id="media-album"><option value="">Todas las fotos</option>${recordOptions(ctx, record?.id)}</select>
    <p class="note">${
      record
        ? 'Las nuevas fotos quedarán vinculadas a este registro.'
        : 'Puedes asociar una factura a un trabajo al abrir la foto.'
    } Las imágenes se guardan en este dispositivo.</p>
    <div id="media-grid" class="media-grid" aria-live="polite"></div>`;
}

async function addPhotos(ctx, files) {
  if (!files.length) return;
  if (files.length > 12) throw new Error('Añade hasta 12 fotos de cada vez.');
  const vehicleId = ctx.v.id;
  const record = selectedRecord(ctx.v);
  const marker = revision;
  const batch = [];
  for (const file of files) {
    const { thumb, blob } = await processImage(file);
    batch.push({
      blob,
      meta: {
        id: uid(),
        vehicleId,
        recordId: record?.id ?? null,
        title: '',
        date: record?.date || today(),
        thumb,
      },
    });
  }
  if (revision !== marker || vehicleId !== ctx.v.id)
    throw new Error('El garaje ha cambiado. Vuelve a seleccionar las fotos.');
  await transaction('readwrite', (photos, images) => {
    for (const { meta, blob } of batch) {
      photos.add(meta);
      images.add(blob, meta.id);
    }
  });
  await drawGrid(ctx);
  ctx.toast(files.length === 1 ? 'Foto guardada' : 'Fotos guardadas');
}

export function mountMedia(ctx) {
  const file = document.getElementById('media-file');
  if (!file) return;
  file.onchange = () => {
    const files = Array.from(file.files);
    file.value = '';
    run(ctx, () => addPhotos(ctx, files));
  };
  document.getElementById('media-album').onchange = (e) => {
    album = { vehicleId: ctx.v.id, recordId: e.target.value };
    ctx.render();
  };
  drawGrid(ctx).catch(() => report(ctx, STORAGE_ERROR));
}

async function drawGrid(ctx) {
  const grid = document.getElementById('media-grid');
  if (!grid) return;
  const { v, fdate, esc } = ctx;
  const record = selectedRecord(v);
  const list = await transaction('readonly', (photos) => {
    const req = photos.index('byVehicle').getAll(v.id);
    return () => req.result;
  });
  const history = new Map(v.history.map((h) => [h.id, h.name]));
  const selected = list.filter((p) => !record || p.recordId === record.id);
  selected.sort((a, b) => b.date.localeCompare(a.date));
  grid.innerHTML =
    selected
      .map((p) => {
        const title = p.title || history.get(p.recordId) || 'Mi coche';
        return `<button class="media-tile" data-act="mediaOpen" data-id="${esc(p.id)}">
      <img src="${p.thumb}" loading="lazy" alt="">
      <strong>${esc(title)}</strong>
      <span class="mut">${history.has(p.recordId) ? 'Factura · ' : ''}${fdate(p.date)}</span>
    </button>`;
      })
      .join('') ||
    `<p class="empty">${
      record
        ? 'Guarda aquí la factura o las fotos de este trabajo.'
        : 'Añade la primera foto para seguir la evolución de tu coche.'
    }</p>`;
}

function getPhoto(id, ctx) {
  return transaction('readonly', (photos, images) => {
    const meta = photos.get(id);
    const image = images.get(id);
    return () => meta.result?.vehicleId === ctx.v.id && { meta: meta.result, blob: image.result };
  });
}

async function openPhoto(id, ctx) {
  const photo = await getPhoto(id, ctx);
  if (!photo) return;
  const { meta, blob } = photo;
  const src = await dataUrl(blob);
  const { esc } = ctx;
  if (ctx.v.id !== meta.vehicleId) return;
  ctx.sheet(`<h2>Detalle de la foto</h2>
    <img class="media-large" src="${src}" alt="${esc(meta.title || 'Foto del coche')}">
    <a class="media-link" href="${src}" download="garaje-${meta.date}.jpg">Descargar foto</a>
    <label for="media-title">Descripción</label>
    <input id="media-title" maxlength="120" value="${esc(meta.title)}" placeholder="Ej. Cambio de llantas">
    <label for="media-date">Fecha</label>
    <input type="date" id="media-date" value="${meta.date}" required>
    <label for="media-record">Trabajo asociado</label>
    <select id="media-record"><option value="">Sin vincular</option>${recordOptions(ctx, meta.recordId)}</select>
    <div class="acts">
      <button class="btn" data-act="mediaSave" data-id="${esc(id)}">Guardar</button>
      <button class="btn sec" data-act="mediaClose">Cerrar</button>
      <button class="btn dng" data-act="mediaDelete" data-id="${esc(id)}">Eliminar</button>
    </div>`);
}

async function changePhoto(id, ctx, remove) {
  const photo = await getPhoto(id, ctx);
  if (!photo) return;
  if (remove) {
    if (!confirm('¿Eliminar esta foto de la galería?')) return;
  } else {
    const { meta } = photo;
    meta.title = ctx.val('media-title').trim();
    meta.date = ctx.val('media-date');
    meta.recordId = ctx.val('media-record') || null;
    if (!validDate(meta.date)) throw new Error('Indica una fecha válida.');
  }
  await transaction('readwrite', (photos, images) => {
    if (remove) {
      photos.delete(id);
      images.delete(id);
    } else photos.put(photo.meta);
  });
  ctx.closeSheet();
  await drawGrid(ctx);
}

export function backupView() {
  return `<section class="card media-backup">
    <h3>Copia de seguridad</h3>
    <p class="mut">Incluye todos los coches, sus registros y sus fotos. El chat y las claves quedan fuera de la copia. Guarda el archivo en un lugar privado.</p>
    <div class="acts">
      <button class="btn sec" data-act="mediaExport">Exportar</button>
      <button class="btn sec" data-act="mediaImport">Importar</button>
      <input id="media-backup-file" type="file" accept=".json,application/json" hidden>
      ${undo ? '<button class="btn sec" data-act="mediaUndo">Deshacer importación</button>' : ''}
    </div>
    ${undo ? '<p class="note">Puedes recuperar la versión anterior hasta que recargues o cierres esta página.</p>' : ''}
    <details>
      <summary>Sincronización manual con WebDAV</summary>
      <p class="mut">Usa un archivo JSON de tu servidor privado. Al subirlo enviarás el garaje completo y las fotos sin cifrado adicional. Descarga primero la última versión si trabajas en varios dispositivos. Los cambios no se combinan.</p>
      <label for="media-url">URL privada del archivo HTTPS</label>
      <input id="media-url" type="url" autocomplete="off" placeholder="https://nube.ejemplo.com/dav/garaje.json">
      <label for="media-user">Usuario</label>
      <input id="media-user" autocomplete="off" autocapitalize="none" spellcheck="false">
      <label for="media-pass">Contraseña de aplicación</label>
      <input id="media-pass" type="password" autocomplete="off">
      <div class="acts">
        <button class="btn sec sm" data-act="mediaPull">Descargar y restaurar</button>
        <button class="btn sec sm" data-act="mediaPush">Subir copia</button>
      </div>
      <p class="note">La app no guarda estas credenciales. El servidor debe permitir CORS, peticiones condicionales y la lectura de ETag.</p>
    </details>
    <p class="note" role="status" id="media-status"></p>
  </section>`;
}

export function mountBackup(ctx) {
  const input = document.getElementById('media-backup-file');
  if (!input) return;
  input.onchange = () => {
    const file = input.files[0];
    input.value = '';
    if (file) run(ctx, async () => restore(ctx, await readBackup(file)));
  };
}

async function snapshot(ctx) {
  const garage = ctx.garage;
  const ids = new Set(garage.vehicles.map((v) => v.id));
  const entries = await transaction('readonly', (photos, images) => {
    const meta = photos.getAll();
    const data = images.getAll();
    const keys = images.getAllKeys();
    return () => ({ meta: meta.result, data: data.result, keys: keys.result });
  });
  const imageMap = new Map(entries.keys.map((id, i) => [id, entries.data[i]]));
  const items = entries.meta
    .filter((meta) => ids.has(meta.vehicleId))
    .map((meta) => ({ meta, blob: imageMap.get(meta.id) }));
  if (items.some((item) => !item.blob)) throw new Error(STORAGE_ERROR);
  return { garage, items };
}

function checkSize(size) {
  if (size > MAX_BACKUP)
    throw new Error('El archivo supera el límite de 128 MB. Descarga algunas fotos por separado.');
}

async function makeBackup(ctx) {
  const { garage, items } = await snapshot(ctx);
  // Serializar por foto evita concatenar todos los datos base64 en una única cadena.
  const chunks = [JSON.stringify(normalize(garage)).slice(0, -1), ',"photos":['];
  let size = chunks[0].length;
  for (const { meta, blob } of items) {
    const { thumb, ...details } = meta;
    const part = JSON.stringify({ ...details, data: await dataUrl(blob) });
    checkSize((size += part.length));
    if (chunks.length > 2) chunks.push(',');
    chunks.push(part);
  }
  chunks.push(']}');
  const file = new Blob(chunks, { type: 'application/json' });
  checkSize(file.size);
  return file;
}

async function readBackup(file) {
  checkSize(file.size);
  let garage, photos;
  try {
    const data = JSON.parse(await file.text());
    photos = data.photos === undefined ? [] : data.photos;
    delete data.photos;
    garage = normalize(data);
    if (!Array.isArray(photos)) throw new Error();
  } catch {
    throw new Error('Archivo no válido. Revisa la versión, los campos y el formato JSON.');
  }
  const ids = new Set();
  const items = [];
  for (const p of photos) {
    const vehicle = garage.vehicles.find((v) => v.id === p?.vehicleId);
    if (
      !vehicle ||
      typeof p.id !== 'string' ||
      !/^[\w-]{1,80}$/.test(p.id) ||
      ids.has(p.id) ||
      typeof p.title !== 'string' ||
      p.title.length > 120 ||
      !validDate(p.date) ||
      typeof p.data !== 'string' ||
      !p.data.startsWith('data:image/jpeg;base64,/9j/')
    )
      throw new Error(INVALID);
    ids.add(p.id);
    let bytes;
    try {
      const encoded = p.data.slice('data:image/jpeg;base64,'.length);
      const binary = atob(encoded);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    } catch {
      throw new Error(INVALID);
    }
    const { thumb, blob } = await processImage(new Blob([bytes], { type: 'image/jpeg' }), true);
    const recordId = vehicle.history.some((h) => h.id === p.recordId) ? p.recordId : null;
    items.push({
      blob,
      meta: { id: p.id, vehicleId: vehicle.id, title: p.title, date: p.date, recordId, thumb },
    });
  }
  return { garage, items };
}

async function restore(ctx, backup, undoing = false) {
  const count = backup.garage.vehicles.length;
  const message = `¿Reemplazar todo el garaje y sus fotos por la copia? Contiene ${count} ${count === 1 ? 'coche' : 'coches'} y ${backup.items.length} fotos.`;
  if (!confirm(message)) return false;
  const marker = revision;
  const old = await snapshot(ctx);
  let saved = false;
  try {
    await transaction('readwrite', (photos, images, tx) => {
      photos.clear();
      images.clear();
      for (const { meta, blob } of backup.items) {
        photos.add(meta);
        images.add(blob, meta.id);
      }
      // Si falla localStorage aún podemos cancelar la transacción completa de IndexedDB.
      photos.count().onsuccess = () => {
        if (revision !== marker || ctx.garage !== old.garage) return tx.abort();
        saved = ctx.replaceGarage(backup.garage);
        if (!saved) tx.abort();
      };
    });
  } catch {
    if (saved) ctx.replaceGarage(old.garage);
    throw new Error(
      'No se pudo restaurar el garaje. Revisa el espacio disponible e inténtalo de nuevo.'
    );
  }
  undo = undoing ? null : old;
  versions.clear();
  album = null;
  ctx.render();
  report(ctx, undoing ? 'Se recuperó el garaje anterior.' : 'Copia importada.');
  return true;
}

async function download(ctx) {
  const url = URL.createObjectURL(await makeBackup(ctx));
  const link = document.createElement('a');
  link.href = url;
  link.download = `garaje-e36-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function davHeaders(ctx) {
  const headers = new Headers();
  const user = ctx.val('media-user').trim();
  const password = ctx.val('media-pass');
  if (user || password) {
    if (!user || !password || user.includes(':'))
      throw new Error('Comprueba el usuario y la contraseña de aplicación.');
    const bytes = new TextEncoder().encode(user + ':' + password);
    headers.set('Authorization', 'Basic ' + btoa(String.fromCharCode(...bytes)));
  }
  return headers;
}

async function sync(ctx, upload) {
  let url;
  try {
    url = new URL(ctx.val('media-url'));
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.hash ||
      url.search ||
      url.pathname.endsWith('/')
    )
      throw new Error();
  } catch {
    throw new Error('Indica la URL HTTPS completa de un archivo privado, sin claves ni parámetros.');
  }
  const headers = davHeaders(ctx);
  const known = versions.get(url.href);
  if (upload) {
    if (
      !confirm(
        `¿Enviar todos los coches, registros y fotos a ${url.host}? Usa solo un servidor privado de confianza.`
      )
    )
      return;
    if (known) headers.set('If-Match', known);
    else headers.set('If-None-Match', '*');
    headers.set('Content-Type', 'application/json');
  }
  const controller = new AbortController();
  activeDav = controller;
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const body = upload ? await makeBackup(ctx) : undefined;
    const response = await fetch(url.href, {
      method: upload ? 'PUT' : 'GET',
      body,
      headers,
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
    if (response.status === 412)
      throw new Error(
        'Hay una versión remota diferente. Exporta tus cambios locales y descarga la copia antes de volver a subir.'
      );
    if (!response.ok)
      throw new Error(
        `WebDAV devolvió el error ${response.status}. Comprueba tus permisos y la URL del archivo.`
      );
    const etag = response.headers.get('ETag');
    if (!upload) {
      checkSize(Number(response.headers.get('Content-Length')));
      const backup = await readBackup(await response.blob());
      if (controller.signal.aborted || !(await restore(ctx, backup))) return;
    }
    if (controller.signal.aborted) return;
    if (etag && /^"[^"]*"$/.test(etag)) versions.set(url.href, etag);
    else versions.delete(url.href);
    if (upload) report(ctx, 'Copia subida a tu servidor.');
    if (!versions.has(url.href))
      report(ctx, 'Transferencia completada. Sin un ETag fuerte no podrás sobrescribir ese archivo.');
  } catch (error) {
    if (error.name === 'AbortError')
      throw new Error('Transferencia interrumpida. Comprueba el estado de la copia remota.');
    if (error instanceof TypeError)
      throw new Error('No se pudo conectar. Comprueba la red y los permisos CORS de tu servidor.');
    throw error;
  } finally {
    activeDav = null;
    clearTimeout(timer);
  }
}

export const mediaActions = {
  mediaAdd: () => document.getElementById('media-file').click(),
  mediaOpen: (id, ctx) => run(ctx, () => openPhoto(id, ctx)),
  mediaSave: (id, ctx) => run(ctx, () => changePhoto(id, ctx, false)),
  mediaDelete: (id, ctx) => run(ctx, () => changePhoto(id, ctx, true)),
  mediaClose: (_, ctx) => ctx.closeSheet(),
  mediaExport: (_, ctx) => run(ctx, () => download(ctx)),
  mediaImport: () => document.getElementById('media-backup-file').click(),
  mediaUndo: (_, ctx) => undo && run(ctx, () => restore(ctx, undo, true)),
  mediaPush: (_, ctx) => run(ctx, () => sync(ctx, true)),
  mediaPull: (_, ctx) => run(ctx, () => sync(ctx, false)),
};
