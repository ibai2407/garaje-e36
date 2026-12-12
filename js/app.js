import { KEY, load, save, freshGarage } from './storage.js';
import { today, sorted } from './maintenance.js';
import { header, home, plan, results, log, todo, more, settings } from './views.js';
import { carEditor, odometer, record, item, todo as editTodo } from './forms.js';
import { extrasView, extraActions, mountExtras, setSection } from './extras.js';
import { chatView, chatActions, mountChat, migrateChat, resetChat, cancelChat } from './chat.js';
import { mediaView, mediaActions, mountMedia, mountBackup, openGallery, clearMedia } from './media.js';
import { faultsView, faultActions, mountFaults } from './faults.js';
import { mount, leave, studioActions } from './studio.js';
import { $, esc, fmt, fdate, sheet, closeSheet, val, toast, button, download } from './ui.js';

let garage,
  tab = 'home',
  filter = '',
  recordFilter = '',
  snapshot;
const vehicle = () => garage.vehicles.find((v) => v.id === garage.activeId);
const views = {
  home,
  faults: faultsView,
  plan,
  log,
  todo,
  more,
  set: settings,
  chat: chatView,
  media: mediaView,
  extras: extrasView,
};
const mounts = {
  home: mount,
  faults: mountFaults,
  chat: mountChat,
  media: mountMedia,
  set: mountBackup,
  extras: mountExtras,
  plan(ctx) {
    const show = () => ($('results').innerHTML = results(ctx.v, val('search'), filter));
    $('search').oninput = show;
    $('filter').onchange = () => {
      filter = val('filter');
      show();
    };
    show();
  },
};

function context() {
  const carId = garage.activeId;
  return {
    get garage() {
      return garage;
    },
    get v() {
      return vehicle();
    },
    get tab() {
      return tab;
    },
    filter,
    recordFilter,
    toast,
    esc,
    fmt,
    fdate,
    go,
    sheet,
    closeSheet,
    val,
    render,
    replaceGarage,
    update,
    isCurrent: () => carId === garage.activeId,
    openRecord: (id, d) => record(context(), id, d),
    openItem: (id, d) => item(context(), id, d),
  };
}
function persist(next) {
  try {
    if (localStorage.getItem(KEY) !== snapshot)
      throw Error('El garaje ha cambiado en otra pestaña. Recarga antes de guardar.');
    garage = save(next);
    snapshot = JSON.stringify(garage);
    return true;
  } catch (error) {
    toast(error.message);
    return false;
  }
}
function replaceGarage(next) {
  if (!persist(next)) return false;
  cancelChat();
  filter = recordFilter = '';
  closeSheet();
  render();
  return true;
}
function update(fn, message) {
  const next = structuredClone(garage);
  const target = next.vehicles.find((v) => v.id === next.activeId);
  const previousKm = target.car.km;
  fn(target);
  if (!persist(next)) return false;
  closeSheet();
  render();
  if (message) toast(message);
  if (target.car.km !== previousKm) notify();
  return true;
}

