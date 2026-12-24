// The picture of a post without its own: rows of the machines in the makerspace, one of them in the colour of the post.
import { contrast } from './color';
import { modelOf } from './events';
import shapes from './machine-shapes.json';

interface Shape {
  width: number;
  height: number;
  path: string;
}
const SHAPES: Record<string, Shape[]> = shapes;
const GROUND = '#171131';
const MUTED = '#514c9f';
/** Never next to each other when one of them stands out, because only the colour would tell them apart. */
const ALIKE = [
  ['h2d', 'x1c'],
  ['fahrrad', 'montage'],
];
const ROWS = 4;
const PER_ROW = 8;
/** Every fourth machine stands out, shifted from row to row. */
const isAccent = (row: number, place: number) => (place + row * 2 + (row >> 1)) % 4 === 1;
const ROW_HEIGHT = 138;
export const TILE = { width: 1120, height: ROWS * ROW_HEIGHT };

/** Address of the pattern for a post. The machine follows from the title, like the drawing of an event. */
export function patternPath({ title, slug, color }: { title: { de: string }; slug: string; color: string }): string {
  const hex = /^#[0-9a-f]{6}$/i.test(color) ? color.slice(1).toLowerCase() : 'b9b6de';
  return `/muster/${modelOf(title.de, slug)}-${hex}.svg`;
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

/** A tile that continues on all sides, or null if there is no such machine. */
export function patternTile(model: string, hex: string): string | null {
  if (!Object.hasOwn(SHAPES, model)) return null;
  const next = numbersFrom(model + hex);
  const others = Object.keys(SHAPES)
    .filter((name) => name !== model && !ALIKE.some((pair) => pair.includes(name) && pair.includes(model)))
    // The bicycle on its stand is enough.
    .filter((name) => name !== 'fahrrad')
    .map((name) => ({ shape: SHAPES[name]![Math.floor(next() * SHAPES[name]!.length)]!, order: next() }))
    .sort((a, b) => a.order - b.order)
    .map(({ shape }) => shape);
  const accents = SHAPES[model]!;

  const used = new Map<Shape, string>();
  const idOf = (shape: Shape) => used.get(shape) ?? (used.set(shape, `m${used.size}`), used.get(shape)!);
  const layers = { muted: '', accent: '' };
  let other = 0;
  let accent = 0;
  for (let row = 0; row < ROWS; row++) {
    const line = Array.from({ length: PER_ROW }, (_, place) =>
      isAccent(row, place)
        ? { shape: accents[accent++ % accents.length]!, layer: 'accent' as const }
        : { shape: others[other++ % others.length]!, layer: 'muted' as const },
    );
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
