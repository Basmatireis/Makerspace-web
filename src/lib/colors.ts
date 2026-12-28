// Which colours people would call a shade by. A shade at a border belongs to both sides, so whoever looks for green
// also finds mint and petrol.
import type { Text } from './text';

export interface ColorFamily {
  slug: string;
  name: Text;
  /** Lightness 0 to 1, chroma from 0 (grey) to about 0.35, hue in degrees, all in OKLCH */
  has: (lightness: number, chroma: number, hue: number) => boolean;
}
const between = (hue: number, from: number, to: number) =>
  from <= to ? hue >= from && hue <= to : hue >= from || hue <= to;

export const COLORS: ColorFamily[] = [
  { slug: 'weiss', name: { de: 'Weiß', en: 'White' }, has: (l, c) => l > 0.92 && c < 0.045 },
  { slug: 'grau', name: { de: 'Grau', en: 'Grey' }, has: (l, c) => l > 0.3 && l <= 0.92 && c < 0.045 },
  { slug: 'schwarz', name: { de: 'Schwarz', en: 'Black' }, has: (l, c) => l <= 0.3 && c < 0.045 },
  {
    slug: 'braun',
    name: { de: 'Braun & Beige', en: 'Brown & beige' },
    has: (l, c, h) =>
      (l < 0.62 && c > 0.02 && c < 0.15 && between(h, 15, 95)) ||
      (l >= 0.62 && c > 0.03 && c < 0.1 && between(h, 50, 95)),
  },
  {
    slug: 'rot',
    name: { de: 'Rot', en: 'Red' },
    has: (l, c, h) => c >= 0.09 && between(h, 5, 42) && l < 0.72,
  },
  {
    slug: 'orange',
    name: { de: 'Orange', en: 'Orange' },
    has: (l, c, h) => c >= 0.09 && l > 0.52 && between(h, 36, 76),
  },
  { slug: 'gelb', name: { de: 'Gelb', en: 'Yellow' }, has: (l, c, h) => c >= 0.045 && l > 0.62 && between(h, 74, 122) },
  {
    slug: 'gruen',
    name: { de: 'Grün', en: 'Green' },
    has: (l, c, h) => c >= 0.03 && between(h, l < 0.66 ? 98 : 115, 185),
  },
  { slug: 'tuerkis', name: { de: 'Türkis', en: 'Turquoise' }, has: (_, c, h) => c >= 0.045 && between(h, 165, 228) },
  { slug: 'blau', name: { de: 'Blau', en: 'Blue' }, has: (_, c, h) => c >= 0.025 && between(h, 212, 285) },
  { slug: 'violett', name: { de: 'Violett', en: 'Purple' }, has: (_, c, h) => c >= 0.045 && between(h, 280, 332) },
  {
    slug: 'rosa',
    name: { de: 'Rosa & Pink', en: 'Pink' },
    has: (l, c, h) => c >= 0.045 && (between(h, 322, 8) || (l > 0.68 && between(h, 8, 34))),
  },
];

/** Words in names and searches that mean a colour. A name says more than a shade, such as "Dunkelgrün" near black. */
const WORDS: [RegExp, string][] = [
  [/wei(ß|ss)|white/, 'weiss'],
  [/grau|silber|gr[ae]y|silver/, 'grau'],
  [/schwarz|black/, 'schwarz'],
  [/braun|beige|brown/, 'braun'],
  [/rot|red/, 'rot'],
  [/orange/, 'orange'],
  [/gelb|yellow/, 'gelb'],
  [/grün|gruen|green/, 'gruen'],
  [/türkis|tuerkis|turquoise|teal/, 'tuerkis'],
  [/blau|blue/, 'blau'],
  [/violett|lila|purple|violet/, 'violett'],
  [/rosa|pink/, 'rosa'],
];

/** The colour a single word of a search stands for: "grün", "grüne" and "green" are green. */
export const colorOfWord = (word: string): string | undefined =>
  WORDS.find(([pattern]) => new RegExp(`^(${pattern.source})(e|er|es|en)?$`, 'i').test(word))?.[1];

/** Lightness, chroma and hue as people see them (OKLCH). */
export function lightChromaHue(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = (Math.atan2(y, x) * 180) / Math.PI;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(x, y), (hue + 360) % 360];
}

/** The colours of an entry, by its shade and by its name. Without a shade it has none. */
export function colorsOfShade(hex: string | null | undefined, name = ''): string[] {
  if (!/^#[0-9a-f]{6}/i.test(hex ?? '')) return [];
  const shade = lightChromaHue(hex!);
  const named = WORDS.filter(([pattern]) =>
    new RegExp(`(?<!\\p{L})(${pattern.source})|(${pattern.source})(?!\\p{L})`, 'iu').test(name),
  ).map(([, slug]) => slug);
  return COLORS.filter((color) => color.has(...shade) || named.includes(color.slug)).map((color) => color.slug);
}
