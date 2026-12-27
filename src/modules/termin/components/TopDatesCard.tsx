"use client";

import { useState } from "react";
import { Award, Check, ChevronDown, ChevronUp, Clock, Users } from "lucide-react";
import type { DateSummary } from "../types";
import { getDateMeta, rankDateSummaries, type RankingMode } from "../utils";

interface TopDatesCardProps {
  summaries: DateSummary[];
  participantCount: number;
}

export function TopDatesCard({
  summaries,
  participantCount,
}: TopDatesCardProps) {
  const [mode, setMode] = useState<RankingMode>("score");
  const [expandedIso, setExpandedIso] = useState<string | null>(null);

  const ranked = rankDateSummaries(summaries, mode).filter(
    (s) => s.totalAvailable > 0
  );
  const topDates = ranked.slice(0, 5);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/60">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Aktuelle Favoriten
            </h2>
            <p className="text-xs text-slate-500">
              {participantCount === 0
                ? "Noch keine Stimmen – mach den Anfang!"
                : `Auswertung aus ${participantCount} ${
                    participantCount === 1 ? "Rückmeldung" : "Rückmeldungen"
                  }`}
            </p>
          </div>
        </div>

        {topDates.length > 0 && (
          <div
            className="inline-flex self-start rounded-xl bg-slate-100 p-1 text-xs font-medium sm:self-auto"
            role="group"
            aria-label="Sortierung der Favoriten"
          >
            <button
              type="button"
              onClick={() => setMode("score")}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                mode === "score"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Gewichtet: Passt mir gut = 2 Punkte, Wenn es nicht anders geht = 1 Punkt"
            >
              Beste Passung
            </button>
            <button
              type="button"
              onClick={() => setMode("total")}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                mode === "total"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Sortiert nach maximaler Anzahl verfügbarer Personen"
            >
              Meiste Personen
            </button>
          </div>
        )}
      </div>

      {topDates.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center">
          <p className="text-sm font-medium text-slate-700">
            Sobald die ersten Stimmen eingehen, erscheinen hier automatisch die
            besten Termine.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            «Passt mir gut» zählt stärker als «Wenn es nicht anders geht».
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-2.5">
          {topDates.map((item, idx) => {
            const meta = getDateMeta(item.iso);
            if (!meta) return null;

            const isFirst = idx === 0;
            const goodPct =
              participantCount > 0
                ? (item.goodCount / participantCount) * 100
                : 0;
            const maybePct =
              participantCount > 0
                ? (item.maybeCount / participantCount) * 100
                : 0;
            const isExpanded = expandedIso === item.iso;

            return (
              <div
                key={item.iso}
                className={`rounded-xl border transition ${
                  isFirst
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200/80 bg-slate-50/40 hover:border-slate-300/80"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIso(isExpanded ? null : item.iso)
                  }
                  className="flex w-full flex-col gap-2.5 p-3.5 text-left sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                        isFirst
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {meta.weekdayLong}, {meta.dayMonthLabel}
                        </span>
                        <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200/80">
                          KW {meta.week}
                        </span>
                        {isFirst && (
                          <span className="rounded-full bg-emerald-600/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Favorit
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <Check className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{item.goodCount}</span>{" "}
                          passt gut
                        </span>
                        {item.maybeCount > 0 && (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span className="tabular-nums">
                              {item.maybeCount}
                            </span>{" "}
                            notfalls
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:min-w-[210px] sm:justify-end">
                    <div className="flex-1 sm:w-32 sm:flex-none">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                        <div className="flex h-full w-full">
                          <div
                            className="bg-emerald-500 transition-all duration-300"
                            style={{ width: `${goodPct}%` }}
                          />
                          <div
                            className="bg-amber-400 transition-all duration-300"
                            style={{ width: `${maybePct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {item.totalAvailable}/{participantCount}
                    </div>

                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200/70 px-3.5 py-3 text-xs">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <span className="font-semibold text-emerald-700">
                          Passt mir gut ({item.goodCount}):
                        </span>
                        <p className="mt-1 text-slate-600">
                          {item.goodNames.length > 0
                            ? item.goodNames.join(", ")
                            : "—"}
                        </p>
                      </div>
                      <div>
                        <span className="font-semibold text-amber-700">
                          Wenn es nicht anders geht ({item.maybeCount}):
                        </span>
                        <p className="mt-1 text-slate-600">
                          {item.maybeNames.length > 0
                            ? item.maybeNames.join(", ")
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
