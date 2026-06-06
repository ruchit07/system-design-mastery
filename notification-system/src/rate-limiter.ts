export interface Clock {
  now(): number;
}
export const systemClock: Clock = { now: () => Date.now() };

// Fixed-window counter. Catches upstream bugs (a broken service publishing 1,000 events)
// before they become 1,000 notifications. Security alerts bypass it — the caller decides.
export class RateLimiter {
  private windows = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private limit: number,
    private windowMs: number,
    private clock: Clock = systemClock,
  ) {}

  allow(key: string): boolean {
    const now = this.clock.now();
    const w = this.windows.get(key);
    if (!w || now >= w.resetAt) {
      this.windows.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (w.count >= this.limit) return false;
    w.count++;
    return true;
  }
}
