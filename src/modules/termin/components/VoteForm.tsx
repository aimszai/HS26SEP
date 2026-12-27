"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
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

const SPIRAL_RINGS = Array.from({ length: 12 }, (_, i) => i);

/** Slight organic angle per day so marker strokes feel hand-drawn */
function markerRotationClass(dayOfMonth: number): string {
  const angles = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-0"];
  return angles[dayOfMonth % angles.length];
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
  const [activePen, setActivePen] = useState<PenTool>("good");
  const [isPainting, setIsPainting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Refs for smooth pointer drag-to-paint across mouse & touchscreens
  const isPaintingRef = useRef(false);
  const paintActionRef = useRef<PenTool>("good");
  const lastPaintedIsoRef = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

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
      if (isPaintingRef.current) {
        isPaintingRef.current = false;
        lastPaintedIsoRef.current = null;
        setIsPainting(false);
      }
    };
    window.addEventListener("pointerup", stopPainting);
    window.addEventListener("pointercancel", stopPainting);
    return () => {
      window.removeEventListener("pointerup", stopPainting);
      window.removeEventListener("pointercancel", stopPainting);
    };
  }, []);

  const applyPaintToDate = useCallback((iso: string, tool: PenTool) => {
    setSuccessMsg(null);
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
    setIsPainting(true);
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
    return { good, maybe, total: good + maybe };
  }, [availability]);

  const hasUnsavedChanges = useMemo(() => {
    if (!editingVote) {
      return counts.total > 0;
    }
    if (
      name.trim() !== editingVote.name ||
      comment.trim() !== (editingVote.comment ?? "")
    ) {
      return true;
    }
    const origKeys = Object.keys(editingVote.availability);
    const currKeys = Object.keys(availability);
    if (origKeys.length !== currKeys.length) return true;
    return currKeys.some(
      (k) => availability[k] !== editingVote.availability[k]
    );
  }, [availability, comment, counts.total, editingVote, name]);

  const applyQuickSelect = (predicate: (iso: string) => boolean) => {
    setSuccessMsg(null);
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

  const focusNameField = () => {
    nameInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    setTimeout(() => nameInputRef.current?.focus(), 250);
  };

  const triggerSubmitFromBar = () => {
    if (!name.trim()) {
      setError("Bitte gib zuerst oben deinen Namen ein, dann kannst du absenden.");
      focusNameField();
      return;
    }
    formRef.current?.requestSubmit();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setError("Bitte gib deinen Namen ein.");
      focusNameField();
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

  const calendarCursorClass =
    activePen === "good"
      ? "cursor-pen-good"
      : activePen === "maybe"
      ? "cursor-pen-maybe"
      : "cursor-pen-erase";

  const hoverCellClass =
    activePen === "good"
      ? "hover:bg-emerald-100/60"
      : activePen === "maybe"
      ? "hover:bg-amber-100/70"
      : "hover:bg-rose-50/70";

  return (
    <section
      id="vote-form"
      className="paper-card rounded-2xl p-5 sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-hand text-3xl font-bold text-[#1f1a15] sm:text-4xl">
            {editingVote
              ? `Eintrag von «${editingVote.name}» bearbeiten`
              : "Tage im Kalender anstreichen"}
          </h2>
          <p className="mt-1 text-sm text-stone-600 sm:text-base">
            {EVENT_CONFIG.pollDescription}
          </p>
        </div>

        {editingVote && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl border-2 border-stone-300 bg-[#fffdf8] px-4 py-2 text-sm font-bold text-stone-800 transition hover:border-[#2c2620] hover:bg-[#f7efe0]"
          >
            <X className="h-4 w-4" />
            Neuer Eintrag
          </button>
        )}
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Name + Optional Comment */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="participant-name"
              className="block text-sm font-bold text-stone-800"
            >
              Dein Name *
            </label>
            <input
              ref={nameInputRef}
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
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-[#d6cab6] bg-[#faf6ee] px-4 py-3 text-base text-[#231f1a] placeholder:text-stone-400 transition focus:border-[#2c2620] focus:bg-[#fffdf8] focus:outline-none focus:ring-3 focus:ring-amber-200/70"
            />
          </div>

          <div>
            <label
              htmlFor="participant-comment"
              className="block text-sm font-bold text-stone-800"
            >
              Notiz / Kommentar{" "}
              <span className="font-normal text-stone-500">(optional)</span>
            </label>
            <input
              id="participant-comment"
              type="text"
              maxLength={180}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="z. B. Erst ab 19 Uhr, evtl. noch letzte Prüfung..."
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-[#d6cab6] bg-[#faf6ee] px-4 py-3 text-base text-[#231f1a] placeholder:text-stone-400 transition focus:border-[#2c2620] focus:bg-[#fffdf8] focus:outline-none focus:ring-3 focus:ring-amber-200/70"
            />
          </div>
        </div>

        {matchingExisting && (
          <div className="flex flex-col gap-3 rounded-xl border-2 border-amber-300 bg-amber-50/90 px-4 py-3.5 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 shrink-0 text-amber-700" />
              <span>
                Für <strong>{matchingExisting.name}</strong> existiert bereits
                ein Eintrag. Möchtest du diesen bearbeiten?
              </span>
            </div>
            <button
              type="button"
              onClick={() => onLoadExisting(matchingExisting)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border-2 border-[#2c2620] bg-[#2c2620] px-4 py-2 text-sm font-bold text-[#fffdf8] transition hover:bg-stone-800"
            >
              Bestehenden Eintrag laden
            </button>
          </div>
        )}

        {/* Desk Pen / Marker Tray (Full pen buttons on desktop, Quick-Fill on all screens) */}
        <div className="space-y-3.5 rounded-2xl border-2 border-dashed border-[#d2c5ae] bg-[#f7f1e5]/90 p-3.5 sm:p-5">
          <div className="hidden flex-col gap-1 sm:flex sm:flex-row sm:items-center sm:justify-between">
            <span className="font-hand text-2xl font-bold text-[#231f1a]">
              1. Stift in die Hand nehmen
            </span>
            <span className="text-xs font-semibold text-stone-600 sm:text-sm">
              Im Kalender klicken oder mit dem Stift drüberstreichen
            </span>
          </div>

          <div
            className="hidden gap-3 sm:grid sm:grid-cols-3"
            role="radiogroup"
            aria-label="Stift auswählen"
          >
            <button
              type="button"
              role="radio"
              aria-checked={activePen === "good"}
              onClick={() => setActivePen("good")}
              className={`flex min-h-[58px] items-center justify-center gap-3 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
                activePen === "good"
                  ? "border-[#064e3b] bg-emerald-500 text-white shadow-[3px_4px_0_#064e3b] -translate-y-0.5"
                  : "border-emerald-300 bg-[#fffdf8] text-emerald-950 hover:border-emerald-500 hover:bg-emerald-50"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  activePen === "good"
                    ? "bg-emerald-700/40 text-white"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                <Highlighter className="h-5 w-5" />
              </span>
              <span>{VOTE_LABELS.good.full}</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={activePen === "maybe"}
              onClick={() => setActivePen("maybe")}
              className={`flex min-h-[58px] items-center justify-center gap-3 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
                activePen === "maybe"
                  ? "border-[#78350f] bg-amber-300 text-amber-950 shadow-[3px_4px_0_#78350f] -translate-y-0.5"
                  : "border-amber-300 bg-[#fffdf8] text-amber-950 hover:border-amber-500 hover:bg-amber-50"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  activePen === "maybe"
                    ? "bg-amber-500/40 text-amber-950"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                <Highlighter className="h-5 w-5" />
              </span>
              <span>{VOTE_LABELS.maybe.full}</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={activePen === "erase"}
              onClick={() => setActivePen("erase")}
              className={`flex min-h-[58px] items-center justify-center gap-3 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
                activePen === "erase"
                  ? "border-[#2c2620] bg-[#2c2620] text-[#fffdf8] shadow-[3px_4px_0_#78716c] -translate-y-0.5"
                  : "border-stone-300 bg-[#fffdf8] text-stone-800 hover:border-stone-500 hover:bg-stone-100"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  activePen === "erase"
                    ? "bg-white/15 text-rose-200"
                    : "bg-rose-100 text-rose-600"
                }`}
              >
                <Eraser className="h-5 w-5" />
              </span>
              <span>Radiergummi</span>
            </button>
          </div>

          {/* Quick-Fill Helpers */}
          <div className="flex flex-wrap items-center gap-2 sm:border-t sm:border-dashed sm:border-[#d2c5ae] sm:pt-3.5">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 sm:text-sm">
              <Sparkles className="h-4 w-4 text-amber-600" />
              Schnell anstreichen:
            </span>
            <button
              type="button"
              onClick={() =>
                applyQuickSelect((iso) => {
                  const d = EVENT_CONFIG.dates.find((x) => x.iso === iso);
                  return Boolean(d?.isPartyEvening);
                })
              }
              className="min-h-[42px] rounded-xl border-2 border-[#cfc2ac] bg-[#fffdf8] px-3.5 py-2 text-sm font-bold text-stone-800 transition hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-950"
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
                className="min-h-[42px] rounded-xl border-2 border-[#cfc2ac] bg-[#fffdf8] px-3.5 py-2 text-sm font-bold text-stone-800 transition hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-950"
              >
                Ganze KW {weekNum}
              </button>
            ))}
            {(counts.good > 0 || counts.maybe > 0) && (
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 border-rose-300 bg-rose-50 px-3.5 py-2 text-sm font-bold text-rose-800 transition hover:bg-rose-100"
              >
                <RotateCcw className="h-4 w-4" />
                Alles leeren
              </button>
            )}
          </div>
        </div>

        {/* Spiral-Bound Handmade Paper Calendar (KW 6–8 · Februar 2027) */}
        <div className="pt-3">
          <div
            className={`paper-calendar-stack relative rounded-2xl select-none ${
              isPainting ? "ring-3 ring-amber-400/50" : ""
            }`}
            role="grid"
            aria-label="Handgemachter Kalender Februar 2027 KW 6 bis 8"
          >
            {/* Spiral Wire Binding along top edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 -top-4 z-10 flex items-center justify-around sm:inset-x-8"
            >
              {SPIRAL_RINGS.map((ring) => (
                <div key={ring} className="flex flex-col items-center">
                  {/* Metal wire arc */}
                  <div className="h-6 w-2.5 rounded-full border-2 border-stone-500 bg-gradient-to-b from-stone-200 via-stone-400 to-stone-600 shadow-xs" />
                  {/* Punched paper hole */}
                  <div className="-mt-1.5 h-2.5 w-2.5 rounded-full border border-stone-400 bg-[#dfd5c3] shadow-inner" />
                </div>
              ))}
            </div>

            {/* Calendar Paper Header */}
            <div className="rounded-t-[14px] border-b-2 border-[#cfc2ac] bg-[#f8f1e3] px-3.5 pb-3 pt-7 sm:px-6 sm:pb-3.5">
              {/* Desktop Header */}
              <div className="hidden items-end justify-between gap-2 sm:flex">
                <div>
                  <div className="font-hand text-4xl font-bold leading-none text-[#1f1a15]">
                    Februar 2027
                  </div>
                  <p className="mt-1 text-sm font-semibold text-stone-500">
                    Nach den Prüfungen · einfach anstreichen
                  </p>
                </div>
                <span className="rounded-xl border-2 border-[#2c2620] bg-[#fffdf8] px-3 py-1 font-hand text-xl font-bold text-[#231f1a] shadow-[2px_2px_0_#2c2620]">
                  KW 6 – KW 8
                </span>
              </div>

              {/* Mobile Header: Month/KW on the left, Pen Selector in top-right area */}
              <div className="space-y-2.5 sm:hidden">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="shrink-0">
                    <div className="font-hand text-[28px] font-bold leading-none text-[#1f1a15]">
                      Februar 2027
                    </div>
                    <span className="mt-2 inline-block rounded-lg border-2 border-[#2c2620] bg-[#fffdf8] px-2.5 py-0.5 font-hand text-lg font-bold leading-tight text-[#231f1a] shadow-[2px_2px_0_#2c2620]">
                      KW 6 – KW 8
                    </span>
                  </div>

                  {/* Mobile Pen Selector directly inside the top-right calendar header */}
                  <div
                    className="flex flex-1 flex-col items-end"
                    role="radiogroup"
                    aria-label="Stift auswählen (Mobil)"
                  >
                    <span className="mb-1 text-[11px] font-bold uppercase tracking-wide text-stone-500">
                      Stift wählen
                    </span>
                    <div className="grid w-full max-w-[196px] grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={activePen === "good"}
                        aria-label={VOTE_LABELS.good.full}
                        onClick={() => setActivePen("good")}
                        className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 text-[11px] font-bold leading-tight transition ${
                          activePen === "good"
                            ? "border-[#064e3b] bg-emerald-500 text-white shadow-[2px_2px_0_#064e3b]"
                            : "border-emerald-300 bg-[#fffdf8] text-emerald-950"
                        }`}
                      >
                        <Highlighter className="h-4 w-4 shrink-0" />
                        <span>Gut</span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={activePen === "maybe"}
                        aria-label={VOTE_LABELS.maybe.full}
                        onClick={() => setActivePen("maybe")}
                        className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 text-[11px] font-bold leading-tight transition ${
                          activePen === "maybe"
                            ? "border-[#78350f] bg-amber-300 text-amber-950 shadow-[2px_2px_0_#78350f]"
                            : "border-amber-300 bg-[#fffdf8] text-amber-950"
                        }`}
                      >
                        <Highlighter className="h-4 w-4 shrink-0" />
                        <span>Notfalls</span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={activePen === "erase"}
                        aria-label="Radiergummi"
                        onClick={() => setActivePen("erase")}
                        className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 text-[11px] font-bold leading-tight transition ${
                          activePen === "erase"
                            ? "border-[#2c2620] bg-[#2c2620] text-[#fffdf8] shadow-[2px_2px_0_#78716c]"
                            : "border-stone-300 bg-[#fffdf8] text-stone-800"
                        }`}
                      >
                        <Eraser className="h-4 w-4 shrink-0" />
                        <span>Radier.</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Active Pen Full-Label Indicator on Mobile */}
                <div
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                    activePen === "good"
                      ? "border-emerald-300 bg-emerald-100/80 text-emerald-950"
                      : activePen === "maybe"
                      ? "border-amber-300 bg-amber-100/90 text-amber-950"
                      : "border-stone-300 bg-stone-200/70 text-stone-800"
                  }`}
                >
                  <span>
                    Aktiver Stift:{" "}
                    {activePen === "good"
                      ? VOTE_LABELS.good.full
                      : activePen === "maybe"
                      ? VOTE_LABELS.maybe.full
                      : "Radiergummi (Markierung entfernen)"}
                  </span>
                </div>
              </div>
            </div>

            {/* Paintable Calendar Grid Area */}
            <div
              className={`overflow-hidden rounded-b-[14px] touch-none ${calendarCursorClass}`}
              onPointerMove={handleCalendarPointerMove}
            >
              {/* Weekday Header Row */}
              <div className="grid grid-cols-7 border-b-2 border-[#cfc2ac] bg-[#f2e9d8]">
              {WEEKDAY_HEADERS.map((wd) => (
                <div
                  key={wd.short}
                  className={`py-2.5 text-center text-xs font-extrabold uppercase tracking-wider sm:text-sm ${
                    wd.weekend ? "text-amber-900" : "text-stone-700"
                  }`}
                >
                  <span className="sm:hidden">{wd.short}</span>
                  <span className="hidden sm:inline">{wd.full}</span>
                </div>
              ))}
            </div>

            {/* Week Rows */}
            <div className="divide-y-2 divide-[#d8ccb8]">
              {weeks.map(({ weekNum, dates }) => {
                const first = dates[0];
                const last = dates[dates.length - 1];

                return (
                  <div key={weekNum}>
                    {/* Handwritten week label strip */}
                    <div className="flex items-center justify-between border-b border-dashed border-[#dfd5c3] bg-[#faf4e8] px-3 py-1.5 sm:px-4">
                      <span className="font-hand text-xl font-bold leading-none text-[#2c2620]">
                        KW {weekNum}
                      </span>
                      <span className="text-xs font-semibold text-stone-500">
                        {first.dayMonthLabel} – {last.dayMonthLabel}
                      </span>
                    </div>

                    {/* 7 Paper Calendar Cells */}
                    <div className="grid grid-cols-7 divide-x divide-[#dfd5c3]">
                      {dates.map((date) => {
                        const level = availability[date.iso];
                        const isGood = level === "good";
                        const isMaybe = level === "maybe";
                        const tilt = markerRotationClass(date.dayOfMonth);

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
                            className={`group relative flex min-h-[84px] flex-col items-center justify-between overflow-hidden p-1.5 transition-colors sm:min-h-[106px] sm:p-2.5 ${
                              date.isPartyEvening
                                ? "bg-[#f9f3e6]/75"
                                : "bg-[#fffdf8]"
                            } ${hoverCellClass}`}
                          >
                            {/* Hand-drawn SVG Highlighter Brush Stroke */}
                            {(isGood || isMaybe) && (
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 120 90"
                                preserveAspectRatio="none"
                                className={`pointer-events-none absolute inset-1 h-[calc(100%-8px)] w-[calc(100%-8px)] ${tilt}`}
                              >
                                <path
                                  d="M6 18 C 32 10, 88 12, 114 16 C 117 36, 115 62, 111 76 C 80 82, 34 80, 8 74 C 4 56, 5 32, 6 18 Z"
                                  fill={isGood ? "#34d399" : "#fcd34d"}
                                  fillOpacity={isGood ? "0.45" : "0.62"}
                                />
                                <path
                                  d="M12 24 C 45 18, 84 20, 108 23"
                                  stroke={isGood ? "#059669" : "#d97706"}
                                  strokeWidth="3.5"
                                  strokeLinecap="round"
                                  strokeOpacity="0.45"
                                  fill="none"
                                />
                              </svg>
                            )}

                            {/* Day number */}
                            <div className="relative z-10 mt-1 flex items-baseline gap-1">
                              <span
                                className={`font-hand text-3xl font-bold leading-none tabular-nums sm:text-4xl ${
                                  isGood
                                    ? "text-emerald-950"
                                    : isMaybe
                                    ? "text-amber-950"
                                    : date.isWeekend
                                    ? "text-amber-900"
                                    : "text-[#231f1a]"
                                }`}
                              >
                                {date.dayOfMonth}
                              </span>
                              <span className="hidden text-xs font-bold text-stone-500 md:inline">
                                Feb
                              </span>
                            </div>

                            {/* Hand-marked status stamp */}
                            <div className="relative z-10 mb-0.5 flex items-center justify-center">
                              {isGood ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/40 bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white shadow-2xs sm:px-2.5 sm:py-1 sm:text-xs">
                                  <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                                  <span className="hidden sm:inline">
                                    Passt gut
                                  </span>
                                </span>
                              ) : isMaybe ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-700/30 bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-amber-950 shadow-2xs sm:px-2.5 sm:py-1 sm:text-xs">
                                  <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
                                  <span className="hidden sm:inline">
                                    Notfalls
                                  </span>
                                </span>
                              ) : (
                                <span className="font-hand text-lg leading-none text-stone-300 group-hover:text-stone-500">
                                  {date.isPartyEvening ? "★" : "·"}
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
          </div>
        </div>

        {/* Feedback banners */}
        {error && (
          <div className="rounded-xl border-2 border-rose-300 bg-rose-50 px-4 py-3.5 text-sm font-bold text-rose-800">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900">
            {successMsg}
          </div>
        )}

        {/* Footer / Submit bar */}
        <div className="flex flex-col gap-4 border-t border-dashed border-[#d6cab6] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-stone-700 sm:text-base">
            Angestrichen:{" "}
            <strong className="rounded-md bg-emerald-200/70 px-2 py-0.5 text-emerald-950 tabular-nums">
              {counts.good}× Passt mir gut
            </strong>{" "}
            ·{" "}
            <strong className="rounded-md bg-amber-200/80 px-2 py-0.5 text-amber-950 tabular-nums">
              {counts.maybe}× Wenn es nicht anders geht
            </strong>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`inline-flex min-h-[58px] items-center justify-center gap-2.5 rounded-xl border-2 px-7 py-3.5 text-base font-bold transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 ${
              hasUnsavedChanges
                ? "border-[#064e3b] bg-emerald-600 text-white shadow-[3px_4px_0_#064e3b] hover:bg-emerald-700"
                : "border-[#1f1a15] bg-[#231f1a] text-[#fffdf8] shadow-[3px_4px_0_#b45309] hover:bg-[#332c24]"
            }`}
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

      {/* Floating Post-it Reminder that follows scroll (name prompt -> instant submit) */}
      {hasUnsavedChanges && !successMsg && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-50 px-3 sm:bottom-5 sm:px-6">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto relative mx-auto flex max-w-4xl flex-col gap-3 rounded-2xl border-2 border-[#b45309] bg-[#fef3c7] px-4 py-3.5 text-amber-950 shadow-[4px_5px_0_#b45309,0_16px_32px_-8px_rgba(35,31,26,0.28)] sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4"
          >
            {/* Tiny masking tape strip on the Post-it */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2.5 left-10 h-5 w-16 -rotate-2 rounded-xs border border-amber-400/50 bg-white/70 shadow-2xs"
            />

            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
              <div>
                <p className="font-hand text-2xl font-bold leading-tight text-[#1f1a15]">
                  {!name.trim()
                    ? "Noch nicht gespeichert – Name fehlt noch!"
                    : "Fast fertig – jetzt absenden!"}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-amber-950 sm:text-base">
                  {!name.trim() ? (
                    <>
                      <span className="tabular-nums">{counts.total}</span>{" "}
                      {counts.total === 1 ? "Tag" : "Tage"} markiert. Trage oben
                      deinen <strong>Namen</strong> ein und klicke danach auf{" "}
                      <strong className="underline decoration-amber-600 decoration-2 underline-offset-2">
                        «
                        {editingVote
                          ? "Änderungen speichern"
                          : "Termine absenden"}
                        »
                      </strong>
                      .
                    </>
                  ) : (
                    <>
                      Super, <strong>{name.trim()}</strong>! Klicke jetzt auf{" "}
                      <strong className="text-emerald-900 underline decoration-emerald-600 decoration-2 underline-offset-2">
                        «
                        {editingVote
                          ? "Änderungen speichern"
                          : "Termine absenden"}
                        »
                      </strong>
                      , damit deine{" "}
                      <span className="tabular-nums">{counts.total}</span>{" "}
                      {counts.total === 1 ? "Markierung" : "Markierungen"}{" "}
                      gespeichert {counts.total === 1 ? "wird" : "werden"}.
                    </>
                  )}
                </p>
              </div>
            </div>

            {!name.trim() ? (
              <button
                type="button"
                onClick={focusNameField}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#231f1a] bg-[#fffdf8] px-5 py-2.5 text-base font-bold text-[#231f1a] shadow-[2px_3px_0_#231f1a] transition hover:-translate-y-0.5 hover:bg-white active:translate-y-0"
              >
                <ArrowUp className="h-5 w-5" />
                Namen eintragen
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={triggerSubmitFromBar}
                className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#064e3b] bg-emerald-600 px-5 py-2.5 text-base font-bold text-white shadow-[2px_3px_0_#064e3b] transition hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0 disabled:opacity-60"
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
            )}
          </div>
        </div>
      )}
    </section>
  );
}
