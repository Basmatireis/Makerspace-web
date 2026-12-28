// Materials sorted by kind, the way people choose them: first what it is, then the colour.
import list from '../data/material-groups.json';
import type { CoreMaterialGroup, MaterialItem } from './core/types';
import type { Device } from './devices';
import { both } from './events';
import { partDrawing } from './parts';
import { join, untranslated, type Text } from './text';

/** How the entries of a group are drawn */
export type MaterialShape = 'spool' | 'thread' | 'sheet' | 'roll' | 'part';
interface GroupTexts {
  slug: string;
  name: Text;
  description: Text | null;
  shape: MaterialShape;
}
export interface MaterialGroup extends GroupTexts {
  items: MaterialItem[];
}

/** The groups of the page "Material" in their order. Staff choose in Core which material belongs to which. */
export const materialGroups = list as GroupTexts[];

/** Adds the texts to the groups of Core that have material. What is out is not shown until it is back. One that this website does not have comes last, under its name in Core. */
export function withTexts(all: CoreMaterialGroup[]): MaterialGroup[] {
  const groups = all
    .map((group) => ({ ...group, items: group.items.filter((item) => item.available) }))
    .filter((group) => group.items.length);
  const own = materialGroups.flatMap((texts) => {
    const group = groups.find((item) => item.slug === texts.slug);
    return group ? [{ ...texts, items: group.items }] : [];
  });
  const others = groups.filter((group) => !materialGroups.some((texts) => texts.slug === group.slug));
  return [
    ...own,
    ...others.map(({ slug, name, items }) => ({ slug, name, items, description: null, shape: 'part' as const })),
  ];
}

// Kinds with their English name and a hint where it helps to choose. Their order comes from Core, where a kind is the
// type of a material; details such as "3 mm" belong into its variant. Names that Core gives them for the website come
// first, both to find the kind and to show it.
const KINDS: Record<string, { en?: string; hint?: Text }> = {
  PLA: { hint: { de: 'Für den Anfang und fast alles', en: 'To get started and for almost anything' } },
  PETG: { hint: { de: 'Hält mehr aus', en: 'Stands up to more' } },
  ABS: { hint: { de: 'Für Teile, die warm werden', en: 'For parts that get warm' } },
  ASA: { hint: { de: 'Für draußen', en: 'For outdoors' } },
  TPU: { hint: { de: 'Biegsam wie Gummi', en: 'Flexible like rubber' } },
  PA6: { hint: { de: 'Sehr zäh', en: 'Very tough' } },
  Holz: { en: 'Wood' },
  Acryl: { en: 'Acrylic' },
  'Karton und Filz': { en: 'Card and felt' },
  Vinyl: { hint: { de: 'Für glatte Flächen', en: 'For smooth surfaces' } },
  Klebefolie: { en: 'Sticker vinyl', hint: { de: 'Für glatte Flächen', en: 'For smooth surfaces' } },
  Textilfolie: { en: 'Fabric vinyl', hint: { de: 'Für Stoff', en: 'For fabric' } },
  Übertragungsfolie: {
    en: 'Transfer tape',
    hint: { de: 'Um Motive auf einmal zu versetzen', en: 'To move a design in one piece' },
  },
  Textilien: { en: 'Textiles' },
  Keramik: { en: 'Ceramics' },
  Reifen: { en: 'Tyres' },
  Bremsen: { en: 'Brakes' },
  Antrieb: { en: 'Drivetrain' },
  Löten: { en: 'Soldering' },
  Bauteile: { en: 'Components' },
  Kabel: { en: 'Cables' },
};
const KNOWN = Object.keys(KINDS);

/** "PLA Matte" is PLA with a detail; a size such as "3 mm" is no kind at all. */
export function kindOf(item: Pick<MaterialItem, 'type' | 'variant' | 'typeName' | 'variantName'>): {
  kind: string;
  name: Text;
  detail: Text | null;
} {
  const type = (item.typeName?.de ?? item.type).trim();
  const variant = item.variantName ?? untranslated(item.variant?.trim() ?? '');
  const known = KNOWN.find((kind) => type.toLowerCase().split(/[\s-]/)[0] === kind.toLowerCase() || type === kind);
  const kind = known ?? (/^\d/.test(type) ? '' : type);
  const rest = type.slice(kind.length).replace(/^[\s-]+/, '');
  // With a rest the English name covers more than the kind: "PLA Matte" is PLA with the detail "Matte".
  const english = item.typeName?.en?.trim();
  const details = [untranslated(rest), variant].filter((part) => part.de);
  return {
    kind,
    name: both(kind, (!rest && english) || KINDS[kind]?.en || kind),
    detail: details.length ? join(details, ', ') : null,
  };
}

