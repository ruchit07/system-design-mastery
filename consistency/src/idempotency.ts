// "Exactly-once delivery is a myth; exactly-once *processing* is engineering." (article §Idempotency)
//
// At-least-once delivery means an operation can arrive multiple times (a retry after the server
// processed the request but crashed before replying). An idempotency key makes the SECOND through
// Nth executions no-ops that return the original, durably-stored result.
export class IdempotentProcessor<T> {
  private results = new Map<string, T>();
  // How many times the underlying side effect actually ran — should be once per key.
  public executions = 0;

  async process(key: string, op: () => Promise<T>): Promise<T> {
    const cached = this.results.get(key);
    if (cached !== undefined) return cached; // replay: return the stored result, don't re-run

    this.executions++;
    const result = await op();
    this.results.set(key, result); // store durably (here: a Map; in production: a DB row)
    return result;
  }
}
