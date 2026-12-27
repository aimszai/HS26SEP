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
    <section className="paper-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-300 bg-amber-100/80 text-amber-800">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-hand text-3xl font-bold leading-none text-[#1f1a15]">
              Aktuelle Favoriten
            </h2>
            <p className="mt-1 text-sm text-stone-600">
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
            className="inline-flex self-start rounded-xl border border-[#d6cab6] bg-[#f4ede0] p-1.5 text-sm font-bold sm:self-auto"
            role="group"
            aria-label="Sortierung der Favoriten"
          >
            <button
              type="button"
              onClick={() => setMode("score")}
              className={`min-h-[42px] rounded-lg px-4 py-2 transition ${
                mode === "score"
                  ? "bg-[#231f1a] text-[#fffdf8] shadow-xs"
                  : "text-stone-700 hover:text-[#231f1a]"
              }`}
              title="Gewichtet: Passt mir gut = 2 Punkte, Wenn es nicht anders geht = 1 Punkt"
            >
              Beste Passung
            </button>
            <button
              type="button"
              onClick={() => setMode("total")}
              className={`min-h-[42px] rounded-lg px-4 py-2 transition ${
                mode === "total"
                  ? "bg-[#231f1a] text-[#fffdf8] shadow-xs"
                  : "text-stone-700 hover:text-[#231f1a]"
              }`}
              title="Sortiert nach maximaler Anzahl verfügbarer Personen"
            >
              Meiste Personen
            </button>
          </div>
        )}
      </div>

      {topDates.length === 0 ? (
        <div className="mt-5 rounded-xl border-2 border-dashed border-[#d6cab6] bg-[#faf5eb] px-4 py-7 text-center">
          <p className="text-sm font-bold text-stone-700 sm:text-base">
            Sobald die ersten Stimmen eingehen, erscheinen hier automatisch die
            besten Termine.
          </p>
          <p className="mt-1 text-sm text-stone-500">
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
                className={`rounded-xl border-2 transition ${
                  isFirst
                    ? "border-emerald-500/70 bg-emerald-50/70"
                    : "border-[#dfd5c3] bg-[#faf6ee]/80 hover:border-[#bfb199]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedIso(isExpanded ? null : item.iso)}
                  className="flex w-full flex-col gap-3 p-4 text-left sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-hand text-xl font-bold tabular-nums ${
                        isFirst
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "border border-[#d2c5ae] bg-[#fffdf8] text-stone-800"
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-[#1f1a15]">
                          {meta.weekdayLong}, {meta.dayMonthLabel}
                        </span>
                        <span className="rounded-md border border-[#d6cab6] bg-[#fffdf8] px-2 py-0.5 text-xs font-bold text-stone-600">
                          KW {meta.week}
                        </span>
                        {isFirst && (
                          <span className="rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                            Favorit
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-3.5 text-sm text-stone-700">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                          <Check className="h-4 w-4" />
                          <span className="tabular-nums">{item.goodCount}</span>{" "}
                          passt gut
                        </span>
                        {item.maybeCount > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                            <Clock className="h-4 w-4" />
                            <span className="tabular-nums">
                              {item.maybeCount}
                            </span>{" "}
                            notfalls
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:min-w-[220px] sm:justify-end">
                    <div className="flex-1 sm:w-36 sm:flex-none">
                      <div className="h-3.5 w-full overflow-hidden rounded-full border border-[#d6cab6] bg-[#efe7d8]">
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

                    <div className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-800 tabular-nums">
                      <Users className="h-4 w-4 text-stone-500" />
                      {item.totalAvailable}/{participantCount}
                    </div>

                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-stone-500" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-stone-500" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-dashed border-[#d6cab6] px-4 py-3.5 text-sm">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <span className="font-bold text-emerald-800">
                          Passt mir gut ({item.goodCount}):
                        </span>
                        <p className="mt-1 text-stone-700">
                          {item.goodNames.length > 0
                            ? item.goodNames.join(", ")
                            : "—"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold text-amber-800">
                          Wenn es nicht anders geht ({item.maybeCount}):
                        </span>
                        <p className="mt-1 text-stone-700">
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
