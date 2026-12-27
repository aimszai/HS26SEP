"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import {
  VOTE_LABELS,
  type ParticipantVote,
  type UpsertVoteInput,
  type VoteLevel,
} from "../types";

interface VoteFormProps {
  existingVotes: ParticipantVote[];
  editingVote: ParticipantVote | null;
  onCancelEdit: () => void;
  onLoadExisting: (vote: ParticipantVote) => void;
  onSubmit: (input: UpsertVoteInput) => Promise<void>;
}

export function VoteForm({
  existingVotes,
  editingVote,
  onCancelEdit,
  onLoadExisting,
  onSubmit,
}: VoteFormProps) {
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [availability, setAvailability] = useState<Record<string, VoteLevel>>(
    {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (editingVote) {
      setName(editingVote.name);
      setComment(editingVote.comment ?? "");
      setAvailability({ ...editingVote.availability });
      setError(null);
      setSuccessMsg(null);
    } else {
      setName("");
      setComment("");
      setAvailability({});
      setError(null);
    }
  }, [editingVote]);

  const matchingExisting = useMemo(() => {
    if (editingVote) return null;
    const normalized = name.trim().toLowerCase();
    if (normalized.length < 2) return null;
    return (
      existingVotes.find((v) => v.name.trim().toLowerCase() === normalized) ??
      null
    );
  }, [editingVote, existingVotes, name]);

  const counts = useMemo(() => {
    let good = 0;
    let maybe = 0;
    for (const val of Object.values(availability)) {
      if (val === "good") good++;
      if (val === "maybe") maybe++;
    }
    return { good, maybe };
  }, [availability]);

  const toggleDate = (iso: string, level: VoteLevel) => {
    setAvailability((prev) => {
      const next = { ...prev };
      if (next[iso] === level) {
        delete next[iso];
      } else {
        next[iso] = level;
      }
      return next;
    });
  };

  const applyQuickSelect = (predicate: (iso: string) => boolean) => {
    setAvailability((prev) => {
      const next = { ...prev };
      for (const date of EVENT_CONFIG.dates) {
        if (predicate(date.iso)) {
          next[date.iso] = "good";
        }
      }
      return next;
    });
  };

  const clearSelection = () => {
    setAvailability({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setError("Bitte gib deinen Namen ein.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        id: editingVote?.id,
        name: name.trim(),
        availability,
        comment: comment.trim() || undefined,
      });
      setSuccessMsg(
        editingVote
          ? "Dein Eintrag wurde aktualisiert!"
          : "Danke! Deine Termine wurden gespeichert."
      );
      if (!editingVote) {
        setName("");
        setComment("");
        setAvailability({});
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Speichern fehlgeschlagen."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const weeks = EVENT_CONFIG.weeks.map((weekNum) => ({
    weekNum,
    dates: EVENT_CONFIG.dates.filter((d) => d.week === weekNum),
  }));

  return (
    <section
      id="vote-form"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            {editingVote
              ? `Eintrag von «${editingVote.name}» bearbeiten`
              : "Deine Verfügbarkeit eintragen"}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {EVENT_CONFIG.pollDescription}
          </p>
        </div>

        {editingVote && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" />
            Neuer Eintrag
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        {/* Name + Optional Comment */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="participant-name"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Dein Name *
            </label>
            <input
              id="participant-name"
              type="text"
              required
              maxLength={50}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (successMsg) setSuccessMsg(null);
              }}
              placeholder="z. B. Lea, Jonas, Michi..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="participant-comment"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Hinweis / Kommentar{" "}
              <span className="font-normal normal-case text-slate-400">
                (optional)
              </span>
            </label>
            <input
              id="participant-comment"
              type="text"
              maxLength={180}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="z. B. Erst ab 19 Uhr, evtl. noch letzte Prüfung..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-100"
            />
          </div>
        </div>

        {matchingExisting && (
          <div className="flex flex-col gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                Für <strong>{matchingExisting.name}</strong> existiert bereits
                ein Eintrag. Möchtest du diesen stattdessen bearbeiten?
              </span>
            </div>
            <button
              type="button"
              onClick={() => onLoadExisting(matchingExisting)}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Bestehenden Eintrag laden
            </button>
          </div>
        )}

        {/* Legend & Quick-Select Helpers */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500 text-white">
                <Check className="h-3.5 w-3.5" />
              </span>
              {VOTE_LABELS.good.full}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-400 text-amber-950">
                <Clock className="h-3.5 w-3.5" />
              </span>
              {VOTE_LABELS.maybe.full}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="flex h-5 w-5 items-center justify-center rounded-md border border-slate-200 bg-white text-[10px] text-slate-400">
                —
              </span>
              Geht nicht
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
              <Sparkles className="h-3 w-3" />
              Schnellauswahl:
            </span>
            <button
              type="button"
              onClick={() =>
                applyQuickSelect((iso) => {
                  const d = EVENT_CONFIG.dates.find((x) => x.iso === iso);
                  return Boolean(d?.isPartyEvening);
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              Fr & Sa gut
            </button>
            <button
              type="button"
              onClick={() =>
                applyQuickSelect((iso) => {
                  const d = EVENT_CONFIG.dates.find((x) => x.iso === iso);
                  return d?.week === 6;
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              KW 6 gut
            </button>
            <button
              type="button"
              onClick={() =>
                applyQuickSelect((iso) => {
                  const d = EVENT_CONFIG.dates.find((x) => x.iso === iso);
                  return d?.week === 7;
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              KW 7 gut
            </button>
            {(counts.good > 0 || counts.maybe > 0) && (
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
              >
                <RotateCcw className="h-3 w-3" />
                Leeren
              </button>
            )}
          </div>
        </div>

        {/* Week Grids: KW 6 & KW 7 */}
        <div className="space-y-5">
          {weeks.map(({ weekNum, dates }) => {
            const first = dates[0];
            const last = dates[dates.length - 1];
            return (
              <div key={weekNum}>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                      KW {weekNum}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {first.dayMonthLabel} – {last.dayMonthLabel} 2027
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
                  {dates.map((date) => {
                    const selected = availability[date.iso];
                    const cardRing =
                      selected === "good"
                        ? "border-emerald-300 bg-emerald-50/60 shadow-xs"
                        : selected === "maybe"
                        ? "border-amber-300 bg-amber-50/60 shadow-xs"
                        : date.isPartyEvening
                        ? "border-indigo-200/70 bg-indigo-50/20 hover:border-slate-300"
                        : "border-slate-200/80 bg-white hover:border-slate-300";

                    return (
                      <div
                        key={date.iso}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition lg:flex-col lg:items-stretch lg:p-3 ${cardRing}`}
                      >
                        <div className="flex items-center gap-2 lg:flex-col lg:items-start lg:gap-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-xs font-bold uppercase tracking-wide ${
                                date.isWeekend
                                  ? "text-indigo-600"
                                  : "text-slate-500"
                              }`}
                            >
                              {date.weekdayShort}
                            </span>
                            {date.isPartyEvening && (
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-indigo-400"
                                title="Wochenend-Abend"
                              />
                            )}
                          </div>
                          <span className="text-sm font-bold text-slate-900 tabular-nums">
                            {date.dayMonthLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 lg:mt-2 lg:flex-col lg:items-stretch">
                          <button
                            type="button"
                            onClick={() => toggleDate(date.iso, "good")}
                            aria-pressed={selected === "good"}
                            aria-label={`${date.weekdayLong}, ${date.dayMonthLabel}: ${VOTE_LABELS.good.full}`}
                            title={VOTE_LABELS.good.full}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                              selected === "good"
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span>Passt gut</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleDate(date.iso, "maybe")}
                            aria-pressed={selected === "maybe"}
                            aria-label={`${date.weekdayLong}, ${date.dayMonthLabel}: ${VOTE_LABELS.maybe.full}`}
                            title={VOTE_LABELS.maybe.full}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                              selected === "maybe"
                                ? "bg-amber-400 text-amber-950 shadow-xs"
                                : "border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                            }`}
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>Notfalls</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Feedback banners */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {successMsg}
          </div>
        )}

        {/* Footer / Submit bar */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            Ausgewählt:{" "}
            <strong className="text-emerald-700 tabular-nums">
              {counts.good}× Passt mir gut
            </strong>{" "}
            ·{" "}
            <strong className="text-amber-700 tabular-nums">
              {counts.maybe}× Wenn es nicht anders geht
            </strong>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Wird gespeichert...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {editingVote ? "Änderungen speichern" : "Termine absenden"}
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
