// The picture of a post without its own: rows of things from the makerspace, some in the colour of the post. Either one
// machine stands out among the others, or the pattern is a general one for posts that no machine fits.
import { contrast } from './color';
import { DRAWINGS } from './drawings';
import { modelInTitle, pickFor } from './events';
import shapes from './machine-shapes.json';
import { ALL_MODELS } from './site';
import { slugify } from './text';

interface Shape {
  width: number;
  height: number;
  path: string;
}
const SHAPES: Record<string, Shape[]> = shapes;
const GROUND = '#171131';
const MUTED = '#514c9f';
/** The machines of this makerspace. The bicycle on its stand is enough for bicycles. */
const MACHINES = [...ALL_MODELS, 'messgeraet'];
/** The general patterns. Core knows them by the same names (WebsitePostPattern in its api/openapi.yaml). */
export const GENERAL: Record<string, string[]> = {
  machines: MACHINES,
  materials: ['spool', 'cone', 'sheets', 'roll', 'shirt', 'mug'],
  tools: ['hammer', 'screwdriver', 'wrench', 'square', 'saw', 'caliper', 'tape'],
  parts: ['gear', 'nut', 'bolt', 'bearing', 'spring', 'bracket'],
  community: ['bubble', 'calendar', 'heart', 'star', 'bulb', 'key', 'gift'],
};
// For titles without a machine. Others get one of the patterns that fit anything, always the same for a post.
const TOPICS: [RegExp, string][] = [
  [/sitzung|team|treffen|pause|ferien|weihnacht|geschenk|feier|fest|party|danke|open-day|mitmachen/, 'community'],
  [/material|filament|platten|garn|stoff|shirt|tasse/, 'materials'],
  [/ersatzteil|bauteil|schraube|zahnrad/, 'parts'],
];
const ANY = ['machines', 'tools', 'parts', 'materials'];
/** Machines that look alike. Not shown together when one of them stands out, only the colour would tell them apart. */
const ALIKE = [
  ['h2d', 'x1c'],
  ['fahrrad', 'montage'],
  ['muse', 'laser'],
  ['pr1055x', 'sticken'],
  ['minimill', 'fraese', 'drucker'],
  ['einscan', 'scanner'],
];
const ROWS = 4;
const PER_ROW = 8;
/** Every fourth machine stands out, shifted from row to row. */
const isAccent = (row: number, place: number) => (place + row * 2 + (row >> 1)) % 4 === 1;
const ROW_HEIGHT = 138;
export const TILE = { width: 1120, height: ROWS * ROW_HEIGHT };

interface PatternPost {
  title: { de: string };
  slug: string;
  color: string;
  pattern?: string | null;
}
/** The pattern chosen in Core, else the machine in the title, else a general one. */
export function patternOf({ title, slug, pattern }: Omit<PatternPost, 'color'>): string {
  const chosen = pattern && (Object.hasOwn(GENERAL, pattern) ? pattern : DRAWINGS[pattern]);
  if (chosen) return chosen;
  const words = slugify(title.de);
  return modelInTitle(title.de) ?? TOPICS.find(([topic]) => topic.test(words))?.[1] ?? ANY[pickFor(slug, ANY.length)]!;
}

/** Address of the picture for a post. */
export function patternPath(post: PatternPost): string {
  const hex = /^#[0-9a-f]{6}$/i.test(post.color) ? post.color.slice(1).toLowerCase() : 'b9b6de';
  return `/muster/${patternOf(post)}-${hex}.svg`;
}

/** The colour itself, or a lighter one if it would be lost on the dark ground. */
export function accentOf(hex: string): string {
  const color = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  for (let white = 0; ; white += 0.05) {
    const mixed = color.map((value) => Math.round(value + (255 - value) * white));
    const result = '#' + mixed.map((value) => value.toString(16).padStart(2, '0')).join('');
    if (contrast(result, GROUND) >= 6) return result;
  }
}

