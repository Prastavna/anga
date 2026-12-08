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
}

function normalizeFirstDay(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return ((Math.trunc(value) % 7) + 7) % 7;
}

/**
 * A single-month calendar.
 *
 * The grid is Gregorian and every date is a civil date built from UTC parts, so
 * a timezone or a DST boundary never moves a cell. Locale data comes from
 * `Intl`: the week start, the weekend, the text direction, the month and
 * weekday names and the digits. The numbering system and the month names of
 * right-to-left and non-Latin locales are kept, while a locale that defaults to
 * another calendar (`fa-IR`, `ar-SA`) is pinned to Gregory.
 *
 * The DOM is one table with a real button in every day cell. Keyboard focus is
 * roving: only the focused day has tabindex 0.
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
    label: { type: String },
    previousLabel: { type: String, attribute: "previous-label" },
    nextLabel: { type: String, attribute: "next-label" },
    disabled: { type: Boolean, reflect: true },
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
  declare label: string;
  declare previousLabel: string;
  declare nextLabel: string;
  declare disabled: boolean;

  private intl: CalendarIntl | null = null;
  private viewYear: number;
  private viewMonth: number;
  private focusISO: string;
  private pendingFocus = false;
  private ready = false;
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
    this.label = "Calendar";
    this.previousLabel = "Previous month";
    this.nextLabel = "Next month";
    this.disabled = false;
    this.viewYear = now.getFullYear();
    this.viewMonth = now.getMonth() + 1;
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

      .day button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .day button:disabled {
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
    if (this.firstDayOfWeek >= 0) return normalizeFirstDay(this.firstDayOfWeek);
    return this.intl?.firstDay ?? 1;
  }

  private get todayValue(): string {
    const pinned = parseISODate(this.today);
    return pinned ? toISODate(pinned) : todayISO(this.timeZone || undefined);
  }

  private get monthTitle(): string {
    const intl = this.intl;
    if (!intl) return "";
    return intl.title.format(
      new Date(civilToUTC({ year: this.viewYear, month: this.viewMonth, day: 1 })),
    );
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
    const min = parseISODate(this.min);
    if (min && iso < toISODate(min)) return true;
    const max = parseISODate(this.max);
    if (max && iso > toISODate(max)) return true;
    const disabled = Array.isArray(this.disabledDates) ? this.disabledDates : [];
    return disabled.includes(iso);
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

    const today = parseISODate(this.todayValue);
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

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (!this.intl || changed.has("locale")) this.buildIntl();

    if (!this.ready) {
      const seed =
        parseISOMonth(this.month) ?? parseISODate(this.value) ?? parseISODate(this.todayValue);
      if (seed) {
        this.viewYear = seed.year;
        this.viewMonth = seed.month;
      }
      const value = parseISODate(this.value);
      this.focusISO =
        value && value.year === this.viewYear && value.month === this.viewMonth
          ? toISODate(value)
          : this.todayValue;
      this.ready = true;
    } else if (changed.has("month")) {
      const month = parseISOMonth(this.month);
      if (month) {
        this.viewYear = month.year;
        this.viewMonth = month.month;
      }
    } else if (changed.has("value") && !this.month) {
      const value = parseISODate(this.value);
      if (value) {
        this.viewYear = value.year;
        this.viewMonth = value.month;
        this.focusISO = toISODate(value);
      }
    }

    this.normalizeFocus();
  }

  protected override updated(): void {
    if (!this.pendingFocus) return;
    this.pendingFocus = false;
    this.renderRoot.querySelector<HTMLButtonElement>('button[data-focus="true"]')?.focus();
  }

  private isMonthUnavailable(delta: number): boolean {
    if (this.disabled) return true;
    const target = addMonths(this.viewYear, this.viewMonth, delta);
    const first = civilToUTC({ year: target.year, month: target.month, day: 1 });
    const last = civilToUTC({
      year: target.year,
      month: target.month,
      day: daysInMonth(target.year, target.month),
    });
    const min = parseISODate(this.min);
    if (min && last < civilToUTC(min)) return true;
    const max = parseISODate(this.max);
    if (max && first > civilToUTC(max)) return true;
    return false;
  }

  private setView(year: number, month: number): boolean {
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
    this.setView(target.year, target.month);
  }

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
    const initial =
      parseISODate(this.focusISO) ?? parseISODate(this.value) ?? parseISODate(this.todayValue);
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
    const base =
      parseISODate(this.focusISO) ?? parseISODate(this.value) ?? parseISODate(this.todayValue);
    if (!base) return;
    const target = addMonths(base.year, base.month, delta);
    const day = Math.min(base.day, daysInMonth(target.year, target.month));
    this.setView(target.year, target.month);
    this.focusISO = toISODate({ year: target.year, month: target.month, day });
    this.normalizeFocus();
    this.pendingFocus = true;
    this.requestUpdate();
  }

  private selectISO(iso: string): void {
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
    this.emit("change", { value: iso, date: new Date(civilToUTC(date)) });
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
        this.selectISO(this.focusISO);
        return;
      default:
    }
  };

  private get cells(): DayCell[] {
    const intl = this.intl;
    if (!intl) return [];
    const start = this.gridStartMs;
    const count = this.cellCount;
    const today = this.todayValue;
    const cells: DayCell[] = [];

    for (let index = 0; index < count; index += 1) {
      const ms = addDays(start, index);
      const civil = utcToCivil(ms);
      const iso = toISODate(civil);
      const outside = civil.year !== this.viewYear || civil.month !== this.viewMonth;
      const weekday = weekdayOf(ms);
      const disabled = this.isBlocked(civil) || (outside && !this.showOutsideDays);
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
        selected: iso === this.value,
        weekend: intl.weekend.has(weekday),
      });
    }

    return cells;
  }

  override render() {
    const intl = this.intl;
    if (!intl) return nothing;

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

    const previous = addMonths(this.viewYear, this.viewMonth, -1);
    const next = addMonths(this.viewYear, this.viewMonth, 1);
    const previousName = intl.monthName.format(
      new Date(civilToUTC({ year: previous.year, month: previous.month, day: 1 })),
    );
    const nextName = intl.monthName.format(
      new Date(civilToUTC({ year: next.year, month: next.month, day: 1 })),
    );
    const previousLabel = this.previousLabel
      ? `${this.previousLabel}: ${previousName}`
      : previousName;
    const nextLabel = this.nextLabel ? `${this.nextLabel}: ${nextName}` : nextName;

    return html`
      <div
        class="calendar"
        part="root"
        role="group"
        aria-label=${this.label || "Calendar"}
        aria-disabled=${this.disabled ? "true" : nothing}
      >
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
              aria-label=${previousLabel}
              ?disabled=${this.isMonthUnavailable(-1)}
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
              aria-label=${nextLabel}
              ?disabled=${this.isMonthUnavailable(1)}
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
                        @click=${() => this.selectISO(cell.iso)}
                      >
                        ${cell.number}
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
