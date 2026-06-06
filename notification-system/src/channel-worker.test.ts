import { test } from "node:test";
import assert from "node:assert/strict";

import { ChannelWorker, type ChannelProvider } from "./channel-worker.js";
import { CircuitBreaker } from "./circuit-breaker.js";
import type { DeliveryJob } from "./types.js";

const job: DeliveryJob = { eventId: "e1", userId: "u1", channel: "email", category: "order-updates" };

// Deterministic deps: no real sleeping, no real randomness.
const fastDeps = { sleep: async () => {}, random: () => 0 };

// A provider that fails its first `failures` attempts, then succeeds.
function flaky(failures: number): ChannelProvider {
  let calls = 0;
  return {
    async send() {
      calls++;
      if (calls <= failures) throw new Error(`provider down (attempt ${calls})`);
    },
  };
}

test("a transient failure is retried, then delivered", async () => {
  const worker = new ChannelWorker(flaky(1), { maxAttempts: 3, baseDelayMs: 10 }, fastDeps);
  await worker.process(job);
  assert.equal(worker.delivered.length, 1);
  assert.equal(worker.deadLetters.length, 0);
});

test("exhausting all attempts sends the job to the dead-letter queue", async () => {
  const worker = new ChannelWorker(flaky(99), { maxAttempts: 3, baseDelayMs: 10 }, fastDeps);
  await worker.process(job);
  assert.equal(worker.delivered.length, 0);
  assert.equal(worker.deadLetters.length, 1);
  assert.match(worker.deadLetters[0]!.error, /provider down/);
});

test("a redelivered job is dropped (idempotent delivery)", async () => {
  const worker = new ChannelWorker(flaky(0), { maxAttempts: 3, baseDelayMs: 10 }, fastDeps);
  await worker.process(job);
  await worker.process(job); // exact same eventId+channel
  assert.equal(worker.delivered.length, 1); // delivered once, not twice
});

test("the circuit opens after the failure threshold and short-circuits to the DLQ", async () => {
  const breaker = new CircuitBreaker(2, 10_000, { now: () => 0 }); // never cools down in-test
  const worker = new ChannelWorker(flaky(99), { maxAttempts: 1, baseDelayMs: 10 }, { ...fastDeps, breaker });

  // Each job makes one (failing) attempt; after 2 failures the breaker latches open.
  await worker.process({ ...job, eventId: "a" });
  await worker.process({ ...job, eventId: "b" });
  assert.equal(breaker.current, "open");

  await worker.process({ ...job, eventId: "c" });
  assert.equal(worker.deadLetters.at(-1)!.error, "circuit-open"); // failed fast, no provider call
});
