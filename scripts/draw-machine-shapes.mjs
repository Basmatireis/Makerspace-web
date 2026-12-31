// Draws the machines of the website as flat shapes for the default pictures of posts (src/lib/pattern.ts).
// Needed only after a change to src/scripts/machines/drawings.js or to the list below:
//   npm i --no-save potrace@2.1.8 svgo@4 && node scripts/draw-machine-shapes.mjs
// Each shape is one path. The lines of the drawing are gaps in it, so it works in any colour on any ground.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import potrace from 'potrace';
import { optimize } from 'svgo';

// Model in drawings.js or pattern-things.js: its poses as [turn, second of the animation, degrees it leans over].
// null is the pose at rest.
// prettier-ignore
const POSES = {
  h2d: [[0, null], [0.4, 7]],
  x1c: [[0, null], [0.45, 11]],
  core: [[0, null], [-0.3, 8], [0.3, 5]],
  einscan: [[0, null], [-0.55, 3]],
  muse: [[0, null], [0.4, 7]],
  folie: [[0, null], [0.45, 12]],
  uv: [[0, null], [0.3, 3]],
  subli: [[0, null], [0.4, 5]],
  pr1055x: [[0, null], [0.55, 5]],
  sieb: [[0, null], [0.5, 4]],
  werkbank: [[0, null], [0.45, null]],
  montage: [[0, null]],
  bohrmaschine: [[0, null], [0.75, 4]],
  drehbank: [[0, null], [0.3, 3]],
  minimill: [[0, null], [0.6, 4]],
  bohrer: [[0, null], [0.4, null]],
  messgeraet: [[0, null], [-0.4, null]],
  fahrrad: [[0, null], [0.6, null]],
  // The remaining drawings that can be chosen in Core
  drucker: [[0, null]],
  laser: [[0, null]],
  sticken: [[0, null]],
  fraese: [[0, null]],
  scanner: [[0, null]],
  // Things of the general patterns
  spool: [[0, null], [0.7, null]],
  cone: [[0, null], [0, null, 14]],
  sheets: [[0, null], [0.6, null]],
  roll: [[0, null], [0.6, null]],
  shirt: [[0, null], [0.3, null, -10]],
  mug: [[0, null], [0.2, null, 12]],
  hammer: [[0, null, 35], [0.2, null, -30]],
  screwdriver: [[0, null, 40], [0, null, -40]],
  wrench: [[0, null, 38], [0.2, null, -35]],
  square: [[0, null], [0.2, null, -20]],
  saw: [[0, null], [0.2, null, 18]],
  caliper: [[0, null], [0.2, null, -22]],
  tape: [[0, null], [0.3, null]],
  gear: [[0, null], [0.7, null]],
  nut: [[0, null], [0.4, null, 14]],
  bolt: [[0, null, 28], [0.3, null, -24]],
  bearing: [[0, null], [0.6, null]],
  spring: [[0, null, 20], [0, null, -15]],
  bracket: [[0, null], [0.6, null]],
  bubble: [[0, null], [0.3, null, -8]],
  calendar: [[0, null], [0.3, null, 8]],
  heart: [[0, null, -8], [0.3, null, 12]],
  star: [[0, null, 10], [0.3, null, -12]],
  bulb: [[0, null, -10], [0.3, null, 14]],
  key: [[0, null, 35], [0.2, null, -30]],
  gift: [[0, null], [0.6, null]],
};
const SIZE = 130; // size of a shape
const SCALE = 8; // pixels traced per unit
const THINNEST = 0.5; // lines below this width are left out
const GAP = 12; // pixels between a surface and a line that ends at it

const root = new URL('../', import.meta.url);
const limit = 'Math.min(3,globalThis.devicePixelRatio||1)';
const drawings = readFileSync(new URL('src/scripts/machines/drawings.js', root), 'utf8');
const things = readFileSync(new URL('scripts/pattern-things.js', root), 'utf8');
const end = 'return{kacheln,';
if (!drawings.includes(limit) || !drawings.includes(end)) throw new Error('drawings.js has changed, see its uses here');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://shapes.test/**', (route) =>
  route.request().url().endsWith('.js')
    ? route.fulfill({
        contentType: 'text/javascript',
        body: drawings.replace(limit, String(SCALE)).replace(end, () => things + end),
      })
    : route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
);
await page.goto('http://shapes.test/');

