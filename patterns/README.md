# Patterns & Anti-Patterns

Runnable demos for two ideas from 📖 [Article 4 — Patterns That Scale and Anti-Patterns That Hurt](https://ruchitsuthar.com/pathways/system-design-mastery/patterns-and-anti-patterns/). The other patterns in that article — event-driven, CQRS, saga, strangler fig — have full runnable references in the sibling [**system-architecture-catalog**](https://github.com/ruchit07/system-architecture-catalog); this folder covers the two that don't live there.

## 1. Chatty microservices → Backend-for-Frontend

```mermaid
flowchart TD
    subgraph Chatty [Anti-pattern: chatty · latency = sum]
        UI1[Page] --> A1[user] --> A2[prefs] --> A3[notifs] --> A4[activity] --> A5[perms]
    end
    subgraph BFF [Fix: BFF · latency = max]
        UI2[Page] --> B[BFF]
        B --> C1[user] & C2[prefs] & C3[notifs] & C4[activity] & C5[perms]
    end
```

Splitting services along data-entity boundaries makes a single page fan out to many dependent calls, and the latencies **add up**: 15 calls × 50ms = 750ms before a single failure. A BFF fans out in parallel and pays only the slowest hop. See [`src/chatty-vs-bff.ts`](./src/chatty-vs-bff.ts) — [`chatty-vs-bff.test.ts`](./src/chatty-vs-bff.test.ts) proves 750ms vs 50ms.

## 2. Bulkhead isolation

```mermaid
flowchart LR
    R[Requests] --> EX[[Export pool · max 2]]
    R --> LG[[Login pool · max 2]]
    EX --> DBh[(heavy queries)]
    LG --> Auth[(auth)]
```

One shared thread pool means a heavy data-export endpoint can consume every slot and take down login. Separate pools shrink the blast radius — saturating exports leaves login fully available. See [`src/bulkhead.ts`](./src/bulkhead.ts) — [`bulkhead.test.ts`](./src/bulkhead.test.ts) proves the pool never exceeds its limit and that one saturated pool doesn't starve another.

## Run it

```bash
npm install
npm test     # latency math (sum vs max) + bulkhead isolation
npm start    # prints the chatty-vs-BFF numbers and the bulkhead isolation result
```

---
Part of [**System Design Mastery**](../README.md) — the companion repo to the [pathway](https://ruchitsuthar.com/pathways/system-design-mastery/) on [ruchitsuthar.com](https://ruchitsuthar.com).
