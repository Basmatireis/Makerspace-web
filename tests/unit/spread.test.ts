import { expect, it } from 'vitest';
import { ripple, spread } from '../../src/lib/spread';

it('spreads the colours close by and keeps the last one at the edge', () => {
  for (const count of [0.3, 1, 2.5, 14, 28]) {
    expect(spread(count, count, 35, 90)).toBeCloseTo(35 * count);
    // Further away is always further out.
    const places = Array.from({ length: 20 }, (_, index) => spread((index * count) / 19, count, 35, 90));
    expect(places).toEqual([...places].sort((a, b) => a - b));
  }
  expect(spread(1, 14, 35, 90)).toBeGreaterThan(55);
  // With room for all of them they stand evenly.
  expect(spread(3, 9, 90, 90)).toBeCloseTo(270);
});

it('sends a wave on that gets flatter and leaves everything as it was', () => {
  const highest = (distance: number) =>
    Math.max(...Array.from({ length: 300 }, (_, index) => ripple(distance, index / 100)));
  expect(highest(0)).toBeCloseTo(7, 1);
  expect(highest(10)).toBeLessThan(highest(0));
  expect(highest(10)).toBeGreaterThan(1);
  expect(ripple(10, 0.4)).toBe(0);
  expect(ripple(10, 1.2)).toBe(0);
});
