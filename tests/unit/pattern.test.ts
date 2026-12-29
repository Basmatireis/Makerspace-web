import { describe, expect, it } from 'vitest';
import { contrast } from '../../src/lib/color';
import { DRAWINGS } from '../../src/lib/drawings';
import shapes from '../../src/lib/machine-shapes.json';
import { accentOf, GENERAL, patternOf, patternPath, patternTile } from '../../src/lib/pattern';

const named = (de: string, pattern?: string | null) => patternOf({ title: { de }, slug: 'beitrag', pattern });

describe('pattern for posts without a picture', () => {
  it('shows the machine of the title in the colour of the post', () => {
    const post = { title: { de: 'Was der UV-Drucker alles bedruckt' }, slug: 'uv-druck', color: '#FFD76A' };
    expect(patternPath(post)).toBe('/muster/uv-ffd76a.svg');
    expect(patternTile('uv', '#ffd76a')).toContain('<g fill="#ffd76a">');
  });

  it('is a general one when the title names no machine', () => {
    expect(named('Komm zur Sitzung')).toBe('community');
    expect(named('Neues Filament ist da')).toBe('materials');
    expect(Object.keys(GENERAL)).toContain(named('Wir haben umgebaut'));
  });

  it('is what was chosen in Core', () => {
    expect(named('Komm zur Sitzung', 'lathe')).toBe('drehbank');
    expect(named('Was der UV-Drucker kann', 'tools')).toBe('tools');
    expect(named('Komm zur Sitzung', 'a newer one')).toBe('community');
  });

  it('can draw everything that can be chosen', () => {
    for (const name of [...Object.values(DRAWINGS), ...Object.keys(GENERAL)])
      expect(patternTile(name, '#3ddbd9'), name).toContain('<use');
    expect(Object.keys(shapes)).toEqual(expect.arrayContaining(Object.values(GENERAL).flat()));
    expect(patternTile('constructor', '#ffd76a')).toBeNull();
  });

  it('keeps every colour visible on the dark ground', () => {
    for (const hex of ['#000000', '#171131', '#534ea6', '#ffffff'])
      expect(contrast(accentOf(hex), '#171131')).toBeGreaterThanOrEqual(6);
    expect(accentOf('#3ddbd9')).toBe('#3ddbd9');
  });
});
