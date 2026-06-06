export interface Clock {
  now(): number;
}
export const systemClock: Clock = { now: () => Date.now() };

// A durable-in-spirit dedup cache (here: a Map; in production: Redis with a 24h TTL).
// Idempotency is non-negotiable in a notification system — at-least-once delivery means the
// same event/job WILL arrive twice, and nobody should get the same notification twice.
export class DedupCache {
  private seen = new Map<string, number>();

  constructor(
    private ttlMs: number,
    private clock: Clock = systemClock,
  ) {}

  // Returns true the first time a key is seen, false for a duplicate within the TTL window.
  firstSeen(key: string): boolean {
    const now = this.clock.now();
    const expiry = this.seen.get(key);
    if (expiry !== undefined && expiry > now) return false;
    this.seen.set(key, now + this.ttlMs);
    return true;
  }
}
