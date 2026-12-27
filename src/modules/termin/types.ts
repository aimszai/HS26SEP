import type { DatabaseHealth } from "@/lib/storage";

export type VoteLevel = "good" | "maybe";

export interface ParticipantVote {
  id: string;
  name: string;
  /** Map of ISO date (YYYY-MM-DD) -> "good" | "maybe". Omitted dates mean unavailable. */
  availability: Record<string, VoteLevel>;
  comment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertVoteInput {
  id?: string;
  name: string;
  availability: Record<string, VoteLevel>;
  comment?: string;
}

export interface DateSummary {
  iso: string;
  goodCount: number;
  maybeCount: number;
  totalAvailable: number;
  /** Weighted score: good = 2, maybe = 1 */
  score: number;
  goodNames: string[];
  maybeNames: string[];
}

export interface TerminPollResponse {
  votes: ParticipantVote[];
  dbHealth: DatabaseHealth;
}

export const VOTE_LABELS: Record<
  VoteLevel,
  { full: string; short: string; description: string }
> = {
  good: {
    full: "Passt mir gut",
    short: "Passt gut",
    description: "An diesem Tag habe ich gut Zeit",
  },
  maybe: {
    full: "Wenn es nicht anders geht",
    short: "Notfalls",
    description: "Würde ich irgendwie einrichten können",
  },
};
