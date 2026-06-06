export interface Clock {
  now(): number;
}
export const systemClock: Clock = { now: () => Date.now() };

interface Entry {
  value: string;
  expiresAt: number | null;
}

// Cache-aside read-through with single-flight (article §6 + §8, "cache stampede").
//
// On a hit we return immediately. On a miss, only ONE loader runs per key — concurrent
// callers await the same in-flight promise instead of all hammering the database at once.
// That single-flight gate is the difference between a hot key being a non-event and a hot
// key taking down your database when its cache entry expires.
export class CacheAside {
  private entries = new Map<string, Entry>();
  private inflight = new Map<string, Promise<string | null>>();
  // Instrumentation so tests (and the demo) can prove the database was hit once, not N times.
  public dbReads = 0;

  constructor(private clock: Clock = systemClock) {}

  async get(
    key: string,
    load: () => Promise<{ value: string; ttlMs: number | null } | null>,
  ): Promise<string | null> {
    const hit = this.entries.get(key);
    if (hit && (hit.expiresAt === null || hit.expiresAt > this.clock.now())) {
      return hit.value;
    }

    const existing = this.inflight.get(key);
    if (existing) return existing; // a loader is already in flight — ride along

    const promise = (async () => {
      this.dbReads++;
      const loaded = await load();
      if (loaded === null) return null;
      this.entries.set(key, {
        value: loaded.value,
        expiresAt: loaded.ttlMs === null ? null : this.clock.now() + loaded.ttlMs,
      });
      return loaded.value;
    })().finally(() => this.inflight.delete(key));

    this.inflight.set(key, promise);
    return promise;
  }
}