function go(to, selection = '') {
  if (['calendar', 'fuel', 'shopping', 'expenses'].includes(to)) {
    setSection(to);
    to = 'extras';
  }
  if (!Object.hasOwn(views, to)) return;
  closeSheet();
  tab = to;
  filter = tab === 'plan' ? selection : '';
  recordFilter = tab === 'log' ? selection : '';
  render();
  scrollTo(0, 0);
}
function report(error) {
  console.error(error);
  toast(error.message || 'No se pudo completar la operación');
}
function render() {
  leave();
  const ctx = context(),
    { top, tabs } = header(ctx);
  $('top').innerHTML = top;
  $('tabs').innerHTML = tabs;
  $('view').className = tab;
  $('view').innerHTML = views[tab](ctx);
  Promise.resolve(mounts[tab]?.(ctx)).catch(report);
}
async function notify() {
  const v = vehicle();
  if (window.Notification?.permission !== 'granted' || v.notified === today()) return;
  const urgent = sorted(v).filter(({ s }) => s.rank < 2);
  if (!urgent.length) return;
  const opts = {
    body: urgent
      .slice(0, 4)
      .map(({ i, s }) => i.name + ' · ' + s.txt)
      .join('\n'),
    tag: 'e36-' + v.id,
  };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.active) await registration.showNotification(v.car.name, opts);
    else new Notification(v.car.name, opts);
    if (v === vehicle()) {
      const next = structuredClone(garage);
      next.vehicles.find((i) => i.id === v.id).notified = today();
      persist(next);
    }
  } catch {
    toast('Aviso no disponible. Revisa el plan en la app.');
  }
}
async function removeData(id = null) {
  if (
    !confirm(
      id
        ? '¿Eliminar este coche, sus fotos y conversaciones?'
        : '¿Borrar todos los coches, fotos, conversaciones y ajustes de este navegador?'
    )
  )
    return;
  const next = id ? structuredClone(garage) : freshGarage();
  if (id) {
    next.vehicles = next.vehicles.filter((v) => v.id !== id);
    next.activeId = next.vehicles[0].id;
  }
  if (!persist(next)) return;
  const cleared = resetChat(id);
  go('home');
  try {
    await clearMedia(id);
  } catch {
    toast('No se pudieron eliminar todas las fotos locales.');
    return;
  }
  toast(cleared ? 'Datos eliminados' : 'No se pudo eliminar el historial del chat');
}
const actions = {
  ...chatActions,
  ...extraActions,
  ...mediaActions,
  ...studioActions,
  ...faultActions,
  close: closeSheet,
  go: (id) => go(id),
  odo: (_, ctx) => odometer(ctx),
  customize: (_, ctx) => carEditor(ctx),
  garage() {
    sheet(`<h2>Mis coches</h2>${garage.vehicles.map((v) => button('selectcar', v.id === garage.activeId ? 'check' : 'car-front', v.car.name, v.id, 'btn sec full car-opt')).join('')}
      <div class="acts">${button('addcar', 'plus', 'Añadir coche', '', 'btn')}${button('customize', 'pencil', 'Editar actual')}</div>`);
  },
  addcar: (_, ctx) => carEditor(ctx, true),
  selectcar(id) {
    if (replaceGarage({ ...garage, activeId: id })) go('home');
  },
  delcar: (id) => removeData(id),
  reset: () => removeData(),
  filter: (id) => go('plan', id),
  records: (id) => go('log', id),
  edit: (id, ctx) => item(ctx, id),
  done: (id, ctx) => record(ctx, id),
  newrec: (id, ctx) => record(ctx, id),
  record: (id, ctx) => record(ctx, '', {}, id),
  receipt: openGallery,
  task: (id, ctx) => editTodo(ctx, id),
  toggle(id) {
    if (
      !update((v) => {
        const t = v.todos.find((t) => t.id === id);
        t.done = !t.done;
      })
    )
      render();
  },
  deltodo(id) {
    if (confirm('¿Eliminar este pendiente?'))
      update((v) => {
        v.todos = v.todos.filter((t) => t.id !== id);
      }, 'Pendiente eliminado');
  },
  delitem(id) {
    if (confirm('¿Quitar la pieza del plan y conservar sus trabajos en el historial?'))
      update((v) => {
        v.items = v.items.filter((i) => i.id !== id);
        for (const row of v.history) if (row.itemId === id) row.itemId = null;
      }, 'Pieza eliminada del plan');
  },
  delrec(id) {
    if (confirm('¿Borrar el trabajo y recalcular la revisión? Se conservarán las fotos en la galería.'))
      update((v) => {
        v.history = v.history.filter((r) => r.id !== id);
      }, 'Historial actualizado');
  },
  async notify() {
    await Notification.requestPermission();
    render();
    notify();
  },
};
document.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-act]');
  if (!btn || !garage) return;
  const { act, id } = btn.dataset;
  if (!Object.hasOwn(actions, act)) return;
  try {
    await actions[act](id || '', context(), event);
  } catch (error) {
    report(error);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('sheet').open && document.body.classList.contains('wide'))
    actions.expand();
});
$('sheet').addEventListener('cancel', (e) => {
  e.preventDefault();
  closeSheet();
});
$('sheet').addEventListener('click', (e) => {
  if (e.target !== $('sheet')) return;
  const rect = e.target.getBoundingClientRect();
  if (e.clientY < rect.top || e.clientY > rect.bottom || e.clientX < rect.left || e.clientX > rect.right)
    closeSheet();
});
function boot() {
  try {
    snapshot = localStorage.getItem(KEY);
    garage = load();
  } catch (error) {
    $('view').innerHTML = `<h2>No se ha podido abrir el garaje</h2>
      <p>${esc(error.message)}. Los datos originales se han conservado.</p>
      <div class="acts"><button class="btn" id="rescue">Descargar datos originales</button>
      <button class="btn dng" id="renew">Iniciar garaje vacío</button></div>`;
    $('rescue').onclick = () => download(snapshot || '', 'application/json', 'recuperacion-e36.json');
    $('renew').onclick = () => {
      if (
        confirm('Se reemplazarán los datos del plan y los registros guardados. ¿Continuar?') &&
        persist(freshGarage())
      )
        location.reload();
    };
    return;
  }
  migrateChat(garage.vehicles[0].id);
  render();
  notify();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.portableGarage)
    navigator.serviceWorker
      .register('./service-worker.js')
      .catch(() => toast('Modo sin conexión no disponible'));
}
boot();
