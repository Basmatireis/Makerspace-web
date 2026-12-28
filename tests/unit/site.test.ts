import { describe, expect, it } from 'vitest';
import { areaOf, usesDevice } from '../../src/lib/site';

describe('areaOf', () => {
  it.each([
    ['3D-Druck', '3D printing', 'druck', 'x1c'],
    ['Lasern', 'Laser cutting', 'laser', 'muse'],
    ['Sticken', 'Embroidery', 'sticken', 'pr1055x'],
    ['Fräsen', 'Milling', 'fraesen', 'minimill'],
    ['Drehen', 'Turning', 'drehen', 'drehbank'],
    ['Fahrradreparatur', 'Bike repair', 'fahrrad', 'montage'],
    ['Löten', 'Soldering', 'loeten', 'werkbank'],
    ['Elektronik', 'Electronics', 'loeten', 'werkbank'],
    ['UV-Druck', 'UV printing', 'uv', 'uv'],
    ['Sublimationsdruck', 'Sublimation printing', 'subli', 'subli'],
    ['Siebdruck', 'Screen printing', 'subli', 'sieb'],
    ['Folienschnitt', 'Vinyl cutting', 'folie', 'folie'],
    ['3D-Scan', '3D scanning', 'scan', 'einscan'],
    ['Bohren', 'Drilling', 'bohren', 'bohrmaschine'],
  ])('draws %s and %s the same', (german, english, icon, model) => {
    expect(areaOf(german)).toMatchObject({ icon, model });
    expect(areaOf(english)).toMatchObject({ icon, model });
  });
  it('has a general drawing for anything else', () => {
    expect(areaOf('Erste Hilfe')).toMatchObject({ icon: 'bohren', model: 'werkbank' });
  });
});

it('finds the machines for a competency with an English name', () => {
  expect(usesDevice('3D printing', 'prusa-core-one')).toBe(true);
  expect(usesDevice('3D printing', 'muse-a3')).toBe(false);
});
