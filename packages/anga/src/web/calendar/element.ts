import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { calendarManifest } from "./manifest.ts";
import {
  addDays,
  addMonths,
  civilToUTC,
  createCalendarIntl,
  daysInMonth,
  parseISODate,
  parseISOMonth,
  todayISO,
  toISODate,
  toISOMonth,
  utcToCivil,
  weekdayOf,
  type CalendarIntl,
  type CivilDate,
} from "./intl.ts";

type View = "day" | "month" | "year";
type Precision = View;

const VIEW_ORDER: Record<View, number> = { day: 0, month: 1, year: 2 };

interface DayCell {
  /** UTC midnight for the civil date. */
  ms: number;
  iso: string;
  /** The day number in the locale's numbering system. */
  number: string;
  /** Full localized date for the accessible name. */
  label: string;
  outside: boolean;
  today: boolean;
  disabled: boolean;
  selected: boolean;
  weekend: boolean;
  /** Part of the range layer set by a range picker. */
  inRange: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
}

interface TimeParts {
  hour: number;
  minute: number;
  second: number;
}

function normalizeView(value: string): View {
  return value === "month" || value === "year" ? value : "day";
}

function normalizePrecision(value: string): Precision {
  return value === "month" || value === "year" ? value : "day";
}

function clampViewForPrecision(view: View, precision: Precision): View {
  return VIEW_ORDER[view] < VIEW_ORDER[precision] ? precision : view;
}

function normalizeFirstDay(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return ((Math.trunc(value) % 7) + 7) % 7;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function parseYear(value: string | null | undefined): number | null {
  if (!value || !/^\d{4}$/.test(value)) return null;
  return Number(value);
}

function parseTime(value: string): TimeParts {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value ?? "");
  if (!match) return { hour: 0, minute: 0, second: 0 };
  return {
    hour: clamp(Number(match[1]), 0, 23),
    minute: clamp(Number(match[2]), 0, 59),
    second: match[3] ? clamp(Number(match[3]), 0, 59) : 0,
  };
}

