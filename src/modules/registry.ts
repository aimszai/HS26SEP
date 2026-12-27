import type { PartyModuleDefinition } from "./types";

/**
 * Central module registry for the HS26 After-Exam Party platform.
 *
 * To activate a new module later:
 * 1. Implement its folder under `src/modules/<module-id>/` (types, service, components)
 * 2. Add its API route under `src/app/api/modules/<module-id>/route.ts`
 * 3. Switch `status` from "planned" to "active" below and wire its component in `AppShell.tsx`
 */
export const PARTY_MODULES: PartyModuleDefinition[] = [
  {
    id: "termin",
    title: "Terminfindung",
    shortTitle: "Termin",
    description:
      "Gemeinsam den besten Tag in KW 6–8 (8.–28. Feb 2027) abstimmen.",
    icon: "calendar",
    status: "active",
    phaseLabel: "Schritt 1 · Aktiv",
    storageNamespace: "termin:votes",
  },
  {
    id: "teilnahme",
    title: "Wer kommt wann?",
    shortTitle: "Anwesenheit",
    description:
      "Definitive Zusagen, ungefähre Ankunftszeit und ob jemand übernachtet.",
    icon: "clock",
    status: "planned",
    phaseLabel: "Schritt 2 · Geplant",
    plannedFeatures: [
      "Zu- und Absagen nach fixem Datum",
      "Ankunfts- & ungefähre Abreisezeit angeben",
      "Übersicht, wie viele Personen insgesamt kommen",
    ],
    storageNamespace: "teilnahme:entries",
  },
  {
    id: "fahrgemeinschaften",
    title: "Fahrgemeinschaften",
    shortTitle: "Fahren",
    description:
      "Plätze im Auto anbieten, Abfahrtsorte koordinieren und Mitfahrgelegenheiten finden.",
    icon: "car",
    status: "planned",
    phaseLabel: "Schritt 3 · Geplant",
    plannedFeatures: [
      "Autos mit freien Plätzen & Abfahrtsort eintragen",
      "Mit einem Klick als Mitfahrer:in einbuchen",
      "Hin- und Rückfahrt getrennt koordinierbar",
    ],
    storageNamespace: "fahrgemeinschaften:rides",
  },
  {
    id: "mitbringliste",
    title: "Wer bringt was mit?",
    shortTitle: "Mitbringen",
    description:
      "Getränke, Snacks, Musikbox oder Spiele aufteilen, damit nichts doppelt oder vergessen wird.",
    icon: "shopping-bag",
    status: "planned",
    phaseLabel: "Schritt 4 · Geplant",
    plannedFeatures: [
      "Kategorien für Getränke, Essen, Snacks & Equipment",
      "Offene Wünsche vorschlagen und direkt übernehmen",
      "Mengen und Allergien/Vegi-Hinweise vermerken",
    ],
    storageNamespace: "mitbringliste:items",
  },
];

export function getModuleById(id: string): PartyModuleDefinition | undefined {
  return PARTY_MODULES.find((m) => m.id === id);
}
