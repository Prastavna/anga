import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import "../calendar/element.ts";
import type { AngaCalendar } from "../calendar/element.ts";
import {
  addMonths,
  formatCivilDate,
  parseISOMonth,
  toISOMonth,
  todayISO,
} from "../calendar/intl.ts";
import { dateRangePickerManifest } from "./manifest.ts";

type Precision = "day" | "month" | "year";
type PanelRole = "primary" | "secondary";

const PATTERNS: Record<Precision, RegExp> = {
  day: /^\d{4}-\d{2}-\d{2}$/,
  month: /^\d{4}-\d{2}$/,
  year: /^\d{4}$/,
};

function normalizePrecision(value: string): Precision {
  return value === "month" || value === "year" ? value : "day";
}

/** Parse start/end and sort a reversed pair. Invalid or partial values return null. */
function parseRange(value: string, precision: Precision): { start: string; end: string } | null {
  if (!value) return null;
  const parts = value.split("/");
  if (parts.length !== 2) return null;
  const start = parts[0].trim();
  const end = parts[1].trim();
  const pattern = PATTERNS[precision];
  if (!pattern.test(start) || !pattern.test(end)) return null;
  return start <= end ? { start, end } : { start: end, end: start };
}

function monthFor(value: string, precision: Precision): string {
  if (precision === "day") return value.slice(0, 7);
  if (precision === "month") return value;
  return `${value}-01`;
}

function formatPart(value: string, precision: Precision, locale: string): string {
  if (precision === "year") {
    return formatCivilDate(`${value}-01-01`, locale, { year: "numeric" });
  }
  if (precision === "month") {
    return formatCivilDate(`${value}-01`, locale, { year: "numeric", month: "short" });
  }
  return formatCivilDate(value, locale, { dateStyle: "medium" });
}

/**
 * A form-associated range field with one or two month panels.
 *
 * The first activation sets the range start and keeps the panel open. Hover or
 * keyboard focus previews the end. The second activation completes the range,
 * closes the panel and emits `change`.
 */
