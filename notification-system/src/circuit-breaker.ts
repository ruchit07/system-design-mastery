export interface Clock {
  now(): number;
}
export const systemClock: Clock = { now: () => Date.now() };

export type CircuitState = "closed" | "open" | "half-open";

// Protects a worker from wasting attempts (and threads) on a provider that is clearly down.
// After `threshold` consecutive failures the circuit opens; after `cooldownMs` it half-opens
// to let one probe through; a success closes it again.
export class CircuitBreaker {
  private failures = 0;
  private state: CircuitState = "closed";
  private openedAt = 0;

  constructor(
    private threshold: number,
    private cooldownMs: number,
    private clock: Clock = systemClock,
  ) {}

  get current(): CircuitState {
    if (this.state === "open" && this.clock.now() - this.openedAt >= this.cooldownMs) {
      this.state = "half-open";
    }
    return this.state;
  }

  canAttempt(): boolean {
    return this.current !== "open";
  }

  recordSuccess(): void {
    this.failures = 0;
    this.state = "closed";
  }

  recordFailure(): void {
    this.failures++;
    if (this.failures >= this.threshold) {
      this.state = "open";
      this.openedAt = this.clock.now();
    }
  }
}
