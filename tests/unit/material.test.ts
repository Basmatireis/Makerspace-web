import { describe, expect, it } from 'vitest';
import type { MaterialItem } from '../../src/lib/core/types';
import {
  byKind,
  colorsOf,
  devicesFor,
  isAlike,
  isFan,
  kindNames,
  kindOf,
  withTexts,
  type MaterialGroup,
} from '../../src/lib/material';

const item = (type: string, colorHex: string | null = null, values: Partial<MaterialItem> = {}): MaterialItem => ({
  name: { de: 'Name' },
  type,
  variant: null,
  colorHex,
  available: true,
  ...values,
});
const group = (items: MaterialItem[], shape: MaterialGroup['shape'] = 'spool'): MaterialGroup => ({
  slug: 'filament',
  name: { de: 'Filament' },
  description: null,
  shape,
  items,
});

describe('materials', () => {
  it('finds the kind in the type', () => {
    expect(kindOf(item('PLA Matte'))).toMatchObject({ kind: 'PLA', detail: { de: 'Matte' } });
    expect(kindOf(item('PETG', null, { variant: 'HF' }))).toMatchObject({ kind: 'PETG', detail: { de: 'HF' } });
    expect(kindOf(item('3 mm'))).toMatchObject({ kind: '', detail: { de: '3 mm' } });
    expect(kindOf(item('PLA')).detail).toBeNull();
  });
  it('shows the names Core has for the website', () => {
    const chain = item('Bicycle Chains', null, {
      typeName: { de: 'Ketten', en: 'Chains' },
      variant: 'Narrow',
      variantName: { de: 'Schmal', en: 'Narrow' },
    });
    expect(kindOf(chain)).toEqual({
      kind: 'Ketten',
      name: { de: 'Ketten', en: 'Chains' },
      detail: { de: 'Schmal', en: 'Narrow' },
    });
    expect(byKind(group([chain, chain], 'part'), [chain, chain])[0]!.name).toEqual({ de: 'Ketten', en: 'Chains' });
    // Without English the known name of the kind, else the German one.
    expect(kindOf(item('Wood', null, { typeName: { de: 'Holz' } })).name).toEqual({ de: 'Holz', en: 'Wood' });
  });
  it('keeps the order of Core for the kinds, and puts what is out or has no kind last', () => {
    const items = [item('3 mm'), item('Zeta'), item('Alpha'), item('TPU'), item('PLA'), item('PLA')];
    const kinds = byKind(group(items), items);
    expect(kinds.map((kind) => kind.name?.de)).toEqual(['Zeta', 'Alpha', 'TPU', 'PLA', undefined]);
    // A search does not change the order.
    const found = [items[5]!, items[1]!];
    expect(byKind(group(items), found, items).map((kind) => kind.name?.de)).toEqual(['Zeta', 'PLA']);
  });
  it('sorts a kind by colour, and sizes by their number', () => {
    const colors = ['#1f5fd0', null, '#000000', '#d2232f', '#ffffff'].map((color) => item('PLA', color));
    expect(byKind(group(colors), [...colors, item('TPU')])[0]!.items.map((entry) => entry.colorHex)).toEqual([
      '#ffffff',
      '#000000',
      '#d2232f',
      '#1f5fd0',
      null,
    ]);
    const sizes = ['28 Zoll', '3 Zoll', '16 Zoll'].map((de) => item('Schläuche', null, { name: { de } }));
    expect(byKind(group(sizes, 'part'), sizes)[0]!.items.map((entry) => entry.name.de)).toEqual([
      '3 Zoll',
      '16 Zoll',
      '28 Zoll',
    ]);
  });
  it('draws parts that look the same only once', () => {
    const chains = ['Kette, 9-fach', 'Kette, 10-fach'].map((de) => item('Ketten', null, { name: { de } }));
    expect(isAlike(group(chains, 'part'), chains)).toBe(true);
    expect(isAlike(group(chains, 'part'), [...chains, item('Textilien', null, { name: { de: 'Tassen' } })])).toBe(
      false,
    );
    expect(isAlike(group(chains), chains)).toBe(false);
    expect(isFan(group(chains, 'part'), chains)).toBe(false);
    expect(isFan(group(chains, 'thread'), chains)).toBe(false);
  });
  it('leaves headings out where every kind has one item, or none has a kind', () => {
    const items = [item('Holz'), item('Acryl')];
    expect(byKind(group(items), items)).toMatchObject([{ name: null }]);
    expect(kindNames(group([item(''), item('')]))).toBeNull();
  });
  it('orders colours from white to black, then by hue, each once', () => {
    const colors = ['#d2232f', '#000000', '#ffffff', '#1f5fd0', '#D2232F'].map((color) => item('PLA', color));
    expect(colorsOf(group(colors))).toEqual(['#ffffff', '#000000', '#d2232f', '#1f5fd0']);
    expect(colorsOf(group(colors, 'part'))).toEqual([]);
  });
  it('names the devices for a material', () => {
    const device = (name: string) => ({ name, materialGroup: 'filament' }) as never;
    expect(devicesFor(group([]), [device('Bambu Lab H2D')])?.de).toBe('Bambu Lab H2D');
    expect(devicesFor(group([]), [device('Bambu Lab H2D'), device('Prusa Core One')])?.de).toBe('H2D\u00a0· Core One');
    expect(devicesFor(group([]), [])).toBeNull();
  });
  it('adds the texts and the order of this website to the groups of Core', () => {
    const items = [item('PLA')];
    const core = [
      { slug: 'neu', name: { de: 'Neues' }, items },
      { slug: 'folie', name: { de: 'Folie in Core' }, items },
      { slug: 'filament', name: { de: 'Filament' }, items },
    ];
    const groups = withTexts(core);
    expect(groups.map((entry) => [entry.slug, entry.name.de, entry.shape])).toEqual([
      ['filament', 'Filament', 'spool'],
      ['folie', 'Folien', 'roll'],
      ['neu', 'Neues', 'part'],
    ]);
    expect(groups[2]!.description).toBeNull();
  });
  it('leaves out what is out, and groups without anything', () => {
    const core = [
      { slug: 'filament', name: { de: 'Filament' }, items: [item('PLA', null, { available: false }), item('PETG')] },
      { slug: 'folie', name: { de: 'Folien' }, items: [item('Vinyl', null, { available: false })] },
      { slug: 'stickgarn', name: { de: 'Stickgarn' }, items: [] },
      { slug: 'neu', name: { de: 'Neues' }, items: [] },
    ];
    expect(withTexts(core).map((entry) => [entry.slug, entry.items.map(({ type }) => type)])).toEqual([
      ['filament', ['PETG']],
    ]);
  });
});
