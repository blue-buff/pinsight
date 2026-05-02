type Entry<V> = { value: V; expires: number };

export class TTLCache<V> {
  private store = new Map<string, Entry<V>>();
  constructor(private ttlMs: number, private maxEntries = 5000) {}

  get(key: string): V | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expires) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: V): void {
    if (this.store.size >= this.maxEntries) {
      const firstKey = this.store.keys().next().value;
      if (firstKey !== undefined) this.store.delete(firstKey);
    }
    this.store.set(key, { value, expires: Date.now() + this.ttlMs });
  }
}
