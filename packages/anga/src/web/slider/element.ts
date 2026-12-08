import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { sliderManifest } from "./manifest.ts";

export class AngaSlider extends AngaElement {
  static override formAssociated = true;
  static override manifest = sliderManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    showValue: { type: Boolean, attribute: "show-value", reflect: true },
    valueText: { type: String, attribute: "value-text" },
    vertical: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare value: number;
  declare min: number;
  declare max: number;
  declare step: number;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare disabled: boolean;
  declare required: boolean;
  declare showValue: boolean;
  declare valueText: string;
  declare vertical: boolean;
  declare size: string;

  private readonly ids: { input: string; hint: string; error: string };

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-slider");
    this.ids = { input: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.label = "";
    this.hint = "";
    this.error = "";
    this.disabled = false;
    this.required = false;
    this.showValue = false;
    this.valueText = "";
    this.vertical = false;
    this.size = "md";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
        min-inline-size: 0;
      }

      .label {
        display: inline-flex;
        align-items: baseline;
        gap: var(--anga-space-1, 0.25rem);
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.2;
      }

      .control {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
        min-inline-size: 0;
      }

      :host([vertical]) .control {
        display: inline-flex;
        flex-direction: column-reverse;
        align-items: center;
        inline-size: auto;
      }

      input[type="range"] {
        flex: 1;
        min-inline-size: 0;
        inline-size: 100%;
        block-size: 1.25rem;
        margin: 0;
        appearance: none;
        background: transparent;
        cursor: pointer;
      }

      input[type="range"]::-webkit-slider-runnable-track {
        block-size: var(--anga-border-width, 1px);
        background: var(--anga-color-track, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-pill, 0);
      }

      input[type="range"]::-webkit-slider-thumb {
        appearance: none;
        inline-size: 1rem;
        block-size: 1rem;
        margin-block-start: calc(-0.5rem + var(--anga-border-width, 1px) / 2);
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-pill, 0);
      }

      input[type="range"]::-moz-range-track {
        block-size: var(--anga-border-width, 1px);
        background: var(--anga-color-track, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-pill, 0);
      }

      input[type="range"]::-moz-range-thumb {
        inline-size: 1rem;
        block-size: 1rem;
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-pill, 0);
      }

      input[type="range"]:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      :host([vertical]) input[type="range"] {
        writing-mode: vertical-lr;
        direction: rtl;
        inline-size: auto;
        block-size: 8rem;
      }

      :host([disabled]) input[type="range"] {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .value {
        flex: none;
        min-inline-size: 2ch;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-variant-numeric: tabular-nums;
        text-align: end;
      }

      .hint {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
      }

      .error {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const valueText = this.valueText || (this.showValue ? String(this.value) : "");

    return html`
      <div part="root" class="field">
        <label part="label" class="label" for=${this.ids.input} ?hidden=${!this.label}
          >${this.label}</label
        >
        <div part="control" class="control">
          <input
            part="input"
            id=${this.ids.input}
            type="range"
            min=${this.min}
            max=${this.max}
            step=${this.step}
            .value=${String(this.value)}
            ?disabled=${this.isDisabled}
            aria-describedby=${describedBy}
            aria-valuetext=${valueText || nothing}
            @input=${this.onInput}
            @change=${this.onChange}
          />
          <span part="value" class="value" ?hidden=${!this.showValue}>${this.value}</span>
        </div>
        <div part="hint" class="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div part="error" class="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  private onInput = (event: InputEvent): void => {
    event.stopPropagation();
    this.value = Number((event.target as HTMLInputElement).value);
    this.emit("input", { value: this.value });
  };

  private onChange = (event: Event): void => {
    event.stopPropagation();
    this.value = Number((event.target as HTMLInputElement).value);
    this.sync();
    this.emit("change", { value: this.value });
  };

  private sync(): void {
    if (!this.internals) return;
    this.setFormValue(String(this.value));

    const control = this.renderRoot.querySelector<HTMLInputElement>("input") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.value < this.min) {
      flags.rangeUnderflow = true;
      message = `Value must be at least ${this.min}.`;
    }

    if (this.value > this.max) {
      flags.rangeOverflow = true;
      message = `Value must be at most ${this.max}.`;
    }

    const custom = this.error || this.customValidity;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, control);
  }

  protected override updated(): void {
    this.sync();
  }

  formResetCallback(): void {
    this.value = Number(this.getAttribute("value") ?? 0);
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = Number(state);
  }
}

defineElement("anga-slider", AngaSlider);
