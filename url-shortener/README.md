# URL Shortener

The pathway's first practical build (📖 [Article 3 — Your First Practical System Design: URL Shortener](https://ruchitsuthar.com/pathways/system-design-mastery/first-practical-application/)). A tiny product surface — take a long URL, return a short code, redirect — that hides rich, interconnected design decisions: ID generation, the read/write split, caching, and failure modes.

```mermaid
flowchart LR
    C[Client] -->|"GET /{code}"| S[Shortener service]
    S -->|hit| K[(Cache)]
    S -.->|miss · single-flight| DB[(URL store)]
    S -->|301| C
    W[Writer] -->|"POST /shorten"| S
    S -->|base62(counter)| DB
```

## Context & forces

A URL shortener is read-heavy — a ~**100:1 read-to-write ratio**. That single number drives the whole design: the write path stays simple and synchronous; the read path gets a cache and a stampede defense. The state (URL mappings) is trivial and well-defined, so the database *technology* matters far less than the architecture around it.

## What this reference shows

| Decision | Where it lives | Why it's done this way |
|---|---|---|
| Unique codes with no collision check | [`src/base62.ts`](./src/base62.ts) + [`src/id-generator.ts`](./src/id-generator.ts) | A monotonic counter encoded in base62 is unique *by construction* — no hash, no collision retry on the write path. |
| Scaling writes across nodes | [`RangeAllocatedIdGenerator`](./src/id-generator.ts) | Pre-allocated ID ranges per node — globally unique IDs with zero per-ID coordination. |
| Swappable storage | [`src/store.ts`](./src/store.ts) | `UrlStore` is the seam: in-memory here, Postgres/DynamoDB in production, same service logic. |
| Fast reads + stampede protection | [`src/cache.ts`](./src/cache.ts) | Cache-aside with **single-flight**: a hot key's cache miss triggers exactly one DB read, not thousands. |
| Sync write / cached read split | [`src/shortener.ts`](./src/shortener.ts) | The 100:1 ratio made operational — the read path is the one that's optimised. |

## Failure modes covered

- **Cache down** → reads fall through to the store (graceful degradation; the cache is an optimisation, not a dependency).
- **Hot key / cache stampede** → single-flight collapses a concurrent burst into one load. Proven in [`src/shortener.test.ts`](./src/shortener.test.ts): 1,000 simultaneous redirects ⇒ `databaseReads === 1`.
- **Expired URLs** → TTL is enforced on both the store row and the cache entry.

## Run it

```bash
npm install
npm test     # base62 round-trips, collision-free codes, single-flight, TTL expiry
npm start    # fires 1,000 concurrent redirects and prints the DB-read count
```

---
Part of [**System Design Mastery**](../README.md) — the companion repo to the [pathway](https://ruchitsuthar.com/pathways/system-design-mastery/) on [ruchitsuthar.com](https://ruchitsuthar.com).
