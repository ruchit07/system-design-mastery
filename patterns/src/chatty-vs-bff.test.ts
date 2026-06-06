import { test } from "node:test";
import assert from "node:assert/strict";

import { chattySequentialLatency, bffParallelLatency, type Downstream } from "./chatty-vs-bff.js";

// A dashboard that needs five downstream services to render.
const services: Downstream[] = [
  { name: "user", latencyMs: 50 },
  { name: "preferences", latencyMs: 50 },
  { name: "notifications", latencyMs: 50 },
  { name: "activity", latencyMs: 50 },
  { name: "permissions", latencyMs: 50 },
];

test("chatty sequential latency is the sum of every hop", () => {
  assert.equal(chattySequentialLatency(services), 250);
});

test("a BFF fanning out in parallel pays only the slowest hop", () => {
  assert.equal(bffParallelLatency(services), 50);
});

test("the gap widens as services are split more granularly", () => {
  const fifteen: Downstream[] = Array.from({ length: 15 }, (_, i) => ({
    name: `svc-${i}`,
    latencyMs: 50,
  }));
  assert.equal(chattySequentialLatency(fifteen), 750); // the article's "15 × 50ms"
  assert.equal(bffParallelLatency(fifteen), 50);
});
