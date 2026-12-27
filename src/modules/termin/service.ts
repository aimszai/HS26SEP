import crypto from "crypto";
import { getStorage, moduleKey, type DatabaseHealth } from "@/lib/storage";
import type { ParticipantVote, UpsertVoteInput } from "./types";
import { sanitizeAvailability } from "./utils";

const VOTES_KEY = moduleKey("termin", "votes");

export async function listVotes(): Promise<{
  votes: ParticipantVote[];
  dbHealth: DatabaseHealth;
}> {
  const storage = getStorage();
  const dbHealth = await storage.ping();

  if (dbHealth.status === "error") {
    return { votes: [], dbHealth };
  }

  try {
    const entries = await storage.hgetall<ParticipantVote>(VOTES_KEY);

    const votes = Object.values(entries)
      .filter((v): v is ParticipantVote => Boolean(v && v.id && v.name))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return { votes, dbHealth };
  } catch (err) {
    console.error("[termin/service] hgetall error:", err);
    return {
      votes: [],
      dbHealth: {
        status: "error",
        mode: storage.mode,
        label: "Datenbank-Fehler",
        detail:
          err instanceof Error ? err.message : "Lesen aus Datenbank fehlgeschlagen",
      },
    };
  }
}

export async function upsertVote(input: UpsertVoteInput): Promise<ParticipantVote> {
  const storage = getStorage();
  const trimmedName = input.name.trim().slice(0, 50);

  if (trimmedName.length < 1) {
    throw new Error("Bitte gib deinen Namen ein.");
  }

  const trimmedComment = input.comment?.trim().slice(0, 180) || undefined;
  const availability = sanitizeAvailability(input.availability);

  const now = new Date().toISOString();
  const id =
    input.id && /^[a-zA-Z0-9_-]{4,64}$/.test(input.id)
      ? input.id
      : crypto.randomUUID();

  const existing = await storage.hget<ParticipantVote>(VOTES_KEY, id);

  const record: ParticipantVote = {
    id,
    name: trimmedName,
    availability,
    ...(trimmedComment ? { comment: trimmedComment } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await storage.hset(VOTES_KEY, id, record);
  return record;
}

export async function deleteVote(id: string): Promise<void> {
  if (!id || !/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
    throw new Error("Ungültige Eintrags-ID.");
  }
  const storage = getStorage();
  await storage.hdel(VOTES_KEY, id);
}
