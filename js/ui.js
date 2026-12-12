import { icon } from './icons.js';
export const $ = (id) => document.getElementById(id);
export const val = (id) => $(id).value;
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export const fmt = (n) => Number(n).toLocaleString('es-ES', { useGrouping: 'always' });
export const fdate = (d) =>
  d
    ? new Date(d + 'T12:00:00').toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';
export const money = (n) => Number(n).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
export const button = (act, ico, label, id = '', css = 'btn sec sm') =>
  `<button type="button" class="${css}" data-act="${act}" data-id="${esc(id)}">${ico ? icon(ico, 17) : ''}${esc(label)}</button>`;
export const tool = (act, ico, label, id = '', css = 'tool') =>
  `<button type="button" class="${css}" data-act="${act}" data-id="${esc(id)}" aria-label="${label}" title="${label}">${icon(ico)}</button>`;
export const options = (values, current) =>
  Object.entries(values)
    .map(([k, v]) => `<option value="${esc(k)}" ${k === current ? 'selected' : ''}>${esc(v)}</option>`)
    .join('');
export function toast(message) {
  const box = $('toast');
  const dialog = $('sheet');
  (dialog.open ? dialog : document.body).append(box);
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove('show'), 3700);
}
export function closeSheet() {
  const dialog = $('sheet');
  document.body.append($('toast'));
  dialog.close();
  dialog.replaceChildren();
}
export function sheet(html) {
  const dialog = $('sheet');
  document.body.append($('toast'));
  dialog.removeAttribute('aria-labelledby');
  dialog.innerHTML = tool('close', 'x', 'Cerrar', '', 'tool dismiss') + html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
export function download(data, type, filename) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export function form(title, html, onSave, actions = '', submit = 'Guardar') {
  sheet(`<h2>${esc(title)}</h2><form id="editor">${html}<div class="acts">
    <button class="btn" type="submit">${icon('check', 18)}${submit}</button>${button('close', '', 'Cancelar')}${actions}</div></form>`);
  $('editor').onsubmit = (e) => {
    e.preventDefault();
    try {
      onSave(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      toast(err.message);
    }
  };
}
