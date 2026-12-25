// Materials sorted by kind, the way people choose them: first what it is, then the colour.
import list from '../data/material-groups.json';
import type { CoreMaterialGroup, MaterialItem } from './core/types';
import type { Device } from './devices';
import { both } from './events';
import { join, untranslated, type Text } from './text';

/** How the entries of a group are drawn */
export type MaterialShape = 'spool' | 'thread' | 'sheet' | 'roll' | 'part';
interface GroupTexts {
  slug: string;
  name: Text;
  description: Text | null;
  shape: MaterialShape;
  /** What the headings come from, if not the type: in "Folien" everything is vinyl, the variant says what it is for */
  kindFrom?: 'variant';
}
export interface MaterialGroup extends GroupTexts {
  items: MaterialItem[];
}

/** The groups of the page "Material" in their order. Staff choose in Core which material belongs to which. */
export const materialGroups = list as GroupTexts[];

/** Adds the texts to the groups of Core. One that this website does not have comes last, under its name in Core. */
export function withTexts(groups: CoreMaterialGroup[]): MaterialGroup[] {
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

// Kinds in the order they are shown, with their English name and a hint where it helps to choose.
// Others follow by name. In Core this is the type of a material; details such as "3 mm" belong into its variant. Names
// that Core gives them for the website come first, both to find the kind and to show it.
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
  Klebefolie: {
    en: 'Sticker vinyl',
    hint: { de: 'Für Aufkleber und Beschriftungen', en: 'For stickers and lettering' },
  },
  Textilfolie: { en: 'Textile vinyl', hint: { de: 'Für Stoff', en: 'For fabric' } },
  Übertragungsfolie: {
    en: 'Transfer foil',
    hint: { de: 'Zum Aufbringen von Klebefolie', en: 'To apply sticker vinyl' },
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
const ORDER = Object.keys(KINDS);

type Kinded = Pick<MaterialItem, 'type' | 'variant' | 'typeName' | 'variantName'>;

/** "PLA Matte" is PLA with a detail; a size such as "3 mm" is no kind at all. */
export function kindOf(
  entry: Kinded,
  from?: GroupTexts['kindFrom'],
): {
  kind: string;
  name: Text;
  detail: Text | null;
} {
  const { variant: own, variantName } = entry;
  const item: Kinded =
    from === 'variant' && own?.trim() ? { type: own, typeName: variantName ?? undefined, variant: null } : entry;
  const type = (item.typeName?.de ?? item.type).trim();
  const variant = item.variantName ?? untranslated(item.variant?.trim() ?? '');
  const known = ORDER.find((kind) => type.toLowerCase().split(/[\s-]/)[0] === kind.toLowerCase() || type === kind);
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
  /** Few items take only as many columns, so several kinds stand side by side */
  columns: number | null;
  items: MaterialItem[];
}

/** The items by kind. `all` is everything of the group, `items` what a search left of it. */
export function byKind(
  group: Pick<MaterialGroup, 'shape' | 'kindFrom'>,
  items: MaterialItem[],
  all = items,
): KindView[] {
  const kind = (item: MaterialItem) => kindOf(item, group.kindFrom);
  const kinds = all.map((item) => kind(item).kind);
  // Headings say nothing if every kind has only one item.
  if (new Set(kinds).size === kinds.length) return [{ name: null, hint: null, columns: null, items }];
  const rank = (key: string) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length + (key ? 0 : 1));
  const detail = (item: MaterialItem) => kind(item).detail?.de ?? '';
  return [...Map.groupBy(items, (item) => kind(item).kind)]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, 'de'))
    .map(([key, list]) => ({
      name: key ? kind(list[0]!).name : null,
      hint: KINDS[key]?.hint ?? null,
      // A long name such as "Übertragungsfolie" does not fit above two columns.
      columns: key && list.length <= 6 ? Math.max(key.length > 15 ? 3 : 2, list.length) : null,
      items: [...list].sort(
        (a, b) =>
          Number(b.available) - Number(a.available) ||
          (group.shape === 'spool' ? detail(a).localeCompare(detail(b), 'de') : 0),
      ),
    }));
}

/** Kinds of which something is there, for the overview. */
export function kindNames(group: MaterialGroup): Text | null {
  const names = byKind(group, group.items)
    .filter((kind) => kind.name && kind.items.some((item) => item.available))
    .map((kind) => kind.name!);
  return names.length ? join(names, '\u00a0· ') : null;
}

/** Every colour that is there once: white to black first, then around the colour wheel. */
export function colorsOf(group: MaterialGroup): string[] {
  if (group.shape === 'part') return [];
  const order = (hex: string): [number, number, number] => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
    const max = Math.max(r, g, b);
    const range = max - Math.min(r, g, b);
    if (range < 0.13) return [0, 1 - max, 0];
    const hue = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
    return [1, Math.round(hue * 2) % 12, 1 - max];
  };
  const there = group.items.filter((item) => item.available && /^#[0-9a-f]{6}/i.test(item.colorHex ?? ''));
  return [...new Set(there.map((item) => item.colorHex!.slice(0, 7).toLowerCase()))]
    .map((hex) => ({ hex, at: order(hex) }))
    .sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1] || a.at[2] - b.at[2])
    .map(({ hex }) => hex);
}

/** The devices a material is for. Several get their short name. */
export function devicesFor(group: MaterialGroup, devices: Device[]): Text | null {
  const names = devices.filter((device) => device.materialGroup === group.slug).map((device) => device.name);
  const short = names.length > 1 ? names.map((name) => name.replace(/^(Bambu Lab|Prusa) /, '')) : names;
  return names.length ? untranslated(short.join('\u00a0· ')) : null;
}
