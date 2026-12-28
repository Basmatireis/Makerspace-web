import { describe, expect, it } from 'vitest';
import { COLORS, colorOfWord, colorsOfShade } from '../../src/lib/colors';

describe('colours', () => {
  it('finds the colour of a shade without its name', () => {
    const shades: Record<string, string[]> = {
      weiss: ['#ffffff', '#fffff0'],
      grau: ['#a6a9aa', '#8e9089', '#545454', '#c3c5cb'],
      schwarz: ['#000000', '#17161a'],
      braun: ['#7d4a12', '#4d3324', '#432021', '#cdb38b', '#6e4526'],
      rot: ['#d2232f', '#7d1a2c', '#c12e1f'],
      orange: ['#ff6a13', '#f99963', '#f0781e'],
      gelb: ['#ffe873', '#ffc21a', '#f4ee2a', '#e2f52b'],
      gruen: ['#a5dcc0', '#8cc63f', '#2f9e52', '#1d5237', '#7b7a35', '#bcff50', '#3f8e43'],
      tuerkis: ['#1ba7a6', '#46a8c8'],
      blau: ['#9cc9ee', '#1f5fd0', '#1b2a5c', '#0a2989', '#5b6579', '#6e88bc'],
      violett: ['#b79ad9', '#5b3fa0', '#482960', '#5e43b7'],
      rosa: ['#f5a9c0', '#e0357f', '#f033ff'],
    };
    for (const [slug, list] of Object.entries(shades))
      for (const hex of list) expect(colorsOfShade(hex), `${hex} is ${slug}`).toContain(slug);
    for (const hex of ['#ffffff', '#1f5fd0', '#d2232f', '#ffc21a', '#a6a9aa', '#7d4a12'])
      expect(colorsOfShade(hex), hex).not.toContain('gruen');
  });
  it('has a colour for every shade', () => {
    const steps = ['00', '22', '44', '66', '88', 'aa', 'cc', 'ee', 'ff'];
    const none = steps
      .flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)))
      .filter((hex) => !colorsOfShade(hex).length);
    expect(none).toEqual([]);
    expect(colorsOfShade(null, 'Grün')).toEqual([]);
  });
  it('knows colours by their words', () => {
    expect(['grün', 'grüne', 'Green', 'rot', 'grey'].map(colorOfWord)).toEqual([
      'gruen',
      'gruen',
      'gruen',
      'rot',
      'grau',
    ]);
    expect(['gr', 'schlauch', 'brot'].map(colorOfWord)).toEqual([undefined, undefined, undefined]);
    expect(colorsOfShade('#101010', 'Dunkelgrün')).toContain('gruen');
    expect(colorsOfShade('#101010', 'Schrotkorn')).toEqual(['schwarz']);
    expect(new Set(COLORS.map((color) => color.slug)).size).toBe(COLORS.length);
  });
});