function timeToString(parts: TimeParts, withSeconds: boolean): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(parts.hour)}:${pad(parts.minute)}${withSeconds ? `:${pad(parts.second)}` : ""}`;
}

function steppedValues(max: number, step: number, current: number): number[] {
  const stride = Math.max(1, Math.trunc(step) || 1);
  const values = new Set<number>();
  for (let value = 0; value <= max; value += stride) values.add(value);
  values.add(clamp(current, 0, max));
  return [...values].sort((left, right) => left - right);
}

/**
 * A calendar with day, month and year views, an optional time row and Intl
 * locale data.
 *
 * The grid is Gregorian and every date is a civil date built from UTC parts, so
 * a timezone or a DST boundary never moves a cell. Locale data comes from
 * `Intl`: the week start, the weekend, the text direction, the month and
 * weekday names and the digits. A locale that defaults to another calendar
 * (`fa-IR`, `ar-SA`) is pinned to Gregory.
 *
 * The day view uses a roving tabindex on real day buttons. The month and year
 * views use the same roving model on 12 month cells and 10 year cells. The
 * title drills up: day to month, month to year.
 */
export class AngaCalendar extends AngaElement {
  static override manifest = calendarManifest;

  static override properties = {
    value: { type: String },
    month: { type: String, attribute: false },
    min: { type: String },
    max: { type: String },
    firstDayOfWeek: { type: Number, attribute: "first-day-of-week" },
    locale: { type: String },
    timeZone: { type: String, attribute: "time-zone" },
    today: { type: String },
    showOutsideDays: { type: Boolean, attribute: "show-outside-days" },
    fixedWeeks: { type: Boolean, attribute: "fixed-weeks" },
    disabledDates: { type: Array, attribute: false },
    rangeStart: { type: String, attribute: "range-start" },
    rangeEnd: { type: String, attribute: "range-end" },
    rangeHover: { type: String, attribute: "range-hover" },
    label: { type: String },
    previousLabel: { type: String, attribute: "previous-label" },
    nextLabel: { type: String, attribute: "next-label" },
    disabled: { type: Boolean, reflect: true },
    precision: { type: String, reflect: true },
    view: { type: String, reflect: true },
    drill: { type: Boolean },
    withTime: { type: Boolean, attribute: "with-time" },
    time: { type: String },
    showSeconds: { type: Boolean, attribute: "show-seconds" },
    minuteStep: { type: Number, attribute: "minute-step" },
    secondStep: { type: Number, attribute: "second-step" },
    hourCycle: { type: String, attribute: "hour-cycle" },
    timeLabel: { type: String, attribute: "time-label" },
    hourLabel: { type: String, attribute: "hour-label" },
    minuteLabel: { type: String, attribute: "minute-label" },
    secondLabel: { type: String, attribute: "second-label" },
    periodLabel: { type: String, attribute: "period-label" },
  };

  declare value: string;
  declare month: string;
  declare min: string;
  declare max: string;
  declare firstDayOfWeek: number;
  declare locale: string;
  declare timeZone: string;
  declare today: string;
  declare showOutsideDays: boolean;
  declare fixedWeeks: boolean;
  declare disabledDates: string[];
  declare rangeStart: string;
  declare rangeEnd: string;
  declare rangeHover: string;
  declare label: string;
  declare previousLabel: string;
  declare nextLabel: string;
  declare disabled: boolean;
  declare precision: Precision;
  declare view: View;
  declare drill: boolean;
  declare withTime: boolean;
  declare time: string;
  declare showSeconds: boolean;
  declare minuteStep: number;
  declare secondStep: number;
  declare hourCycle: string;
  declare timeLabel: string;
  declare hourLabel: string;
  declare minuteLabel: string;
  declare secondLabel: string;
  declare periodLabel: string;

  private intl: CalendarIntl | null = null;
  private viewYear: number;
  private viewMonth: number;
  private focusISO: string;
  private monthFocus: number;
  private yearFocus: number;
  private decadeStart: number;
  private pendingFocus = false;
  private ready = false;
  private lastAppliedView: View | null = null;
  private lastAppliedPrecision: Precision | null = null;
  private readonly titleId: string;

  constructor() {
    super();
    const now = new Date();
    this.titleId = `${nextId("anga-calendar")}-title`;
    this.value = "";
    this.month = "";
    this.min = "";
    this.max = "";
    this.firstDayOfWeek = -1;
    this.locale = "";
    this.timeZone = "";
    this.today = "";
    this.showOutsideDays = true;
    this.fixedWeeks = false;
    this.disabledDates = [];
    this.rangeStart = "";
    this.rangeEnd = "";
    this.rangeHover = "";
    this.label = "Calendar";
    this.previousLabel = "Previous";
    this.nextLabel = "Next";
    this.disabled = false;
    this.precision = "day";
    this.view = "day";
    this.drill = true;
    this.withTime = false;
    this.time = "00:00";
    this.showSeconds = false;
    this.minuteStep = 1;
    this.secondStep = 1;
    this.hourCycle = "auto";
    this.timeLabel = "Time";
    this.hourLabel = "Hour";
    this.minuteLabel = "Minute";
    this.secondLabel = "Second";
    this.periodLabel = "AM/PM";
    this.viewYear = now.getFullYear();
    this.viewMonth = now.getMonth() + 1;
    this.monthFocus = this.viewMonth;
    this.yearFocus = this.viewYear;
    this.decadeStart = Math.floor(this.viewYear / 10) * 10;
    this.focusISO = toISODate({
      year: this.viewYear,
      month: this.viewMonth,
      day: now.getDate(),
    });
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      [hidden] {
        display: none !important;
      }

      .calendar {
        inline-size: var(--anga-calendar-width, 18rem);
        padding: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
        margin-block-end: var(--anga-space-2, 0.5rem);
      }

      .title {
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        line-height: 1.3;
        white-space: nowrap;
      }

      .title-button {
        padding: var(--anga-space-1, 0.25rem) var(--anga-space-2, 0.5rem);
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        cursor: pointer;
      }

      .title-button:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .nav {
        display: flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
      }

      .nav-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 1.75rem;
        block-size: 1.75rem;
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: inherit;
        cursor: pointer;
      }

      .nav-button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .nav-button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      :host([dir="rtl"]) .nav-button svg {
        transform: scaleX(-1);
      }

      .grid {
        inline-size: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }

      .weekday {
        padding: var(--anga-space-1, 0.25rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 500;
        text-align: center;
      }

      .day {
        padding: 0;
        text-align: center;
      }

      .day button {
        inline-size: var(--anga-calendar-cell-size, 2rem);
        block-size: var(--anga-calendar-cell-size, 2rem);
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1;
        cursor: pointer;
      }

      .day.empty {
        block-size: var(--anga-calendar-cell-size, 2rem);
      }

      .day button:hover:not(:disabled),
      .view-cell button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .day button:disabled,
      .view-cell button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .day[data-weekend] button:not(:disabled) {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .day.outside button {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .day.today button {
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 0.15em;
      }

      .day[aria-selected="true"] button,
      .view-cell[aria-selected="true"] button {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, #fff);
      }

      .day[data-in-range],
      .view-cell[data-in-range] {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .day[data-in-range]:not([data-range-start]):not([data-range-end]) button,
      .view-cell[data-in-range]:not([data-range-start]):not([data-range-end]) button {
        background: transparent;
        color: inherit;
      }

      .day[data-range-start],
      .day[data-range-end],
      .view-cell[data-range-start],
      .view-cell[data-range-end] {
        background: transparent;
      }

      .day[data-range-preview] button,
      .view-cell[data-range-preview] button {
        outline: 1px dashed var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        outline-offset: -1px;
      }

      .day button:focus-visible,
      .view-cell button:focus-visible,
      .title-button:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-color-ring, oklch(0.548 0.085 267.5));
        outline-offset: 1px;
      }

      .view-cell {
        padding: var(--anga-space-1, 0.25rem);
        text-align: center;
      }

      .view-cell button {
        inline-size: 100%;
        block-size: var(--anga-calendar-view-cell-size, 2.25rem);
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
      }

      .view-cell[aria-current="date"] button {
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 0.15em;
      }

      .time {
        display: flex;
        align-items: flex-end;
        flex-wrap: wrap;
        gap: var(--anga-space-2, 0.5rem);
        margin-block-start: var(--anga-space-3, 0.75rem);
        padding-block-start: var(--anga-space-2, 0.5rem);
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .time-field {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .time-field select {
        block-size: var(--anga-control-height-sm, 2rem);
        padding-inline: var(--anga-space-1, 0.25rem);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .time-field select:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-color-ring, oklch(0.548 0.085 267.5));
        outline-offset: 1px;
      }

      .time-field select:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
    `,
  ];

  /** Focus the roving button of the active view. */
  override focus(options?: FocusOptions): void {
    const button = this.renderRoot?.querySelector<HTMLButtonElement>('button[data-focus="true"]');
    if (button && !button.disabled) button.focus(options);
    else super.focus(options);
  }

  /* ---------------------------------------------------------------------- */
  /* Intl and civil-date state                                               */
  /* ---------------------------------------------------------------------- */

  private get firstDay(): number {
    if (this.firstDayOfWeek >= 0) return normalizeFirstDay(this.firstDayOfWeek);
    return this.intl?.firstDay ?? 1;
  }

  private get todayValue(): string {
    const pinned = parseISODate(this.today);
    return pinned ? toISODate(pinned) : todayISO(this.timeZone || undefined);
  }

  private get todayCivil(): CivilDate | null {
    return parseISODate(this.todayValue);
  }

  private selectedCivil(): CivilDate | null {
    if (this.precision === "year") {
      const year =
        parseYear(this.value) ??
        parseISOMonth(this.value)?.year ??
        parseISODate(this.value)?.year ??
        null;
      return year ? { year, month: 1, day: 1 } : null;
    }
    if (this.precision === "month") {
      const month = parseISOMonth(this.value) ?? parseISODate(this.value);
      return month ? { year: month.year, month: month.month, day: 1 } : null;
    }
    return parseISODate(this.value);
  }

  /** `min` and `max` accept YYYY-MM-DD, YYYY-MM or YYYY. */
  private minBoundary(): CivilDate | null {
    const day = parseISODate(this.min);
    if (day) return day;
    const month = parseISOMonth(this.min);
    if (month) return { year: month.year, month: month.month, day: 1 };
    const year = parseYear(this.min);
    return year ? { year, month: 1, day: 1 } : null;
  }

  private maxBoundary(): CivilDate | null {
    const day = parseISODate(this.max);
    if (day) return day;
    const month = parseISOMonth(this.max);
    if (month) {
      return {
        year: month.year,
        month: month.month,
        day: daysInMonth(month.year, month.month),
      };
    }
    const year = parseYear(this.max);
    return year ? { year, month: 12, day: 31 } : null;
  }

  private selectedYear(): number | null {
    return this.selectedCivil()?.year ?? null;
  }

  private get monthTitle(): string {
    const intl = this.intl;
    if (!intl) return "";
    return intl.title.format(
      new Date(civilToUTC({ year: this.viewYear, month: this.viewMonth, day: 1 })),
    );
  }

  private get viewTitle(): string {
    const intl = this.intl;
    if (!intl) return "";
    if (this.view === "day") return this.monthTitle;
    if (this.view === "month") return intl.number.format(this.viewYear);
    return `${intl.number.format(this.decadeStart)} – ${intl.number.format(this.decadeStart + 9)}`;
  }

  private get gridStartMs(): number {
    const first = civilToUTC({ year: this.viewYear, month: this.viewMonth, day: 1 });
    const offset = (weekdayOf(first) - this.firstDay + 7) % 7;
    return addDays(first, -offset);
  }

  private get cellCount(): number {
    if (this.fixedWeeks) return 42;
    const first = civilToUTC({ year: this.viewYear, month: this.viewMonth, day: 1 });
    const offset = (weekdayOf(first) - this.firstDay + 7) % 7;
    const rows = Math.ceil((offset + daysInMonth(this.viewYear, this.viewMonth)) / 7);
    return Math.max(4, rows) * 7;
  }

  private get gridEndMs(): number {
    return addDays(this.gridStartMs, this.cellCount - 1);
  }

  private buildIntl(): void {
    const intl = createCalendarIntl(this.locale);
    this.intl = intl;
    if (this.getAttribute("dir") !== intl.direction) this.setAttribute("dir", intl.direction);
  }

  /** Compare civil dates as ISO strings; the format is zero-padded. */
  private isBlocked(date: CivilDate): boolean {
    if (this.disabled) return true;
    const iso = toISODate(date);
    const min = this.minBoundary();
    if (min && iso < toISODate(min)) return true;
    const max = this.maxBoundary();
    if (max && iso > toISODate(max)) return true;
    const disabled = Array.isArray(this.disabledDates) ? this.disabledDates : [];
    return disabled.includes(iso);
  }

  /** Keep a range endpoint only when it has enough parts for the view. */
  private rangeKey(value: string | undefined, view: View): string {
    const text = (value ?? "").trim();
    if (view === "day") return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
    if (view === "month") return /^\d{4}-\d{2}(-\d{2})?$/.test(text) ? text.slice(0, 7) : "";
    return /^\d{4}(-\d{2}(-\d{2})?)?$/.test(text) ? text.slice(0, 4) : "";
  }

  /**
   * Range endpoints for a view. A start without an end uses range-hover as a
   * preview end. The result is sorted, so a reverse hover preview still paints.
   */
  private rangeKeys(view: View): {
    start: string;
    end: string;
    previewStart: boolean;
    previewEnd: boolean;
  } | null {
    let start = this.rangeKey(this.rangeStart, view);
    let end = this.rangeKey(this.rangeEnd, view);
    const hover = this.rangeKey(this.rangeHover, view);
    if (!start && !end) return null;

    let previewStart = false;
    let previewEnd = false;
    if (!end && start && hover) {
      end = hover;
      previewEnd = true;
    } else if (!start && end && hover) {
      start = hover;
      previewStart = true;
    }
    if (!start) start = end;
    if (!end) end = start;
    if (start > end) {
      [start, end] = [end, start];
      [previewStart, previewEnd] = [previewEnd, previewStart];
    }
    return { start, end, previewStart, previewEnd };
  }

  private monthBlocked(year: number, month: number): boolean {
    if (this.disabled) return true;
    const first = civilToUTC({ year, month, day: 1 });
    const last = civilToUTC({ year, month, day: daysInMonth(year, month) });
    const min = this.minBoundary();
    if (min && last < civilToUTC(min)) return true;
    const max = this.maxBoundary();
    if (max && first > civilToUTC(max)) return true;
    return false;
  }

  private yearBlocked(year: number): boolean {
    if (this.disabled) return true;
    const first = civilToUTC({ year, month: 1, day: 1 });
    const last = civilToUTC({ year, month: 12, day: 31 });
    const min = this.minBoundary();
    if (min && last < civilToUTC(min)) return true;
    const max = this.maxBoundary();
    if (max && first > civilToUTC(max)) return true;
    return false;
  }

  private decadeBlocked(start: number): boolean {
    return this.yearBlocked(start) && this.yearBlocked(start + 9);
  }

  private normalizeFocus(): void {
    const start = this.gridStartMs;
    const end = this.gridEndMs;
    const inGrid = (date: CivilDate | null): date is CivilDate => {
      if (!date) return false;
      const ms = civilToUTC(date);
      return ms >= start && ms <= end;
    };

    const focus = parseISODate(this.focusISO);
    if (inGrid(focus) && !this.isBlocked(focus)) return;

    const value = parseISODate(this.value);
    if (inGrid(value) && !this.isBlocked(value)) {
      this.focusISO = toISODate(value);
      return;
    }

    const today = this.todayCivil;
    if (inGrid(today) && !this.isBlocked(today)) {
      this.focusISO = toISODate(today);
      return;
    }

    const total = daysInMonth(this.viewYear, this.viewMonth);
    for (let day = 1; day <= total; day += 1) {
      const date = { year: this.viewYear, month: this.viewMonth, day };
      if (!this.isBlocked(date)) {
        this.focusISO = toISODate(date);
        return;
      }
    }

    this.focusISO = toISODate({ year: this.viewYear, month: this.viewMonth, day: 1 });
  }

  private ensureMonthFocus(): void {
    if (!this.monthBlocked(this.viewYear, this.monthFocus)) return;
    for (let offset = 1; offset < 12; offset += 1) {
      const before = this.monthFocus - offset;
      if (before >= 1 && !this.monthBlocked(this.viewYear, before)) {
        this.monthFocus = before;
        return;
      }
      const after = this.monthFocus + offset;
      if (after <= 12 && !this.monthBlocked(this.viewYear, after)) {
        this.monthFocus = after;
        return;
      }
    }
  }

  private ensureYearFocus(): void {
    if (!this.yearBlocked(this.yearFocus)) return;
    const start = this.decadeStart;
    for (let offset = 1; offset < 10; offset += 1) {
      const before = this.yearFocus - offset;
      if (before >= start && !this.yearBlocked(before)) {
        this.yearFocus = before;
        return;
      }
      const after = this.yearFocus + offset;
      if (after <= start + 9 && !this.yearBlocked(after)) {
        this.yearFocus = after;
        return;
      }
    }
  }

  private applyView(view: View): void {
    if (view === "day") {
      this.focusISO =
        this.focusISO || toISODate({ year: this.viewYear, month: this.viewMonth, day: 1 });
      this.normalizeFocus();
      return;
    }

    if (view === "month") {
      const selected = this.selectedCivil();
      const preferred =
        selected && selected.year === this.viewYear ? selected.month : this.viewMonth;
      this.monthFocus = clamp(preferred, 1, 12);
      this.ensureMonthFocus();
      return;
    }

    const anchor = this.viewYear;
    this.decadeStart = Math.floor(anchor / 10) * 10;
    this.yearFocus = clamp(anchor, this.decadeStart, this.decadeStart + 9);
    this.ensureYearFocus();
  }

  /* ---------------------------------------------------------------------- */
  /* Lifecycle                                                               */
  /* ---------------------------------------------------------------------- */

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (!this.intl || changed.has("locale")) this.buildIntl();

    const precision = normalizePrecision(this.precision);
    if (precision !== this.precision) this.precision = precision;
    const view = clampViewForPrecision(normalizeView(this.view), precision);
    if (view !== this.view) this.view = view;

    if (!this.ready) {
      const selected = this.selectedCivil();
      const seed = parseISOMonth(this.month) ?? selected ?? parseISODate(this.todayValue);
      if (seed) {
        this.viewYear = seed.year;
        this.viewMonth = seed.month;
      }
      const year = selected?.year ?? this.viewYear;
      this.monthFocus = selected?.month ?? this.viewMonth;
      this.yearFocus = year;
      this.decadeStart = Math.floor(year / 10) * 10;
      this.focusISO =
        selected && selected.year === this.viewYear && selected.month === this.viewMonth
          ? toISODate(selected)
          : this.todayValue;
      this.ready = true;
    } else if (changed.has("month") && this.precision === "day") {
      const month = parseISOMonth(this.month);
      if (month) {
        this.viewYear = month.year;
        this.viewMonth = month.month;
      }
    }

    if (changed.has("value")) {
      const selected = this.selectedCivil();
      if (selected && !(this.precision === "day" && this.month)) {
        this.viewYear = selected.year;
        if (this.precision === "day") this.viewMonth = selected.month;
        if (this.view === "year") {
          this.yearFocus = selected.year;
          if (selected.year < this.decadeStart || selected.year > this.decadeStart + 9) {
            this.decadeStart = Math.floor(selected.year / 10) * 10;
          }
        }
      }
    }

    if (this.view !== this.lastAppliedView || this.precision !== this.lastAppliedPrecision) {
      this.applyView(this.view);
      this.lastAppliedView = this.view;
      this.lastAppliedPrecision = this.precision;
    }

    if (this.view === "day") this.normalizeFocus();
  }

  protected override updated(): void {
    this.syncTimeControls();
    if (!this.pendingFocus) return;
    this.pendingFocus = false;
    this.renderRoot.querySelector<HTMLButtonElement>('button[data-focus="true"]')?.focus();
  }

  /** Selectedness is set on the select itself after the options exist. */
  private syncTimeControls(): void {
    const root = this.renderRoot;
    if (!root) return;
    const parts = this.timeParts;
    const hour = root.querySelector<HTMLSelectElement>('[part="hour"]');
    const minute = root.querySelector<HTMLSelectElement>('[part="minute"]');
    const second = root.querySelector<HTMLSelectElement>('[part="second"]');
    const period = root.querySelector<HTMLSelectElement>('[part="period"]');
    if (hour) hour.value = String(this.displayHour());
    if (minute) minute.value = String(parts.minute);
    if (second) second.value = String(parts.second);
    if (period) period.value = this.period();
  }

  /* ---------------------------------------------------------------------- */
  /* Navigation                                                              */
  /* ---------------------------------------------------------------------- */

  private setView(view: View, focus = true): void {
    const next = clampViewForPrecision(view, this.precision);
    if (next === this.view) return;
    this.view = next;
    this.applyView(next);
    if (focus) this.pendingFocus = true;
    this.requestUpdate();
    this.emit("view-change", { view: next });
  }

  private isMonthUnavailable(delta: number): boolean {
    if (this.disabled) return true;
    const target = addMonths(this.viewYear, this.viewMonth, delta);
    return this.monthBlocked(target.year, target.month);
  }

  private isYearUnavailable(delta: number): boolean {
    return this.yearBlocked(this.viewYear + delta);
  }

  private isDecadeUnavailable(delta: number): boolean {
    return this.decadeBlocked(this.decadeStart + delta * 10);
  }

  private isNavigationBlocked(delta: number): boolean {
    if (this.view === "day") return this.isMonthUnavailable(delta);
    if (this.view === "month") return this.isYearUnavailable(delta);
    return this.isDecadeUnavailable(delta);
  }

  private setVisibleMonth(year: number, month: number): boolean {
    if (year === this.viewYear && month === this.viewMonth) return false;
    const focus = parseISODate(this.focusISO);
    const day = Math.min(focus?.day ?? 1, daysInMonth(year, month));
    this.viewYear = year;
    this.viewMonth = month;
    this.focusISO = toISODate({ year, month, day });
    this.normalizeFocus();
    this.requestUpdate();
    this.emit("month-change", { month: toISOMonth(year, month) });
    return true;
  }

  private shiftMonth(delta: number): void {
    const target = addMonths(this.viewYear, this.viewMonth, delta);
    this.setVisibleMonth(target.year, target.month);
  }

  private shiftViewPeriod(delta: number): void {
    if (this.view === "day") {
      this.shiftMonth(delta);
      return;
    }
    if (this.view === "month") {
      this.viewYear += delta;
      this.ensureMonthFocus();
    } else {
      this.decadeStart += delta * 10;
      this.yearFocus = clamp(this.yearFocus + delta * 10, this.decadeStart, this.decadeStart + 9);
      this.ensureYearFocus();
    }
    this.pendingFocus = true;
    this.requestUpdate();
  }

  private onTitleClick = (): void => {
    if (!this.drill) return;
    if (this.view === "day") this.setView("month");
    else if (this.view === "month") this.setView("year");
  };

  private navLabel(prefix: string, target: string): string {
    return prefix ? `${prefix}: ${target}` : target;
  }

  private get previousTargetLabel(): string {
    const intl = this.intl;
    if (!intl) return this.previousLabel;
    if (this.view === "day") {
      const target = addMonths(this.viewYear, this.viewMonth, -1);
      return this.navLabel(
        this.previousLabel,
        intl.monthName.format(
          new Date(civilToUTC({ year: target.year, month: target.month, day: 1 })),
        ),
      );
    }
    if (this.view === "month") {
      return this.navLabel(this.previousLabel, intl.number.format(this.viewYear - 1));
    }
    return this.navLabel(
      this.previousLabel,
      `${intl.number.format(this.decadeStart - 10)} – ${intl.number.format(this.decadeStart - 1)}`,
    );
  }

  private get nextTargetLabel(): string {
    const intl = this.intl;
    if (!intl) return this.nextLabel;
    if (this.view === "day") {
      const target = addMonths(this.viewYear, this.viewMonth, 1);
      return this.navLabel(
        this.nextLabel,
        intl.monthName.format(
          new Date(civilToUTC({ year: target.year, month: target.month, day: 1 })),
        ),
      );
    }
    if (this.view === "month") {
      return this.navLabel(this.nextLabel, intl.number.format(this.viewYear + 1));
    }
    return this.navLabel(
      this.nextLabel,
      `${intl.number.format(this.decadeStart + 10)} – ${intl.number.format(this.decadeStart + 19)}`,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Day view                                                                */
  /* ---------------------------------------------------------------------- */

  private commitFocus(ms: number): void {
    const civil = utcToCivil(ms);
    const iso = toISODate(civil);
    const outsideGrid = ms < this.gridStartMs || ms > this.gridEndMs;
    const monthChanged = civil.year !== this.viewYear || civil.month !== this.viewMonth;
    const viewChanged = (outsideGrid || !this.showOutsideDays) && monthChanged;
    if (outsideGrid || !this.showOutsideDays) {
      this.viewYear = civil.year;
      this.viewMonth = civil.month;
    }
    this.focusISO = iso;
    this.pendingFocus = true;
    this.requestUpdate();
    if (viewChanged) this.emit("month-change", { month: toISOMonth(civil.year, civil.month) });
  }

  private moveFocus(deltaDays: number): void {
    if (!deltaDays) return;
    const initial = parseISODate(this.focusISO) ?? parseISODate(this.value) ?? this.todayCivil;
    if (!initial) return;
    const step = deltaDays > 0 ? 1 : -1;
    let ms = addDays(civilToUTC(initial), deltaDays);

    for (let guard = 0; guard < 500; guard += 1) {
      if (!this.isBlocked(utcToCivil(ms))) {
        this.commitFocus(ms);
        return;
      }
      ms = addDays(ms, step);
    }
  }

  private weekBoundary(end: boolean): void {
    const focus = parseISODate(this.focusISO);
    if (!focus) return;
    const ms = civilToUTC(focus);
    const offset = (weekdayOf(ms) - this.firstDay + 7) % 7;
    let target = end ? addDays(ms, 6 - offset) : addDays(ms, -offset);

    for (let step = 0; step < 7; step += 1) {
      if (!this.isBlocked(utcToCivil(target))) {
        this.commitFocus(target);
        return;
      }
      target = addDays(target, end ? -1 : 1);
    }
  }

  private pageMonth(delta: number): void {
    const base = parseISODate(this.focusISO) ?? parseISODate(this.value) ?? this.todayCivil;
    if (!base) return;
    const target = addMonths(base.year, base.month, delta);
    const day = Math.min(base.day, daysInMonth(target.year, target.month));
    this.setVisibleMonth(target.year, target.month);
    this.focusISO = toISODate({ year: target.year, month: target.month, day });
    this.normalizeFocus();
    this.pendingFocus = true;
    this.requestUpdate();
  }

  private selectDay(iso: string): void {
    const date = parseISODate(iso);
    if (!date || this.isBlocked(date)) return;
    const monthChanged = date.year !== this.viewYear || date.month !== this.viewMonth;
    this.viewYear = date.year;
    this.viewMonth = date.month;
    this.focusISO = iso;
    this.pendingFocus = true;
    this.value = iso;
    this.requestUpdate();
    if (monthChanged) this.emit("month-change", { month: toISOMonth(date.year, date.month) });
    this.emit("change", this.changeDetail(iso, date));
  }

  /* ---------------------------------------------------------------------- */
  /* Month and year views                                                    */
  /* ---------------------------------------------------------------------- */

  private moveMonthFocus(indexDelta: number): void {
    const current = this.monthFocus - 1;
    const target = clamp(current + indexDelta, 0, 11);
    let next = target;
    const step = indexDelta > 0 ? 1 : -1;
    for (let guard = 0; guard < 12; guard += 1) {
      if (!this.monthBlocked(this.viewYear, next + 1)) break;
      const candidate = next + step;
      if (candidate < 0 || candidate > 11) break;
      next = candidate;
    }
    if (this.monthBlocked(this.viewYear, next + 1)) {
      if (this.monthBlocked(this.viewYear, this.monthFocus)) return;
      next = this.monthFocus - 1;
    }
    this.monthFocus = next + 1;
    this.pendingFocus = true;
    this.requestUpdate();
  }

  private moveYearFocus(indexDelta: number): void {
    const current = this.yearFocus - this.decadeStart;
    const target = clamp(current + indexDelta, 0, 9);
    let next = target;
    const step = indexDelta > 0 ? 1 : -1;
    for (let guard = 0; guard < 10; guard += 1) {
      if (!this.yearBlocked(this.decadeStart + next)) break;
      const candidate = next + step;
      if (candidate < 0 || candidate > 9) break;
      next = candidate;
    }
    if (this.yearBlocked(this.decadeStart + next)) {
      if (this.yearBlocked(this.yearFocus)) return;
      next = this.yearFocus - this.decadeStart;
    }
    this.yearFocus = this.decadeStart + next;
    this.pendingFocus = true;
    this.requestUpdate();
  }

  private activateMonth(month: number): void {
    if (this.monthBlocked(this.viewYear, month)) return;
    if (this.precision === "month") {
      this.selectMonth(month);
      return;
    }
    const value = parseISODate(this.value);
    const day = Math.min(value?.day ?? 1, daysInMonth(this.viewYear, month));
    const previousMonth = this.viewMonth;
    this.viewMonth = month;
    this.focusISO = toISODate({ year: this.viewYear, month, day });
    if (previousMonth !== month) {
      this.emit("month-change", { month: toISOMonth(this.viewYear, month) });
    }
    this.setView("day", true);
  }

  private activateYear(year: number): void {
    if (this.yearBlocked(year)) return;
    if (this.precision === "year") {
      this.selectYear(year);
      return;
    }
    this.viewYear = year;
    this.setView("month", true);
  }

  private selectMonth(month: number): void {
    const iso = toISOMonth(this.viewYear, month);
    this.value = iso;
    this.monthFocus = month;
    this.pendingFocus = true;
    this.requestUpdate();
    this.emit("change", this.changeDetail(iso, { year: this.viewYear, month, day: 1 }));
  }

  private selectYear(year: number): void {
    const iso = String(year).padStart(4, "0");
    this.value = iso;
    this.yearFocus = year;
    this.pendingFocus = true;
    this.requestUpdate();
    this.emit("change", this.changeDetail(iso, { year, month: 1, day: 1 }));
  }

  private changeDetail(
    value: string,
    date: CivilDate,
  ): { value: string; date: Date; time?: string } {
    const detail: { value: string; date: Date; time?: string } = {
      value,
      date: new Date(civilToUTC(date)),
    };
    if (this.withTime) detail.time = this.time;
    return detail;
  }

  /* ---------------------------------------------------------------------- */
  /* Keyboard                                                                */
  /* ---------------------------------------------------------------------- */

  private onDayKeydown(event: KeyboardEvent): void {
    const rtl = this.intl?.direction === "rtl";
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        this.moveFocus(rtl ? 1 : -1);
        return;
      case "ArrowRight":
        event.preventDefault();
        this.moveFocus(rtl ? -1 : 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        this.moveFocus(-7);
        return;
      case "ArrowDown":
        event.preventDefault();
        this.moveFocus(7);
        return;
      case "Home":
        event.preventDefault();
        this.weekBoundary(false);
        return;
      case "End":
        event.preventDefault();
        this.weekBoundary(true);
        return;
      case "PageUp":
        event.preventDefault();
        this.pageMonth(event.shiftKey ? -12 : -1);
        return;
      case "PageDown":
        event.preventDefault();
        this.pageMonth(event.shiftKey ? 12 : 1);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        this.selectDay(this.focusISO);
        return;
      default:
    }
  }

  private onMonthKeydown(event: KeyboardEvent): void {
    const rtl = this.intl?.direction === "rtl";
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        this.moveMonthFocus(rtl ? 1 : -1);
        return;
      case "ArrowRight":
        event.preventDefault();
        this.moveMonthFocus(rtl ? -1 : 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        this.moveMonthFocus(-3);
        return;
      case "ArrowDown":
        event.preventDefault();
        this.moveMonthFocus(3);
        return;
      case "Home":
        event.preventDefault();
        this.monthFocus = 1;
        this.ensureMonthFocus();
        this.pendingFocus = true;
        this.requestUpdate();
        return;
      case "End":
        event.preventDefault();
        this.monthFocus = 12;
        this.ensureMonthFocus();
        this.pendingFocus = true;
        this.requestUpdate();
        return;
      case "PageUp":
        event.preventDefault();
        this.shiftViewPeriod(-1);
        return;
      case "PageDown":
        event.preventDefault();
        this.shiftViewPeriod(1);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        this.activateMonth(this.monthFocus);
        return;
      default:
    }
  }

  private onYearKeydown(event: KeyboardEvent): void {
    const rtl = this.intl?.direction === "rtl";
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        this.moveYearFocus(rtl ? 1 : -1);
        return;
      case "ArrowRight":
        event.preventDefault();
        this.moveYearFocus(rtl ? -1 : 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        this.moveYearFocus(-5);
        return;
      case "ArrowDown":
        event.preventDefault();
        this.moveYearFocus(5);
        return;
      case "Home":
        event.preventDefault();
        this.yearFocus = this.decadeStart;
        this.ensureYearFocus();
        this.pendingFocus = true;
        this.requestUpdate();
        return;
      case "End":
        event.preventDefault();
        this.yearFocus = this.decadeStart + 9;
        this.ensureYearFocus();
        this.pendingFocus = true;
        this.requestUpdate();
        return;
      case "PageUp":
        event.preventDefault();
        this.shiftViewPeriod(-1);
        return;
      case "PageDown":
        event.preventDefault();
        this.shiftViewPeriod(1);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        this.activateYear(this.yearFocus);
        return;
      default:
    }
  }

  private onGridKeydown = (event: KeyboardEvent): void => {
    const handled = [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "PageUp",
      "PageDown",
      "Enter",
      " ",
    ].includes(event.key);
    if (handled) event.stopPropagation();

    if (this.view === "day") this.onDayKeydown(event);
    else if (this.view === "month") this.onMonthKeydown(event);
    else this.onYearKeydown(event);
  };

  /* ---------------------------------------------------------------------- */
  /* Time                                                                    */
  /* ---------------------------------------------------------------------- */

  private get timeParts(): TimeParts {
    return parseTime(this.time);
  }

  private get hourCycleMode(): "h12" | "h23" {
    if (this.hourCycle === "h12" || this.hourCycle === "h23") return this.hourCycle;
    return this.intl?.hourCycle ?? "h23";
  }

  private get hourValues(): number[] {
    return this.hourCycleMode === "h12"
      ? Array.from({ length: 12 }, (_, index) => index + 1)
      : Array.from({ length: 24 }, (_, index) => index);
  }

  private get minuteValues(): number[] {
    const parts = this.timeParts;
    return steppedValues(59, this.minuteStep, parts.minute);
  }

  private get secondValues(): number[] {
    const parts = this.timeParts;
    return steppedValues(59, this.secondStep, parts.second);
  }

  private displayHour(): number {
    const hour = this.timeParts.hour;
    if (this.hourCycleMode !== "h12") return hour;
    const display = hour % 12;
    return display === 0 ? 12 : display;
  }

  private period(): "am" | "pm" {
    return this.timeParts.hour < 12 ? "am" : "pm";
  }

  private commitTime(hour: number, minute: number, second: number): void {
    const next = timeToString({ hour, minute, second }, this.showSeconds);
    if (next === this.time) return;
    this.time = next;
    this.emit("time-change", { time: next });
  }

  private onHourChange = (event: Event): void => {
    const raw = Number((event.target as HTMLSelectElement).value);
    const minute = this.timeParts.minute;
    const second = this.timeParts.second;
    if (this.hourCycleMode === "h12") {
      const period = this.period();
      const hour = (raw % 12) + (period === "pm" ? 12 : 0);
      this.commitTime(hour, minute, second);
    } else {
      this.commitTime(raw, minute, second);
    }
  };

  private onMinuteChange = (event: Event): void => {
    const minute = Number((event.target as HTMLSelectElement).value);
    const parts = this.timeParts;
    this.commitTime(parts.hour, minute, parts.second);
  };

  private onSecondChange = (event: Event): void => {
    const second = Number((event.target as HTMLSelectElement).value);
    const parts = this.timeParts;
    this.commitTime(parts.hour, parts.minute, second);
  };

  private onPeriodChange = (event: Event): void => {
    const value = (event.target as HTMLSelectElement).value === "pm" ? "pm" : "am";
    const parts = this.timeParts;
    const display = parts.hour % 12;
    const hour = display + (value === "pm" ? 12 : 0);
    this.commitTime(hour, parts.minute, parts.second);
  };

  /* ---------------------------------------------------------------------- */
  /* Render                                                                  */
  /* ---------------------------------------------------------------------- */

  private get cells(): DayCell[] {
    const intl = this.intl;
    if (!intl) return [];
    const start = this.gridStartMs;
    const count = this.cellCount;
    const today = this.todayValue;
    const range = this.rangeKeys("day");
    const cells: DayCell[] = [];

    for (let index = 0; index < count; index += 1) {
      const ms = addDays(start, index);
      const civil = utcToCivil(ms);
      const iso = toISODate(civil);
      const outside = civil.year !== this.viewYear || civil.month !== this.viewMonth;
      const weekday = weekdayOf(ms);
      const disabled = this.isBlocked(civil) || (outside && !this.showOutsideDays);
      const inRange = Boolean(range && iso >= range.start && iso <= range.end);
      const isRangeStart = inRange && iso === range?.start;
      const isRangeEnd = inRange && iso === range?.end;
      const number =
        intl.dayNumber.formatToParts(new Date(ms)).find((part) => part.type === "day")?.value ??
        String(civil.day);
      cells.push({
        ms,
        iso,
        number,
        label: intl.dayLabel.format(new Date(ms)),
        outside,
        today: iso === today,
        disabled,
        selected: iso === this.value || inRange,
        weekend: intl.weekend.has(weekday),
        inRange,
        rangeStart: isRangeStart,
        rangeEnd: isRangeEnd,
      });
    }

    return cells;
  }

  private renderDayGrid() {
    const intl = this.intl!;
    const cells = this.cells;
    const weeks: DayCell[][] = [];
    for (let index = 0; index < cells.length; index += 7) {
      weeks.push(cells.slice(index, index + 7));
    }

    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const weekday = (this.firstDay + index) % 7;
      const ms = civilToUTC({ year: 2024, month: 1, day: 7 + weekday });
      return {
        short: intl.weekdayShort.format(new Date(ms)),
        long: intl.weekdayLong.format(new Date(ms)),
      };
    });

    const hasToday = cells.some((cell) => cell.today);
    const hasOutside = cells.some((cell) => cell.outside);
    const range = this.rangeKeys("day");

    return html`
      ${hasToday ? nothing : html`<span part="today" hidden></span>`}
      ${hasOutside ? nothing : html`<span part="outside" hidden></span>`}
      <table
        class="grid"
        part="grid"
        role="grid"
        aria-labelledby=${this.titleId}
        @keydown=${this.onGridKeydown}
      >
        <thead>
          <tr role="row">
            ${weekdays.map(
              (weekday) =>
                html`<th part="weekday" role="columnheader" scope="col" abbr=${weekday.long}>
                  ${weekday.short}
                </th>`,
            )}
          </tr>
        </thead>
        <tbody>
          ${weeks.map(
            (week) =>
              html`<tr part="week" role="row">
                ${week.map((cell) => {
                  const focused = cell.iso === this.focusISO && !cell.disabled;
                  const part = `day${cell.outside ? " outside" : ""}${
                    cell.today ? " today" : ""
                  }${cell.disabled ? " disabled" : ""}`;

                  if (cell.outside && !this.showOutsideDays) {
                    return html`<td part=${part} class="day empty" role="gridcell"></td>`;
                  }

                  return html`<td
                    part=${part}
                    class="day"
                    role="gridcell"
                    data-weekend=${cell.weekend ? "" : nothing}
                    data-in-range=${cell.inRange ? "" : nothing}
                    data-range-start=${cell.rangeStart ? "" : nothing}
                    data-range-end=${cell.rangeEnd ? "" : nothing}
                    data-range-preview=${
                      (cell.rangeStart && range?.previewStart) ||
                      (cell.rangeEnd && range?.previewEnd)
                        ? ""
                        : nothing
                    }
                    aria-selected=${cell.selected ? "true" : "false"}
                    aria-current=${cell.today ? "date" : nothing}
                    aria-disabled=${cell.disabled ? "true" : nothing}
                  >
                    <button
                      part="button"
                      type="button"
                      tabindex=${focused ? 0 : -1}
                      data-focus=${focused ? "true" : "false"}
                      data-date=${cell.iso}
                      ?disabled=${cell.disabled}
                      aria-label=${cell.label}
                      @click=${() => this.selectDay(cell.iso)}
                    >
                      ${cell.number}
                    </button>
                  </td>`;
                })}
              </tr>`,
          )}
        </tbody>
      </table>
    `;
  }

  private renderMonthGrid() {
    const intl = this.intl!;
    const selected = this.selectedCivil();
    const today = this.todayCivil;
    const range = this.rangeKeys("month");
    const months = Array.from({ length: 12 }, (_, index) => index + 1);
    const rows = [months.slice(0, 3), months.slice(3, 6), months.slice(6, 9), months.slice(9, 12)];

    return html`
      <table
        class="grid"
        part="grid"
        role="grid"
        aria-labelledby=${this.titleId}
        @keydown=${this.onGridKeydown}
      >
        <tbody>
          ${rows.map(
            (row) =>
              html`<tr part="week" role="row">
                ${row.map((month) => {
                  const date = { year: this.viewYear, month, day: 1 };
                  const key = toISOMonth(this.viewYear, month);
                  const disabled = this.monthBlocked(this.viewYear, month);
                  const focused = this.monthFocus === month && !disabled;
                  const inRange = Boolean(range && key >= range.start && key <= range.end);
                  const isRangeStart = inRange && key === range?.start;
                  const isRangeEnd = inRange && key === range?.end;
                  const isSelected =
                    (this.precision !== "year" &&
                      selected?.year === this.viewYear &&
                      selected.month === month) ||
                    inRange;
                  const isToday = today?.year === this.viewYear && today.month === month;
                  const dateValue = new Date(civilToUTC(date));
                  return html`<td
                    part="month"
                    class="view-cell"
                    role="gridcell"
                    data-in-range=${inRange ? "" : nothing}
                    data-range-start=${isRangeStart ? "" : nothing}
                    data-range-end=${isRangeEnd ? "" : nothing}
                    data-range-preview=${
                      (isRangeStart && range?.previewStart) || (isRangeEnd && range?.previewEnd)
                        ? ""
                        : nothing
                    }
                    aria-selected=${isSelected ? "true" : "false"}
                    aria-current=${isToday ? "date" : nothing}
                    aria-disabled=${disabled ? "true" : nothing}
                  >
                    <button
                      part="button"
                      type="button"
                      tabindex=${focused ? 0 : -1}
                      data-focus=${focused ? "true" : "false"}
                      data-month=${month}
                      data-month-value=${key}
                      ?disabled=${disabled}
                      aria-label=${`${intl.monthShort.format(dateValue)} ${intl.number.format(this.viewYear)}`}
                      @click=${() => this.activateMonth(month)}
                    >
                      ${intl.monthShort.format(dateValue)}
                    </button>
                  </td>`;
                })}
              </tr>`,
          )}
        </tbody>
      </table>
    `;
  }

  private renderYearGrid() {
    const intl = this.intl!;
    const selectedYear = this.selectedYear();
    const todayYear = this.todayCivil?.year ?? null;
    const range = this.rangeKeys("year");
    const years = Array.from({ length: 10 }, (_, index) => this.decadeStart + index);
    const rows = [years.slice(0, 5), years.slice(5, 10)];

    return html`
      <table
        class="grid"
        part="grid"
        role="grid"
        aria-labelledby=${this.titleId}
        @keydown=${this.onGridKeydown}
      >
        <tbody>
          ${rows.map(
            (row) =>
              html`<tr part="week" role="row">
                ${row.map((year) => {
                  const disabled = this.yearBlocked(year);
                  const focused = this.yearFocus === year && !disabled;
                  const key = String(year).padStart(4, "0");
                  const inRange = Boolean(range && key >= range.start && key <= range.end);
                  const isRangeStart = inRange && key === range?.start;
                  const isRangeEnd = inRange && key === range?.end;
                  const isSelected = selectedYear === year || inRange;
                  const isToday = todayYear === year;
                  return html`<td
                    part="year"
                    class="view-cell"
                    role="gridcell"
                    data-in-range=${inRange ? "" : nothing}
                    data-range-start=${isRangeStart ? "" : nothing}
                    data-range-end=${isRangeEnd ? "" : nothing}
                    data-range-preview=${
                      (isRangeStart && range?.previewStart) || (isRangeEnd && range?.previewEnd)
                        ? ""
                        : nothing
                    }
                    aria-selected=${isSelected ? "true" : "false"}
                    aria-current=${isToday ? "date" : nothing}
                    aria-disabled=${disabled ? "true" : nothing}
                  >
                    <button
                      part="button"
                      type="button"
                      tabindex=${focused ? 0 : -1}
                      data-focus=${focused ? "true" : "false"}
                      data-year=${year}
                      data-year-value=${key}
                      ?disabled=${disabled}
                      aria-label=${intl.number.format(year)}
                      @click=${() => this.activateYear(year)}
                    >
                      ${intl.number.format(year)}
                    </button>
                  </td>`;
                })}
              </tr>`,
          )}
        </tbody>
      </table>
    `;
  }

  private renderTime() {
    const intl = this.intl!;
    const parts = this.timeParts;
    const h12 = this.hourCycleMode === "h12";
    const period = this.period();
    const displayHour = this.displayHour();

    return html`
      <div
        part="time"
        class="time"
        role="group"
        aria-label=${this.timeLabel}
        ?hidden=${!this.withTime}
      >
        <label class="time-field">
          <span>${this.hourLabel}</span>
          <select part="hour" ?disabled=${this.disabled} @change=${this.onHourChange}>
            ${this.hourValues.map(
              (hour) =>
                html`<option value=${hour} ?selected=${hour === displayHour}>
                  ${intl.paddedNumber.format(hour)}
                </option>`,
            )}
          </select>
        </label>
        <label class="time-field">
          <span>${this.minuteLabel}</span>
          <select part="minute" ?disabled=${this.disabled} @change=${this.onMinuteChange}>
            ${this.minuteValues.map(
              (minute) =>
                html`<option value=${minute} ?selected=${minute === parts.minute}>
                  ${intl.paddedNumber.format(minute)}
                </option>`,
            )}
          </select>
        </label>
        <label class="time-field" ?hidden=${!this.showSeconds}>
          <span>${this.secondLabel}</span>
          <select part="second" ?disabled=${this.disabled} @change=${this.onSecondChange}>
            ${this.secondValues.map(
              (second) =>
                html`<option value=${second} ?selected=${second === parts.second}>
                  ${intl.paddedNumber.format(second)}
                </option>`,
            )}
          </select>
        </label>
        <label class="time-field" ?hidden=${!h12}>
          <span>${this.periodLabel}</span>
          <select part="period" ?disabled=${this.disabled} @change=${this.onPeriodChange}>
            <option value="am" ?selected=${period === "am"}>${intl.periodNames.am}</option>
            <option value="pm" ?selected=${period === "pm"}>${intl.periodNames.pm}</option>
          </select>
        </label>
      </div>
    `;
  }

  override render() {
    const intl = this.intl;
    if (!intl) return nothing;

    const title =
      this.view === "year" || !this.drill
        ? html`<span part="title" class="title" id=${this.titleId} aria-live="polite"
            >${this.viewTitle}</span
          >`
        : html`<button
            part="title"
            class="title title-button"
            id=${this.titleId}
            type="button"
            aria-live="polite"
            @click=${this.onTitleClick}
          >
            ${this.viewTitle}
          </button>`;

    return html`
      <div
        class="calendar"
        part="root"
        role="group"
        aria-label=${this.label || "Calendar"}
        aria-disabled=${this.disabled ? "true" : nothing}
      >
        ${this.view !== "month" ? html`<span part="month" hidden></span>` : nothing}
        ${this.view !== "year" ? html`<span part="year" hidden></span>` : nothing}
        <div class="header" part="header">
          ${title}
          <div class="nav" part="nav">
            <button
              class="nav-button"
              part="prev"
              type="button"
              aria-label=${this.previousTargetLabel}
              ?disabled=${this.isNavigationBlocked(-1)}
              @click=${() => this.shiftViewPeriod(-1)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M8.75 3.5 5.25 7l3.5 3.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <button
              class="nav-button"
              part="next"
              type="button"
              aria-label=${this.nextTargetLabel}
              ?disabled=${this.isNavigationBlocked(1)}
              @click=${() => this.shiftViewPeriod(1)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M5.25 3.5 8.75 7l-3.5 3.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
        ${
          this.view === "day"
            ? this.renderDayGrid()
            : this.view === "month"
              ? this.renderMonthGrid()
              : this.renderYearGrid()
        }
        ${this.renderTime()}
      </div>
    `;
  }
}

defineElement("anga-calendar", AngaCalendar);
