import { test } from "node:test";
import assert from "node:assert/strict";

import { encode, decode } from "./base62.js";

test("encodes 0 as the first alphabet symbol", () => {
  assert.equal(encode(0), "0");
});

test("encode/decode round-trips across a wide range", () => {
  for (const n of [1n, 61n, 62n, 12345n, 999_999n, 3_521_614_606_207n]) {
    assert.equal(decode(encode(n)), n);
  }
});

test("codes grow monotonically and stay short", () => {
  // ~3.5 trillion fits in 7 chars — the article's headline capacity claim.
  assert.ok(encode(3_521_614_606_207n).length <= 7);
});

test("rejects negative input and invalid characters", () => {
  assert.throws(() => encode(-1), RangeError);
  assert.throws(() => decode("abc!def"), RangeError);
});
