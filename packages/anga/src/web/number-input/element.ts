import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { numberInputManifest } from "./manifest.ts";

/** Parse a typed number, tolerating grouping separators and decimal commas. */
function parseNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return Number.NaN;

  const direct = Number(trimmed);
  if (Number.isFinite(direct)) return direct;

  const cleaned = trimmed.replace(/[^\d.,-]/g, "");
  if (!cleaned) return Number.NaN;

  // A lone comma is the decimal separator in many locales.
  if (!cleaned.includes(".") && cleaned.includes(",")) {
    return Number(cleaned.replace(",", "."));
  }

  return Number(cleaned.replace(/,/g, ""));
}

/**
 * A numeric field with locale-aware formatting and optional steppers.
 *
 * The visible text is a plain text input so the value can be edited freely.
 * Committed values are clamped to `min`/`max` and rounded to `precision`.
 */
export class AngaNumberInput extends AngaElement {
  static override formAssociated = true;
  static override manifest = numberInputManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    precision: { type: Number },
    locale: { type: String },
    format: { type: String },
    currency: { type: String },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    showSteppers: { type: Boolean, attribute: "show-steppers", reflect: true },
    allowWheel: { type: Boolean, attribute: "allow-wheel" },
  };

  declare value: number;
  declare min: number;
  declare max: number;
  declare step: number;
  declare precision: number;
  declare locale: string;
  declare format: string;
  declare currency: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare required: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  declare invalid: boolean;
  declare size: string;
  declare showSteppers: boolean;
  declare allowWheel: boolean;

  private readonly ids: { input: string; hint: string; error: string };
  private draft: string | null = null;
  private dirty = false;
  private defaultValue = 0;
  private defaultCaptured = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get atMin(): boolean {
    return Number.isFinite(this.min) && this.value <= this.min;
  }

  private get atMax(): boolean {
    return Number.isFinite(this.max) && this.value >= this.max;
  }

  constructor() {
    super();
    const id = nextId("anga-number-input");
    this.ids = { input: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = 0;
    this.min = Number.NaN;
    this.max = Number.NaN;
    this.step = 1;
    this.precision = 0;
    this.locale = "";
    this.format = "decimal";
    this.currency = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "";
    this.required = false;
    this.disabled = false;
    this.readonly = false;
    this.invalid = false;
    this.size = "md";
    this.showSteppers = true;
    this.allowWheel = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      const attribute = this.getAttribute("value");
      this.defaultValue = attribute !== null ? Number(attribute) : this.value;
      if (!Number.isFinite(this.defaultValue)) this.defaultValue = 0;
      this.defaultCaptured = true;
    }
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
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
        border-radius: var(--anga-radius-md, 0rem);
        transition:
          border-color 120ms ease,
          box-shadow 120ms ease;
      }

      .control:focus-within {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .control:has(input:focus-visible) {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([invalid]) .control {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([invalid]) .control:has(input:focus-visible) {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-danger, rgb(220 38 38 / 0.2));
      }

      :host([disabled]) .control,
      :host([data-anga-form-disabled]) .control {
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 50%, transparent);
      }

      input {
        flex: 1;
        min-inline-size: 0;
        inline-size: 100%;
        border: 0;
        padding: 0;
        margin: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-variant-numeric: tabular-nums;
        line-height: 1.4;
        outline: none;
      }

      input::placeholder {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 1;
      }

      input:disabled {
        cursor: not-allowed;
        -webkit-text-fill-color: currentColor;
        opacity: 0.5;
      }

      .affix {
        display: inline-flex;
        align-items: center;
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .stepper {
        display: inline-flex;
        flex-direction: column;
        flex: none;
        border-inline-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.929 0.013 264.5));
      }

      .stepper button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-stepper-size, 1.5rem);
        block-size: calc((var(--anga-control-height, 2.25rem) - 2px) / 2);
        padding: 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        background: transparent;
        border: 0;
        cursor: pointer;
      }

      .stepper button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, #f0f0f0);
        color: var(--anga-color-fg, CanvasText);
      }

      .stepper button:disabled {
        cursor: not-allowed;
        opacity: 0.4;
      }

      .stepper svg {
        inline-size: 0.625rem;
        block-size: 0.625rem;
      }

      :host([size="sm"]) .control {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) .control {
        block-size: var(--anga-control-height-lg, 2.5rem);
      }

      [hidden] {
        display: none !important;
      }

      @media (forced-colors: active) {
        .control {
          border: 1px solid ButtonText;
        }
        :host([invalid]) .control {
          border-color: LinkText;
        }
        .stepper button:hover:not(:disabled) {
          background: Highlight;
          color: HighlightText;
        }
      }
    `,
  ];

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = this.invalid || Boolean(this.error);
    const valueText = this.formatValue(this.value);

    return html`
      <div class="field" part="field">
        <label class="label" part="label" for=${this.ids.input} ?hidden=${!this.label}>
          ${this.label}${
            this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing
          }
        </label>
        <div class="control" part="control">
          <span class="affix" part="prefix"><slot name="prefix"></slot></span>
          <input
            id=${this.ids.input}
            part="input"
            type="text"
            inputmode="decimal"
            role="spinbutton"
            .value=${this.displayValue()}
            placeholder=${this.placeholder || nothing}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readonly}
            aria-invalid=${invalid ? "true" : nothing}
            aria-required=${this.required ? "true" : nothing}
            aria-describedby=${describedBy}
            aria-valuenow=${Number.isFinite(this.value) ? String(this.value) : nothing}
            aria-valuemin=${Number.isFinite(this.min) ? String(this.min) : nothing}
            aria-valuemax=${Number.isFinite(this.max) ? String(this.max) : nothing}
            aria-valuetext=${valueText || nothing}
            @input=${this.onInput}
            @change=${this.onChange}
            @blur=${this.onBlur}
            @focus=${this.onFocus}
            @keydown=${this.onKeydown}
            @wheel=${this.onWheel}
          />
          <span class="affix" part="suffix"><slot name="suffix"></slot></span>
          <span class="stepper" part="stepper" ?hidden=${!this.showSteppers}>
            <button
              part="increment"
              type="button"
              ?disabled=${this.isDisabled || this.readonly || this.atMax}
              aria-label="Increment"
              @click=${() => this.stepBy(this.step)}
            >
              <svg viewBox="0 0 10 10" fill="none" aria-hidden="true" focusable="false">
                <path
                  d="M5 1v8M1 5h8"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
            </button>
            <button
              part="decrement"
              type="button"
              ?disabled=${this.isDisabled || this.readonly || this.atMin}
              aria-label="Decrement"
              @click=${() => this.stepBy(-this.step)}
            >
              <svg viewBox="0 0 10 10" fill="none" aria-hidden="true" focusable="false">
                <path d="M1 5h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </button>
          </span>
        </div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  private displayValue(): string {
    if (this.draft !== null) return this.draft;
    return this.formatValue(this.value);
  }

  private formatValue(value: number): string {
    if (!Number.isFinite(value)) return "";

    const precision = Math.min(Math.max(Math.trunc(this.precision) || 0, 0), 20);
    const style =
      this.format === "percent" ? "percent" : this.format === "currency" ? "currency" : "decimal";

    const options: Intl.NumberFormatOptions = {
      style,
      minimumFractionDigits: this.format === "integer" ? 0 : precision,
      maximumFractionDigits: this.format === "integer" ? 0 : precision,
    };
    if (style === "currency" && this.currency) options.currency = this.currency;

    try {
      return new Intl.NumberFormat(this.locale || undefined, options).format(value);
    } catch {
      return String(value);
    }
  }

  private clamp(value: number): number {
    if (!Number.isFinite(value)) return this.value;
    let next = value;
    if (Number.isFinite(this.min)) next = Math.max(this.min, next);
    if (Number.isFinite(this.max)) next = Math.min(this.max, next);
    return next;
  }

  private round(value: number): number {
    const precision = Math.min(Math.max(Math.trunc(this.precision) || 0, 0), 20);
    if (precision === 0) return Math.round(value);
    const factor = 10 ** precision;
    return Math.round(value * factor) / factor;
  }

  private commit(next: number): void {
    this.value = this.round(this.clamp(next));
    this.draft = null;
    this.dirty = false;
    this.sync();
    this.requestUpdate();
  }

  private stepBy(delta: number): void {
    if (this.isDisabled || this.readonly || !Number.isFinite(delta) || delta === 0) return;
    const base = Number.isFinite(this.value) ? this.value : 0;
    this.commit(base + delta);
    this.emit("input", { value: this.value });
    this.emit("change", { value: this.value });
  }

  private onInput = (event: InputEvent): void => {
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    this.draft = target.value;
    this.dirty = true;

    const parsed = parseNumber(target.value);
    if (Number.isFinite(parsed)) {
      this.value = parsed;
      this.sync();
      this.emit("input", { value: this.value });
    } else {
      this.requestUpdate();
    }
  };

  private onChange = (event: Event): void => {
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    this.draft = target.value;
    const parsed = parseNumber(target.value);
    this.commit(Number.isFinite(parsed) ? parsed : this.value);
    this.emit("change", { value: this.value });
  };

  private onBlur = (): void => {
    if (this.draft === null) return;
    const wasDirty = this.dirty;
    const parsed = parseNumber(this.draft);
    this.commit(Number.isFinite(parsed) ? parsed : this.value);
    if (wasDirty) this.emit("change", { value: this.value });
  };

  private onFocus = (): void => {
    if (this.draft !== null) return;
    this.draft = Number.isFinite(this.value) ? String(this.value) : "";
    this.requestUpdate();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled || this.readonly || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const step = Number.isFinite(this.step) && this.step !== 0 ? this.step : 1;
    let delta: number | null = null;

    switch (event.key) {
      case "ArrowUp":
        delta = step;
        break;
      case "ArrowDown":
        delta = -step;
        break;
      case "PageUp":
        delta = step * 10;
        break;
      case "PageDown":
        delta = -step * 10;
        break;
      case "Home":
        if (Number.isFinite(this.min)) {
          event.preventDefault();
          this.commit(this.min);
          this.emit("input", { value: this.value });
          this.emit("change", { value: this.value });
        }
        return;
      case "End":
        if (Number.isFinite(this.max)) {
          event.preventDefault();
          this.commit(this.max);
          this.emit("input", { value: this.value });
          this.emit("change", { value: this.value });
        }
        return;
      default:
        return;
    }

    event.preventDefault();
    this.stepBy(delta);
  };

  private onWheel = (event: WheelEvent): void => {
    if (!this.allowWheel || this.isDisabled || this.readonly) return;
    if (event.deltaY === 0) return;
    event.preventDefault();
    this.stepBy(event.deltaY < 0 ? this.step : -this.step);
  };

  private sync(): void {
    if (!this.internals) return;

    const empty = this.draft !== null ? this.draft.trim() === "" : !Number.isFinite(this.value);
    this.setFormValue(Number.isFinite(this.value) ? String(this.value) : "");

    const input = this.renderRoot.querySelector<HTMLInputElement>("input") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && empty) {
      flags.valueMissing = true;
      message = "Please fill out this field.";
    }

    if (Number.isFinite(this.min) && Number.isFinite(this.value) && this.value < this.min) {
      flags.rangeUnderflow = true;
      message = `Value must be at least ${this.min}.`;
    }

    if (Number.isFinite(this.max) && Number.isFinite(this.value) && this.value > this.max) {
      flags.rangeOverflow = true;
      message = `Value must be at most ${this.max}.`;
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, input);
  }

  protected override updated(): void {
    this.sync();
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this.draft = null;
    this.dirty = false;
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      const parsed = Number(state);
      if (Number.isFinite(parsed)) this.value = parsed;
    }
  }
}

defineElement("anga-number-input", AngaNumberInput);
