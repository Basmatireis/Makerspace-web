import { go } from './soft-navigation';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = (): ScrollBehavior => (calm.matches ? 'auto' : 'smooth');

// ---------- Header and menu
const nav = document.getElementById('nav')!;
const menu = document.getElementById('menu')!;
const top = document.querySelector<HTMLElement>('header.top')!;

function openMenu(open: boolean) {
  nav.classList.toggle('auf', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', (open ? menu.dataset.close : menu.dataset.open) ?? '');
}
menu.addEventListener('click', () => openMenu(!nav.classList.contains('auf')));
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !nav.classList.contains('auf')) return;
  openMenu(false);
  menu.focus();
});

/** Sticky parts of the calendar and the room start below the header; the room also leaves space for the banner. */
function measure() {
  if (nav.classList.contains('auf')) return;
  root.style.setProperty('--kopf', `${top.offsetHeight - 1}px`);
  root.style.setProperty('--wkopf', `${top.offsetHeight}px`);
  root.style.setProperty('--whinweis', `${document.querySelector<HTMLElement>('.hinweis')?.offsetHeight ?? 0}px`);
}
addEventListener('resize', () => {
  measure();
  sameHeight();
});

// ---------- Dimmed colours; theme.js set them before the first paint
const dark = matchMedia('(prefers-color-scheme: dark)');
const view = document.getElementById('ansicht')!;
const stored = () => {
  try {
    return localStorage.getItem('farben') ?? 'auto';
  } catch {
    return 'auto';
  }
};
let choice = ['hell', 'dunkel'].includes(stored()) ? stored() : 'auto';
function paint() {
  const dimmed = choice === 'auto' ? dark.matches : choice === 'dunkel';
  root.classList.toggle('dunkel', dimmed);
  const name = view.dataset[choice]!;
  view.dataset.f = choice;
  view.setAttribute('aria-label', `${view.dataset.name}: ${name}`);
  view.querySelector('.fw')!.textContent = name;
  void drawings?.then(({ Maschinen }) => Maschinen.nacht(dimmed));
  void room?.then((module) => module.redraw());
}
let named = 0;
view.addEventListener('click', () => {
  // The first press always changes something: from automatic to the opposite of what is shown.
  const order = dark.matches ? ['auto', 'hell', 'dunkel'] : ['auto', 'dunkel', 'hell'];
  choice = order[(order.indexOf(choice) + 1) % 3]!;
  try {
    localStorage.setItem('farben', choice);
  } catch {
    // Storage may be blocked; the choice then lasts for this page.
  }
  paint();
  view.classList.add('neu');
  clearTimeout(named);
  named = window.setTimeout(() => view.classList.remove('neu'), 1600);
});
dark.addEventListener('change', paint);

// ---------- The other language keeps the place on the page
const language = document.getElementById('language')!;
language.addEventListener('click', () => {
  try {
    sessionStorage.setItem('stelle', String(scrollY));
  } catch {
    // Then the page starts at the top.
  }
});
function restorePlace() {
  try {
    const place = sessionStorage.getItem('stelle');
    sessionStorage.removeItem('stelle');
    if (place) scrollTo({ top: Number(place), behavior: 'instant' });
  } catch {
    // Nothing to restore.
  }
}

// ---------- Drawn machines and the room, loaded only where a page has them
let drawings: Promise<typeof import('./machines/drawings.js')> | null = null;
let room: Promise<typeof import('./room.js')> | null = null;

function draw() {
  const stage = document.getElementById('buehne');
  if (stage || document.querySelector('canvas[data-m]')) {
    drawings ??= import('./machines/drawings.js');
    void drawings.then(({ Maschinen }) => {
      Maschinen.nacht(root.classList.contains('dunkel'));
      if (stage) Maschinen.an(stage);
      Maschinen.kacheln(document);
    });
  }
  if (document.querySelector('[data-room]')) {
    room ??= import('./room.js');
    void room.then((module) => module.show((path: string) => navigate(path)));
  }
}

// ---------- Tabs of a device: the chosen one stays open on the next device
let tab = '';
function showTab(wanted?: string) {
  const tabs = [...document.querySelectorAll<HTMLElement>('[data-tab]')];
  if (!tabs.length) return;
  if (wanted) tab = wanted;
  const open = tabs.find((item) => item.dataset.tab === tab) ?? tabs[0]!;
  for (const item of tabs) {
    item.setAttribute('aria-selected', String(item === open));
    item.tabIndex = item === open ? 0 : -1;
    document.getElementById(`panel-${item.dataset.tab}`)?.classList.toggle('an', item === open);
  }
}
document.addEventListener('keydown', (event) => {
  const item = event.target instanceof Element && event.target.closest<HTMLElement>('[data-tab]');
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!item || !step) return;
  event.preventDefault();
  const tabs = [...document.querySelectorAll<HTMLElement>('[data-tab]')];
  const next = tabs[(tabs.indexOf(item) + step + tabs.length) % tabs.length]!;
  showTab(next.dataset.tab);
  next.focus();
});