export interface KindView {
  name: Text | null;
  hint: Text | null;
  items: MaterialItem[];
}

type Place = [number, number, number];

/** Where a colour stands: white to black first, then around the colour wheel, and last what has no colour. */
function placeOf(hex: string | null | undefined): Place {
  if (!/^#[0-9a-f]{6}/i.test(hex ?? '')) return [2, 0, 0];
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex!.slice(at, at + 2), 16) / 255) as Place;
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (range < 0.13) return [0, 1 - max, 0];
  const hue = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [1, Math.round(hue * 2) % 12, 1 - max];
}
const byColor = (a: string | null | undefined, b: string | null | undefined) => {
  const [x, y] = [placeOf(a), placeOf(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
/** By name, with the numbers in it by size: 16 inches before 28, 3 mm before 10. */
const byName = (a: MaterialItem, b: MaterialItem) =>
  a.name.de.localeCompare(b.name.de, 'de', { numeric: true }) ||
  (kindOf(a).detail?.de ?? '').localeCompare(kindOf(b).detail?.de ?? '', 'de', { numeric: true });

/** The items by kind, in the order of Core. `all` is everything of the group, `items` what a search left of it. */
export function byKind(group: Pick<MaterialGroup, 'shape'>, items: MaterialItem[], all = items): KindView[] {
  const kinds = all.map((item) => kindOf(item).kind);
  // Headings say nothing if every kind has only one item.
  if (new Set(kinds).size === kinds.length) return [{ name: null, hint: null, items }];
  const order = [...new Set(kinds)];
  // What has no kind comes last.
  const rank = (kind: string) => (kind ? order.indexOf(kind) : order.length);
  return [...Map.groupBy(items, (item) => kindOf(item).kind)]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([kind, list]) => ({
      name: kind ? kindOf(list[0]!).name : null,
      hint: KINDS[kind]?.hint ?? null,
      items: [...list].sort((a, b) => (group.shape === 'part' ? 0 : byColor(a.colorHex, b.colorHex)) || byName(a, b)),
    }));
}

/** Colours of a kind overlap in one row that shows the name of the chosen one. A single one and parts stand with their names. */
export const isFan = (group: Pick<MaterialGroup, 'shape'>, items: MaterialItem[]): boolean =>
  group.shape !== 'part' && items.length > 1;

/** Whether several parts have the same drawing, such as chains, so that one of them is enough. */
export const isAlike = (group: Pick<MaterialGroup, 'shape'>, items: MaterialItem[]): boolean =>
  group.shape === 'part' &&
  items.length > 1 &&
  new Set(items.map((item) => partDrawing(item.name.de, item.typeName?.de ?? item.type).join())).size === 1;

/** The kinds of a group, for the overview. */
export function kindNames(group: MaterialGroup): Text | null {
  const names = byKind(group, group.items)
    .filter((kind) => kind.name)
    .map((kind) => kind.name!);
  return names.length ? join(names, '\u00a0· ') : null;
}

/** Every colour that is there once: white to black first, then around the colour wheel. */
export function colorsOf(group: MaterialGroup): string[] {
  if (group.shape === 'part') return [];
  const there = group.items.filter((item) => /^#[0-9a-f]{6}/i.test(item.colorHex ?? ''));
  return [...new Set(there.map((item) => item.colorHex!.slice(0, 7).toLowerCase()))].sort(byColor);
}

/** The devices a material is for. Several get their short name. */
export function devicesFor(group: MaterialGroup, devices: Device[]): Text | null {
  const names = devices.filter((device) => device.materialGroup === group.slug).map((device) => device.name);
  const short = names.length > 1 ? names.map((name) => name.replace(/^(Bambu Lab|Prusa) /, '')) : names;
  return names.length ? untranslated(short.join('\u00a0· ')) : null;
}
