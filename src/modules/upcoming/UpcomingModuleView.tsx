"use client";

import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { ModuleIcon } from "@/components/ModuleIcon";
import type { PartyModuleDefinition } from "@/modules/types";

interface UpcomingModuleViewProps {
  module: PartyModuleDefinition;
  onBackToActive: () => void;
}

export function UpcomingModuleView({
  module,
  onBackToActive,
}: UpcomingModuleViewProps) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            {module.phaseLabel}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <ModuleIcon name={module.icon} className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {module.title}
              </h2>
              <p className="text-sm text-slate-500">{module.description}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToActive}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Zur Terminfindung
        </button>
      </div>

      {module.plannedFeatures && module.plannedFeatures.length > 0 && (
        <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50/70 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Geplante Funktionen sobald der Termin steht
          </h3>
          <ul className="mt-3 space-y-2.5">
            {module.plannedFeatures.map((feat) => (
              <li
                key={feat}
                className="flex items-start gap-2.5 text-sm text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
