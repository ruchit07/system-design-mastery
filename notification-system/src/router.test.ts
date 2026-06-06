import { test } from "node:test";
import assert from "node:assert/strict";

import { Router } from "./router.js";
import { RateLimiter } from "./rate-limiter.js";
import type { UserPreferences } from "./preferences.js";
import type { Channel, Category, NotificationEvent } from "./types.js";

const candidateChannels = (category: Category): Channel[] =>
  category === "security" ? ["push", "email", "sms"] : ["push", "email"];

function evt(over: Partial<NotificationEvent> = {}): NotificationEvent {
  return { id: "e1", userId: "u1", category: "order-updates", payload: {}, ...over };
}

test("a redelivered event (same id) is suppressed as a duplicate", () => {
  const router = new Router({ preferences: new Map(), candidateChannels });
  assert.equal(router.route(evt()).suppressed, null);
  assert.equal(router.route(evt()).suppressed, "duplicate");
});

test("a category opt-out suppresses everything for that category", () => {
  const prefs = new Map<string, UserPreferences>([
    ["u1", { channels: {}, categories: { marketing: false } }],
  ]);
  const router = new Router({ preferences: prefs, candidateChannels });
  assert.equal(router.route(evt({ id: "m1", category: "marketing" })).suppressed, "preferences");
});

test("channel overrides filter the candidate set", () => {
  const prefs = new Map<string, UserPreferences>([
    ["u1", { channels: { push: false }, categories: {} }],
  ]);
  const router = new Router({ preferences: prefs, candidateChannels });
  const { jobs } = router.route(evt());
  assert.deepEqual(jobs.map((j) => j.channel), ["email"]);
});

test("security alerts bypass opt-outs AND rate limits", () => {
  const prefs = new Map<string, UserPreferences>([
    ["u1", { channels: { push: false, email: false, sms: false }, categories: { security: false } }],
  ]);
  const router = new Router({
    preferences: prefs,
    candidateChannels,
    perUserLimiter: new RateLimiter(0, 1000), // limiter that would block everything
  });
  const { jobs, suppressed } = router.route(evt({ id: "s1", category: "security" }));
  assert.equal(suppressed, null);
  assert.deepEqual(jobs.map((j) => j.channel), ["push", "email", "sms"]);
});

test("per-user rate limit caps non-security notifications", () => {
  const router = new Router({
    preferences: new Map(),
    candidateChannels,
    perUserLimiter: new RateLimiter(2, 60_000),
  });
  assert.equal(router.route(evt({ id: "a" })).suppressed, null);
  assert.equal(router.route(evt({ id: "b" })).suppressed, null);
  assert.equal(router.route(evt({ id: "c" })).suppressed, "rate-limited");
});
