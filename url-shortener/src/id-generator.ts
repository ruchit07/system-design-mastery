export interface IdGenerator {
  next(): bigint;
}

// The simplest correct generator: one monotonic counter. Perfect for a single writer.
export class CounterIdGenerator implements IdGenerator {
  constructor(private current: bigint = 0n) {}
  next(): bigint {
    return ++this.current;
  }
}

// Range-allocated generator — the article's "pre-allocated ID ranges per node" answer to
// scaling writes across multiple nodes (§7). Each node claims a block of IDs from a
// coordinator and burns through it locally, so there is no per-ID coordination on the hot path
// and IDs stay globally unique because blocks never overlap.
export class RangeAllocatedIdGenerator implements IdGenerator {
  private cursor: bigint;
  private limit: bigint;

  constructor(private claimBlock: () => { start: bigint; size: bigint }) {
    const { start, size } = claimBlock();
    this.cursor = start;
    this.limit = start + size;
  }

  next(): bigint {
    if (this.cursor >= this.limit) {
      const { start, size } = this.claimBlock();
      this.cursor = start;
      this.limit = start + size;
    }
    return this.cursor++;
  }
}
