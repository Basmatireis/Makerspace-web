// Makes the pictures for shared links: 1200 by 630 pixels, as a JPEG because WhatsApp shows none above 600 kB.
import mono from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2?inline';
import monoExt from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-600-normal.woff2?inline';
import display from '@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-900-normal.woff2?inline';
import displayExt from '@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-ext-900-normal.woff2?inline';
import decodeWebp, { init as initWebp } from '@jsquash/webp/decode.js';
import webpWasm from '@jsquash/webp/codec/dec/webp_dec.wasm?url&inline';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import resvgWasm from '@resvg/resvg-wasm/index_bg.wasm?url&inline';
import jpeg from 'jpeg-js';
import { config } from '../config';
import { patternTile, TILE } from '../pattern';
import { site } from '../site';
import type { Card } from './cards';
import { lineDrawing } from './line-drawing';

export const WIDTH = 1200;
export const HEIGHT = 630;
const PAD = 60;
/** Where the text ends and the drawing or image begins */
const SPLIT = 690;
const LOGO = 72;
/** The faces of the logo in one colour, because its violet and orange get lost on grounds like them; box 436 by 485 */
const LOGO_FACES =
  '<path opacity=".72" d="M136 0 0 485 136 377z"/><path d="M136 0V377L217 442V262z"/>' +
  '<path opacity=".45" d="M136 377 0 485H164L217 442z"/><path opacity=".72" d="M300 0 217 262V442L300 377z"/>' +
  '<path d="M300 0V377L436 485z"/><path opacity=".45" d="M300 377 164 485H436z"/>';
/** Phones show the picture at about a third of its size, so nothing on it is small. */
const ABOVE = 40;
const TITLE = { largest: 190, smallest: 64, line: 0.9 };
/** Height of a capital and width of a space in that font, at a size of 1 */
const CAPITAL = 0.72;
const SPACE = 0.2;
const MAX_IMAGE_BYTES = 20e6;

const bytesOf = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

let font: { fontBuffers: Uint8Array[] };
let ready: Promise<void> | null = null;
const start = () =>
  (ready ??= (async () => {
    await initWasm(bytesOf(resvgWasm));
    await initWebp(await WebAssembly.compile(bytesOf(webpWasm)));
    font = { fontBuffers: [display, displayExt, mono, monoExt].map(bytesOf) };
  })());

const DISPLAY = 'font-family="Sofia Sans Extra Condensed" font-weight="900"';
const MONO = 'font-family="JetBrains Mono" font-weight="600"';

