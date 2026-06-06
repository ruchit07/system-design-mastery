# Notification System

The pathway's production-grade case study (📖 [Article 5 — Designing a Notification System](https://ruchitsuthar.com/pathways/system-design-mastery/real-world-case-study/)). Four channels, user preferences as a hard constraint, millions of events per hour through queues that must be idempotent, rate-limited, and observable.

```mermaid
flowchart LR
    P[Producing services] -->|"facts: order_shipped, suspicious_login"| Q1{{notification.requests}}
    Q1 --> R[Router]
    R -->|prefs · dedup · rate-limit| R
    R -->|delivery jobs| Q2{{delivery.email / push / sms / in-app}}
    Q2 --> W[Channel workers]
    W -->|retry · backoff+jitter · circuit breaker| EXT[(Providers)]
    W -.->|exhausted| DLQ[(Dead-letter queue)]
```

## Context & forces

A producing service publishes a **fact** ("order_shipped") and forgets it. Ingestion and delivery are fully decoupled through queues, so an email-provider outage never slows down checkout. The architecture is asynchronous by design; preferences are evaluated on *every* event, not bolted on later.

## The two stages this reference models

**Routing** ([`src/router.ts`](./src/router.ts)) — applies every cheap suppression check *before* enqueueing, in order:

| Check | File | Behaviour |
|---|---|---|
| Event-level idempotency | [`src/dedup.ts`](./src/dedup.ts) | A redelivered event (same id) sends nothing extra. |
| Layered preferences | [`src/preferences.ts`](./src/preferences.ts) | Regulatory → category → channel → global default. Security alerts always send; marketing respects opt-out. |
| Per-user rate limit | [`src/rate-limiter.ts`](./src/rate-limiter.ts) | Caps a broken upstream's blast radius. Security bypasses it. |

**Delivery** ([`src/channel-worker.ts`](./src/channel-worker.ts)) — channel-aware reliability:

| Concern | File | Behaviour |
|---|---|---|
| Idempotent delivery | [`src/dedup.ts`](./src/dedup.ts) | A redelivered *job* is dropped — at-least-once brokers duplicate. |
| Retry | [`src/channel-worker.ts`](./src/channel-worker.ts) | Exponential backoff **with jitter** — no thundering herd when a provider recovers. |
| Circuit breaker | [`src/circuit-breaker.ts`](./src/circuit-breaker.ts) | Stop hammering a provider that's clearly down; probe after a cooldown. |
| Dead-letter queue | [`src/channel-worker.ts`](./src/channel-worker.ts) | Exhausted retries go somewhere visible — never silent loss. |

## What the tests prove

- A duplicate event/job is suppressed exactly once ([`router.test.ts`](./src/router.test.ts), [`channel-worker.test.ts`](./src/channel-worker.test.ts)).
- Security alerts override opt-outs *and* rate limits.
- A transient failure is retried then delivered; an unrecoverable one lands in the DLQ.
- The circuit opens after the failure threshold and short-circuits subsequent jobs.

## Run it

```bash
npm install
npm test     # routing suppression + channel-worker retry/DLQ/circuit-breaker
npm start    # a flash-sale burst: watch the router suppress duplicates, opt-outs, over-cap events
```

---
Part of [**System Design Mastery**](../README.md) — the companion repo to the [pathway](https://ruchitsuthar.com/pathways/system-design-mastery/) on [ruchitsuthar.com](https://ruchitsuthar.com).