/** Black where the shape is, as a PNG. Runs in the browser. */
async function draw({ model, turn, time, SIZE, THINNEST, GAP }) {
  const { Maschinen } = await import('/drawings.js');
  // In its line mode a drawing erases every surface and then strokes the edges.
  // Here a surface becomes black instead and an edge white.
  const render = (withLines) => {
    const canvas = document.createElement('canvas');
    canvas.dataset.m = model;
    canvas.dataset.farbe = '#ffffff';
    for (const side of ['clientWidth', 'clientHeight']) Object.defineProperty(canvas, side, { value: SIZE });
    const real = canvas.getContext('2d');
    let erasing = false;
    const fill = () => {
      real.fillStyle = '#000';
      real.fill();
    };
    const stroke = () => {
      const width = real.lineWidth;
      if (!erasing && (!withLines || width < THINNEST)) return;
      real.strokeStyle = erasing ? '#000' : '#fff';
      if (!erasing) real.lineWidth = Math.max(width, 0.95);
      real.stroke();
      real.lineWidth = width;
    };
    const context = new Proxy(real, {
      get(target, key) {
        if (key === 'fill') return fill;
        if (key === 'stroke') return stroke;
        return typeof target[key] === 'function' ? target[key].bind(target) : target[key];
      },
      set(target, key, value) {
        if (key === 'globalCompositeOperation') erasing = value === 'destination-out';
        else target[key] = value;
        return true;
      },
    });
    canvas.getContext = () => context;
    Maschinen.probe(canvas, turn, time);
    return real.getImageData(0, 0, canvas.width, canvas.height);
  };
  const surfaces = render(false).data;
  const image = render(true);
  const { data, width } = image;
  const count = width * width;
  const surface = Uint8Array.from({ length: count }, (_, i) => +(surfaces[i * 4 + 3] > 127));
  const line = Uint8Array.from({ length: count }, (_, i) => +(data[i * 4 + 3] > 127 && data[i * 4] > 127));
  let near = surface;
  for (const step of [1, width]) {
    const wider = new Uint8Array(count);
    for (let i = 0; i < count; i++)
      if (near[i]) for (let k = -GAP; k <= GAP; k++) if (i + k * step in wider) wider[i + k * step] = 1;
    near = wider;
  }
  // Edges cut through surfaces. Lines in the open, such as cables, are part of the shape.
  for (let i = 0; i < count; i++)
    data.set(
      surface[i]
        ? line[i]
          ? [255, 255, 255, 255]
          : [0, 0, 0, 255]
        : line[i] && !near[i]
          ? [0, 0, 0, 255]
          : [255, 255, 255, 255],
      i * 4,
    );
  const result = document.createElement('canvas');
  result.width = result.height = width;
  result.getContext('2d').putImageData(image, 0, 0);
  return result.toDataURL();
}

const shapes = {};
for (const [model, poses] of Object.entries(POSES)) {
  shapes[model] = [];
  for (const [turn, time, lean = 0] of poses) {
    const url = await page.evaluate(draw, { model, turn, time, SIZE, THINNEST, GAP });
    const tracer = new potrace.Potrace({ turdSize: 60, optTolerance: 0.6, alphaMax: 0.9, threshold: 128 });
    await new Promise((done, failed) =>
      tracer.loadImage(Buffer.from(url.split(',')[1], 'base64'), (error) => (error ? failed(error) : done())),
    );
    const traced = tracer.getPathTag().match(/ d="([^"]+)"/)[1];
    const [cos, sin] = [Math.cos, Math.sin].map((f) => f((lean * Math.PI) / 180) / SCALE);
    const turned = (x, y) => [x * cos - y * sin, x * sin + y * cos];
    const pair = /(-?[\d.]+) (-?[\d.]+)/g;
    const points = [...traced.matchAll(pair)].map(([, x, y]) => turned(x, y));
    const [xs, ys] = [0, 1].map((k) => points.map((point) => point[k]));
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const moved = traced.replace(pair, (_, x, y) => {
      const [across, down] = turned(x, y);
      return `${(across - left).toFixed(3)} ${(down - top).toFixed(3)}`;
    });
    const { data } = optimize(
      `<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${moved}"/></svg>`,
      {
        plugins: [{ name: 'convertPathData', params: { floatPrecision: 1 } }],
      },
    );
    shapes[model].push({
      width: Math.ceil(Math.max(...xs) - left),
      height: Math.ceil(Math.max(...ys) - top),
      path: data.match(/ d="([^"]+)"/)[1],
    });
  }
}
await browser.close();
writeFileSync(new URL('src/lib/machine-shapes.json', root), JSON.stringify(shapes) + '\n');
