import { describe, expect, it } from 'vitest';
import { contrast } from '../../src/lib/color';
import { modelOf } from '../../src/lib/events';
import shapes from '../../src/lib/machine-shapes.json';
import { accentOf, patternPath, patternTile } from '../../src/lib/pattern';
import { ALL_MODELS } from '../../src/lib/site';

describe('pattern for posts without a picture', () => {
  it('shows the machine of the title in the colour of the post', () => {
    const post = { title: { de: 'Was der UV-Drucker alles bedruckt' }, slug: 'uv-druck', color: '#FFD76A' };
    expect(patternPath(post)).toBe('/muster/uv-ffd76a.svg');
    expect(patternTile('uv', '#ffd76a')).toContain('<g fill="#ffd76a">');
  });

  it('has a shape for every machine a title can lead to', () => {
    const titles = ['Repair Café', 'Fahrrad', 'Komm zur Sitzung', 'Neues', 'Pause'];
    for (const model of [...ALL_MODELS, ...titles.map((title) => modelOf(title, title))])
      expect(Object.keys(shapes)).toContain(model);
  });

  it('keeps every colour visible on the dark ground', () => {
    for (const hex of ['#000000', '#171131', '#534ea6', '#ffffff'])
      expect(contrast(accentOf(hex), '#171131')).toBeGreaterThanOrEqual(6);
    expect(accentOf('#3ddbd9')).toBe('#3ddbd9');
  });

  it('knows only its machines', () => {
    expect(patternTile('constructor', '#ffd76a')).toBeNull();
  });
});
