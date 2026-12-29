// Rows of overlapping colours on the page "Material". At rest they lie evenly. They open around the pointer like
// a magnifier: the colours glide with it, and the one under it shows its name. Without scripts a click shows it.
// Thread on its wall and vinyl on its rod need no script to do so; the waves run through them too.
import { ripple, RIPPLE_SPEED, RIPPLE_TIME, spread } from '../lib/spread';

interface Fan {
  row: HTMLElement;
  items: HTMLElement[];
  inputs: HTMLInputElement[];
  names: HTMLElement[];
  /** Read once, because reading it while the row moves makes the browser lay out the page again */
  size: number;
  step: number;
  /** Which colour the row opens at. Between two of them it is a fraction. */
  at: number;
  target: number;
  /** How far it is open, from 0 to 1 */
  width: number;
  wide: boolean;
  frame: number;
}
const fans = new Map<HTMLElement, Fan>();
/** The row under the pointer, or the one where a colour was tapped or chosen with the keyboard */
let active: Fan | null = null;
let touch: { fan: Fan; x: number; moved: boolean } | null = null;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function draw({ items, inputs, names, size, step, at, width }: Fan) {
  const full = size + 6;
  const last = items.length - 1;
  const chosen = width > 0 ? Math.round(at) : -1;
  items.forEach((item, index) => {
    const away = index - at;
    const offset = away < 0 ? -spread(-away, at, step, full) : spread(away, last - at, step, full);
    const left = index * step * (1 - width) + (at * step + offset) * width;
    item.style.transform = `translateX(${left.toFixed(2)}px)`;
    item.style.zIndex = index === chosen ? '1' : '0';
    if (inputs[index]!.checked !== (index === chosen)) inputs[index]!.checked = index === chosen;
    if (index !== chosen) return;
    // The name stays with the pointer while the colours glide below it. These are set on the name alone: on the row or
    // the colour the browser would have to style every part of every drawing again in each frame.
    const { style } = names[index]!;
    style.setProperty('--zug', `${(at * step - left).toFixed(2)}px`);
    style.setProperty('--ort', (last && at / last).toFixed(4));
    style.opacity = width.toFixed(3);
  });
}

/** Glides to where the row should be open, or closed. */
function glide(fan: Fan) {
  // While it moves it only takes the new target. Starting again with every move of the pointer would hold it still.
  if (fan.frame) return;
  let before = 0;
  const move = (now: number) => {
    before ||= now - 1000 / 60;
    const part = calm.matches ? 1 : 1 - Math.exp(-Math.max(0, now - before) / 40);
    const slow = calm.matches ? 1 : 1 - Math.exp(-Math.max(0, now - before) / 65);
    before = now;
    const near = (from: number, to: number, by: number) => (Math.abs(to - from) < 0.004 ? to : from + (to - from) * by);
    fan.at = near(fan.at, fan.target, part);
    fan.width = near(fan.width, Number(fan.wide), slow);
    draw(fan);
    const done = fan.at === fan.target && fan.width === Number(fan.wide);
    fan.frame = done || !fan.row.isConnected ? 0 : requestAnimationFrame(move);
  };
  fan.frame = requestAnimationFrame(move);
}

function open(fan: Fan, target: number) {
  if (active !== fan) close();
  active = fan;
  fan.target = Math.min(fan.items.length - 1, Math.max(0, target));
  // A closed row opens right where the pointer comes in.
  if (fan.width < 0.05) fan.at = fan.target;
  fan.wide = true;
  glide(fan);
}
function close() {
  if (!active) return;
  active.wide = false;
  glide(active);
  active = null;
  plan();
}

const ROWS = '.faecher, .wand, .haenge';
const inUse = () => active || document.querySelector(':is(.wand, .haenge):is(:hover, :has(:checked))');
/** The rows in view, for the waves */
const seen = new Set<HTMLElement>();
const view = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) seen.add(target as HTMLElement);
      else seen.delete(target as HTMLElement);
  },
  { threshold: 0.6, rootMargin: '-80px 0px 0px' },
);

