/**
 * Civil-date helpers and Intl resolution for the calendar family.
 *
 * A calendar day is a civil date, not an instant. Every formatter therefore
 * runs in UTC and every date is built from UTC parts, so a timezone never
 * shifts a day and a DST boundary never changes a grid.
 *
 * The grid is always Gregorian. A locale that defaults to another calendar
 * (for example `fa-IR` or `ar-SA`) is forced to `ca-gregory`; the numbering
 * system, the week start, the weekend and the text direction still come from
 * the locale.
 */

export interface CivilDate {
  year: number;
  month: number;
  day: number;
}

export interface CivilMonth {
  year: number;
  month: number;
}

export interface WeekInfo {
  /** 0 = Sunday .. 6 = Saturday. */
  firstDay: number;
  /** 0 = Sunday .. 6 = Saturday. */
  weekend: Set<number>;
}

export interface CalendarIntl {
  /** Canonical locale with the Gregorian calendar. */
  locale: string;
  direction: "ltr" | "rtl";
  firstDay: number;
  weekend: Set<number>;
  title: Intl.DateTimeFormat;
  weekdayShort: Intl.DateTimeFormat;
  weekdayLong: Intl.DateTimeFormat;
  dayNumber: Intl.DateTimeFormat;
  dayLabel: Intl.DateTimeFormat;
  monthName: Intl.DateTimeFormat;
  monthShort: Intl.DateTimeFormat;
  number: Intl.NumberFormat;
  paddedNumber: Intl.NumberFormat;
  hourCycle: "h12" | "h23";
  periodNames: { am: string; pm: string };
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_MONTH = /^(\d{4})-(\d{2})$/;
const RTL_LANGUAGES = new Set([
  "ar",
  "arc",
  "ckb",
  "dv",
  "fa",
  "he",
  "khw",
  "ks",
  "ku",
  "ps",
  "sd",
  "ug",
  "ur",
  "yi",
]);

type LocaleWithInfo = Intl.Locale & {
  weekInfo?: { firstDay: number; weekend: number[] };
  getWeekInfo?: () => { firstDay: number; weekend: number[] };
  textInfo?: { direction: "ltr" | "rtl" };
  getTextInfo?: () => { direction: "ltr" | "rtl" };
};

const pad = (value: number): string => String(value).padStart(2, "0");

function documentLanguage(): string {
  if (typeof document === "undefined") return "";
  return document.documentElement?.lang ?? "";
}

function navigatorLanguage(): string {
  if (typeof navigator === "undefined") return "";
  return navigator.language ?? "";
}

function runtimeLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return "en-US";
  }
}

function canonical(tag: string): string | null {
  if (!tag) return null;
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? null;
  } catch {
    return null;
  }
}

/** Resolve a locale prop, then the document, then the runtime, then en-US. */
export function resolveLocale(locale?: string): string {
  return (
    canonical(locale ?? "") ??
    canonical(documentLanguage()) ??
    canonical(navigatorLanguage()) ??
    canonical(runtimeLocale()) ??
    "en-US"
  );
}

/** Pin a locale to the Gregorian calendar while keeping its numbering system. */
export function gregorianLocale(locale?: string): string {
  const resolved = resolveLocale(locale);
  try {
    return new Intl.Locale(resolved, { calendar: "gregory" }).toString();
  } catch {
    return "en-US-u-ca-gregory";
  }
}

/** Week start and weekend for a locale. Intl uses 1 = Monday .. 7 = Sunday. */
export function weekInfoFor(locale: string): WeekInfo {
  try {
    const resolved = new Intl.Locale(locale) as LocaleWithInfo;
    const info = resolved.weekInfo ?? resolved.getWeekInfo?.();
    if (info) {
      const firstDay = info.firstDay % 7;
      return {
        firstDay: Number.isFinite(firstDay) ? firstDay : 1,
        weekend: new Set(info.weekend.map((day) => day % 7)),
      };
    }
  } catch {
    // Fall through to the ISO default.
  }
  return { firstDay: 1, weekend: new Set([0, 6]) };
}

/** Text direction from Intl, with a language fallback for older engines. */
export function textDirection(locale: string): "ltr" | "rtl" {
  try {
    const resolved = new Intl.Locale(locale) as LocaleWithInfo;
    const info = resolved.textInfo ?? resolved.getTextInfo?.();
    if (info?.direction === "rtl" || info?.direction === "ltr") return info.direction;
  } catch {
    // Fall through.
  }
  const language = locale.split("-")[0]?.toLowerCase() ?? "";
  return RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
}

