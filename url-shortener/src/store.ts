// The persistent state: a clean key-value mapping (article §2, "Data Model"). One entity,
// one table, one bounded context — the shortener owns this and nothing else.
export interface UrlRecord {
  shortCode: string;
  originalUrl: string;
  createdAt: number;
  expiresAt: number | null;
}

// The store interface is the seam an article calls out: swap this in-memory map for
// PostgreSQL or DynamoDB without touching the shortener's logic. The technology choice
// matters far less than the caching strategy layered on top (§4).
export interface UrlStore {
  put(record: UrlRecord): void;
  get(shortCode: string): UrlRecord | undefined;
  has(shortCode: string): boolean;
}

export class InMemoryUrlStore implements UrlStore {
  private rows = new Map<string, UrlRecord>();

  put(record: UrlRecord): void {
    this.rows.set(record.shortCode, record);
  }
  get(shortCode: string): UrlRecord | undefined {
    return this.rows.get(shortCode);
  }
  has(shortCode: string): boolean {
    return this.rows.has(shortCode);
  }
}
