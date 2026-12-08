import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { calendarManifest } from "./manifest.ts";

interface DateParts {
  year: number;
  month: number;
  day: number;
}

interface DayCell {
  iso: string;
  day: number;
  outside: boolean;
  today: boolean;
  disabled: boolean;
  selected: boolean;
  label: string;
}

const pad = (value: number): string => String(value).padStart(2, "0");

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseDate(value: string | null | undefined): DateParts | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

function parseMonth(value: string | null | undefined): { year: number; month: number } | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

function todayISO(): string {
  const now = new Date();
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function normalizeFirstDay(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return ((Math.trunc(value) % 7) + 7) % 7;
}

function compareDates(a: DateParts, b: DateParts): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

/**
 * A single-month calendar.
 *
 * The DOM is one table with a real button in every day cell. Keyboard focus is
 * roving: only the focused day has tabindex 0. All date maths uses local
 * `new Date(year, month - 1, day)` so a timezone never shifts a date.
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
    showOutsideDays: { type: Boolean, attribute: "show-outside-days" },
    disabledDates: { type: Array, attribute: false },
    label: { type: String },
  };

  declare value: string;
  declare month: string;
  declare min: string;
  declare max: string;
  declare firstDayOfWeek: number;
  declare locale: string;
  declare showOutsideDays: boolean;
  declare disabledDates: string[];
  declare label: string;

  private viewYear: number;
  private viewMonth: number;
  private focusISO: string;
  private pendingFocus = false;
  private readonly titleId: string;

  constructor() {
    super();
    const now = new Date();
    this.titleId = `${nextId("anga-calendar")}-title`;
    this.value = "";
    this.month = "";
    this.min = "";
    this.max = "";
    this.firstDayOfWeek = 1;
    this.locale = "en-US";
    this.showOutsideDays = true;
    this.disabledDates = [];
    this.label = "Calendar";
    this.viewYear = now.getFullYear();
    this.viewMonth = now.getMonth() + 1;
    this.focusISO = todayISO();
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
        inline-size: 18rem;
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

      .nav-button:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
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
        inline-size: 2rem;
        block-size: 2rem;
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

      .day button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .day button:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .day.outside button {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .day.today button {
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 0.15em;
      }

      .day[aria-selected="true"] button {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, #fff);
      }

      .day button:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-color-ring, oklch(0.548 0.085 267.5));
        outline-offset: 1px;
      }
    `,
  ];

  /** Focus the roving day. */
  override focus(options?: FocusOptions): void {
    const button = this.renderRoot?.querySelector<HTMLButtonElement>('button[data-focus="true"]');
    if (button && !button.disabled) button.focus(options);
    else super.focus(options);
  }

  private get firstDay(): number {
    return normalizeFirstDay(this.firstDayOfWeek);
  }

  private get gridStart(): Date {
    const firstWeekday = new Date(this.viewYear, this.viewMonth - 1, 1).getDay();
    const offset = (firstWeekday - this.firstDay + 7) % 7;
    return new Date(this.viewYear, this.viewMonth - 1, 1 - offset);
  }

  private get monthTitle(): string {
    return this.format({ month: "long", year: "numeric" }).format(
      new Date(this.viewYear, this.viewMonth - 1, 1),
    );
  }

  private format(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const locale = this.locale || "en-US";
    try {
      return new Intl.DateTimeFormat(locale, options);
    } catch {
      return new Intl.DateTimeFormat("en-US", options);
    }
  }

  private isBlocked(date: DateParts): boolean {
    const min = parseDate(this.min);
    if (min && compareDates(date, min) < 0) return true;
    const max = parseDate(this.max);
    if (max && compareDates(date, max) > 0) return true;
    const disabled = Array.isArray(this.disabledDates) ? this.disabledDates : [];
    return disabled.includes(toISO(date.year, date.month, date.day));
  }

  private normalizeFocus(): void {
    const start = this.gridStart;
    const startParts: DateParts = {
      year: start.getFullYear(),
      month: start.getMonth() + 1,
      day: start.getDate(),
    };
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 41);
    const endParts: DateParts = {
      year: end.getFullYear(),
      month: end.getMonth() + 1,
      day: end.getDate(),
    };
    const inGrid = (date: DateParts | null): date is DateParts =>
      Boolean(date && compareDates(date, startParts) >= 0 && compareDates(date, endParts) <= 0);

    const focus = parseDate(this.focusISO);
    if (inGrid(focus) && !this.isBlocked(focus)) return;

    const value = parseDate(this.value);
    if (inGrid(value) && !this.isBlocked(value)) {
      this.focusISO = this.value;
      return;
    }

    const today = parseDate(todayISO());
    if (inGrid(today) && !this.isBlocked(today)) {
      this.focusISO = toISO(today.year, today.month, today.day);
      return;
    }

    const total = daysInMonth(this.viewYear, this.viewMonth);
    for (let day = 1; day <= total; day += 1) {
      const date = { year: this.viewYear, month: this.viewMonth, day };
      if (!this.isBlocked(date)) {
        this.focusISO = toISO(date.year, date.month, day);
        return;
      }
    }

    this.focusISO = toISO(this.viewYear, this.viewMonth, 1);
  }

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("month")) {
      const month = parseMonth(this.month);
      if (month) {
        this.viewYear = month.year;
        this.viewMonth = month.month;
      }
    }

    if (changed.has("value")) {
      const value = parseDate(this.value);
      if (value) {
        this.viewYear = value.year;
        this.viewMonth = value.month;
        this.focusISO = this.value;
      }
    }

    this.normalizeFocus();
  }

  protected override updated(): void {
    if (!this.pendingFocus) return;
    this.pendingFocus = false;
    const button = this.renderRoot.querySelector<HTMLButtonElement>('button[data-focus="true"]');
    button?.focus();
  }

  private setView(year: number, month: number): void {
    this.viewYear = year;
    this.viewMonth = month;
    const focus = parseDate(this.focusISO);
    const day = Math.min(focus?.day ?? 1, daysInMonth(year, month));
    this.focusISO = toISO(year, month, day);
    this.normalizeFocus();
    this.requestUpdate();
    this.emit("month-change", { month: `${year}-${pad(month)}` });
  }

  private shiftMonth(delta: number): void {
    const date = new Date(this.viewYear, this.viewMonth - 1 + delta, 1);
    this.setView(date.getFullYear(), date.getMonth() + 1);
  }

  private commitFocus(iso: string): void {
    const date = parseDate(iso);
    if (!date) return;
    const monthChanged = date.year !== this.viewYear || date.month !== this.viewMonth;
    this.viewYear = date.year;
    this.viewMonth = date.month;
    this.focusISO = iso;
    this.pendingFocus = true;
    this.requestUpdate();
    if (monthChanged) {
      this.emit("month-change", { month: `${date.year}-${pad(date.month)}` });
    }
  }

  private moveFocus(deltaDays: number): void {
    const initial = parseDate(this.focusISO) ?? parseDate(this.value) ?? parseDate(todayISO());
    if (!initial) return;
    let cursor: DateParts = initial;

    for (let step = 0; step < 400; step += 1) {
      const date = new Date(cursor.year, cursor.month - 1, cursor.day + deltaDays);
      const parts: DateParts = {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
      };
      if (!this.isBlocked(parts)) {
        this.commitFocus(toISO(parts.year, parts.month, parts.day));
        return;
      }
      cursor = parts;
    }
  }

  private weekBoundary(end: boolean): void {
    const focus = parseDate(this.focusISO);
    if (!focus) return;
    const weekday = new Date(focus.year, focus.month - 1, focus.day).getDay();
    const offset = (weekday - this.firstDay + 7) % 7;
    const boundary = new Date(
      focus.year,
      focus.month - 1,
      focus.day + (end ? 6 - offset : -offset),
    );

    for (let step = 0; step < 7; step += 1) {
      const date = new Date(
        boundary.getFullYear(),
        boundary.getMonth(),
        boundary.getDate() + (end ? -step : step),
      );
      const parts: DateParts = {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
      };
      if (!this.isBlocked(parts)) {
        this.focusISO = toISO(parts.year, parts.month, parts.day);
        this.pendingFocus = true;
        this.requestUpdate();
        return;
      }
    }
  }

  private pageMonth(delta: number): void {
    const base = parseDate(this.focusISO) ?? parseDate(this.value) ?? parseDate(todayISO());
    if (!base) return;
    const monthDate = new Date(base.year, base.month - 1 + delta, 1);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth() + 1;
    const day = Math.min(base.day, daysInMonth(year, month));
    this.viewYear = year;
    this.viewMonth = month;
    this.focusISO = toISO(year, month, day);
    this.normalizeFocus();
    this.pendingFocus = true;
    this.requestUpdate();
    this.emit("month-change", { month: `${year}-${pad(month)}` });
  }

  private select(iso: string): void {
    const date = parseDate(iso);
    if (!date || this.isBlocked(date)) return;
    this.viewYear = date.year;
    this.viewMonth = date.month;
    this.focusISO = iso;
    this.value = iso;
    this.requestUpdate();
    this.emit("change", { value: iso, date: new Date(date.year, date.month - 1, date.day) });
  }

  private onGridKeydown = (event: KeyboardEvent): void => {
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        this.moveFocus(-1);
        return;
      case "ArrowRight":
        event.preventDefault();
        this.moveFocus(1);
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
        this.pageMonth(-1);
        return;
      case "PageDown":
        event.preventDefault();
        this.pageMonth(1);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        this.select(this.focusISO);
        return;
      default:
    }
  };

  private get cells(): DayCell[] {
    const start = this.gridStart;
    const today = todayISO();
    const formatter = this.format({ dateStyle: "full" });
    const cells: DayCell[] = [];

    for (let index = 0; index < 42; index += 1) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const parts = {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
      };
      const iso = toISO(parts.year, parts.month, parts.day);
      const outside = parts.year !== this.viewYear || parts.month !== this.viewMonth;
      const disabled = this.isBlocked(parts) || (outside && !this.showOutsideDays);
      cells.push({
        iso,
        day: parts.day,
        outside,
        today: iso === today,
        disabled,
        selected: iso === this.value,
        label: formatter.format(date),
      });
    }

    return cells;
  }

  override render() {
    const cells = this.cells;
    const weeks = [
      cells.slice(0, 7),
      cells.slice(7, 14),
      cells.slice(14, 21),
      cells.slice(21, 28),
      cells.slice(28, 35),
      cells.slice(35, 42),
    ];
    const short = this.format({ weekday: "short" });
    const long = this.format({ weekday: "long" });
    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const weekday = (this.firstDay + index) % 7;
      const date = new Date(2023, 0, 1 + weekday);
      return { short: short.format(date), long: long.format(date) };
    });
    const hasToday = cells.some((cell) => cell.today);
    const hasOutside = cells.some((cell) => cell.outside);

    return html`
      <div class="calendar" part="root" role="group" aria-label=${this.label || "Calendar"}>
        ${hasToday ? nothing : html`<span part="today" hidden></span>`}
        ${hasOutside ? nothing : html`<span part="outside" hidden></span>`}
        <div class="header" part="header">
          <span class="title" part="title" id=${this.titleId} aria-live="polite"
            >${this.monthTitle}</span
          >
          <div class="nav" part="nav">
            <button
              class="nav-button"
              part="prev"
              type="button"
              aria-label="Previous month"
              @click=${() => this.shiftMonth(-1)}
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
              aria-label="Next month"
              @click=${() => this.shiftMonth(1)}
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
        <table
          class="grid"
          part="grid"
          role="grid"
          aria-labelledby=${this.titleId}
          @keydown=${this.onGridKeydown}
        >
          <thead>
            <tr>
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
                    const part = `day${cell.outside ? " outside" : ""}${
                      cell.today ? " today" : ""
                    }`;
                    const focused = cell.iso === this.focusISO;
                    return html`<td
                      part=${part}
                      role="gridcell"
                      aria-selected=${cell.selected ? "true" : "false"}
                      aria-current=${cell.today ? "date" : nothing}
                      aria-disabled=${cell.disabled ? "true" : nothing}
                    >
                      <button
                        part="button"
                        type="button"
                        tabindex=${focused ? 0 : -1}
                        data-focus=${focused ? "true" : "false"}
                        ?disabled=${cell.disabled}
                        aria-label=${cell.label}
                        @click=${() => this.select(cell.iso)}
                      >
                        ${cell.day}
                      </button>
                    </td>`;
                  })}
                </tr>`,
            )}
          </tbody>
        </table>
      </div>
    `;
  }
}

defineElement("anga-calendar", AngaCalendar);
