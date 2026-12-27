export type StorageMode = "upstash-redis" | "local-file";

/**
 * Generic key/hash storage interface shared across all party modules.
 * Using Redis hashes (hgetall / hset / hdel) prevents concurrent write conflicts
 * when multiple classmates update their entries at the same time.
 */
export interface StorageAdapter {
  readonly mode: StorageMode;
  hgetall<T>(key: string): Promise<Record<string, T>>;
  hget<T>(key: string, field: string): Promise<T | null>;
  hset<T>(key: string, field: string, value: T): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
}
