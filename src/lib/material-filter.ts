// The filters of the page "Material": what is shown for a choice, and what else can be chosen.
import { COLORS, colorOfWord, colorsOfShade, type ColorFamily } from './colors';
import type { MaterialItem } from './core/types';
import { kindOf, type MaterialGroup } from './material';
import type { Text } from './text';

export interface MaterialChoice {
  /** Slug of a group */
  group: string;
  /** Kind within the group, such as PLA */
  kind: string;
  /** Detail, such as "Matt" */
  detail: string;
  /** Slug of a colour */
  color: string;
  query: string;
}
type Facet = 'group' | 'detail' | 'color';

const colors = (item: MaterialItem) => colorsOfShade(item.colorHex, item.name.de);

function found(group: MaterialGroup, item: MaterialItem, query: string): boolean {
  const { name, detail } = kindOf(item);
  const texts = [group.name, item.name, name, detail].flatMap((text) => [text?.de, text?.en]);
  const all = [...texts, item.type, item.variant].filter(Boolean).join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => {
      const color = colorOfWord(word);
      return all.includes(word) || (!!color && colors(item).includes(color));
    });
}

/** The groups with what fits the choice. `except` leaves one filter out, to see what else it offers. */
export function choose(groups: MaterialGroup[], choice: MaterialChoice, except?: Facet): MaterialGroup[] {
  const fits = (group: MaterialGroup, item: MaterialItem) =>
    (except === 'group' || !choice.group || group.slug === choice.group) &&
    (except === 'group' || !choice.kind || kindOf(item).kind === choice.kind) &&
    (except === 'detail' || !choice.detail || kindOf(item).detail?.de === choice.detail) &&
    (except === 'color' || !choice.color || colors(item).includes(choice.color)) &&
    found(group, item, choice.query);
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => fits(group, item)) }))
    .filter((group) => group.items.length);
}

export interface Option {
  value: string;
  name: Text;
  count: number;
}
function count(entries: (Text & { value: string })[]): Option[] {
  const options = new Map<string, Option>();
  for (const { value, de, en } of entries) {
    const option = options.get(value) ?? { value, name: { de, en }, count: 0 };
    option.count++;
    options.set(value, option);
  }
  return [...options.values()];
}

/** The groups with their kinds, if they have several */
export const groupOptions = (groups: MaterialGroup[], choice: MaterialChoice) =>
  choose(groups, choice, 'group').map((group) => {
    const all = groups.find((item) => item.slug === group.slug)!.items;
    const several = new Set(all.map((item) => kindOf(item).kind)).size > 1;
    const kinds = count(group.items.map((item) => ({ value: kindOf(item).kind, ...kindOf(item).name })));
    return { group, kinds: several ? kinds.filter((kind) => kind.value) : [] };
  });

/** Details, the most frequent ones first. Those of parts describe a single thing. */
export const detailOptions = (groups: MaterialGroup[], choice: MaterialChoice): Option[] =>
  count(
    choose(groups, choice, 'detail')
      .filter((group) => group.shape !== 'part')
      .flatMap((group) => group.items.flatMap((item) => kindOf(item).detail ?? []))
      .map((detail) => ({ value: detail.de, ...detail })),
  ).sort((a, b) => b.count - a.count || a.name.de.localeCompare(b.name.de, 'de', { numeric: true }));

/** Colours with some of the shades that are there */
export function colorOptions(
  groups: MaterialGroup[],
  choice: MaterialChoice,
): (ColorFamily & { count: number; shades: string[] })[] {
  const items = choose(groups, choice, 'color').flatMap((group) => group.items);
  return COLORS.map((color) => {
    const own = items.filter((item) => colors(item).includes(color.slug));
    const all = [...new Set(own.map((item) => item.colorHex!.slice(0, 7).toLowerCase()))];
    // Spread over what is there, at most four
    const shades = all.length <= 4 ? all : [0, 1, 2, 3].map((at) => all[Math.round((at * (all.length - 1)) / 3)]!);
    return { ...color, count: own.length, shades };
  }).filter((color) => color.count);
}
