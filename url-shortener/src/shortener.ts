import { encode } from "./base62.js";
import type { IdGenerator } from "./id-generator.js";
import type { UrlStore, UrlRecord } from "./store.js";
import { CacheAside, type Clock, systemClock } from "./cache.js";

export interface ShortenOptions {
  customAlias?: string;
  ttlMs?: number;
}

// The whole service is stateless behaviour over injected state (store + id generator) — the
// "State vs Behaviour" model made concrete. Nothing here is co-located with the data, so it
// scales horizontally: spin up N of these behind a load balancer.
export class UrlShortener {
  private cache: CacheAside;

  constructor(
    private store: UrlStore,
    private ids: IdGenerator,
    private clock: Clock = systemClock,
  ) {
    this.cache = new CacheAside(clock);
  }

  // Write path — synchronous, infrequent. The caller needs the short URL right now to share it.
  shorten(originalUrl: string, opts: ShortenOptions = {}): UrlRecord {
    let shortCode: string;
    if (opts.customAlias) {
      if (this.store.has(opts.customAlias)) {
        throw new Error(`alias '${opts.customAlias}' is already taken`);
      }
      shortCode = opts.customAlias;
    } else {
      // Counter + base62 ⇒ unique by construction. No collision check on the write path.
      shortCode = encode(this.ids.next());
    }

    const record: UrlRecord = {
      shortCode,
      originalUrl,
      createdAt: this.clock.now(),
      expiresAt: opts.ttlMs ? this.clock.now() + opts.ttlMs : null,
    };
    this.store.put(record);
    return record;
  }

  // Read path — runs ~100× more often than the write path, so it goes through the cache.
  // Returns the destination URL, or null for "not found / expired" (a 404 at the edge).
  async resolve(shortCode: string): Promise<string | null> {
    return this.cache.get(shortCode, async () => {
      const row = this.store.get(shortCode);
      if (!row) return null;
      if (row.expiresAt !== null && row.expiresAt <= this.clock.now()) return null;
      const ttlMs = row.expiresAt === null ? null : row.expiresAt - this.clock.now();
      return { value: row.originalUrl, ttlMs };
    });
  }

  // Exposed so tests/demo can prove cache-aside + single-flight collapse N reads into 1 DB hit.
  get databaseReads(): number {
    return this.cache.dbReads;
  }
}
