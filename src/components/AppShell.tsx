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
      ? "border-emerald-300 bg-emerald-50/90 text-emerald-900"
      : dbHealth.status === "local"
      ? "border-amber-300 bg-amber-50/90 text-amber-900"
      : "border-rose-300 bg-rose-50/90 text-rose-900";

  const dbDotStyles =
    dbHealth.status === "connected"
      ? "bg-emerald-500"
      : dbHealth.status === "local"
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <div className="min-h-screen text-[#231f1a]">
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-7 sm:px-6 lg:px-8">
        {/* Handmade Paper Header Card with subtle Washi-Tape accent */}
        <header className="paper-card relative rounded-2xl p-5 sm:p-8">
          {/* Decorative masking/washi tape on top edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 left-8 h-6 w-24 -rotate-2 rounded-xs border border-amber-300/60 bg-amber-200/70 shadow-2xs backdrop-blur-xs"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 right-10 hidden h-6 w-20 rotate-2 rounded-xs border border-emerald-300/60 bg-emerald-200/60 shadow-2xs sm:block"
          />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-[#f6efe2] px-3.5 py-1 text-xs font-bold text-stone-800 sm:text-sm">
                  <PartyPopper className="h-4 w-4 text-amber-700" />
                  {EVENT_CONFIG.badge}
                </span>

                {/* Compact Database Connection Status Indicator */}
                <span
                  title={dbHealth.detail ?? dbHealth.label}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${dbBadgeStyles}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${dbDotStyles}`}
                    aria-hidden="true"
                  />
                  <Database className="h-3.5 w-3.5 opacity-80" />
                  <span>{dbHealth.label}</span>
                </span>
              </div>

              <div className="inline-block">
                <h1 className="font-hand text-4xl font-bold tracking-wide text-[#1f1a15] sm:text-5xl">
                  {EVENT_CONFIG.title}
                </h1>
                {/* Hand-drawn ink underline */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 260 12"
                  className="-mt-1 h-3 w-full max-w-[260px] text-amber-500/80"
                  fill="none"
                >
                  <path
                    d="M3 8.5C68 3 160 2.5 257 7.5"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="max-w-2xl text-sm leading-relaxed text-stone-700 sm:text-base">
                {EVENT_CONFIG.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-sm font-semibold text-stone-800">
                <span className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-[#f7f2e8] px-3.5 py-2">
                  <CalendarDays className="h-4 w-4 text-amber-700" />
                  {EVENT_CONFIG.confirmedDate ?? EVENT_CONFIG.semesterLabel}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-[#f7f2e8] px-3.5 py-2 tabular-nums">
                  <Users className="h-4 w-4 text-emerald-700" />
                  {participantCount}{" "}
                  {participantCount === 1 ? "Stimme" : "Stimmen"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3 text-base font-bold transition ${
                copied
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-[2px_3px_0_#059669]"
                  : "border-[#2c2620] bg-[#fffdf8] text-[#231f1a] shadow-[3px_3px_0_#2c2620] hover:-translate-y-0.5 hover:bg-[#f7efe0] active:translate-y-0"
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
            <div className="mt-5 flex items-start gap-3 rounded-xl border-2 border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">
                  Verbindung zur Upstash-Datenbank fehlgeschlagen
                </p>
                {dbHealth.detail && (
                  <p className="mt-0.5 text-xs text-rose-800">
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
              className="mt-6 flex gap-2.5 overflow-x-auto border-t border-dashed border-stone-300 pt-4 pb-1"
            >
              {activeModules.map((mod) => {
                const isSelected = mod.id === activeModuleId;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveModuleId(mod.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition ${
                      isSelected
                        ? "border-[#2c2620] bg-[#2c2620] text-[#fffdf8]"
                        : "border-stone-300 bg-[#fffdf8] text-stone-800 hover:border-[#2c2620]"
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
        <main className="mt-7">
          <TerminModule
            initialVotes={initialVotes}
            onVotesChange={(next) => setParticipantCount(next.length)}
            onDbHealthChange={setDbHealth}
          />
        </main>

        {/* Footer */}
        <footer className="mt-12 border-t border-dashed border-stone-300 pt-6 text-center font-hand text-lg text-stone-500">
          HS26 After-Exam Party · Handgemachter Terminkalender (KW 6–8)
        </footer>
      </div>
    </div>
  );
}