/** Hour cycle for a locale: 12-hour with a day period, or 24-hour. */
function hourCycleFor(locale: string): "h12" | "h23" {
  try {
    const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return cycle === "h11" || cycle === "h12" ? "h12" : "h23";
  } catch {
    return "h23";
  }
}

function periodName(locale: string, hour: number, fallback: string): string {
  try {
    const parts = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      hour12: true,
      timeZone: "UTC",
    }).formatToParts(new Date(Date.UTC(2024, 0, 1, hour)));
    return parts.find((part) => part.type === "dayPeriod")?.value ?? fallback;
  } catch {
    return fallback;
  }
}

/** All formatters a calendar needs, built once per locale. */
export function createCalendarIntl(locale?: string): CalendarIntl {
  const resolved = gregorianLocale(locale);
  const week = weekInfoFor(resolved);
  const base: Intl.DateTimeFormatOptions = { timeZone: "UTC" };
  const build = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
    try {
      return new Intl.DateTimeFormat(resolved, { ...base, ...options });
    } catch {
      return new Intl.DateTimeFormat("en-US-u-ca-gregory", { ...base, ...options });
    }
  };

  const number = (() => {
    try {
      return new Intl.NumberFormat(resolved, { useGrouping: false });
    } catch {
      return new Intl.NumberFormat("en-US", { useGrouping: false });
    }
  })();

  const paddedNumber = (() => {
    try {
      return new Intl.NumberFormat(resolved, {
        minimumIntegerDigits: 2,
        useGrouping: false,
      });
    } catch {
      return new Intl.NumberFormat("en-US", {
        minimumIntegerDigits: 2,
        useGrouping: false,
      });
    }
  })();

  return {
    locale: resolved,
    direction: textDirection(resolved),
    firstDay: week.firstDay,
    weekend: week.weekend,
    title: build({ month: "long", year: "numeric" }),
    weekdayShort: build({ weekday: "short" }),
    weekdayLong: build({ weekday: "long" }),
    dayNumber: build({ day: "numeric" }),
    dayLabel: build({ dateStyle: "full" }),
    monthName: build({ month: "long" }),
    monthShort: build({ month: "short" }),
    number,
    paddedNumber,
    hourCycle: hourCycleFor(resolved),
    periodNames: {
      am: periodName(resolved, 9, "AM"),
      pm: periodName(resolved, 21, "PM"),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Civil date maths                                                            */
/* -------------------------------------------------------------------------- */

export const DAY_MS = 86_400_000;

export function daysInMonth(year: number, month: number): number {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month, 0);
  return date.getUTCDate();
}

export function civilToUTC(date: CivilDate): number {
  const value = new Date(0);
  value.setUTCHours(0, 0, 0, 0);
  value.setUTCFullYear(date.year, date.month - 1, date.day);
  return value.getTime();
}

export function utcToCivil(value: number): CivilDate {
  const date = new Date(value);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

export function addDays(value: number, days: number): number {
  return value + days * DAY_MS;
}

export function weekdayOf(value: number): number {
  return new Date(value).getUTCDay();
}

export function addMonths(year: number, month: number, delta: number): CivilMonth {
  const total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12;
  return { year: nextYear, month: nextMonth + 1 };
}

export function parseISODate(value: string | null | undefined): CivilDate | null {
  if (!value) return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function parseISOMonth(value: string | null | undefined): CivilMonth | null {
  if (!value) return null;
  const match = ISO_MONTH.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function toISODate(date: CivilDate): string {
  return `${String(date.year).padStart(4, "0")}-${pad(date.month)}-${pad(date.day)}`;
}

export function toISOMonth(year: number, month: number): string {
  return `${String(year).padStart(4, "0")}-${pad(month)}`;
}

/** Today as a civil date in `timeZone`, or in the runtime zone when empty. */
export function todayISO(timeZone?: string): string {
  const now = new Date();
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(now);
      const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? "";
      const year = get("year");
      const month = get("month");
      const day = get("day");
      if (year && month && day) return `${year}-${month}-${day}`;
    } catch {
      // An invalid zone falls back to the runtime zone.
    }
  }
  return `${String(now.getFullYear()).padStart(4, "0")}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}`;
}

/** Format a civil ISO date in a locale. Always Gregorian, always UTC. */
export function formatCivilDate(
  iso: string,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): string {
  const date = parseISODate(iso);
  if (!date) return iso;
  try {
    return new Intl.DateTimeFormat(gregorianLocale(locale), {
      ...options,
      timeZone: "UTC",
    }).format(new Date(civilToUTC(date)));
  } catch {
    return iso;
  }
}