// ---------- The coloured box is as high on every device as the longest text needs, so nothing below it jumps
let measured = '';
function sameHeight(anew = false) {
  const heads = document.querySelector<HTMLTemplateElement>('template[data-heads]');
  const panel = heads?.closest<HTMLElement>('.wtafel');
  if (!heads || !panel?.clientWidth) return;
  const size = `${panel.clientWidth} ${innerHeight}`;
  const host = panel.closest<HTMLElement>('.wr')!;
  if (size === measured && !anew && host.style.getPropertyValue('--wbox')) return;
  measured = size;
  const trial = document.createElement('div');
  trial.className = 'wmess';
  trial.setAttribute('aria-hidden', 'true');
  trial.append(heads.content.cloneNode(true));
  panel.append(trial);
  const height = Math.max(...[...trial.children].map((head) => head.getBoundingClientRect().height));
  trial.remove();
  host.style.setProperty('--wbox', `${Math.ceil(height)}px`);
}
void document.fonts?.ready.then(() => {
  measure();
  sameHeight(true);
});

// ---------- Places on the page, below everything that stays at the top
const offset = () => top.offsetHeight + (document.querySelector<HTMLElement>('.kspr')?.offsetHeight ?? 0) - 1;
function toHash(hash: string, behavior: ScrollBehavior) {
  const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!target) return;
  const row = target.closest('.kwz') ?? target;
  scrollTo({ top: row.getBoundingClientRect().top + scrollY - offset() + (row === target ? 8 : 0), behavior });
}

// ---------- Changing the page without loading it
let shownPath = location.pathname + location.search;

function arrive(url: URL, back = false) {
  shownPath = url.pathname + url.search;
  openMenu(false);
  refresh();
  const view = document.querySelector<HTMLElement>('.wtafel');
  if (view && view.dataset.view !== lastView) showView(view, back);
  else if (url.hash) toHash(url.hash, smooth());
  else if (document.querySelector('.kantw') && !back) {
    // On a phone the answer may be below the edge after choosing something.
    const below = document.querySelector('.kantw')!.getBoundingClientRect().bottom - innerHeight;
    if (below > 0 && !url.searchParams.get('tag')) scrollBy({ top: below, behavior: smooth() });
  }
}

let lastView = document.querySelector<HTMLElement>('.wtafel')?.dataset.view;
/** Another device or list in the panel next to the room: focus follows. */
function showView(panel: HTMLElement, back: boolean) {
  const before = lastView;
  lastView = panel.dataset.view;
  if (lastView?.startsWith('list-') && before?.startsWith('list-')) return;
  panel.scrollTop = 0;
  const entry = panel.querySelector<HTMLElement>(`[data-device="${before}"]`);
  if (entry) {
    entry.focus({ preventScroll: true });
    if (matchMedia('(max-width: 860px)').matches) scrollBy(0, entry.getBoundingClientRect().top - innerHeight * 0.75);
    else panel.scrollTop = entry.offsetTop - panel.clientHeight / 2;
  } else {
    if (!back) scrollTo({ top: 0, behavior: 'instant' });
    panel.querySelector('h1')?.focus({ preventScroll: true });
  }
}

const navigate = (address: string, change: 'push' | 'replace' = 'push') => go(address, change, arrive);

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const tabButton = event.target.closest<HTMLElement>('[data-tab]');
  if (tabButton) return showTab(tabButton.dataset.tab);
  const more = event.target.closest<HTMLElement>('.kauf');
  if (more) {
    const open = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(open));
    document.getElementById(more.getAttribute('aria-controls')!)?.classList.toggle('auf', open);
    return;
  }
  const link = event.target.closest<HTMLAnchorElement>('a[data-soft]');
  if (
    !link ||
    event.defaultPrevented ||
    event.button ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  const url = new URL(link.href);
  if (url.pathname + url.search === shownPath && url.hash) {
    history.replaceState(null, '', url);
    toHash(url.hash, smooth());
  } else void navigate(link.href);
});
addEventListener('popstate', () => {
  if (location.pathname + location.search !== shownPath) void go(location.href, 'none', (url) => arrive(url, true));
});

// ---------- Search while typing
let typing = 0;
const searchOf = (form: HTMLFormElement) => {
  const values = [...new FormData(form)].filter(([, value]) => value !== '') as [string, string][];
  const query = new URLSearchParams(values).toString();
  return form.action.split('?')[0] + (query ? `?${query}` : '');
};
document.addEventListener('input', (event) => {
  const form = event.target instanceof HTMLInputElement && event.target.form;
  if (!form || !form.matches('form[data-soft]')) return;
  clearTimeout(typing);
  typing = window.setTimeout(() => void navigate(searchOf(form), 'replace'), 250);
});
document.addEventListener('submit', (event) => {
  const form = event.target as HTMLFormElement;
  if (!form.matches('form[data-soft]')) return;
  event.preventDefault();
  clearTimeout(typing);
  void navigate(searchOf(form), 'replace');
});

