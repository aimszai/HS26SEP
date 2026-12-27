export type ModuleId =
  | "termin"
  | "teilnahme"
  | "fahrgemeinschaften"
  | "mitbringliste";

export type ModuleStatus = "active" | "planned";

export type ModuleIconName = "calendar" | "clock" | "car" | "shopping-bag";

export interface PartyModuleDefinition {
  id: ModuleId;
  title: string;
  shortTitle: string;
  description: string;
  icon: ModuleIconName;
  status: ModuleStatus;
  phaseLabel: string;
  /** Preview bullet points shown for planned modules */
  plannedFeatures?: string[];
  /** Suggested Redis namespace used once activated */
  storageNamespace: string;
}
