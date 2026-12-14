export interface Poolable {
  active: boolean;
}

/**
 * Fixed-capacity object pool to eliminate per-frame allocations for bullets and particles.
 */
export class ObjectPool<T extends Poolable> {
  private readonly items: T[];
  private activeCount = 0;

  constructor(factory: () => T, capacity: number) {
    this.items = new Array<T>(capacity);
    for (let i = 0; i < capacity; i++) {
      const item = factory();
      item.active = false;
      this.items[i] = item;
    }
  }

  get capacity(): number {
    return this.items.length;
  }

  get count(): number {
    return this.activeCount;
  }

  acquire(): T | null {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!item.active) {
        item.active = true;
        this.activeCount++;
        return item;
      }
    }
    return null;
  }

  release(item: T): void {
    if (item.active) {
      item.active = false;
      this.activeCount = Math.max(0, this.activeCount - 1);
    }
  }

  clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
    this.activeCount = 0;
  }

  forEachActive(fn: (item: T, index: number) => void): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.active) {
        fn(item, i);
      }
    }
  }

  all(): readonly T[] {
    return this.items;
  }
}
