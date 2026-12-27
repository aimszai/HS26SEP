import { Redis } from "@upstash/redis";
import type { DatabaseHealth, StorageAdapter } from "./types";

function parseValue<T>(raw: unknown): T | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }
  return raw as T;
}

export class UpstashRedisAdapter implements StorageAdapter {
  readonly mode = "upstash-redis" as const;
  private readonly redis: Redis;

  constructor(url: string, token: string) {
    this.redis = new Redis({ url, token });
  }

  async ping(): Promise<DatabaseHealth> {
    try {
      const response = await this.redis.ping();
      if (response) {
        return {
          status: "connected",
          mode: this.mode,
          label: "Datenbank verbunden",
          detail: "Upstash Redis erreichbar",
        };
      }
      return {
        status: "error",
        mode: this.mode,
        label: "Datenbank-Fehler",
        detail: "Unerwartete Antwort von Upstash Redis",
      };
    } catch (err) {
      return {
        status: "error",
        mode: this.mode,
        label: "Datenbank nicht erreichbar",
        detail: err instanceof Error ? err.message : "Verbindung fehlgeschlagen",
      };
    }
  }

  async hgetall<T>(key: string): Promise<Record<string, T>> {
    const raw = await this.redis.hgetall<Record<string, unknown>>(key);
    if (!raw) return {};

    const result: Record<string, T> = {};
    for (const [field, value] of Object.entries(raw)) {
      const parsed = parseValue<T>(value);
      if (parsed !== null) {
        result[field] = parsed;
      }
    }
    return result;
  }

  async hget<T>(key: string, field: string): Promise<T | null> {
    const raw = await this.redis.hget<unknown>(key, field);
    return parseValue<T>(raw);
  }

  async hset<T>(key: string, field: string, value: T): Promise<void> {
    await this.redis.hset(key, { [field]: JSON.stringify(value) });
  }

  async hdel(key: string, field: string): Promise<void> {
    await this.redis.hdel(key, field);
  }
}