// ---------- Many colours in one row: the one at the pointer comes forward, a finger slides through them
let slide: { fan: HTMLElement; x: number; moved: boolean } | null = null;
function chooseAt(fan: HTMLElement, x: number) {
  const inputs = fan.querySelectorAll<HTMLInputElement>('input');
  const first = fan.firstElementChild!.getBoundingClientRect().left;
  const last = fan.lastElementChild!.getBoundingClientRect();
  // Measured on evenly spread colours, so the row does not run away from the pointer while it makes room.
  const place = (x - first - last.width / 2) / (last.left - first);
  inputs[Math.round(Math.min(1, Math.max(0, place)) * (inputs.length - 1))]!.checked = true;
}
document.addEventListener('pointerdown', (event) => {
  const fan = event.target instanceof Element && event.target.closest<HTMLElement>('.faecher');
  slide = fan && event.pointerType !== 'mouse' ? { fan, x: event.clientX, moved: false } : null;
});
document.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'mouse') {
    const fan = event.target instanceof Element && event.target.closest<HTMLElement>('.faecher');
    if (fan) chooseAt(fan, event.clientX);
  } else if (slide && (slide.moved ||= Math.abs(event.clientX - slide.x) > 6)) chooseAt(slide.fan, event.clientX);
});
for (const end of ['pointerup', 'pointercancel']) document.addEventListener(end, () => (slide = null));
/** After a search other colours stand in the row. */
function chooseFirst() {
  for (const fan of document.querySelectorAll('.faecher'))
    if (!fan.querySelector(':checked')) fan.querySelector<HTMLInputElement>('input')!.checked = true;
}

/** The chosen filter may stand beyond the edge of a phone. */
function showFilter() {
  const chosen = document.querySelector<HTMLElement>('.matwahl [aria-current]');
  const row = chosen?.parentElement;
  if (chosen && row) row.scrollLeft = chosen.offsetLeft - row.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
}

// ---------- Settings are saved with every switch, one after the other
let saving: Promise<void> = Promise.resolve();
document.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  const form = input.form;
  if (!form?.matches('[data-autosave]')) return;
  const status = form.querySelector('[role=status]')!;
  const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>);
  status.textContent = '';
  saving = saving.then(async () => {
    const saved = await fetch(form.action, { method: 'POST', body }).then(
      // Without a session the answer is the sign-in page.
      (response) => response.ok && new URL(response.url).searchParams.has('gespeichert'),
      () => false,
    );
    if (!saved) input.checked = !input.checked;
    status.textContent = (saved ? form.dataset.saved : form.dataset.failed) ?? '';
  });
});

// ---------- Link from the mail: take the token out of the address and hand it to the server
function readToken() {
  const form = document.querySelector<HTMLFormElement>('form[data-token]');
  if (!form) return;
  const token = new URLSearchParams(location.hash.slice(1)).get('token');
  if (!token) return;
  history.replaceState(null, '', location.pathname + location.search);
  form.querySelector<HTMLInputElement>('[name=token]')!.value = token;
  form.hidden = false;
  document.querySelector<HTMLElement>('[data-no-token]')!.hidden = true;
  if (form.dataset.token === 'submit') form.submit();
}

// ---------- After asking for a link: goes on once it was confirmed, on whatever device
const waiting = document.querySelector<HTMLElement>('[data-wait]');
if (waiting) {
  let busy = false;
  const ask = async () => {
    if (busy || !waiting.isConnected) return;
    busy = true;
    const answer = await fetch(waiting.dataset.wait!, { method: 'POST' }).catch(() => null);
    if (answer?.status === 200) location.replace(((await answer.json()) as { to: string }).to);
    else if (answer?.status === 410) location.replace(waiting.dataset.late!);
    else busy = false;
  };
  setInterval(ask, 3000);
  // Browsers slow pages in the background down.
  document.addEventListener('visibilitychange', () => void (document.hidden || ask()));
}

// ---------- Parts that show what is going on right now
for (const part of document.querySelectorAll<HTMLElement>('[data-part]'))
  setInterval(
    async () => {
      if (document.hidden || !part.isConnected) return;
      const response = await fetch(part.dataset.part!).catch(() => null);
      if (response?.ok) part.innerHTML = await response.text();
    },
    Number(part.dataset.every) * 1000,
  );

/** After every change of the page. */
function refresh() {
  measure();
  sameHeight();
  showTab();
  chooseFirst();
  showFilter();
  draw();
}
refresh();
paint();
readToken();
restorePlace();
if (location.hash) toHash(location.hash, 'instant');
