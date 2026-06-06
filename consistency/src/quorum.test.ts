import { test } from "node:test";
import assert from "node:assert/strict";

import { QuorumStore } from "./quorum.js";

test("rejects a configuration where W + R does not exceed N", () => {
  assert.throws(() => new QuorumStore(3, 1, 1), /W \+ R must exceed N/);
});

test("W + R > N guarantees read-your-writes", () => {
  const store = new QuorumStore(3, 2, 2); // 2 + 2 > 3 → quorums must overlap
  store.write("balance", "100", 1);
  assert.equal(store.read("balance"), "100");
});

test("the newest version wins across the read quorum", () => {
  const store = new QuorumStore(3, 2, 2);
  store.write("balance", "100", 1);
  store.write("balance", "150", 2); // a later write, higher version
  assert.equal(store.read("balance"), "150");
});

test("a single down node still satisfies quorum when one is allowed to fail", () => {
  const store = new QuorumStore(3, 2, 2);
  store.write("k", "v", 1, [0]); // node 0 down: write still reaches 2 of {1,2}
  assert.equal(store.read("k", [2]), "v"); // node 2 down: read still reaches {1,0}
});

test("an unwritten key reads as null", () => {
  assert.equal(new QuorumStore(3, 2, 2).read("missing"), null);
});
