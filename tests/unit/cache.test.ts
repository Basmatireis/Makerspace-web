import { expect, it, vi } from 'vitest';
import { Cache } from '../../src/lib/core/cache';

it('serves the old value while Core is away, and forgets what is gone', async () => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const cache = new Cache();
  const isGone = (error: unknown) => (error as Error).message === 'gone';
  const load = vi.fn<() => Promise<string>>().mockResolvedValue('first');
  const get = () => cache.get('key', 1000, load, isGone);
  expect(await Promise.all([get(), get()])).toEqual(['first', 'first']);
  expect(load).toHaveBeenCalledTimes(1);

  load.mockRejectedValue(new Error('away'));
  await vi.advanceTimersByTimeAsync(1500);
  expect(await get()).toBe('first');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(await get()).toBe('first');

  load.mockRejectedValue(new Error('gone'));
  await vi.advanceTimersByTimeAsync(60_000);
  await get().catch(() => {});
  await vi.advanceTimersByTimeAsync(60_000);
  await expect(get()).rejects.toThrow('gone');
  vi.useRealTimers();
});
