import { EVENT_CONFIG } from "@/config/event";
import { LocalFileStorageAdapter } from "./local";
import { UpstashRedisAdapter } from "./redis";
import type { StorageAdapter } from "./types";

export type {
  DatabaseConnectionState,
  DatabaseHealth,
  StorageAdapter,
  StorageMode,
} from "./types";

let cachedAdapter: StorageAdapter | null = null;

function resolveRedisCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

  if (url && token) {
    return { url, token };
  }
  return null;
}

/**
 * Returns the active StorageAdapter (Upstash Redis on Vercel, local file fallback in dev).
 */
export function getStorage(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;

  const creds = resolveRedisCredentials();
  if (creds) {
    cachedAdapter = new UpstashRedisAdapter(creds.url, creds.token);
  } else {
    cachedAdapter = new LocalFileStorageAdapter();
  }

  return cachedAdapter;
}

/**
 * Builds a consistent namespaced Redis key per module, e.g. "hs26sep:termin:votes".
 */
export function moduleKey(moduleId: string, resource: string): string {
  const prefix = process.env.REDIS_KEY_PREFIX || EVENT_CONFIG.id;
  return `${prefix}:${moduleId}:${resource}`;
}
