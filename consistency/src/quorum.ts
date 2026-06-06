// Quorum reads/writes: the knob behind "tunable consistency" in Dynamo-style stores.
//
// With N replicas, if every write lands on W of them and every read consults R of them, then
// **W + R > N guarantees the read quorum and the write quorum overlap on at least one replica** —
// so a read always sees the latest acknowledged write (read-your-writes). This demo makes that
// pigeonhole visible by writing to the *first* W replicas and reading from the *last* R.
interface Versioned {
  value: string;
  version: number;
}

export class QuorumStore {
  private replicas: Array<Map<string, Versioned>>;

  constructor(
    public readonly n: number,
    public readonly w: number,
    public readonly r: number,
  ) {
    if (w + r <= n) {
      throw new Error(`W + R must exceed N for read-your-writes (got W=${w}, R=${r}, N=${n})`);
    }
    this.replicas = Array.from({ length: n }, () => new Map<string, Versioned>());
  }

  // Write to the first W replicas (indices 0..W-1). Throws if it can't reach W.
  write(key: string, value: string, version: number, downNodes: number[] = []): void {
    let acks = 0;
    for (let i = 0; i < this.n && acks < this.w; i++) {
      if (downNodes.includes(i)) continue;
      this.replicas[i]!.set(key, { value, version });
      acks++;
    }
    if (acks < this.w) throw new Error("write failed: write quorum (W) not reachable");
  }

  // Read from the last R replicas (indices N-R..N-1) and take the newest version seen.
  read(key: string, downNodes: number[] = []): string | null {
    const seen: Versioned[] = [];
    for (let i = this.n - 1; i >= 0 && seen.length < this.r; i--) {
      if (downNodes.includes(i)) continue;
      const v = this.replicas[i]!.get(key);
      if (v) seen.push(v);
    }
    if (seen.length === 0) return null;
    return seen.reduce((newest, v) => (v.version > newest.version ? v : newest)).value;
  }
}
