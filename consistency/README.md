# Consistency & Distributed Trade-offs

Runnable demos for two load-bearing ideas from 📖 [Article 6 — Advanced Distributed Systems](https://ruchitsuthar.com/pathways/system-design-mastery/advanced-distributed-systems/). For the conceptual map — CAP, PACELC, consistency models — see the catalog's [CAP/PACELC guide](https://github.com/ruchit07/system-architecture-catalog/blob/main/docs/cap-theorem.md).

## 1. Exactly-once *processing* via idempotency

> Exactly-once **delivery** is a myth. Exactly-once **processing** via idempotency is engineering.

At-least-once delivery means a write can arrive twice — a retry after the server processed it but crashed before replying. An idempotency key makes every replay return the original, durably-stored result instead of re-running the side effect. See [`src/idempotency.ts`](./src/idempotency.ts) — [`idempotency.test.ts`](./src/idempotency.test.ts) proves three deliveries of a payment ⇒ **one** charge.

## 2. Quorum reads/writes — `W + R > N`

```mermaid
flowchart LR
    subgraph N [N = 3 replicas]
        R0[(replica 0)]
        R1[(replica 1)]
        R2[(replica 2)]
    end
    W[Write W=2] --> R0 & R1
    RD[Read R=2] --> R1 & R2
    R1 -. overlap guarantees read-your-writes .- R1
```

With `N` replicas, if every write lands on `W` and every read consults `R`, then **`W + R > N` forces the read and write quorums to overlap on at least one replica** — so a read always sees the latest acknowledged write. This is the knob behind Dynamo-style tunable consistency. See [`src/quorum.ts`](./src/quorum.ts) — [`quorum.test.ts`](./src/quorum.test.ts) proves read-your-writes holds (and that an invalid `W + R ≤ N` config is rejected).

## Run it

```bash
npm install
npm test     # idempotent processing + quorum overlap
npm start    # prints the one-charge result and a read-your-writes read
```

---
Part of [**System Design Mastery**](../README.md) — the companion repo to the [pathway](https://ruchitsuthar.com/pathways/system-design-mastery/) on [ruchitsuthar.com](https://ruchitsuthar.com).