/** How wide a text in capitals is at a size of 1 */
function widthOf(text: string): number {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text ${DISPLAY} font-size="100">${escape(text)}</text></svg>`;
  const drawn = new Resvg(svg, { font });
  const width = (drawn.getBBox()?.width ?? 0) / 100;
  drawn.free();
  return width;
}

/** Breaks a title into lines, as large as its place allows. What does not fit at the smallest size is cut off. */
export function fitTitle(title: string, width: number, height: number, measure: (text: string) => number) {
  // A line may also end after a hyphen, so "Repair-Café" can be larger.
  const parts = title
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => word.split(/(?<=\p{L}{3,}-)(?=\p{L}{3,})/u).map((text, i) => ({ text, gap: i ? '' : ' ' })))
    .map((part) => ({ ...part, wide: measure(part.text) }));
  const widest = Math.max(...parts.map(({ wide }) => wide));
  for (let size = TITLE.largest; ; size -= 6) {
    const lines: string[] = [];
    let used = Infinity;
    for (const { text, gap, wide } of parts) {
      const more = (wide + (gap ? SPACE : 0)) * size;
      if (used + more <= width) {
        lines[lines.length - 1] += gap + text;
        used += more;
      } else {
        lines.push(text);
        used = wide * size;
      }
    }
    // The dots of a capital Ä need room below the line before.
    const line = lines.slice(1).some((text) => /[ÄÖÜÉ]/.test(text)) ? TITLE.line + 0.1 : TITLE.line;
    const most = Math.max(1, Math.floor((height / size - CAPITAL) / line) + 1);
    if (lines.length <= most && widest * size <= width) return { size, line, lines };
    if (size - 6 < TITLE.smallest) {
      const kept = lines.slice(0, most);
      if (lines.length > most) kept[most - 1] += ' …';
      return { size: Math.min(size, width / widest), line, lines: kept };
    }
  }
}

/** An image from Core that the renderer can read. Null if there is none or it is something else; fails while Core is away. */
async function loadImage(path: string): Promise<string | null> {
  const answer = await fetch(`${config.coreUrl}/api/v1${path}`, { signal: AbortSignal.timeout(8000) });
  const type = answer.headers.get('content-type')?.split(';')[0] ?? '';
  const readable =
    answer.ok &&
    ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(type) &&
    !(Number(answer.headers.get('content-length')) > MAX_IMAGE_BYTES);
  if (!readable) {
    await answer.body?.cancel();
    if (answer.status >= 500) throw new Error(`Core answered ${answer.status} for ${path}`);
    return null;
  }
  const data = await answer.arrayBuffer();
  if (type !== 'image/webp') return `data:${type};base64,${Buffer.from(data).toString('base64')}`;
  try {
    const { data: pixels, width, height } = await decodeWebp(data);
    return `data:image/jpeg;base64,${toJpeg(pixels, width, height).toString('base64')}`;
  } catch {
    return null;
  }
}

/** JPEG knows no transparency; what is see-through becomes white. */
function toJpeg(pixels: Uint8Array | Uint8ClampedArray, width: number, height: number): Buffer {
  const data = Buffer.from(pixels);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]!;
    if (alpha < 255)
      for (let k = i; k < i + 3; k++) data[k] = Math.round((data[k]! * alpha + 255 * (255 - alpha)) / 255);
  }
  return jpeg.encode({ data, width, height }, 88).data;
}

const imagePart = (source: string) =>
  `<image x="${SPLIT}" width="${WIDTH - SPLIT}" height="${HEIGHT}" preserveAspectRatio="xMidYMid slice" href="${source}"/>`;
function patternPart(name: string, color: string): string {
  const tile = patternTile(name, color);
  if (!tile) return '';
  // Large enough that the machines are still recognised on a phone
  const scale = HEIGHT / ((TILE.height * 3) / 4);
  return (
    `<svg x="${SPLIT}" width="${WIDTH - SPLIT}" height="${HEIGHT}" viewBox="0 0 ${WIDTH - SPLIT} ${HEIGHT}">` +
    `<g transform="scale(${scale})">${tile}</g></svg>`
  );
}
const drawingPart = (model: string, { text, ground }: Card) =>
  `<g transform="translate(${SPLIT} 65)">${lineDrawing(model, WIDTH - SPLIT - 40, 500, text, ground)}</g>`;

export async function drawCard(card: Card): Promise<Buffer> {
  await start();
  const { art, above, ground, text } = card;
  let picture = '';
  if (art.kind === 'pattern') picture = patternPart(art.name, art.color);
  if (art.kind === 'image') {
    const source = await loadImage(art.path);
    if (source) picture = imagePart(source);
  }
  if (!picture) picture = drawingPart(art.kind === 'pattern' ? 'werkbank' : art.model, card);

  const top = PAD + above.length * ABOVE * 1.25 + (above.length ? 32 : 0);
  const bottom = HEIGHT - PAD - LOGO - 46;
  const { size, line: lineHeight, lines } = fitTitle(card.title, SPLIT - PAD - 30, bottom - top, widthOf);
  const longest = Math.max(0, ...above.map((line) => line.length));
  // Every letter of this font is 0.6 wide.
  const small = Math.min(ABOVE, (SPLIT - PAD - 20) / (longest * 0.6 || 1));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    `<path fill="${ground}" d="M0 0h${WIDTH}v${HEIGHT}H0z"/>${picture}<g fill="${text}">` +
    above
      .map(
        (line, i) =>
          `<text x="${PAD}" y="${PAD + 30 + i * ABOVE * 1.25}" ${MONO} font-size="${small}">${escape(line)}</text>`,
      )
      .join('') +
    lines
      .map(
        (line, i) =>
          `<text x="${PAD}" y="${(top + size * (CAPITAL + i * lineHeight)).toFixed(1)}" ${DISPLAY} font-size="${size}">${escape(line)}</text>`,
      )
      .join('') +
    `<g transform="translate(${PAD} ${HEIGHT - PAD - LOGO}) scale(${LOGO / 485})">${LOGO_FACES}</g>` +
    `<text x="${PAD + LOGO + 12}" y="${HEIGHT - PAD - 16}" ${DISPLAY} font-size="50">${escape(site.name.toUpperCase())}</text></g></svg>`;
  const drawn = new Resvg(svg, { font });
  const image = drawn.render();
  try {
    return toJpeg(image.pixels, image.width, image.height);
  } finally {
    image.free();
    drawn.free();
  }
}
