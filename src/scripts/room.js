// The room in 3D on the equipment page: labels, camera and choosing a device. The room itself is in machines/.
import { Bild, Netz3 } from './machines/mesh.js';
import { Geraete } from './machines/models.js';
import { PLACES, ZONES } from './machines/places.js';
import { Raum } from './machines/room-model.js';
import { SIGNS, progressSign } from './machines/signs.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
/** Lets the page react between two heavy steps. */
const breathe = () => new Promise((done) => setTimeout(done));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

let navigate = () => {};
let host = null;
let room = null;
const state = { slug: '', category: '', zone: null };

const SIGN_ATTRIBUTES = Object.entries({
  class: 'wz',
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.7',
  'stroke-linejoin': 'round',
});
const text = (name) => (document.documentElement.lang === 'en' && name[1]) || name[0];
const settings = () => document.querySelector('[data-room-state]').dataset;
const base = () => settings().list;
const open = (slug) => navigate(`${base()}/${slug}`);

/** Called after every change of the page; builds the room the first time. */
export function show(go) {
  navigate = go;
  const element = document.querySelector('[data-room]');
  if (!element) return;
  const { slug, category } = settings();
  const changed = slug !== state.slug || category !== state.category;
  if (changed) state.zone = null;
  Object.assign(state, { slug, category });
  if (host !== element) {
    host = element;
    room = null;
    const find = (selector) => element.querySelector(selector);
    build(element, JSON.parse(element.dataset.room)).then(
      (built) => {
        room = built;
        room.show(true);
      },
      (error) => {
        console.error(error);
        find('.wfehler').hidden = false;
        find('.wwerk').hidden = true;
      },
    );
  } else if (changed) room?.show();
}
export const redraw = () => room?.redraw();

function whole() {
  state.zone = null;
  if (state.slug) navigate(base());
  else room?.show();
}
addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && host?.isConnected && (state.slug || state.zone)) whole();
});
// The entry in the list and the device in the room light up together.
for (const [type, on] of [
  ['mouseover', true],
  ['mouseout', false],
  ['focusin', true],
  ['focusout', false],
])
  document.addEventListener(type, (event) => {
    const entry = event.target.closest?.('[data-device]');
    if (entry) room?.highlight(on ? entry.dataset.device : null);
  });

