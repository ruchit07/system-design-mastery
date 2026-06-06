import { CircuitBreaker } from "./circuit-breaker.js";
import { DedupCache } from "./dedup.js";
import type { DeliveryJob } from "./types.js";

// A provider is the channel-specific edge (APNs/FCM, an ESP, an SMS gateway). It throws on
// a delivery failure; the worker owns the retry / circuit-breaker / DLQ policy around it.
export interface ChannelProvider {
  send(job: DeliveryJob): Promise<void>;
}

export interface WorkerOptions {
  maxAttempts: number; // channel-aware: 2 for push, many for transactional email
  baseDelayMs: number;
}

export interface WorkerDeps {
  breaker?: CircuitBreaker;
  dedup?: DedupCache;
  // Injectable so tests are deterministic — no real sleeping, no real randomness.
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

export class ChannelWorker {
  public delivered: DeliveryJob[] = [];
  public deadLetters: { job: DeliveryJob; error: string }[] = [];

  private breaker: CircuitBreaker;
  private dedup: DedupCache;
  private sleep: (ms: number) => Promise<void>;
  private random: () => number;

  constructor(
    private provider: ChannelProvider,
    private opts: WorkerOptions,
    deps: WorkerDeps = {},
  ) {
    this.breaker = deps.breaker ?? new CircuitBreaker(5, 1000);
    this.dedup = deps.dedup ?? new DedupCache(24 * 60 * 60 * 1000);
    this.sleep = deps.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.random = deps.random ?? Math.random;
  }

  // Exponential backoff with jitter — without jitter, every queued retry fires the instant a
  // provider recovers and knocks it over again (the thundering-herd retry storm).
  private backoff(attempt: number): number {
    const exp = this.opts.baseDelayMs * 2 ** (attempt - 1);
    return exp + Math.floor(this.random() * this.opts.baseDelayMs);
  }

  async process(job: DeliveryJob): Promise<void> {
    const key = `${job.channel}:${job.eventId}`;
    if (!this.dedup.firstSeen(key)) return; // idempotent: silently drop a redelivered job

    for (let attempt = 1; attempt <= this.opts.maxAttempts; attempt++) {
      if (!this.breaker.canAttempt()) {
        this.deadLetters.push({ job, error: "circuit-open" });
        return;
      }
      try {
        await this.provider.send(job);
        this.breaker.recordSuccess();
        this.delivered.push(job);
        return;
      } catch (err) {
        this.breaker.recordFailure();
        if (attempt === this.opts.maxAttempts) {
          // Exhausted retries → DLQ, never silent loss. 50k in a DLQ is an alert, not data loss.
          this.deadLetters.push({ job, error: (err as Error).message });
          return;
        }
        await this.sleep(this.backoff(attempt));
      }
    }
  }
}
