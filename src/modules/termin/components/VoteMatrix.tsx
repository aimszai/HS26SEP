"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  MessageSquare,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import {
  VOTE_LABELS,
  type DateSummary,
  type ParticipantVote,
} from "../types";
import { rankDateSummaries } from "../utils";

interface VoteMatrixProps {
  votes: ParticipantVote[];
  summaries: DateSummary[];
  myVoteId: string | null;
  onEdit: (vote: ParticipantVote) => void;
  onDelete: (id: string) => Promise<void>;
}

export function VoteMatrix({
  votes,
  summaries,
  myVoteId,
  onEdit,
  onDelete,
}: VoteMatrixProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const summaryByIso = new Map(summaries.map((s) => [s.iso, s]));
  const topDate = rankDateSummaries(summaries, "score")[0];
  const bestIso =
    topDate && topDate.totalAvailable > 0 ? topDate.iso : null;

  const kw6Dates = EVENT_CONFIG.dates.filter((d) => d.week === 6);
  const kw7Dates = EVENT_CONFIG.dates.filter((d) => d.week === 7);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/60">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Alle Rückmeldungen im Überblick
            </h2>
            <p className="text-xs text-slate-500">
              {votes.length === 0
                ? "Noch hat niemand abgestimmt."
                : `${votes.length} ${
                    votes.length === 1 ? "Person hat" : "Personen haben"
                  } bereits abgestimmt · Zum Bearbeiten auf den Stift klicken`}
            </p>
          </div>
        </div>
      </div>

      {votes.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          Trage oben deine verfügbaren Tage in KW 6–7 ein – deine Rückmeldung
          erscheint direkt hier in der Übersicht.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              {/* Week Group Header */}
              <tr className="border-b border-slate-200/80 bg-slate-50/90">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-20 min-w-[180px] border-r border-slate-200/80 bg-slate-50 px-4 py-3 align-bottom text-xs font-semibold text-slate-600"
                >
                  Teilnehmende
                </th>
                <th
                  colSpan={kw6Dates.length}
                  className="border-r border-slate-200/80 px-2 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-600"
                >
                  KW 6 · 8.–14. Feb
                </th>
                <th
                  colSpan={kw7Dates.length}
                  className="px-2 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-600"
                >
                  KW 7 · 15.–21. Feb
                </th>
              </tr>

              {/* Day Header */}
              <tr className="border-b border-slate-200/80 bg-slate-50/60">
                {EVENT_CONFIG.dates.map((date, idx) => {
                  const isBest = date.iso === bestIso;
                  const isWeekDivider = idx === kw6Dates.length - 1;
                  return (
                    <th
                      key={date.iso}
                      className={`px-1.5 py-2.5 text-center font-semibold ${
                        isWeekDivider ? "border-r border-slate-200/80" : ""
                      } ${
                        isBest
                          ? "bg-emerald-50/90 text-emerald-800"
                          : date.isWeekend
                          ? "bg-indigo-50/40 text-indigo-700"
                          : "text-slate-600"
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase">
                        {date.weekdayShort}
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold tabular-nums">
                        {date.shortLabel}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {votes.map((vote) => {
                const isMine = myVoteId === vote.id;
                const isConfirmingDelete = confirmDeleteId === vote.id;
                const isDeleting = deletingId === vote.id;

                return (
                  <tr
                    key={vote.id}
                    className={`group transition hover:bg-slate-50/80 ${
                      isMine ? "bg-indigo-50/25" : "bg-white"
                    }`}
                  >
                    <td
                      className={`sticky left-0 z-10 border-r border-slate-200/80 px-4 py-3 ${
                        isMine
                          ? "bg-indigo-50/40 group-hover:bg-indigo-50/60"
                          : "bg-white group-hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {vote.name}
                            </span>
                            {isMine && (
                              <span className="shrink-0 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                Du
                              </span>
                            )}
                          </div>
                          {vote.comment && (
                            <p
                              className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500"
                              title={vote.comment}
                            >
                              <MessageSquare className="h-3 w-3 shrink-0 text-slate-400" />
                              <span className="truncate max-w-[165px]">
                                {vote.comment}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleConfirmDelete(vote.id)}
                                className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-rose-700"
                              >
                                {isDeleting ? "..." : "Ja"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Nein
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onEdit(vote)}
                                title="Eintrag bearbeiten"
                                aria-label={`Eintrag von ${vote.name} bearbeiten`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-800"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(vote.id)}
                                title="Eintrag löschen"
                                aria-label={`Eintrag von ${vote.name} löschen`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-100 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    {EVENT_CONFIG.dates.map((date, idx) => {
                      const level = vote.availability[date.iso];
                      const isBest = date.iso === bestIso;
                      const isWeekDivider = idx === kw6Dates.length - 1;

                      return (
                        <td
                          key={date.iso}
                          className={`px-1 py-2.5 text-center ${
                            isWeekDivider ? "border-r border-slate-200/80" : ""
                          } ${isBest ? "bg-emerald-50/40" : ""}`}
                        >
                          {level === "good" ? (
                            <span
                              title={`${vote.name}: ${VOTE_LABELS.good.full}`}
                              className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-2xs"
                            >
                              <Check className="h-4 w-4 stroke-[2.5]" />
                            </span>
                          ) : level === "maybe" ? (
                            <span
                              title={`${vote.name}: ${VOTE_LABELS.maybe.full}`}
                              className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-300/90 text-amber-950"
                            >
                              <Clock className="h-3.5 w-3.5 stroke-[2.2]" />
                            </span>
                          ) : (
                            <span
                              title={`${vote.name}: Geht nicht`}
                              className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-300"
                            >
                              ·
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>

            {/* Summary Footer Row */}
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/90 font-semibold">
                <td className="sticky left-0 z-10 border-r border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                  <div>Gesamt</div>
                  <div className="mt-0.5 text-[10px] font-normal text-slate-500">
                    Grün: Gut · Gelb: Notfalls
                  </div>
                </td>
                {EVENT_CONFIG.dates.map((date, idx) => {
                  const s = summaryByIso.get(date.iso);
                  const good = s?.goodCount ?? 0;
                  const maybe = s?.maybeCount ?? 0;
                  const isBest = date.iso === bestIso;
                  const isWeekDivider = idx === kw6Dates.length - 1;

                  return (
                    <td
                      key={date.iso}
                      className={`px-1 py-2.5 text-center tabular-nums ${
                        isWeekDivider ? "border-r border-slate-200/80" : ""
                      } ${isBest ? "bg-emerald-50" : ""}`}
                    >
                      <div
                        className={`text-xs font-bold ${
                          good > 0 ? "text-emerald-700" : "text-slate-300"
                        }`}
                      >
                        {good}
                      </div>
                      <div
                        className={`text-[10px] font-semibold ${
                          maybe > 0 ? "text-amber-600" : "text-slate-300"
                        }`}
                      >
                        +{maybe}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
