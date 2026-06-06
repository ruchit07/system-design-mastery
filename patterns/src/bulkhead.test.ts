import { test } from "node:test";
import assert from "node:assert/strict";

import { Bulkhead } from "./bulkhead.js";

// A task we can hold open and release on demand, to control concurrency precisely.
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => { resolve = r; });
  return { promise, resolve };
}

test("a bulkhead never runs more than its limit concurrently", async () => {
  const pool = new Bulkhead(2);
  const gates = [deferred(), deferred(), deferred(), deferred()];

  const runs = gates.map((g) => pool.run(() => g.promise));
  await Promise.resolve(); // let the first two acquire slots

  assert.equal(pool.inFlight, 2); // the other two are queued, not running

  gates.forEach((g) => g.resolve());
  await Promise.all(runs);
  assert.equal(pool.inFlight, 0);
});

test("saturating one pool leaves an unrelated pool fully available", async () => {
  const exports = new Bulkhead(2);
  const login = new Bulkhead(2);

  const heavy = [deferred(), deferred()];
  const exportRuns = heavy.map((g) => exports.run(() => g.promise));
  await Promise.resolve();

  assert.equal(exports.hasCapacity, false); // export pool is full...
  assert.equal(login.hasCapacity, true); // ...but login is untouched — the whole point

  let loggedIn = false;
  await login.run(async () => { loggedIn = true; });
  assert.equal(loggedIn, true);

  heavy.forEach((g) => g.resolve());
  await Promise.all(exportRuns);
});
