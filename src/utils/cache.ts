import { CacheEntry } from '../types';
import { config } from '../config';
import { logger } from './logger';

/**
 * Simple in-memory cache with TTL support.
 * For production scale, swap with Redis.
 */
export class MemoryCache {
  private store: Map<string, CacheEntry<unknown>> = new Map();
  private readonly defaultTtl: number;

  constructor(ttlSeconds?: number) {
    this.defaultTtl = (ttlSeconds || config.cacheTtl) * 1000;
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlMs?: number): void {
    this.store.set(key, {
      data,
      expiresAt: Date.now() + (ttlMs || this.defaultTtl),
    });
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
    logger.info('Cache cleared');
  }

  get size(): number {
    return this.store.size;
  }
}

export const cache = new MemoryCache();
