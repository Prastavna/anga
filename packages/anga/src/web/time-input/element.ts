import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { timeInputManifest } from "./manifest.ts";

/**
 * A form-associated time field.
 *
 * The native `<input type="time">` owns the picker, the keyboard model and the
 * HH:MM value. The element only adds the house chrome, a clear button and the
 * form wiring.
 */
export class AngaTimeInput extends AngaElement {
  static override formAssociated = true;
  static override manifest = timeInputManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    min: { type: String },
    max: { type: String },
    step: { type: Number },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    clearable: { type: Boolean },
  };

  declare value: string;
  declare min: string;
  declare max: string;
  declare step: number;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare required: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  declare invalid: boolean;
  declare size: string;
  declare clearable: boolean;

  private readonly ids: { input: string; hint: string; error: string };
  private defaultValue = "";
  private defaultCaptured = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-time-input");
    this.ids = { input: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = "";
    this.min = "";
    this.max = "";
    this.step = 60;
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "";
    this.required = false;
    this.disabled = false;
    this.readonly = false;
    this.invalid = false;
    this.size = "md";
    this.clearable = true;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      // Capture the markup default before any user edit. `value` does not
      // reflect, but a captured copy keeps reset behaviour explicit.
      this.defaultValue = this.getAttribute("value") ?? "";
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
        border-radius: var(--anga-radius-md, 0rem);
        transition:
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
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

      :host([size="sm"]) .control {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) .control {
        block-size: var(--anga-control-height-lg, 2.5rem);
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
        border-radius: var(--anga-radius-md, 0rem);
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: pointer;
      }

      .clear:hover {
        color: var(--anga-color-fg, CanvasText);
      }

      .clear:disabled {
        cursor: not-allowed;
      }

      .clear svg {
        inline-size: 0.75rem;
        block-size: 0.75rem;
      }
    `,
  ];

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = this.invalid || Boolean(this.error);

    return html`
      <div class="field" part="field">
        <label class="label" part="label" for=${this.ids.input} ?hidden=${!this.label}
          >${this.label}${
            this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing
          }</label
        >
        <div class="control" part="control">
          <input
            id=${this.ids.input}
            part="input"
            type="time"
            .value=${this.value ?? ""}
            min=${this.min || nothing}
            max=${this.max || nothing}
            step=${this.step || nothing}
            placeholder=${this.placeholder || nothing}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readonly}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @input=${this.onInput}
            @change=${this.onChange}
            @keydown=${this.onKeydown}
          />
          <button
            class="clear"
            part="clear"
            type="button"
            aria-label=${message("clearTime")}
            ?hidden=${!this.clearable || !this.value || this.isDisabled || this.readonly}
            @click=${this.onClear}
          >
            ${iconTemplate("x", { strokeWidth: 2.5 })}
          </button>
        </div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  private onInput = (event: Event) => {
    // The native event is composed and would escape the shadow root as a
    // second, detail-less "input". Replace it with the richer host event.
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    this.value = input.value;
    this.sync();
    this.emit("input", { value: this.value });
  };

  private onChange = (event: Event) => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    this.value = input.value;
    this.sync();
    this.emit("change", { value: this.value });
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (
      event.key !== "Enter" ||
      event.isComposing ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }
    const form = this.form;
    if (!form) return;
    // The native input lives in a shadow root and has no form owner, so the
    // browser cannot perform implicit submission itself.
    event.preventDefault();
    form.requestSubmit();
  };

  private onClear = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled || this.readonly || !this.value) return;
    this.value = "";
    this.sync();
    this.emit("input", { value: "" });
    this.emit("change", { value: "" });
    this.renderRoot.querySelector<HTMLInputElement>("input")?.focus();
  };

  private sync(): void {
    if (!this.internals) return;
    // A time field is a successful control even when empty, matching native
    // <input> FormData semantics.
    this.setFormValue(this.value);

    const input = this.renderRoot.querySelector<HTMLInputElement>("input") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please fill out this field.";
    }

    if (input && !input.validity.valid) {
      const native = input.validity;
      flags.badInput ||= native.badInput;
      flags.rangeOverflow ||= native.rangeOverflow;
      flags.rangeUnderflow ||= native.rangeUnderflow;
      flags.stepMismatch ||= native.stepMismatch;
      flags.typeMismatch ||= native.typeMismatch;
      flags.valueMissing ||= native.valueMissing;
      message ||= input.validationMessage;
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
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }
}

defineElement("anga-time-input", AngaTimeInput);
