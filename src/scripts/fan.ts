// Rows of overlapping colours on the page "Material". At rest they lie evenly. They open around the pointer like
// a magnifier: the colours glide with it, and the one under it shows its name. Without scripts a click shows it.
import { spread } from '../lib/spread';

interface Fan {
  row: HTMLElement;
  items: HTMLElement[];
  inputs: HTMLInputElement[];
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
/** Whether a row was opened, so nobody needs to be shown how */
let known = false;
const waved = new WeakSet<HTMLElement>();
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function measure({ row, items }: Fan) {
  const size = items[0]!.querySelector('label')!.offsetWidth;
  // Short rows overlap too, so all of them can open.
  return { size, full: size + 6, step: Math.min(size * 0.62, (row.clientWidth - size) / (items.length - 1)) };
}

function draw({ row, items, inputs, at, width }: Fan, choose = true) {
  const { full, step } = measure({ row, items } as Fan);
  const last = items.length - 1;
  const chosen = choose && width > 0 ? Math.round(at) : -1;
  items.forEach((item, index) => {
    const away = index - at;
    const offset = away < 0 ? -spread(-away, at, step, full) : spread(away, last - at, step, full);
    const left = index * step * (1 - width) + (at * step + offset) * width;
    item.style.transform = `translateX(${left.toFixed(2)}px)`;
    item.style.zIndex = index === chosen ? '1' : '0';
    // The name stays with the pointer while the colours glide below it.
    item.style.setProperty('--zug', `${(at * step - left).toFixed(2)}px`);
    item.style.setProperty('--ort', (last && at / last).toFixed(4));
    if (inputs[index]!.checked !== (index === chosen)) inputs[index]!.checked = index === chosen;
  });
  row.style.setProperty('--auf', choose ? width.toFixed(3) : '0');
}

/** Glides to where the row should be open, or closed. */
function glide(fan: Fan) {
  cancelAnimationFrame(fan.frame);
  let before = performance.now();
  const move = (now: number) => {
    const part = calm.matches ? 1 : 1 - Math.exp(-Math.max(0, now - before) / 55);
    const slow = calm.matches ? 1 : 1 - Math.exp(-Math.max(0, now - before) / 85);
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
  known = true;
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
}

/** When the first row of a group comes into view, a quiet wave runs through it once and shows that it can open. */
function wave(fan: Fan) {
  waved.add(fan.row);
  const start = performance.now() + 500;
  const move = (now: number) => {
    const time = Math.min(1, Math.max(0, (now - start) / 1700));
    fan.at = fan.target = time * (fan.items.length - 1);
    fan.width = 0.55 * Math.sin(Math.PI * time) ** 2;
    draw(fan, false);
    if (time < 1 && fan.row.isConnected) fan.frame = requestAnimationFrame(move);
    else {
      fan.width = fan.frame = 0;
      draw(fan);
    }
  };
  fan.frame = requestAnimationFrame(move);
}
const seen = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      const fan = fans.get(target as HTMLElement);
      if (isIntersecting && fan && !known && !calm.matches && !waved.has(fan.row)) wave(fan);
    }
  },
  { threshold: 1, rootMargin: '-80px 0px -40px' },
);

/** After every change of the page, which also takes the places of the colours away, and of its size. */
export function showFans(): void {
  active = touch = null;
  for (const { frame } of fans.values()) cancelAnimationFrame(frame);
  fans.clear();
  seen.disconnect();
  for (const row of document.querySelectorAll<HTMLElement>('.faecher')) {
    const items = [...row.children] as HTMLElement[];
    const inputs = [...row.querySelectorAll('input')];
    const fan = { row, items, inputs, at: 0, target: 0, width: 0, wide: false, frame: 0 };
    if (row === row.closest('.matliste > div')?.querySelector('.faecher')) seen.observe(row);
    fans.set(row, fan);
    row.classList.add('offen');
    draw(fan);
  }
}

const fanOf = (target: EventTarget | null) =>
  target instanceof Element ? fans.get(target.closest<HTMLElement>('.faecher')!) : undefined;
function follow(fan: Fan, x: number, touched = false) {
  const { size, step } = measure(fan);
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
