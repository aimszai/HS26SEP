"use client";

import { useState } from "react";
import { CalendarDays, Check, Lock, PartyPopper, Share2, Users } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import type { StorageMode } from "@/lib/storage";
import { PARTY_MODULES } from "@/modules/registry";
import type { ModuleId } from "@/modules/types";
import { TerminModule } from "@/modules/termin/components/TerminModule";
import type { ParticipantVote } from "@/modules/termin/types";
import { UpcomingModuleView } from "@/modules/upcoming/UpcomingModuleView";
import { ModuleIcon } from "./ModuleIcon";

interface AppShellProps {
  initialVotes: ParticipantVote[];
  initialStorageMode: StorageMode;
}

export function AppShell({
  initialVotes,
  initialStorageMode,
}: AppShellProps) {
  const [activeModuleId, setActiveModuleId] = useState<ModuleId>("termin");
  const [participantCount, setParticipantCount] = useState(initialVotes.length);
  const [copied, setCopied] = useState(false);

  const activeModule =
    PARTY_MODULES.find((m) => m.id === activeModuleId) ?? PARTY_MODULES[0];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Atmospheric subtle top gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-100/60 via-emerald-50/30 to-transparent"
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        {/* Hero / Event Header */}
        <header className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-xs font-semibold text-indigo-700">
                <PartyPopper className="h-3.5 w-3.5" />
                {EVENT_CONFIG.badge}
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {EVENT_CONFIG.title}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                {EVENT_CONFIG.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-700">
                  <CalendarDays className="h-3.5 w-3.5 text-indigo-600" />
                  {EVENT_CONFIG.confirmedDate ?? EVENT_CONFIG.semesterLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-700 tabular-nums">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  {participantCount}{" "}
                  {participantCount === 1 ? "Stimme" : "Stimmen"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                copied
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Link kopiert!
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Link teilen
                </>
              )}
            </button>
          </div>

          {/* Modular Navigation Bar */}
          <nav
            aria-label="Organisations-Module"
            className="mt-6 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4 pb-1"
          >
            {PARTY_MODULES.map((mod) => {
              const isSelected = mod.id === activeModuleId;
              const isPlanned = mod.status === "planned";

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModuleId(mod.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : isPlanned
                      ? "border border-dashed border-slate-200 bg-slate-50/70 text-slate-500 hover:border-slate-300 hover:bg-slate-100/80 hover:text-slate-700"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <ModuleIcon name={mod.icon} className="h-4 w-4 shrink-0" />
                  <span>{mod.title}</span>
                  {isPlanned && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        isSelected
                          ? "bg-white/15 text-slate-200"
                          : "bg-slate-200/70 text-slate-500"
                      }`}
                    >
                      <Lock className="h-2.5 w-2.5" />
                      Bald
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Active Module Viewport */}
        <main className="mt-6">
          {activeModule.id === "termin" ? (
            <TerminModule
              initialVotes={initialVotes}
              initialStorageMode={initialStorageMode}
              onVotesChange={(next) => setParticipantCount(next.length)}
            />
          ) : (
            <UpcomingModuleView
              module={activeModule}
              onBackToActive={() => setActiveModuleId("termin")}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-200/70 pt-6 text-center text-xs text-slate-400">
          HS26 After-Exam Party · Modular aufgebaut für Terminfindung,
          Anwesenheit, Fahrgemeinschaften & Mitbringliste.
        </footer>
      </div>
    </div>
  );
}
