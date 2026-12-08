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
import { formatCivilDate } from "../calendar/intl.ts";
import { datePickerManifest } from "./manifest.ts";

type Precision = "day" | "month" | "year";

const PATTERNS: Record<Precision, RegExp> = {
  day: /^\d{4}-\d{2}-\d{2}$/,
  month: /^\d{4}-\d{2}$/,
  year: /^\d{4}$/,
};

function normalizePrecision(value: string): Precision {
  return value === "month" || value === "year" ? value : "day";
}

/** Trim a longer value to the precision, so a day value still shows a month or year. */
function normalizeValue(value: string, precision: Precision): string {
  if (!value) return "";
  if (precision === "year") {
    const match = /^(\d{4})/.exec(value);
    return match ? match[1] : value;
  }
  if (precision === "month") {
    const match = /^(\d{4}-\d{2})/.exec(value);
    return match ? match[1] : value;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match ? match[1] : value;
}

function formatValue(value: string, locale: string, precision: Precision): string {
  const canonical = normalizeValue(value, precision);
  if (!PATTERNS[precision].test(canonical)) return value;
  if (precision === "year") {
    return formatCivilDate(`${canonical}-01-01`, locale, { year: "numeric" });
  }
  if (precision === "month") {
    return formatCivilDate(`${canonical}-01`, locale, { year: "numeric", month: "short" });
  }
  return formatCivilDate(canonical, locale, { dateStyle: "medium" });
}

function defaultPlaceholder(precision: Precision): string {
  if (precision === "year") return "Pick a year";
  if (precision === "month") return "Pick a month";
  return "Pick a date";
}

/**
 * A form-associated date field.
 *
 * The visible control is a native button. The calendar lives in a manual
 * top-layer popover, so no ancestor can clip it, and the calendar keeps its own
 * roving keyboard model while open.
 */
export class AngaDatePicker extends AngaElement {
  static override formAssociated = true;
  static override manifest = datePickerManifest;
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
    precision: { type: String, reflect: true },
    clearable: { type: Boolean },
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
  declare precision: Precision;
  declare clearable: boolean;

  private openState = false;
  private openChanged = false;
  private listening = false;
  private readonly ids: {
    label: string;
    button: string;
    value: string;
    hint: string;
    error: string;
  };

  constructor() {
    super();
    const id = nextId("anga-date-picker");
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
    this.placeholder = "";
    this.min = "";
    this.max = "";
    this.disabled = false;
    this.required = false;
    this.locale = "";
    this.firstDayOfWeek = -1;
    this.timeZone = "";
    this.precision = "day";
    this.clearable = true;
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

  private get calendarEl(): AngaCalendar | null {
    return this.renderRoot.querySelector<AngaCalendar>("anga-calendar");
  }

  private get precisionValue(): Precision {
    return normalizePrecision(this.precision);
  }

  private get displayValue(): string {
    if (!this.value) return this.placeholder || defaultPlaceholder(this.precisionValue);
    return formatValue(this.value, this.locale, this.precisionValue);
  }

  private get panelLabel(): string {
    if (this.label) return this.label;
    const precision = this.precisionValue;
    return precision === "year"
      ? "Choose a year"
      : precision === "month"
        ? "Choose a month"
        : "Choose a date";
  }

  private get clearLabel(): string {
    const precision = this.precisionValue;
    return precision === "year"
      ? "Clear year"
      : precision === "month"
        ? "Clear month"
        : "Clear date";
  }

  private setOpen(open: boolean, restoreFocus = false): void {
    if (this.openState === open) {
      if (!open && restoreFocus) this.buttonEl?.focus();
      return;
    }
    this.openState = open;
    this.openChanged = true;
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
      this.calendarEl?.focus();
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
    if (this.isDisabled || !this.value) return;
    this.value = "";
    this.requestUpdate();
    this.sync();
    this.emit("change", { value: "" });
    this.buttonEl?.focus();
  };

  private onCalendarChange = (event: Event): void => {
    event.stopPropagation();
    const detail = (event as CustomEvent<{ value?: string }>).detail;
    if (!detail?.value) return;
    this.value = detail.value;
    this.requestUpdate();
    this.sync();
    this.setOpen(false, true);
    this.emit("change", { value: this.value });
  };

  private sync(): void {
    if (!this.internals) return;
    this.setFormValue(this.value);
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please pick a date.";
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
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = Boolean(this.error);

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
              data-placeholder=${this.value ? "false" : "true"}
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
            aria-label=${this.clearLabel}
            ?hidden=${!this.clearable || !this.value || this.isDisabled}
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
          aria-label=${this.panelLabel}
          ?hidden=${!this.openState}
        >
          <anga-calendar
            part="calendar"
            .value=${this.value}
            min=${this.min || nothing}
            max=${this.max || nothing}
            .locale=${this.locale}
            .firstDayOfWeek=${this.firstDayOfWeek}
            .timeZone=${this.timeZone}
            .precision=${this.precisionValue}
            .label=${this.label || "Calendar"}
            @change=${this.onCalendarChange}
          ></anga-calendar>
        </div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }
}

defineElement("anga-date-picker", AngaDatePicker);
