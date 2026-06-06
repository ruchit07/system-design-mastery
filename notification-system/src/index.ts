import { Router } from "./router.js";
import { ChannelWorker, type ChannelProvider } from "./channel-worker.js";
import { RateLimiter } from "./rate-limiter.js";
import type { UserPreferences } from "./preferences.js";
import type { Channel, Category, NotificationEvent } from "./types.js";

// A flash-sale burst: the same event redelivered, an opted-out user, and a rate-limited user —
// showing the router suppress before anything reaches a delivery worker. Run with: npm start.
const preferences = new Map<string, UserPreferences>([
  ["spammed", { channels: {}, categories: {} }],
  ["opted-out", { channels: {}, categories: { marketing: false } }],
]);

const candidateChannels = (category: Category): Channel[] =>
  category === "security" ? ["push", "email", "sms"] : ["push", "email"];

const router = new Router({
  preferences,
  candidateChannels,
  perUserLimiter: new RateLimiter(3, 60_000),
});

const events: NotificationEvent[] = [
  { id: "evt-1", userId: "spammed", category: "marketing", payload: {} },
  { id: "evt-1", userId: "spammed", category: "marketing", payload: {} }, // duplicate
  { id: "evt-2", userId: "opted-out", category: "marketing", payload: {} }, // opted out
  { id: "evt-3", userId: "spammed", category: "marketing", payload: {} },
  { id: "evt-4", userId: "spammed", category: "marketing", payload: {} },
  { id: "evt-5", userId: "spammed", category: "marketing", payload: {} }, // over the cap
];

const emailProvider: ChannelProvider = { async send() {} };
const worker = new ChannelWorker(emailProvider, { maxAttempts: 3, baseDelayMs: 50 });

for (const event of events) {
  const { jobs, suppressed } = router.route(event);
  if (suppressed) {
    console.log(`event ${event.id} (${event.userId}): suppressed — ${suppressed}`);
    continue;
  }
  for (const j of jobs.filter((j) => j.channel === "email")) {
    await worker.process(j);
  }
  console.log(`event ${event.id} (${event.userId}): routed to ${jobs.map((j) => j.channel).join(", ")}`);
}

console.log(`\ndelivered (email): ${worker.delivered.length} · dead-lettered: ${worker.deadLetters.length}`);
