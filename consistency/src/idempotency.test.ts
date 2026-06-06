import { test } from "node:test";
import assert from "node:assert/strict";

import { IdempotentProcessor } from "./idempotency.js";

test("the same idempotency key runs the side effect exactly once", async () => {
  const processor = new IdempotentProcessor<string>();
  let charges = 0;
  const charge = async () => { charges++; return `receipt-${charges}`; };

  // The same payment request arrives three times (retries after a flaky network).
  const r1 = await processor.process("pay-123", charge);
  const r2 = await processor.process("pay-123", charge);
  const r3 = await processor.process("pay-123", charge);

  assert.equal(charges, 1); // charged once, not three times
  assert.equal(processor.executions, 1);
  assert.equal(r1, "receipt-1");
  assert.equal(r2, "receipt-1"); // replays return the original stored result
  assert.equal(r3, "receipt-1");
});

test("distinct keys are processed independently", async () => {
  const processor = new IdempotentProcessor<number>();
  await processor.process("a", async () => 1);
  await processor.process("b", async () => 2);
  assert.equal(processor.executions, 2);
});