async function build(element, devices) {
  const canvas = element.querySelector('canvas');
  const labelsHost = element.querySelector('.wschilder');
  const wholeButton = element.querySelector('.wganz');
  const hint = element.querySelector('.whinweis');
  const stand = element.querySelector('.wstand');
  const picture = Bild(canvas);
  if (!picture) throw new Error('WebGL is not available');

  // ---------- Meshes
  const mesh = async (make) => {
    const loaded = picture.lade(Netz3.sammle(Netz3.neu(), make));
    await breathe();
    return loaded;
  };
  const parts = {};
  for (const [key, make] of Object.entries({
    floor: Raum.boden,
    wallCentre: Raum.wandM,
    wallLeft: Raum.wandL,
    wallWindow: Raum.wandFe,
    wallEntrance: Raum.wandE,
    highLeft: Raum.hochL,
    highCentre: Raum.hochM,
    shelf: Raum.regal,
    furniture: Raum.inventar,
  }))
    parts[key] = await mesh(make);
  const corners = (box, place) =>
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => place([box[i & 1 ? 3 : 0], box[i & 2 ? 4 : 1], box[i & 4 ? 5 : 2]]));

  /** A moving model: scaled to the wanted width, standing on its surface. */
  async function model([key, , width, , colors, x, y, z, turn, rest]) {
    const make = Geraete.modelle[key];
    const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const { b } of make(rest, rest * Geraete.JOB).T)
      for (let i = 0; i < 3; i++) {
        box[i] = Math.min(box[i], b[i]);
        box[i + 3] = Math.max(box[i + 3], b[i + 3]);
      }
    const scale = width / (box[3] - box[0]);
    const cos = Math.cos((turn * Math.PI) / 180);
    const sin = Math.sin((turn * Math.PI) / 180);
    const middle = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    const item = { time: rest * Geraete.JOB, mesh: null };
    item.corners = corners(box, (p) => {
      const u = (p[0] - middle[0]) * scale;
      const v = (p[1] - middle[1]) * scale;
      return [x + u * cos - v * sin, y + u * sin + v * cos, z + (p[2] - box[2]) * scale];
    });
    item.update = () => {
      const parts = Netz3.sammle(
        Netz3.neu(),
        () =>
          Netz3.an(x, y, z, turn, scale, () =>
            Netz3.an(-middle[0], -middle[1], -box[2], 0, 1, () => {
              for (const part of make(Math.min(1, item.time / Geraete.JOB), item.time).T) part.mal(0);
            }),
          ),
        colors,
      );
      item.mesh = picture.lade(parts, item.mesh);
    };
    item.update();
    await breathe();
    return item;
  }

  const targets = [];
  for (const { slug, category } of devices) {
    const place = PLACES[slug];
    if (!place) continue;
    const target = { slug, category, place, fixed: [], moving: [], boxes: [], extra: null };
    for (const entry of Raum.GERAETE)
      if (entry[0] === place.model) {
        const item = await model(entry);
        target.moving.push(item);
        if (!place.parts) target.boxes.push({ corners: item.corners });
      }
    for (const part of place.parts ?? []) {
      target.fixed.push({ mesh: await mesh(Raum[part.draw]), part });
      target.boxes.push({ corners: corners(part.box, (p) => p), part });
    }
    const box = target.boxes[0].corners;
    target.point =
      place.point ??
      [0, 1, 2].map((i) => (i < 2 ? box.reduce((sum, p) => sum + p[i], 0) / 8 : Math.max(...box.map((p) => p[2])) + 3));
    targets.push(target);
  }
  // The repair stand hangs on the wall. While bikes are chosen it stands on the mat with a bike.
  const bikes = targets.find((target) => target.slug === 'fahrrad');
  if (bikes)
    bikes.extra = await model([
      'montage',
      '',
      150,
      '',
      { [Geraete.HELL]: '#c9c7d8', blatt: Geraete.HELL, rohr: '#5b7be0', reifen: '#3a3560' },
      300,
      235,
      0.6,
      12,
      0.3,
    ]);

  // ---------- Camera
  const YELLOW = Netz3.farbe('#ffbf00');
  const LINES = Netz3.farbe('#534ea6');
  const GROUND = Netz3.farbe('#f7f7fb');
  const GROUND_DIMMED = Netz3.farbe('#cfccda');
  let width = 1;
  let height = 1;
  let ratio = 1;
  let zoom = 1;
  let hovered = null;
  const chosen = () => targets.find((target) => target.slug === state.slug);
  const fits = (target) => !state.category || target.category === state.category;

  function wantedView() {
    const view = chosen()?.place.view ?? state.zone?.view;
    if (!view) return { x: 238, y: 470, z: 150, turn: 0.62, tilt: 0.7, across: 1080 };
    const [x, y, z, turn, tilt, across] = view;
    return { x, y, z, turn, tilt, across };
  }
  let now = wantedView();
  let goal = { ...now };
  let fade = 0;

  function axes(view) {
    const cos = Math.cos(view.turn);
    const sin = Math.sin(view.turn);
    const cosTilt = Math.cos(view.tilt);
    const sinTilt = Math.sin(view.tilt);
    return {
      R: [cos, -sin, 0],
      U: [-sin * sinTilt, -cos * sinTilt, cosTilt],
      D: [sin * cosTilt, cos * cosTilt, sinTilt],
      Z: [view.x, view.y, view.z],
    };
  }
  const dot = (p, a) => p[0] * a[0] + p[1] * a[1] + p[2] * a[2];
  function scaleFor(view) {
    if (chosen() || state.zone) return Math.min(width / view.across, height / (view.across * 0.8));
    const camera = axes(view);
    const half = [0, 0];
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1]) {
          const corner = [x * (Raum.B / 2 + 36), y * (Raum.T / 2 + 30), (z * Raum.H) / 2];
          [camera.R, camera.U].forEach((axis, i) => (half[i] = Math.max(half[i], Math.abs(dot(corner, axis)))));
        }
    return Math.min((width - 20) / 2 / half[0], (height - 20) / 2 / half[1]);
  }
  const project = (camera, point) => {
    const d = point.map((value, i) => value - camera.Z[i]);
    return [width / 2 + dot(d, camera.R) * camera.K, height / 2 - dot(d, camera.U) * camera.K, dot(d, camera.D)];
  };
  let camera = null;
  function currentCamera() {
    const result = axes(now);
    now.scale ??= scaleFor(now);
    result.K = now.scale * zoom;
    return result;
  }
  /** Hangs on or lies at a wall that is left out right now. */
  const hiddenByWall = (slug, part, view) =>
    state.slug !== slug &&
    (!!chosen() || !!part?.builtIn) &&
    ((part?.wall === 'centre' && view.D[0] <= 0.02) || (part?.wall === 'left' && view.D[0] >= -0.02));

  // ---------- What is under the pointer: inside the outline of a box, the front one wins, small before large
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function outline(points) {
    const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (list) => {
      const line = [];
      for (const p of list) {
        while (line.length > 1 && cross(line.at(-2), line.at(-1), p) <= 0) line.pop();
        line.push(p);
      }
      line.pop();
      return line;
    };
    return [...half(sorted), ...half(sorted.reverse())];
  }
  function hit(x, y) {
    if (!camera) return null;
    let best = null;
    let depth = -1e9;
    for (const target of targets) {
      if (!fits(target) && !state.slug) continue;
      for (const { corners: box, part } of target.boxes) {
        if (hiddenByWall(target.slug, part, camera)) continue;
        const points = box.map((p) => project(camera, p));
        const line = outline(points);
        if (!line.every((p, i) => cross(p, line[(i + 1) % line.length], [x, y]) >= 0)) continue;
        const d = points.reduce((sum, p) => sum + p[2], 0) / 8 + (target.fixed.length ? -40 : 0);
        if (d > depth) {
          depth = d;
          best = target.slug;
        }
      }
    }
    return best;
  }

  // ---------- Labels
  let labels = [];
  function makeLabels() {
    labelsHost.replaceChildren();
    labels = [];
    const small = width < 560;
    const states = JSON.parse(settings().states);
    const add = (name, point, slug, kind, zone) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.tabIndex = -1;
      button.className = `wschild ${kind}`;
      const [tone, percent] = (slug && !zone && states[slug]) || [];
      if (tone) {
        const sign = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        for (const [key, value] of SIGN_ATTRIBUTES) sign.setAttribute(key, value);
        sign.innerHTML = tone === 'lauf' ? progressSign(percent ?? 0) : SIGNS[tone];
        button.append(sign);
      }
      button.append(text(name));
      button.onclick = () => {
        if (slug) return open(slug);
        state.zone = zone;
        showRoom();
      };
      if (slug) button.dataset.g = slug;
      button.onmouseenter = () => highlight(slug);
      button.onmouseleave = () => highlight(null);
      labelsHost.append(button);
      labels.push({ point, slug, button, beside: kind === 'neben' });
    };
    if (small && !state.slug && !state.zone && !state.category) {
      for (const zone of ZONES) {
        const there = zone.devices.filter((slug) => targets.some((target) => target.slug === slug));
        if (there.length) add(zone.name, zone.point, there.length > 1 ? null : there[0], '', zone);
      }
      return;
    }
    const current = chosen();
    const shown = targets.filter((target) =>
      current
        ? target === current || !small
        : state.zone
          ? state.zone.devices.includes(target.slug) || !small
          : fits(target),
    );
    if (current) shown.sort((a, b) => (b === current) - (a === current));
    for (const target of shown)
      add(target.place.name, target.point, target.slug, current ? (target === current ? 'an' : 'neben') : '');
  }

  const SHIFT_Y = [0, -14, 14, -28, 28, -42, 42, -56, 56, -72, 72, -90, 90];
  const SHIFT_X = [0, -0.35, 0.35, -0.6, 0.6, -0.9, 0.9, -1.2, 1.2];
  /** Puts every label near its device where it covers nothing; one without a place is left out. */
  function placeLabels(view) {
    const taken = [[width - 64, 8, width, 196]];
    if (!wholeButton.hidden) taken.push([0, 8, 150, 64]);
    if (!hint.hidden) taken.push([0, height - 64, width, height]);
    else if (stand) taken.push([0, height - 46, stand.offsetWidth + 16, height]);
    for (const label of labels) {
      const { style } = label.button;
      const [x, y] = project(view, label.point);
      const w = (label.width ??= label.button.offsetWidth);
      const h = (label.height ??= label.button.offsetHeight);
      const outside = x < -10 || x > width + 10 || y < -10 || y > height + 30;
      if (outside || hiddenByWall(label.slug, PLACES[label.slug]?.parts?.[0], view)) {
        style.visibility = 'hidden';
        continue;
      }
      const free = (left, up) =>
        left >= 4 &&
        left + w <= width - 4 &&
        up >= 4 &&
        up + h <= height - 4 &&
        !taken.some((q) => left < q[2] + 4 && left + w + 4 > q[0] && up < q[3] + 4 && up + h + 4 > q[1]);
      const startX = clamp(x - w / 2, 4, width - w - 4);
      const startY = clamp(y - h - 4, 4, height - h - 4);
      let place = free(startX, startY) ? [startX, startY] : null;
      if (!place && !label.beside) {
        let best = 1e9;
        for (const dy of SHIFT_Y)
          for (const dx of SHIFT_X) {
            const cost = Math.abs(dy) + Math.abs(dx * w) * 0.7;
            if (cost < best && free(startX + dx * w, startY + dy)) {
              best = cost;
              place = [startX + dx * w, startY + dy];
            }
          }
      }
      if (!place) {
        style.visibility = 'hidden';
        continue;
      }
      const [left, up] = place;
      taken.push([left, up, left + w, up + h]);
      const above = y >= up + h;
      style.visibility = '';
      style.zIndex = above ? Math.round(up) + 1 : 0;
      style.transform = `translate(${Math.round(left)}px,${Math.round(up)}px)`;
      style.setProperty('--s', `${above ? y - up - h : Math.max(0, up - y)}px`);
      style.setProperty('--o', above ? '100%' : `${Math.min(0, y - up)}px`);
      style.setProperty('--x', `${clamp(x - left, 4, w - 4)}px`);
    }
  }

  // ---------- Drawing
  function paint() {
    const dimmed = document.documentElement.classList.contains('dunkel');
    const ground = dimmed ? GROUND_DIMMED : GROUND;
    const view = (camera = currentCamera());
    view.dpr = ratio;
    view.grund = ground;
    view.strich = LINES;
    view.linien = false;
    view.licht = dimmed ? [0.885, 0.87, 0.915] : [1, 1, 1];
    const d = view.D;
    const edge = 0.02;
    const fromAbove = d[2] > 0.98;
    const scene = [];
    const strength = fade * 0.6;
    const faded = strength > 0.01 ? [...ground, strength] : null;
    const around = (g, extra) => scene.push({ g, ton: faded, kante: faded, ...extra });
    // Walls between the camera and the room are left out.
    const walls = {
      wallCentre: fromAbove || d[0] > edge,
      wallLeft: fromAbove || d[0] < -edge,
      wallWindow: fromAbove || d[1] > edge,
      wallEntrance: fromAbove || d[1] < -edge,
    };
    around(parts.floor);
    for (const key in walls) if (walls[key]) around(parts[key]);
    around(parts.highLeft, walls.wallLeft ? {} : { geist: 0.14 });
    around(parts.highCentre, walls.wallCentre ? {} : { geist: 0.14 });
    around(parts.shelf);
    around(parts.furniture);
    const current = chosen();
    for (const target of targets) {
      const on = target === current;
      const lifted = hovered === target.slug && !on;
      const off = !current && !fits(target) ? [...ground, 0.7] : null;
      const ton = lifted ? [...YELLOW, 0.62] : on ? null : off || faded;
      const kante = lifted || on ? null : off || faded;
      for (const item of [...target.fixed, ...target.moving, ...(on && target.extra ? [target.extra] : [])]) {
        // Pointing at a device also shows what is behind the wall.
        const hidden = hiddenByWall(target.slug, item.part, view) && !(lifted && item.part.builtIn);
        scene.push({ g: item.mesh, ton, kante, geist: hidden ? 0.14 : undefined });
      }
    }
    picture.male(scene, view);
    placeLabels(view);
  }

  // ---------- Movement: only while the camera travels and for the chosen device
  let frame = 0;
  let last = 0;
  let waiting = 0;
  let nextUpdate = 0;
  let dirty = true;
  const run = (needed = true) => {
    if (needed) dirty = true;
    frame ||= requestAnimationFrame(tick);
  };
  function tick(time) {
    frame = 0;
    if (!element.isConnected) return;
    const passed = Math.min(0.05, (time - last) / 1000 || 0);
    last = time;
    let more = false;
    const share = calm.matches ? 1 : 1 - 0.006 ** passed;
    goal.scale = scaleFor(goal);
    for (const key in goal) {
      now[key] += (goal[key] - now[key]) * share;
      if (Math.abs(goal[key] - now[key]) < (['turn', 'tilt', 'scale'].includes(key) ? 0.0015 : 0.2))
        now[key] = goal[key];
      else more = true;
    }
    const current = chosen();
    const wanted = current ? 1 : 0;
    fade += (wanted - fade) * share;
    if (Math.abs(wanted - fade) < 0.01) fade = wanted;
    else more = true;
    let fresh = more || dirty;
    dirty = false;
    // What is out of order or in maintenance stands still.
    if (current && settings().still !== 'true' && !calm.matches && !document.hidden) {
      more = true;
      waiting += passed;
      if (time >= nextUpdate) {
        const begin = performance.now();
        for (const item of [...current.moving, ...(current.extra ? [current.extra] : [])]) {
          item.time += waiting;
          if (item.time > Geraete.JOB + Geraete.HALT) item.time = 0;
          item.update();
        }
        waiting = 0;
        // Slow devices get fewer pictures of the machine, so the page stays responsive.
        nextUpdate = time + Math.max(30, (performance.now() - begin) * 2.5);
        fresh = true;
      }
    }
    if (fresh) paint();
    if (more) run(false);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) run();
  });

  function highlight(slug) {
    if (hovered === slug) return;
    hovered = slug;
    for (const button of labelsHost.children)
      button.classList.toggle('an', !!button.dataset.g && [slug, state.slug].includes(button.dataset.g));
    for (const entry of document.querySelectorAll('.wtafel [data-device]'))
      entry.classList.toggle('an', entry.dataset.device === slug);
    run();
  }

  function showRoom(atOnce) {
    zoom = 1;
    hovered = null;
    goal = wantedView();
    goal.scale = scaleFor(goal);
    // The short way round
    goal.turn -= Math.round((goal.turn - now.turn) / (2 * Math.PI)) * 2 * Math.PI;
    if (atOnce) {
      now = { ...goal };
      fade = chosen() ? 1 : 0;
    }
    wholeButton.hidden = !state.slug && !state.zone;
    hint.hidden = state.slug !== 'fahrrad';
    if (stand) stand.hidden = !hint.hidden;
    makeLabels();
    last = performance.now();
    run();
  }

  // ---------- Buttons, mouse and fingers
  const zoomBy = (factor) => {
    zoom = clamp(zoom * factor, 0.6, 6);
    run();
  };
  const turnBy = (angle) => {
    goal.turn += angle;
    run();
  };
  wholeButton.onclick = whole;
  element.querySelector('[data-w=in]').onclick = () => zoomBy(1.3);
  element.querySelector('[data-w=out]').onclick = () => zoomBy(1 / 1.3);
  element.querySelector('[data-w=left]').onclick = () => turnBy(-Math.PI / 4);
  element.querySelector('[data-w=right]').onclick = () => turnBy(Math.PI / 4);

  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return hit(event.clientX - box.left, event.clientY - box.top);
  };
  const pointers = new Map();
  let distance = 0;
  let moved = 0;
  canvas.onpointerdown = (event) => {
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (event.pointerType === 'mouse') canvas.setPointerCapture(event.pointerId);
    distance = 0;
    if (pointers.size === 1) moved = 0;
  };
  canvas.onpointermove = (event) => {
    const before = pointers.get(event.pointerId);
    if (!before) {
      if (event.pointerType !== 'mouse') return;
      const slug = at(event);
      canvas.classList.toggle('zeigt', !!slug && slug !== state.slug);
      highlight(slug);
      return;
    }
    const dx = event.clientX - before[0];
    const dy = event.clientY - before[1];
    moved += Math.abs(dx) + Math.abs(dy);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (moved < 7) return;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const apart = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (distance) zoom = clamp((zoom * apart) / distance, 0.6, 6);
      distance = apart;
    } else {
      goal.turn = now.turn = now.turn - dx * 0.007;
      goal.tilt = now.tilt = clamp(now.tilt + (event.pointerType === 'mouse' ? dy * 0.005 : 0), 0.2, 1.5);
    }
    run();
  };
  canvas.onpointerup = (event) => {
    if (pointers.delete(event.pointerId) && moved < 7 && !pointers.size) {
      const slug = at(event);
      if (slug && slug !== state.slug) open(slug);
    }
    distance = 0;
  };
  canvas.onpointercancel = (event) => {
    pointers.delete(event.pointerId);
    distance = 0;
  };
  canvas.onpointerleave = () => {
    if (!pointers.size) highlight(null);
  };
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (narrow.matches) return;
      event.preventDefault();
      zoomBy(Math.exp(-event.deltaY * 0.0015));
    },
    { passive: false },
  );
  new ResizeObserver(() => {
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width;
    height = box.height;
    ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    goal.scale = now.scale = scaleFor(goal);
    makeLabels();
    paint();
    canvas.classList.add('da');
    run();
  }).observe(element);
  void document.fonts?.ready.then(() => {
    makeLabels();
    run();
  });
  return { show: showRoom, highlight, redraw: () => run() };
}
