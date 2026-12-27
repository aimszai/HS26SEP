"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  Database,
  PartyPopper,
  Share2,
  Users,
} from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import type { DatabaseHealth } from "@/lib/storage";
import { PARTY_MODULES } from "@/modules/registry";
import type { ModuleId } from "@/modules/types";
import { TerminModule } from "@/modules/termin/components/TerminModule";
import type { ParticipantVote } from "@/modules/termin/types";
import { ModuleIcon } from "./ModuleIcon";

interface AppShellProps {
  initialVotes: ParticipantVote[];
  initialDbHealth: DatabaseHealth;
}

export function AppShell({
  initialVotes,
  initialDbHealth,
}: AppShellProps) {
  const activeModules = PARTY_MODULES.filter((m) => m.status === "active");
  const [activeModuleId, setActiveModuleId] = useState<ModuleId>(
    activeModules[0]?.id ?? "termin"
  );
  const [participantCount, setParticipantCount] = useState(initialVotes.length);
  const [dbHealth, setDbHealth] = useState<DatabaseHealth>(initialDbHealth);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const dbBadgeStyles =
    dbHealth.status === "connected"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : dbHealth.status === "local"
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-rose-200 bg-rose-50 text-rose-800";

  const dbDotStyles =
    dbHealth.status === "connected"
      ? "bg-emerald-500"
      : dbHealth.status === "local"
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Atmospheric subtle top gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-100/60 via-emerald-50/30 to-transparent"
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        {/* Hero / Event Header */}
        <header className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700 sm:text-sm">
                  <PartyPopper className="h-4 w-4" />
                  {EVENT_CONFIG.badge}
                </span>

                {/* Compact Database Connection Status Indicator */}
                <span
                  title={dbHealth.detail ?? dbHealth.label}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${dbBadgeStyles}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${dbDotStyles}`}
                    aria-hidden="true"
                  />
                  <Database className="h-3.5 w-3.5 opacity-80" />
                  <span>{dbHealth.label}</span>
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {EVENT_CONFIG.title}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                {EVENT_CONFIG.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-sm font-medium text-slate-700">
                <span className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2">
                  <CalendarDays className="h-4 w-4 text-indigo-600" />
                  {EVENT_CONFIG.confirmedDate ?? EVENT_CONFIG.semesterLabel}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 tabular-nums">
                  <Users className="h-4 w-4 text-emerald-600" />
                  {participantCount}{" "}
                  {participantCount === 1 ? "Stimme" : "Stimmen"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3 text-base font-bold transition ${
                copied
                  ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 bg-white text-slate-800 shadow-xs hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-900"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-5 w-5" />
                  Link kopiert!
                </>
              ) : (
                <>
                  <Share2 className="h-5 w-5" />
                  Link teilen
                </>
              )}
            </button>
          </div>

          {dbHealth.status === "error" && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">
                  Verbindung zur Upstash-Datenbank fehlgeschlagen
                </p>
                {dbHealth.detail && (
                  <p className="mt-0.5 text-xs text-rose-700">
                    {dbHealth.detail}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Modular Navigation Bar – automatically appears once multiple modules are active */}
          {activeModules.length > 1 && (
            <nav
              aria-label="Organisations-Module"
              className="mt-6 flex gap-2.5 overflow-x-auto border-t border-slate-100 pt-4 pb-1"
            >
              {activeModules.map((mod) => {
                const isSelected = mod.id === activeModuleId;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveModuleId(mod.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-xs"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <ModuleIcon name={mod.icon} className="h-4 w-4 shrink-0" />
                    <span>{mod.title}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </header>

        {/* Active Module Viewport */}
        <main className="mt-6">
          <TerminModule
            initialVotes={initialVotes}
            onVotesChange={(next) => setParticipantCount(next.length)}
            onDbHealthChange={setDbHealth}
          />
        </main>

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-200/70 pt-6 text-center text-xs text-slate-400">
          HS26 After-Exam Party · Terminfindung KW 6–8
        </footer>
      </div>
    </div>
  );
}