/** Numbers from 0 to 1 that are the same for the same text. */
function numbersFrom(text: string): () => number {
  let state = [...text].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619), 2166136261);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 8) / 0x1000000;
  };
}

interface Slot {
  shape: Shape;
  layer: 'accent' | 'muted';
}
/** Fills the rows so that the same things stand far apart, also across the edges of the tile. */
function arrange(name: string, general: string[] | null, next: () => number): Slot[][] {
  const alike = ALIKE.find((group) => group.includes(name)) ?? [name];
  const pool = (general ?? MACHINES.filter((model) => !alike.includes(model)))
    .map((model) => ({ model, order: next(), uses: 0 }))
    .sort((a, b) => a.order - b.order);
  const placed: string[][] = Array.from({ length: ROWS }, () => []);
  // Seen from a slot: the two on each side, and the three above and below.
  const NEAR = [[0, -1, 4], [0, 1, 4], [0, -2, 2], [0, 2, 2], ...[-1, 1].flatMap((row) => [[row, 0, 3], [row, -1, 2], [row, 1, 2]])]; // prettier-ignore
  let accents = 0;
  return placed.map((line, row) =>
    Array.from({ length: PER_ROW }, (_, place): Slot => {
      const layer = isAccent(row, place) ? 'accent' : 'muted';
      if (!general && layer === 'accent') {
        line[place] = name;
        return { shape: SHAPES[name]![accents++ % SHAPES[name]!.length]!, layer };
      }
      const cost = ({ model, uses }: (typeof pool)[number]) =>
        uses +
        NEAR.reduce((sum, [down, across, weight]) => {
          const neighbour = placed[(row + down! + ROWS) % ROWS]![(place + across! + PER_ROW) % PER_ROW];
          return neighbour === model ? sum + weight! * 2 : sum;
        }, 0);
      const best = pool.reduce((a, b) => (cost(b) < cost(a) ? b : a));
      line[place] = best.model;
      const poses = SHAPES[best.model]!;
      return { shape: poses[best.uses++ % poses.length]!, layer };
    }),
  );
}

/** A tile that continues on all sides, or null if there is no such pattern. */
export function patternTile(name: string, hex: string): string | null {
  const general = Object.hasOwn(GENERAL, name) && GENERAL[name];
  if (!general && !Object.hasOwn(SHAPES, name)) return null;
  const grid = arrange(name, general || null, numbersFrom(name + hex));

  const used = new Map<Shape, string>();
  const idOf = (shape: Shape) => used.get(shape) ?? (used.set(shape, `m${used.size}`), used.get(shape)!);
  const layers = { muted: '', accent: '' };
  for (const [row, line] of grid.entries()) {
    const gap = (TILE.width - line.reduce((sum, { shape }) => sum + shape.width, 0)) / PER_ROW;
    let x = row % 2 ? -TILE.width / PER_ROW / 2 : gap / 2;
    for (const { shape, layer } of line) {
      const y = row * ROW_HEIGHT + (ROW_HEIGHT - shape.height) / 2;
      // What reaches over an edge comes in again on the other side.
      for (const at of x < 0 ? [x, x + TILE.width] : x + shape.width > TILE.width ? [x, x - TILE.width] : [x])
        layers[layer] += `<use href="#${idOf(shape)}" x="${at.toFixed(1)}" y="${y.toFixed(1)}"/>`;
      x += shape.width + gap;
    }
  }
  const paths = [...used].map(([{ path }, id]) => `<path id="${id}" d="${path}"/>`).join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE.width}" height="${TILE.height}" viewBox="0 0 ${TILE.width} ${TILE.height}" fill-rule="evenodd">` +
    `<defs>${paths}</defs><path fill="${GROUND}" d="M0 0h${TILE.width}v${TILE.height}H0z"/>` +
    `<g fill="${MUTED}">${layers.muted}</g><g fill="${accentOf(hex)}">${layers.accent}</g></svg>`
  );
}
