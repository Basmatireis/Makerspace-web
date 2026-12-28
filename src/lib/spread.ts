/** How many neighbours on each side make room */
const REACH = 1.2;

/**
 * How far the centre of a colour is from the open place, `distance` colours away. Close to it colours stand `full`
 * apart, further out they move together, so the last of the `count` colours of this side always ends at the edge.
 * They keep three quarters of their even distance, so every colour stays visible on a phone too.
 */
export function spread(distance: number, count: number, step: number, full: number): number {
  if (distance <= 0 || count <= 0) return 0;
  const near = (d: number) => REACH * (1 - Math.exp(-d / REACH));
  const far = Math.max(step * 0.75, (step * count - full * near(count)) / (count - near(count)));
  const first = (step * count - far * (count - near(count))) / near(count);
  return far * (distance - near(distance)) + first * near(distance);
}

/** How many colours a wave passes in a second, and how long one of them hops */
export const RIPPLE_SPEED = 20;
export const RIPPLE_TIME = 0.6;

/** How many pixels a colour is up, `time` seconds after the wave started `distance` colours away. It gets flatter on its way. */
export function ripple(distance: number, time: number): number {
  const part = (time - distance / RIPPLE_SPEED) / RIPPLE_TIME;
  if (part <= 0 || part >= 1) return 0;
  return 7 * Math.exp(-distance / 16) * Math.sin(Math.PI * part) ** 2;
}
