export interface PollDateOption {
  /** ISO date string YYYY-MM-DD */
  iso: string;
  /** ISO calendar week number (e.g. 6, 7, 8) */
  week: number;
  /** Short German weekday (Mo, Di, ...) */
  weekdayShort: string;
  /** Full German weekday (Montag, Dienstag, ...) */
  weekdayLong: string;
  /** Formatted short date (e.g. "08.02.") */
  shortLabel: string;
  /** Formatted readable date (e.g. "8. Feb") */
  dayMonthLabel: string;
  /** Day of month number */
  dayOfMonth: number;
  /** True for Saturday & Sunday */
  isWeekend: boolean;
  /** True for Friday or Saturday (typical party evenings) */
  isPartyEvening: boolean;
}

export interface EventConfig {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  semesterLabel: string;
  pollDescription: string;
  /** Once a final date is decided, set it here for upcoming modules */
  confirmedDate: string | null;
  confirmedLocation: string | null;
  weeks: number[];
  dates: PollDateOption[];
}

const WEEKDAYS_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;
const WEEKDAYS_LONG = [
  "Sonntag",
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
] as const;
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mär",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Dez",
] as const;

function buildDateRange(startIso: string, count: number, startWeek: number): PollDateOption[] {
  const [year, month, day] = startIso.split("-").map(Number);
  const dates: PollDateOption[] = [];

  for (let i = 0; i < count; i++) {
    const d = new Date(Date.UTC(year, month - 1, day + i));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    const dom = d.getUTCDate();
    const dow = d.getUTCDay();
    const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(dom).padStart(2, "0")}`;
    const week = startWeek + Math.floor(i / 7);

    dates.push({
      iso,
      week,
      weekdayShort: WEEKDAYS_SHORT[dow],
      weekdayLong: WEEKDAYS_LONG[dow],
      shortLabel: `${String(dom).padStart(2, "0")}.${String(m + 1).padStart(2, "0")}.`,
      dayMonthLabel: `${dom}. ${MONTHS_SHORT[m]}`,
      dayOfMonth: dom,
      isWeekend: dow === 0 || dow === 6,
      isPartyEvening: dow === 5 || dow === 6,
    });
  }

  return dates;
}

/**
 * Central event configuration.
 * Update this file when setting the final date/location or reusing for future events.
 */
export const EVENT_CONFIG: EventConfig = {
  id: "hs26sep",
  title: "After-Exam Party",
  badge: "HS26 · Nach den Prüfungen",
  subtitle:
    "Lass uns gemeinsam den besten Termin in KW 6–8 finden! Wähle einfach einen Stift und streiche deine möglichen Tage direkt im Kalender an.",
  semesterLabel: "KW 6–8 · 8.–28. Februar 2027",
  pollDescription:
    "Wähle unten einen Stift und klicke oder ziehe über die Tage im Kalender. Unmarkierte Tage zählen als «Geht nicht».",
  confirmedDate: null,
  confirmedLocation: null,
  weeks: [6, 7, 8],
  // ISO CW6–CW8 of 2027: Monday 2027-02-08 through Sunday 2027-02-28 (21 days)
  dates: buildDateRange("2027-02-08", 21, 6),
};

export const VALID_DATE_SET = new Set(EVENT_CONFIG.dates.map((d) => d.iso));
