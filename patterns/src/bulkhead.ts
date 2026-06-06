// Pattern: bulkhead isolation. Named after a ship's compartments — a breach in one shouldn't
// flood the vessel. Isolate resources (here: concurrency slots) so one saturated workload can't
// starve unrelated ones. The article's example: a heavy data-export endpoint eating every HTTP
// thread and taking down login. Separate pools keep login alive.
export class Bulkhead {
  private active = 0;
  private waiters: Array<() => void> = [];

  constructor(private readonly maxConcurrent: number) {}

  get inFlight(): number {
    return this.active;
  }

  // true if a slot is free right now (no one would have to queue).
  get hasCapacity(): boolean {
    return this.active < this.maxConcurrent;
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      await new Promise<void>((resolve) => this.waiters.push(resolve));
    }
    this.active++;
    try {
      return await task();
    } finally {
      this.active--;
      this.waiters.shift()?.();
    }
  }
}
