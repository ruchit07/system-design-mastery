import { test } from "node:test";
import assert from "node:assert/strict";

import { UrlShortener } from "./shortener.js";
import { InMemoryUrlStore } from "./store.js";
import { CounterIdGenerator } from "./id-generator.js";
import type { Clock } from "./cache.js";

// A clock the test controls, so TTL expiry is deterministic — no real waiting.
function fakeClock(start = 0): Clock & { advance(ms: number): void } {
  let t = start;
  return { now: () => t, advance: (ms: number) => { t += ms; } };
}

test("counter-based codes are unique by construction (no collisions over 10k writes)", () => {
  const shortener = new UrlShortener(new InMemoryUrlStore(), new CounterIdGenerator());
  const codes = new Set<string>();
  for (let i = 0; i < 10_000; i++) {
    codes.add(shortener.shorten(`https://example.com/${i}`).shortCode);
  }
  assert.equal(codes.size, 10_000);
});

test("resolve returns the original URL", async () => {
  const shortener = new UrlShortener(new InMemoryUrlStore(), new CounterIdGenerator());
  const { shortCode } = shortener.shorten("https://ruchitsuthar.com");
  assert.equal(await shortener.resolve(shortCode), "https://ruchitsuthar.com");
});

test("a hot key stampede collapses to a single database read (single-flight)", async () => {
  const shortener = new UrlShortener(new InMemoryUrlStore(), new CounterIdGenerator());
  const { shortCode } = shortener.shorten("https://ruchitsuthar.com");

  // 1,000 concurrent redirects for the same viral link, fired before any cache fill completes.
  const results = await Promise.all(
    Array.from({ length: 1000 }, () => shortener.resolve(shortCode)),
  );

  assert.ok(results.every((r) => r === "https://ruchitsuthar.com"));
  assert.equal(shortener.databaseReads, 1); // not 1,000 — the whole point of single-flight
});

test("expired URLs resolve to null once their TTL passes", async () => {
  const clock = fakeClock();
  const shortener = new UrlShortener(new InMemoryUrlStore(), new CounterIdGenerator(), clock);
  const { shortCode } = shortener.shorten("https://ruchitsuthar.com", { ttlMs: 1000 });

  assert.equal(await shortener.resolve(shortCode), "https://ruchitsuthar.com");
  clock.advance(1500);
  assert.equal(await shortener.resolve(shortCode), null);
});

test("custom aliases are honoured and collisions are rejected", () => {
  const shortener = new UrlShortener(new InMemoryUrlStore(), new CounterIdGenerator());
  assert.equal(shortener.shorten("https://a.com", { customAlias: "promo" }).shortCode, "promo");
  assert.throws(() => shortener.shorten("https://b.com", { customAlias: "promo" }), /already taken/);
});
