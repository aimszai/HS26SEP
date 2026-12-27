import { promises as fs } from "fs";
import path from "path";
import type { DatabaseHealth, StorageAdapter } from "./types";

type StoreShape = Record<string, Record<string, unknown>>;

const DATA_DIR = path.join(process.cwd(), ".local-data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

/**
 * Local JSON file fallback used automatically during development
 * when UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not configured.
 */
export class LocalFileStorageAdapter implements StorageAdapter {
  readonly mode = "local-file" as const;

  async ping(): Promise<DatabaseHealth> {
    return {
      status: "local",
      mode: this.mode,
      label: "Lokaler Speicher (kein Redis)",
      detail: "Upstash Env-Vars nicht gesetzt – lokale Datei wird verwendet",
    };
  }

  private async readStore(): Promise<StoreShape> {
    try {
      const content = await fs.readFile(DATA_FILE, "utf-8");
      return JSON.parse(content) as StoreShape;
    } catch {
      return {};
    }
  }

  private async writeStore(data: StoreShape): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  }

  async hgetall<T>(key: string): Promise<Record<string, T>> {
    const store = await this.readStore();
    return (store[key] as Record<string, T>) ?? {};
  }

  async hget<T>(key: string, field: string): Promise<T | null> {
    const store = await this.readStore();
    const bucket = store[key];
    if (!bucket || !(field in bucket)) return null;
    return bucket[field] as T;
  }

  async hset<T>(key: string, field: string, value: T): Promise<void> {
    const store = await this.readStore();
    if (!store[key]) store[key] = {};
    store[key][field] = value;
    await this.writeStore(store);
  }

  async hdel(key: string, field: string): Promise<void> {
    const store = await this.readStore();
    if (store[key] && field in store[key]) {
      delete store[key][field];
      await this.writeStore(store);
    }
  }
}
