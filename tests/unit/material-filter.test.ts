import { describe, expect, it } from 'vitest';
import type { MaterialItem } from '../../src/lib/core/types';
import type { MaterialGroup } from '../../src/lib/material';
import { choose, colorOptions, detailOptions, groupOptions } from '../../src/lib/material-filter';

const item = (de: string, type: string, variant: string | null, colorHex: string | null): MaterialItem => ({
  name: { de },
  type,
  variant,
  colorHex,
  available: true,
});
const group = (slug: string, shape: MaterialGroup['shape'], items: MaterialItem[]): MaterialGroup => ({
  slug,
  name: { de: slug },
  description: null,
  shape,
  items,
});
const groups = [
  group('filament', 'spool', [
    item('Mint', 'PLA', 'Matt', '#a5dcc0'),
    item('Rot', 'PLA', 'Basic', '#d2232f'),
    item('Grün', 'ABS', 'Basic', '#2f9e52'),
  ]),
  group('fahrrad', 'part', [item('Kette', 'Ketten', '9-fach', null)]),
];
const none = { group: '', kind: '', detail: '', color: '', query: '' };
const names = (choice: Partial<typeof none>) =>
  choose(groups, { ...none, ...choice }).flatMap((found) => found.items.map((entry) => entry.name.de));

describe('filters of the materials', () => {
  it('go together', () => {
    expect(names({ color: 'gruen' })).toEqual(['Mint', 'Grün']);
    expect(names({ color: 'gruen', kind: 'PLA', group: 'filament' })).toEqual(['Mint']);
    expect(names({ detail: 'Basic' })).toEqual(['Rot', 'Grün']);
    expect(names({ detail: 'Matt', color: 'rot' })).toEqual([]);
  });
  it('find all shades of a colour in a search', () => {
    expect(names({ query: 'pla grün' })).toEqual(['Mint']);
    expect(names({ query: 'kette' })).toEqual(['Kette']);
  });
  it('offer only what still finds something', () => {
    const choice = { ...none, group: 'filament', kind: 'PLA' };
    expect(detailOptions(groups, choice).map((option) => [option.value, option.count])).toEqual([
      ['Basic', 1],
      ['Matt', 1],
    ]);
    expect(colorOptions(groups, choice).map((option) => option.slug)).toEqual(['rot', 'gruen']);
    // Other kinds stay on offer, but only with the chosen colour.
    expect(groupOptions(groups, { ...choice, color: 'gruen' })).toMatchObject([
      {
        group: { slug: 'filament' },
        kinds: [
          { value: 'PLA', count: 1 },
          { value: 'ABS', count: 1 },
        ],
      },
    ]);
  });
});