/** A colour somewhere in the row or on the wall hops, and its neighbours follow in all directions. */
function wave(row: HTMLElement) {
  const items = [...row.children] as HTMLElement[];
  const from = Math.floor(Math.random() * items.length);
  const start = performance.now();
  // In a fan all of them start at the same place.
  const { offsetLeft: x, offsetTop: y, offsetWidth: size } = items[from]!;
  const distances = items.map((item, index) =>
    fans.has(row) ? Math.abs(index - from) : Math.hypot(item.offsetLeft - x, item.offsetTop - y) / size,
  );
  const end = Math.max(...distances) / RIPPLE_SPEED + RIPPLE_TIME;
  let strength = 1;
  const move = (now: number) => {
    // It makes way for the pointer.
    if (inUse()) strength *= 0.8;
    const time = (now - start) / 1000;
    const done = time >= end || strength < 0.05 || !row.isConnected;
    items.forEach((item, index) => {
      const up = done ? 0 : strength * ripple(distances[index]!, time);
      if (up) item.style.setProperty('--welle', up.toFixed(2));
      else item.style.removeProperty('--welle');
    });
    if (!done) requestAnimationFrame(move);
  };
  requestAnimationFrame(move);
}
/** Now and then a wave runs through one row in view, while nobody uses the rows or the filters. */
let next = 0;
function plan(wait = 9000 + Math.random() * 7000) {
  clearTimeout(next);
  if (!document.querySelector(ROWS)) return;
  next = window.setTimeout(() => {
    const rows = [...seen].filter((row) => row.childElementCount > 3);
    const row = rows[Math.floor(Math.random() * rows.length)];
    const busy = inUse() || calm.matches || document.hidden || document.querySelector('.auswahl [open]');
    if (row && !busy) wave(row);
    plan();
  }, wait);
}

/** After every change of the page, which also takes the places of the colours away, and of its size. */
export function showFans(): void {
  active = touch = null;
  for (const { frame } of fans.values()) cancelAnimationFrame(frame);
  fans.clear();
  view.disconnect();
  seen.clear();
  for (const row of document.querySelectorAll<HTMLElement>('.faecher')) {
    const items = [...row.children] as HTMLElement[];
    const inputs = [...row.querySelectorAll('input')];
    const names = [...row.querySelectorAll<HTMLElement>('label > span')];
    const size = row.querySelector('label')!.offsetWidth;
    // Short rows overlap too, so all of them can open.
    const step = Math.min(size * 0.62, (row.clientWidth - size) / (items.length - 1));
    const fan = { row, items, inputs, names, size, step, at: 0, target: 0, width: 0, wide: false, frame: 0 };
    fans.set(row, fan);
    row.classList.add('offen');
    draw(fan);
  }
  for (const row of document.querySelectorAll<HTMLElement>(ROWS)) view.observe(row);
  // On a wall the names keep inside of it, wherever their line breaks.
  for (const row of document.querySelectorAll<HTMLElement>('.wand, .haenge'))
    for (const item of row.children as HTMLCollectionOf<HTMLElement>)
      item.style.setProperty(
        '--ort',
        ((item.offsetLeft - row.offsetLeft) / Math.max(1, row.clientWidth - item.offsetWidth)).toFixed(3),
      );
  plan(2500);
}

const letGo = (except?: Element | null) => {
  for (const input of document.querySelectorAll<HTMLInputElement>(':is(.wand, .haenge) :checked'))
    if (!except?.contains(input) && !input.matches(':focus-visible')) input.checked = false;
};
const fanOf = (target: EventTarget | null) =>
  target instanceof Element ? fans.get(target.closest<HTMLElement>('.faecher')!) : undefined;
function follow(fan: Fan, x: number, touched = false) {
  const { size, step } = fan;
  const place = (x - fan.row.getBoundingClientRect().left - size / 2) / step;
  // A short row ends before its box does.
  if (!touched && place > fan.items.length - 1 + size / 2 / step) close();
  else open(fan, place);
}
document.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'mouse') {
    const fan = fanOf(event.target);
    if (fan) follow(fan, event.clientX);
    else close();
    // A click on a wall does not keep its name open once the pointer is gone.
    const row = event.target instanceof Element && event.target.closest('.wand, .haenge');
    if (!row) letGo();
  } else if (touch && (touch.moved ||= Math.abs(event.clientX - touch.x) > 6)) follow(touch.fan, event.clientX, true);
});
document.documentElement.addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse') close();
});
// A tapped colour keeps its name until something else is tapped.
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse') return;
  const fan = fanOf(event.target);
  if (fan !== active) close();
  letGo(event.target instanceof Element ? event.target.closest('.wand, .haenge') : null);
  touch = fan ? { fan, x: event.clientX, moved: false } : null;
});
for (const end of ['pointerup', 'pointercancel'])
  document.addEventListener(end, () => {
    if (touch?.moved && active) open(active, Math.round(active.target));
    touch = null;
  });
// Arrow keys and taps
document.addEventListener('change', (event) => {
  const fan = fanOf(event.target);
  if (fan) open(fan, fan.inputs.indexOf(event.target as HTMLInputElement));
});
document.addEventListener('focusout', (event) => {
  const fan = fanOf(event.target);
  if (fan && fan === active && fanOf(event.relatedTarget) !== fan && !fan.row.matches(':hover')) close();
});