export class AngaDateRangePicker extends AngaElement {
  static override formAssociated = true;
  static override manifest = dateRangePickerManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    min: { type: String },
    max: { type: String },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    locale: { type: String },
    firstDayOfWeek: { type: Number, attribute: "first-day-of-week" },
    timeZone: { type: String, attribute: "time-zone" },
    today: { type: String },
    months: { type: Number },
    precision: { type: String, reflect: true },
    showOutsideDays: { type: Boolean, attribute: "show-outside-days" },
    fixedWeeks: { type: Boolean, attribute: "fixed-weeks" },
    disabledDates: { type: Array, attribute: false },
    clearable: { type: Boolean },
    previousLabel: { type: String, attribute: "previous-label" },
    nextLabel: { type: String, attribute: "next-label" },
  };

  declare value: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare min: string;
  declare max: string;
  declare disabled: boolean;
  declare required: boolean;
  declare locale: string;
  declare firstDayOfWeek: number;
  declare timeZone: string;
  declare today: string;
  declare months: number;
  declare precision: Precision;
  declare showOutsideDays: boolean;
  declare fixedWeeks: boolean;
  declare disabledDates: string[];
  declare clearable: boolean;
  declare previousLabel: string;
  declare nextLabel: string;

  private openState = false;
  private openChanged = false;
  private listening = false;
  private pendingStart = "";
  private hoverValue = "";
  private viewMonth = "";
  private viewState: Precision = "day";
  private lastValue = "";
  private readonly ids: {
    label: string;
    button: string;
    value: string;
    hint: string;
    error: string;
  };

  constructor() {
    super();
    const id = nextId("anga-date-range-picker");
    this.ids = {
      label: `${id}-label`,
      button: `${id}-button`,
      value: `${id}-value`,
      hint: `${id}-hint`,
      error: `${id}-error`,
    };
    this.value = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "Pick a date range";
    this.min = "";
    this.max = "";
    this.disabled = false;
    this.required = false;
    this.locale = "";
    this.firstDayOfWeek = -1;
    this.timeZone = "";
    this.today = "";
    this.months = 1;
    this.precision = "day";
    this.showOutsideDays = true;
    this.fixedWeeks = true;
    this.disabledDates = [];
    this.clearable = true;
    this.previousLabel = "Previous";
    this.nextLabel = "Next";
    this.viewMonth = todayISO().slice(0, 7);
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
      }

      [hidden] {
        display: none !important;
      }

      .control {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        block-size: var(--anga-control-height, 2.25rem);
        padding-inline: var(--anga-control-padding, 0.625rem);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        transition:
          border-color 120ms ease,
          box-shadow 120ms ease;
      }

      .control:focus-within {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .control:has(.trigger:focus-visible) {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([disabled]) .control,
      :host([data-anga-form-disabled]) .control {
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 50%, transparent);
        cursor: not-allowed;
      }

      .trigger {
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        text-align: start;
        cursor: pointer;
      }

      .trigger:disabled {
        cursor: not-allowed;
        opacity: 0.6;
      }

      .value {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .value[data-placeholder="true"] {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .chevron {
        flex: none;
        display: inline-flex;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .chevron svg {
        transition: transform 140ms ease;
      }

      .trigger[aria-expanded="true"] .chevron svg {
        transform: rotate(180deg);
      }

      .clear {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1.25rem;
        block-size: 1.25rem;
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-md, 0);
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: pointer;
      }

      .clear:hover {
        color: var(--anga-color-fg, CanvasText);
      }

      .panel {
        inline-size: auto;
        max-inline-size: calc(100vw - 1rem);
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px rgb(0 0 0 / 0.24));
      }

      .panel:not([open]):not(:popover-open) {
        display: none;
      }

      .pair {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: var(--anga-space-2, 0.5rem);
      }

      .pair[data-panels="2"] anga-calendar:first-of-type:not([view="day"]) {
        margin-inline: auto;
      }

      .pair[data-panels="2"] anga-calendar:first-of-type:not([view="day"]) + anga-calendar {
        display: none;
      }
    `,
  ];

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get buttonEl(): HTMLButtonElement | null {
    return this.renderRoot.querySelector<HTMLButtonElement>(".trigger");
  }

  private get controlEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".control");
  }

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".panel");
  }

  private get primaryCalendar(): AngaCalendar | null {
    return this.renderRoot.querySelector<AngaCalendar>('anga-calendar[data-calendar="primary"]');
  }

  private get displayValue(): string {
    const range = parseRange(this.value, this.precision);
    if (range) {
      return `${formatPart(range.start, this.precision, this.locale)} – ${formatPart(
        range.end,
        this.precision,
        this.locale,
      )}`;
    }
    if (this.pendingStart) {
      return `${formatPart(this.pendingStart, this.precision, this.locale)} – …`;
    }
    return this.placeholder || "Pick a date range";
  }

  private get rangeStart(): string {
    if (this.pendingStart) return this.pendingStart;
    return parseRange(this.value, this.precision)?.start ?? "";
  }

  private get rangeEnd(): string {
    if (this.pendingStart) return "";
    return parseRange(this.value, this.precision)?.end ?? "";
  }

  private get panelCount(): number {
    return this.precision === "day" && Number(this.months) === 2 ? 2 : 1;
  }

  private addMonth(month: string, delta: number): string {
    const parsed = parseISOMonth(month);
    if (!parsed) return month;
    const next = addMonths(parsed.year, parsed.month, delta);
    return toISOMonth(next.year, next.month);
  }

  private setOpen(open: boolean, restoreFocus = false): void {
    if (this.openState === open) {
      if (!open && restoreFocus) this.buttonEl?.focus();
      return;
    }
    this.openState = open;
    this.openChanged = true;
    this.pendingStart = "";
    this.hoverValue = "";
    this.viewState = this.precision;
    if (open) {
      const range = parseRange(this.value, this.precision);
      if (range) this.viewMonth = monthFor(range.start, this.precision);
    }
    this.requestUpdate();
    if (!open && restoreFocus) {
      void this.updateComplete.then(() => this.buttonEl?.focus());
    }
  }

  private onDocPointerDown = (event: MouseEvent): void => {
    if (event.composedPath().includes(this)) return;
    this.setOpen(false);
  };

  private onDocKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.openState) return;
    event.preventDefault();
    event.stopPropagation();
    this.setOpen(false, true);
  };

  private reposition = (): void => {
    if (!this.openState) return;
    const panel = this.panelEl;
    const anchor = this.controlEl;
    if (panel && anchor) positionFloating(panel, anchor, "bottom-start", 6);
  };

  private addListeners(): void {
    if (this.listening || typeof document === "undefined") return;
    document.addEventListener("pointerdown", this.onDocPointerDown, true);
    document.addEventListener("keydown", this.onDocKeydown, true);
    window.addEventListener("resize", this.reposition);
    document.addEventListener("scroll", this.reposition, true);
    this.listening = true;
  }

  private removeListeners(): void {
    if (!this.listening || typeof document === "undefined") return;
    document.removeEventListener("pointerdown", this.onDocPointerDown, true);
    document.removeEventListener("keydown", this.onDocKeydown, true);
    window.removeEventListener("resize", this.reposition);
    document.removeEventListener("scroll", this.reposition, true);
    this.listening = false;
  }

  private applyOpen(): void {
    const panel = this.panelEl;
    if (!panel) return;
    if (this.openState) {
      showPopover(panel);
      this.reposition();
      this.addListeners();
      this.primaryCalendar?.focus();
    } else {
      hidePopover(panel);
      this.removeListeners();
    }
  }

  private onTriggerClick = (): void => {
    if (this.isDisabled) return;
    this.setOpen(!this.openState);
  };

  private onClear = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled || (!this.value && !this.pendingStart)) return;
    this.pendingStart = "";
    this.hoverValue = "";
    this.value = "";
    this.requestUpdate();
    this.sync();
    this.emit("change", { value: "", start: "", end: "" });
    this.buttonEl?.focus();
  };

  private cellValue(event: Event): string {
    for (const node of event.composedPath()) {
      if (!(node instanceof HTMLElement)) continue;
      const date = node.getAttribute("data-date");
      if (date) return date;
      const month = node.getAttribute("data-month-value");
      if (month) return month;
      const year = node.getAttribute("data-year-value");
      if (year) return year;
    }
    return "";
  }

  private onHover = (event: Event): void => {
    if (!this.pendingStart || this.isDisabled) return;
    const value = this.cellValue(event);
    if (!value || value === this.hoverValue) return;
    this.hoverValue = value;
    this.requestUpdate();
  };

  private clearHover = (): void => {
    if (!this.hoverValue) return;
    this.hoverValue = "";
    this.requestUpdate();
  };

  private onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && this.panelEl?.contains(next)) return;
    this.clearHover();
  };

  private select(value: string): void {
    const pattern = PATTERNS[this.precision];
    if (!pattern.test(value)) return;
    if (!this.pendingStart) {
      this.pendingStart = value;
      this.hoverValue = "";
      this.requestUpdate();
      return;
    }
    const start = this.pendingStart <= value ? this.pendingStart : value;
    const end = this.pendingStart <= value ? value : this.pendingStart;
    this.pendingStart = "";
    this.hoverValue = "";
    this.value = `${start}/${end}`;
    this.requestUpdate();
    this.sync();
    this.setOpen(false, true);
    this.emit("change", { value: this.value, start, end });
  }

  private onCalendarChange = (event: Event): void => {
    event.stopPropagation();
    if (this.isDisabled) return;
    const value = (event as CustomEvent<{ value?: string }>).detail?.value;
    if (value) this.select(value);
  };

  private onPrimaryMonth = (event: Event): void => {
    event.stopPropagation();
    const month = (event as CustomEvent<{ month?: string }>).detail?.month;
    if (!month || month === this.viewMonth) return;
    this.viewMonth = month;
    this.requestUpdate();
  };

  private onSecondaryMonth = (event: Event): void => {
    event.stopPropagation();
    const month = (event as CustomEvent<{ month?: string }>).detail?.month;
    if (!month) return;
    const primary = this.addMonth(month, -1);
    if (primary === this.viewMonth) return;
    this.viewMonth = primary;
    this.requestUpdate();
  };

  private onViewChange = (event: Event): void => {
    event.stopPropagation();
    const view = (event as CustomEvent<{ view?: string }>).detail?.view;
    if (view !== "day" && view !== "month" && view !== "year") return;
    if (this.viewState === view) return;
    this.viewState = view;
    this.requestUpdate();
  };

  private sync(): void {
    if (!this.internals) return;
    this.setFormValue(this.value);
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please pick a date range.";
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, this.buttonEl ?? undefined);
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("precision")) {
      const precision = normalizePrecision(this.precision);
      if (precision !== this.precision) this.precision = precision;
      this.viewState = precision;
      const range = parseRange(this.value, precision);
      if (range) this.viewMonth = monthFor(range.start, precision);
    }

    if (changed.has("value") && this.value !== this.lastValue) {
      this.lastValue = this.value;
      const range = parseRange(this.value, this.precision);
      if (range) this.viewMonth = monthFor(range.start, this.precision);
    }

    if (changed.has("today") && !parseRange(this.value, this.precision)) {
      const today = this.today.trim();
      if (PATTERNS.day.test(today)) this.viewMonth = today.slice(0, 7);
    }
  }

  protected override updated(): void {
    this.sync();
    if (!this.openChanged) return;
    this.openChanged = false;
    this.applyOpen();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeListeners();
    if (this.openState) {
      this.openState = false;
      const panel = this.panelEl;
      if (panel) hidePopover(panel);
    }
  }

  formResetCallback(): void {
    this.value = this.getAttribute("value") ?? "";
    this.pendingStart = "";
    this.hoverValue = "";
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }

  private renderCalendar(role: PanelRole) {
    const primary = role === "primary";
    const month = primary ? this.viewMonth : this.addMonth(this.viewMonth, 1);
    const view = primary ? this.viewState : this.precision === "day" ? "day" : this.precision;

    return html`<anga-calendar
      part="calendar"
      data-calendar=${role}
      .value=${""}
      .month=${month}
      .min=${this.min || ""}
      .max=${this.max || ""}
      .firstDayOfWeek=${this.firstDayOfWeek}
      .locale=${this.locale}
      .timeZone=${this.timeZone}
      .today=${this.today || ""}
      .showOutsideDays=${this.showOutsideDays}
      .fixedWeeks=${this.fixedWeeks}
      .disabledDates=${Array.isArray(this.disabledDates) ? this.disabledDates : []}
      .label=${this.label || "Choose a date range"}
      .previousLabel=${this.previousLabel || "Previous"}
      .nextLabel=${this.nextLabel || "Next"}
      .precision=${this.precision}
      .view=${view}
      .drill=${primary}
      .rangeStart=${this.rangeStart}
      .rangeEnd=${this.rangeEnd}
      .rangeHover=${this.hoverValue}
      ?disabled=${this.isDisabled}
      @change=${this.onCalendarChange}
      @month-change=${primary ? this.onPrimaryMonth : this.onSecondaryMonth}
      @view-change=${this.onViewChange}
    ></anga-calendar>`;
  }

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = Boolean(this.error);
    const panels = this.panelCount;
    const hasValue = Boolean(this.value || this.pendingStart);

    return html`
      <div class="field" part="root">
        <label
          class="label"
          part="label"
          id=${this.ids.label}
          for=${this.ids.button}
          ?hidden=${!this.label}
          >${this.label}${
            this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing
          }</label
        >
        <div class="control" part="control">
          <button
            class="trigger"
            part="button"
            id=${this.ids.button}
            type="button"
            ?disabled=${this.isDisabled}
            aria-haspopup="dialog"
            aria-expanded=${String(this.openState)}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            aria-labelledby=${this.label ? `${this.ids.label} ${this.ids.value}` : nothing}
            @click=${this.onTriggerClick}
          >
            <span
              class="value"
              part="value"
              id=${this.ids.value}
              data-placeholder=${hasValue ? "false" : "true"}
              >${this.displayValue}</span
            >
            <span class="chevron" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" focusable="false">
                <path
                  d="M3.5 5.25 7 8.75l3.5-3.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
          </button>
          <button
            class="clear"
            part="clear"
            type="button"
            aria-label="Clear date range"
            ?hidden=${!this.clearable || !hasValue || this.isDisabled}
            @click=${this.onClear}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path
                d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
        <div
          class="panel"
          part="panel"
          popover="manual"
          role="dialog"
          aria-label=${this.label || "Choose a date range"}
          ?hidden=${!this.openState}
          @pointerover=${this.onHover}
          @pointerleave=${this.clearHover}
          @focusin=${this.onHover}
          @focusout=${this.onFocusOut}
        >
          <div class="pair" part="pair" data-panels=${panels}>
            ${this.renderCalendar("primary")}
            ${panels === 2 ? this.renderCalendar("secondary") : nothing}
          </div>
        </div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }
}

defineElement("anga-date-range-picker", AngaDateRangePicker);
