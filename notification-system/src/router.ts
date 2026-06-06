import { resolveChannels, type UserPreferences } from "./preferences.js";
import { RateLimiter } from "./rate-limiter.js";
import { DedupCache } from "./dedup.js";
import type { NotificationEvent, DeliveryJob, Channel, Category } from "./types.js";

export interface RouterDeps {
  preferences: Map<string, UserPreferences>;
  candidateChannels: (category: Category) => Channel[];
  perUserLimiter?: RateLimiter;
  eventDedup?: DedupCache;
}

export type SuppressionReason = "duplicate" | "preferences" | "rate-limited";

export interface RouteResult {
  jobs: DeliveryJob[];
  suppressed: SuppressionReason | null;
}

// The brain of the system. Apply every cheap suppression check *before* enqueueing delivery
// jobs — dropping early is far cheaper than running a job through the whole pipeline to discard
// it at the edge. Order matters: dedup → preferences → rate limit.
export class Router {
  private limiter: RateLimiter;
  private dedup: DedupCache;

  constructor(private deps: RouterDeps) {
    this.limiter = deps.perUserLimiter ?? new RateLimiter(5, 60 * 60 * 1000);
    this.dedup = deps.eventDedup ?? new DedupCache(24 * 60 * 60 * 1000);
  }

  route(event: NotificationEvent): RouteResult {
    // 1. Event-level idempotency — an upstream retry of the same event sends nothing extra.
    if (!this.dedup.firstSeen(event.id)) {
      return { jobs: [], suppressed: "duplicate" };
    }

    // 2. Preferences (security bypasses opt-outs inside resolveChannels).
    const prefs = this.deps.preferences.get(event.userId) ?? { channels: {}, categories: {} };
    const channels = resolveChannels(
      event.category,
      prefs,
      this.deps.candidateChannels(event.category),
    );
    if (channels.length === 0) {
      return { jobs: [], suppressed: "preferences" };
    }

    // 3. Per-user rate limit — security alerts are never rate-limited.
    if (event.category !== "security" && !this.limiter.allow(event.userId)) {
      return { jobs: [], suppressed: "rate-limited" };
    }

    const jobs: DeliveryJob[] = channels.map((channel) => ({
      eventId: event.id,
      userId: event.userId,
      channel,
      category: event.category,
    }));
    return { jobs, suppressed: null };
  }
}
