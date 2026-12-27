import { EVENT_CONFIG, VALID_DATE_SET } from "@/config/event";
import type { DateSummary, ParticipantVote, VoteLevel } from "./types";

export type RankingMode = "score" | "total";

/**
 * Sanitizes incoming availability map, keeping only valid CW6-7 dates and valid vote levels.
 */
export function sanitizeAvailability(
  raw: Record<string, unknown> | undefined
): Record<string, VoteLevel> {
  const cleaned: Record<string, VoteLevel> = {};
  if (!raw || typeof raw !== "object") return cleaned;

  for (const [dateIso, level] of Object.entries(raw)) {
    if (!VALID_DATE_SET.has(dateIso)) continue;
    if (level === "good" || level === "maybe") {
      cleaned[dateIso] = level;
    }
  }
  return cleaned;
}

/**
 * Computes per-date counts and scores across all participant votes.
 */
export function computeDateSummaries(votes: ParticipantVote[]): DateSummary[] {
  return EVENT_CONFIG.dates.map((date) => {
    const goodNames: string[] = [];
    const maybeNames: string[] = [];

    for (const vote of votes) {
      const level = vote.availability[date.iso];
      if (level === "good") {
        goodNames.push(vote.name);
      } else if (level === "maybe") {
        maybeNames.push(vote.name);
      }
    }

    const goodCount = goodNames.length;
    const maybeCount = maybeNames.length;
    return {
      iso: date.iso,
      goodCount,
      maybeCount,
      totalAvailable: goodCount + maybeCount,
      score: goodCount * 2 + maybeCount,
      goodNames,
      maybeNames,
    };
  });
}

/**
 * Ranks dates by either weighted score (Passt gut = 2, Notfalls = 1) or total available people.
 */
export function rankDateSummaries(
  summaries: DateSummary[],
  mode: RankingMode
): DateSummary[] {
  return [...summaries].sort((a, b) => {
    if (mode === "total") {
      if (b.totalAvailable !== a.totalAvailable) {
        return b.totalAvailable - a.totalAvailable;
      }
      if (b.goodCount !== a.goodCount) {
        return b.goodCount - a.goodCount;
      }
    } else {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (b.goodCount !== a.goodCount) {
        return b.goodCount - a.goodCount;
      }
      if (b.totalAvailable !== a.totalAvailable) {
        return b.totalAvailable - a.totalAvailable;
      }
    }
    return a.iso.localeCompare(b.iso);
  });
}

export function getDateMeta(iso: string) {
  return EVENT_CONFIG.dates.find((d) => d.iso === iso);
}
