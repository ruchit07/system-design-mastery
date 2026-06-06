// Anti-pattern: chatty microservices. Rendering one page fans out to many services, each
// call dependent on the last, so latencies *add up*. The article's math: 15 calls × 50ms =
// 750ms minimum, with zero failures and no parallelism.
//
// Fix: a Backend-for-Frontend (BFF) that fans out in parallel and waits for the slowest —
// latency becomes max(), not sum().
export interface Downstream {
  name: string;
  latencyMs: number;
}

// Sequential, dependent calls — the chatty page load. Total latency is the sum.
export function chattySequentialLatency(services: Downstream[]): number {
  return services.reduce((sum, s) => sum + s.latencyMs, 0);
}

// A BFF fans the same calls out in parallel and blocks on the slowest. Total latency is the max.
export function bffParallelLatency(services: Downstream[]): number {
  return services.reduce((max, s) => Math.max(max, s.latencyMs), 0);
}
