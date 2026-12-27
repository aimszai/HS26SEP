"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Clock,
  Eraser,
  Highlighter,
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

type PenTool = VoteLevel | "erase";

interface VoteFormProps {
  existingVotes: ParticipantVote[];
  editingVote: ParticipantVote | null;
  onCancelEdit: () => void;
  onLoadExisting: (vote: ParticipantVote) => void;
  onSubmit: (input: UpsertVoteInput) => Promise<void>;
}

const WEEKDAY_HEADERS = [
  { short: "Mo", full: "Montag", weekend: false },
  { short: "Di", full: "Dienstag", weekend: false },
  { short: "Mi", full: "Mittwoch", weekend: false },
  { short: "Do", full: "Donnerstag", weekend: false },
  { short: "Fr", full: "Freitag", weekend: true },
  { short: "Sa", full: "Samstag", weekend: true },
  { short: "So", full: "Sonntag", weekend: true },
] as const;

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
  const [activePen, setActivePen] = useState<PenTool>("good");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Refs for smooth pointer drag-to-paint across mouse & touchscreens
  const isPaintingRef = useRef(false);
  const paintActionRef = useRef<PenTool>("good");
  const lastPaintedIsoRef = useRef<string | null>(null);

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

  useEffect(() => {
    const stopPainting = () => {
      isPaintingRef.current = false;
      lastPaintedIsoRef.current = null;
    };
    window.addEventListener("pointerup", stopPainting);
    window.addEventListener("pointercancel", stopPainting);
    return () => {
      window.removeEventListener("pointerup", stopPainting);
      window.removeEventListener("pointercancel", stopPainting);
    };
  }, []);

  const applyPaintToDate = useCallback((iso: string, tool: PenTool) => {
    setAvailability((prev) => {
      if (tool === "erase") {
        if (!(iso in prev)) return prev;
        const next = { ...prev };
        delete next[iso];
        return next;
      }
      if (prev[iso] === tool) return prev;
      return { ...prev, [iso]: tool };
    });
  }, []);

  const handleCellPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    iso: string
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();

    // If tapping a day that already has the active pen color, switch this stroke to erase
    // so clicking toggles naturally while sweeping paints consistently.
    const currentVal = availability[iso];
    const strokeAction: PenTool =
      activePen === "erase"
        ? "erase"
        : currentVal === activePen
        ? "erase"
        : activePen;

    isPaintingRef.current = true;
    paintActionRef.current = strokeAction;
    lastPaintedIsoRef.current = iso;
    applyPaintToDate(iso, strokeAction);
  };

  const handleCalendarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPaintingRef.current) return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cell = target?.closest<HTMLElement>("[data-date-iso]");
    const iso = cell?.dataset.dateIso;
    if (iso && iso !== lastPaintedIsoRef.current) {
      lastPaintedIsoRef.current = iso;
      applyPaintToDate(iso, paintActionRef.current);
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    iso: string
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const currentVal = availability[iso];
      const nextTool: PenTool =
        activePen === "erase"
          ? "erase"
          : currentVal === activePen
          ? "erase"
          : activePen;
      applyPaintToDate(iso, nextTool);
    }
  };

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

  const applyQuickSelect = (predicate: (iso: string) => boolean) => {
    const toolToApply: VoteLevel = activePen === "maybe" ? "maybe" : "good";
    setAvailability((prev) => {
      const next = { ...prev };
      for (const date of EVENT_CONFIG.dates) {
        if (predicate(date.iso)) {
          next[date.iso] = toolToApply;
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

  const hoverRingClass =
    activePen === "good"
      ? "hover:border-emerald-400 hover:bg-emerald-50/70"
      : activePen === "maybe"
      ? "hover:border-amber-400 hover:bg-amber-50/70"
      : "hover:border-rose-300 hover:bg-rose-50/40";

  return (
    <section
      id="vote-form"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            {editingVote
              ? `Eintrag von «${editingVote.name}» bearbeiten`
              : "Deine Verfügbarkeit im Kalender markieren"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {EVENT_CONFIG.pollDescription}
          </p>
        </div>

        {editingVote && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl border-2 border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
            Neuer Eintrag
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Name + Optional Comment */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="participant-name"
              className="block text-sm font-bold text-slate-700"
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
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-slate-200 bg-slate-50/50 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="participant-comment"
              className="block text-sm font-bold text-slate-700"
            >
              Hinweis / Kommentar{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="participant-comment"
              type="text"
              maxLength={180}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="z. B. Erst ab 19 Uhr, evtl. noch letzte Prüfung..."
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-slate-200 bg-slate-50/50 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-100"
            />
          </div>
        </div>

        {matchingExisting && (
          <div className="flex flex-col gap-3 rounded-xl border-2 border-indigo-200 bg-indigo-50/80 px-4 py-3.5 text-sm text-indigo-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 shrink-0 text-indigo-600" />
              <span>
                Für <strong>{matchingExisting.name}</strong> existiert bereits
                ein Eintrag. Möchtest du diesen bearbeiten?
              </span>
            </div>
            <button
              type="button"
              onClick={() => onLoadExisting(matchingExisting)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              Bestehenden Eintrag laden
            </button>
          </div>
        )}

        {/* Stift / Marker Toolbar */}
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 sm:p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-bold text-slate-800">
              1. Stift wählen &amp; direkt im Kalender anstreichen
            </span>
            <span className="text-xs font-medium text-slate-500 sm:text-sm">
              Klicken oder gedrückt halten &amp; ziehen
            </span>
          </div>

          <div
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            role="radiogroup"
            aria-label="Stift auswählen"
          >
            <button
              type="button"
              role="radio"
              aria-checked={activePen === "good"}
              onClick={() => setActivePen("good")}
              className={`flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
                activePen === "good"
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-md ring-4 ring-emerald-200/80"
                  : "border-emerald-200 bg-white text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50"
              }`}
            >
              <Highlighter className="h-5 w-5 shrink-0" />
              <span>{VOTE_LABELS.good.full}</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={activePen === "maybe"}
              onClick={() => setActivePen("maybe")}
              className={`flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
                activePen === "maybe"
                  ? "border-amber-500 bg-amber-400 text-amber-950 shadow-md ring-4 ring-amber-200/90"
                  : "border-amber-200 bg-white text-amber-900 hover:border-amber-400 hover:bg-amber-50"
              }`}
            >
              <Highlighter className="h-5 w-5 shrink-0" />
              <span>{VOTE_LABELS.maybe.full}</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={activePen === "erase"}
              onClick={() => setActivePen("erase")}
              className={`flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
                activePen === "erase"
                  ? "border-slate-700 bg-slate-800 text-white shadow-md ring-4 ring-slate-200"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100"
              }`}
            >
              <Eraser className="h-5 w-5 shrink-0" />
              <span>Radiergummi</span>
            </button>
          </div>

          {/* Quick-Fill Helpers */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 sm:text-sm">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              Schnell markieren:
            </span>
            <button
              type="button"
              onClick={() =>
                applyQuickSelect((iso) => {
                  const d = EVENT_CONFIG.dates.find((x) => x.iso === iso);
                  return Boolean(d?.isPartyEvening);
                })
              }
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
            >
              Alle Fr &amp; Sa
            </button>
            {EVENT_CONFIG.weeks.map((weekNum) => (
              <button
                key={weekNum}
                type="button"
                onClick={() =>
                  applyQuickSelect((iso) => {
                    const d = EVENT_CONFIG.dates.find((x) => x.iso === iso);
                    return d?.week === weekNum;
                  })
                }
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
              >
                Ganze KW {weekNum}
              </button>
            ))}
            {(counts.good > 0 || counts.maybe > 0) && (
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="h-4 w-4" />
                Alles leeren
              </button>
            )}
          </div>
        </div>

        {/* Interactive Paintable Calendar (KW 6–8 · Februar 2027) */}
        <div
          className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-xs select-none touch-none"
          onPointerMove={handleCalendarPointerMove}
          role="grid"
          aria-label="Kalender Februar 2027 KW 6 bis 8"
        >
          {/* Month Banner */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white sm:px-5">
            <span className="text-base font-bold sm:text-lg">
              Februar 2027
            </span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-slate-100 sm:text-sm">
              KW 6 – KW 8
            </span>
          </div>

          {/* Weekday Header Row */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-100/90">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd.short}
                className={`py-2.5 text-center text-xs font-extrabold uppercase tracking-wider sm:text-sm ${
                  wd.weekend ? "text-indigo-700" : "text-slate-600"
                }`}
              >
                <span className="sm:hidden">{wd.short}</span>
                <span className="hidden sm:inline">{wd.full}</span>
              </div>
            ))}
          </div>

          {/* Week Rows */}
          <div className="divide-y divide-slate-200">
            {weeks.map(({ weekNum, dates }) => {
              const first = dates[0];
              const last = dates[dates.length - 1];

              return (
                <div key={weekNum}>
                  {/* Subtle week strip */}
                  <div className="flex items-center justify-between bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 sm:px-4">
                    <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-slate-800">
                      KW {weekNum}
                    </span>
                    <span className="font-medium text-slate-500">
                      {first.dayMonthLabel} – {last.dayMonthLabel}
                    </span>
                  </div>

                  {/* 7 Day Cells */}
                  <div className="grid grid-cols-7 divide-x divide-slate-200/80">
                    {dates.map((date) => {
                      const level = availability[date.iso];
                      const isGood = level === "good";
                      const isMaybe = level === "maybe";

                      const cellStyle = isGood
                        ? "bg-emerald-400/35 border-emerald-500 text-emerald-950"
                        : isMaybe
                        ? "bg-amber-300/45 border-amber-500 text-amber-950"
                        : date.isPartyEvening
                        ? `bg-indigo-50/35 border-transparent text-slate-800 ${hoverRingClass}`
                        : `bg-white border-transparent text-slate-800 ${hoverRingClass}`;

                      return (
                        <div
                          key={date.iso}
                          role="gridcell"
                          tabIndex={0}
                          data-date-iso={date.iso}
                          aria-label={`${date.weekdayLong}, ${date.dayMonthLabel}: ${
                            isGood
                              ? VOTE_LABELS.good.full
                              : isMaybe
                              ? VOTE_LABELS.maybe.full
                              : "Geht nicht"
                          }`}
                          onPointerDown={(e) =>
                            handleCellPointerDown(e, date.iso)
                          }
                          onKeyDown={(e) => handleCellKeyDown(e, date.iso)}
                          className={`group relative flex min-h-[76px] cursor-crosshair flex-col items-center justify-between border-2 p-1.5 transition-colors sm:min-h-[96px] sm:p-2.5 ${cellStyle}`}
                        >
                          {/* Highlighter top bar effect */}
                          {(isGood || isMaybe) && (
                            <span
                              aria-hidden="true"
                              className={`absolute inset-x-1 top-1 h-1.5 rounded-full ${
                                isGood ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                            />
                          )}

                          {/* Day number */}
                          <div className="mt-1.5 flex items-baseline gap-1">
                            <span className="text-lg font-extrabold tabular-nums sm:text-2xl">
                              {date.dayOfMonth}
                            </span>
                            <span className="hidden text-xs font-semibold opacity-65 md:inline">
                              Feb
                            </span>
                          </div>

                          {/* Visual status indicator */}
                          <div className="mt-1 flex items-center justify-center">
                            {isGood ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white shadow-2xs sm:px-2.5 sm:py-1 sm:text-xs">
                                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                                <span className="hidden sm:inline">
                                  Passt gut
                                </span>
                              </span>
                            ) : isMaybe ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-1.5 py-0.5 text-[11px] font-bold text-amber-950 shadow-2xs sm:px-2.5 sm:py-1 sm:text-xs">
                                <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
                                <span className="hidden sm:inline">
                                  Notfalls
                                </span>
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium text-slate-300 group-hover:text-slate-500">
                                {date.isPartyEvening ? "•" : "—"}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Feedback banners */}
        {error && (
          <div className="rounded-xl border-2 border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-800">
            {successMsg}
          </div>
        )}

        {/* Footer / Submit bar */}
        <div className="flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-700">
            Markiert:{" "}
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
            className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-7 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Wird gespeichert...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                {editingVote ? "Änderungen speichern" : "Termine absenden"}
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
