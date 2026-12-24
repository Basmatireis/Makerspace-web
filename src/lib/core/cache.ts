interface Entry {
  value: unknown;
  loadedAt: number;
  retryAt: number;
  loading?: Promise<unknown>;
}

/**
 * Keeps answers of Core in memory. A fresh answer is served at once. An older one is served while the next is loaded in
 * the background, and stays when Core cannot be reached, for example during an update. Only a missing answer waits.
 */
export class Cache {
  private entries = new Map<string, Entry>();
  constructor(
    private readonly maxEntries = 500,
    private readonly clock = () => Date.now(),
  ) {}

  /** Answers under this path are loaded anew, for example after this server changed something in Core. */
  drop(path: string) {
    for (const key of this.entries.keys()) if (key.startsWith(path)) this.entries.delete(key);
  }

  /** `load` rejects when there is no answer; `isGone` marks an answer such as 404 that must replace the stored one. */
  async get<T>(key: string, maxAgeMs: number, load: () => Promise<T>, isGone = (_: unknown) => false): Promise<T> {
    const entry = this.entries.get(key);
    if (!entry) {
      const fresh: Entry = { value: undefined, loadedAt: 0, retryAt: 0 };
      const loading = load();
      fresh.loading = loading;
      this.entries.set(key, fresh);
      if (this.entries.size > this.maxEntries) this.entries.delete(this.entries.keys().next().value!);
      try {
        fresh.value = await loading;
        fresh.loadedAt = this.clock();
        fresh.loading = undefined;
        return fresh.value as T;
      } catch (error) {
        if (this.entries.get(key) === fresh) this.entries.delete(key);
        throw error;
      }
    }
    if (!entry.loadedAt) return entry.loading as Promise<T>;
    const time = this.clock();
    const age = time - entry.loadedAt;
    if (age > maxAgeMs && !entry.loading && time >= entry.retryAt) {
      entry.loading = load()
        .then(
          (value) => {
            entry.value = value;
            entry.loadedAt = this.clock();
          },
          (error) => {
            if (isGone(error)) this.entries.delete(key);
            entry.retryAt = this.clock() + 5000;
          },
        )
        .finally(() => (entry.loading = undefined));
      // After a quiet hour nobody should see hour-old content: wait for the new answer if it comes quickly.
      if (age > maxAgeMs * 3) {
        await Promise.race([entry.loading, new Promise((done) => setTimeout(done, 1500).unref())]);
        if (!this.entries.has(key)) return this.get(key, maxAgeMs, load, isGone);
      }
    }
    return entry.value as T;
  }
}
