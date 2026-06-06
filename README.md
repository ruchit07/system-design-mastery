# System Design Mastery

> The companion code for the [**System Design Mastery**](https://ruchitsuthar.com/pathways/system-design-mastery/) learning pathway — the two systems the pathway designs, built for real, plus runnable demos of the patterns and distributed-systems trade-offs it teaches. Read the architecture, then read the code that proves it.

Maintained by [Ruchit Suthar](https://ruchitsuthar.com) — Software Architect & Technical Leader. 15+ years scaling systems from startup to enterprise.

📖 Companion pathway: [System Design Mastery — from first principles to production-grade architecture](https://ruchitsuthar.com/pathways/system-design-mastery/)

> ⭐ **If this helped a design click, star the repo** — it helps other engineers find it.

---

## Why this exists

The pathway is a way of *thinking*, not a set of answers to memorise. But thinking is easiest to trust when you can run it. Every example here is small enough to hold in your head, has tests that assert the property the article claims, and runs with one command. No frameworks, no infrastructure — just the seams, made legible.

The guiding principle, the same as the pathway: **mental models turn a blank whiteboard into principled decisions — and complexity is a loan you pay interest on every day.**

## The builds

| Example | Pathway article | What it proves | Tests |
|---|---|:--:|:--:|
| [**url-shortener**](./url-shortener) | [§3 First Practical Application](https://ruchitsuthar.com/pathways/system-design-mastery/first-practical-application/) | Collision-free base62 IDs; cache-aside reads where a 1,000-request stampede collapses to **one** DB read | ✅ |
| [**notification-system**](./notification-system) | [§5 Real-World Case Study](https://ruchitsuthar.com/pathways/system-design-mastery/real-world-case-study/) | Layered preferences, per-user rate limits, event/job dedup, channel-aware retry + circuit breaker + DLQ | ✅ |
| [**patterns**](./patterns) | [§4 Patterns & Anti-Patterns](https://ruchitsuthar.com/pathways/system-design-mastery/patterns-and-anti-patterns/) | Chatty microservices (latency = sum) vs a BFF (latency = max); bulkhead isolation | ✅ |
| [**consistency**](./consistency) | [§6 Advanced Distributed Systems](https://ruchitsuthar.com/pathways/system-design-mastery/advanced-distributed-systems/) | Exactly-once *processing* via idempotency keys; quorum reads/writes (`W + R > N`) | ✅ |

The patterns this repo doesn't duplicate — event-driven, CQRS + event sourcing, saga, strangler fig — have full runnable references in the sibling [**system-architecture-catalog**](https://github.com/ruchit07/system-architecture-catalog), which articles §4 and §6 also link to.

## Run any example

Each folder is independent — no monorepo tooling, no shared install.

```bash
cd url-shortener   # or notification-system / patterns / consistency
npm install
npm test           # asserts the property the article claims
npm start          # a tiny end-to-end demo
```

Requires Node 20+ (uses the built-in `node:test` runner via `tsx`). CI runs all four on every push.

## Map: pathway article → code

- **§1–2 (Why it matters · Mental models)** — conceptual; every model below shows up in the builds: *state vs behaviour*, *sync vs async*, *read/write split*, *bounded context*, *failure first*.
- **§3 URL shortener** → [`url-shortener/`](./url-shortener)
- **§4 Patterns & anti-patterns** → [`patterns/`](./patterns) + [system-architecture-catalog](https://github.com/ruchit07/system-architecture-catalog)
- **§5 Notification system** → [`notification-system/`](./notification-system)
- **§6 Consistency & trade-offs** → [`consistency/`](./consistency) + [catalog CAP guide](https://github.com/ruchit07/system-architecture-catalog/blob/main/docs/cap-theorem.md)
- **§7 For leaders · §8 Mastery checklist** — apply the checklist against any folder here; each item maps to a decision you can point at in the code.

## License

[MIT](./LICENSE) © 2026 Ruchit Suthar
