import { describe, expect, it } from 'vitest';
import type { MaterialGroup, MaterialItem } from '../../src/lib/core/types';
import { byKind, colorsOf, devicesFor, kindNames, kindOf } from '../../src/lib/material';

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
    expect(kindOf(item('PLA Matte'))).toEqual({ kind: 'PLA', detail: 'Matte' });
    expect(kindOf(item('PETG', null, { variant: 'HF' }))).toEqual({ kind: 'PETG', detail: 'HF' });
    expect(kindOf(item('3 mm'))).toEqual({ kind: '', detail: '3 mm' });
  });
  it('sorts known kinds first, others by name, and what is out last', () => {
    const items = [item('Zeta'), item('Alpha'), item('TPU'), item('PLA', null, { available: false }), item('PLA')];
    const kinds = byKind(group(items), items);
    expect(kinds.map((kind) => kind.name?.de)).toEqual(['PLA', 'TPU', 'Alpha', 'Zeta']);
    expect(kinds[0]!.items.map((entry) => entry.available)).toEqual([true, false]);
    expect(kinds[0]!.columns).toBe(2);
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
});
