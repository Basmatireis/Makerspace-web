import { describe, expect, it } from 'vitest';
import { href, parsePath } from '../../src/lib/routes';

describe('addresses in two languages', () => {
  it.each([
    ['/', '/en'],
    ['/kalender?tag=2027-01-07#t-2027-01-07', '/en/calendar?tag=2027-01-07#t-2027-01-07'],
    ['/geraete/muse-a3', '/en/equipment/muse-a3'],
    ['/konto/drucke/abc', '/en/account/prints/abc'],
    ['/konto/kosten', '/en/account/costs'],
  ])('%s is %s', (german, english) => {
    expect(href('en', german)).toBe(english);
    expect(href('de', german)).toBe(german);
    expect(parsePath(english.split('?')[0]!)).toEqual({ lang: 'en', path: german.split('?')[0] });
  });
  it('keeps the slug of a post that is a word of the menu', () => {
    expect(href('en', '/aktuelles/material')).toBe('/en/news/material');
    expect(parsePath('/en/news/material')).toEqual({ lang: 'en', path: '/aktuelles/material' });
  });
  it('knows no German words below /en', () => expect(parsePath('/en/kalender')).toBeNull());
});
