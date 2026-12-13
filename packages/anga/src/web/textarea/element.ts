import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { textareaManifest } from "./manifest.ts";

export class AngaTextarea extends AngaElement {
  static override formAssociated = true;
  static override manifest = textareaManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    name: { type: String, reflect: true },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    autocomplete: { type: String },
    rows: { type: Number, reflect: true },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare value: string;
  declare name: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare autocomplete: string;
  declare rows: number;
  declare required: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  declare invalid: boolean;
  declare size: string;

  private readonly ids: { control: string; hint: string; error: string };

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-textarea");
    this.ids = { control: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = "";
    this.name = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "";
    this.autocomplete = "";
    this.rows = 3;
    this.required = false;
    this.disabled = false;
    this.readonly = false;
    this.invalid = false;
    this.size = "md";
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
        padding: var(--anga-control-padding, 0.625rem);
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

      .control:has(textarea:focus-visible) {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([invalid]) .control {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([invalid]) .control:has(textarea:focus-visible) {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-danger, rgb(220 38 38 / 0.2));
      }

      :host([disabled]) .control,
      :host([data-anga-form-disabled]) .control {
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 50%, transparent);
      }

      textarea {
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
        line-height: 1.5;
        outline: none;
        resize: vertical;
      }

      textarea::placeholder {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 1;
      }

      textarea:disabled {
        cursor: not-allowed;
        -webkit-text-fill-color: currentColor;
        opacity: 0.5;
        resize: none;
      }

      :host([size="sm"]) .control {
        padding: var(--anga-space-2, 0.5rem);
      }

      :host([size="lg"]) .control {
        padding: var(--anga-space-3, 0.75rem);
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
        ${
          this.label
            ? html`<label class="label" part="label" for=${this.ids.control}
                >${this.label}${this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing}</label
              >`
            : nothing
        }
        <div class="control" part="control">
          <textarea
            id=${this.ids.control}
            part="textarea"
            .value=${this.value ?? ""}
            rows=${this.rows || 3}
            placeholder=${this.placeholder || nothing}
            name=${this.name || nothing}
            autocomplete=${this.autocomplete || nothing}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readonly}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @input=${this.onInput}
            @change=${this.onChange}
            @focus=${this.onFocus}
            @blur=${this.onBlur}
          ></textarea>
        </div>
        ${this.hint ? html`<div class="hint" part="hint" id=${this.ids.hint}>${this.hint}</div>` : nothing}
        ${
          this.error
            ? html`<div class="error" part="error" id=${this.ids.error} role="alert">
                ${this.error}
              </div>`
            : nothing
        }
      </div>
    `;
  }

  private onInput = (event: InputEvent) => {
    event.stopPropagation();
    const target = event.target as HTMLTextAreaElement;
    this.value = target.value;
    this.sync();
    this.emit("input", { value: this.value });
  };

  private onChange = (event: Event) => {
    event.stopPropagation();
    const target = event.target as HTMLTextAreaElement;
    this.value = target.value;
    this.sync();
    this.emit("change", { value: this.value });
  };

  private onFocus = () => {
    this.dispatchEvent(new FocusEvent("focus", { composed: true }));
  };

  private onBlur = () => {
    this.dispatchEvent(new FocusEvent("blur", { composed: true }));
  };

  private sync(): void {
    if (!this.internals) return;
    // A textarea is a successful control even when empty, matching native
    // <textarea> FormData semantics.
    this.setFormValue(this.value);

    const textarea = this.renderRoot.querySelector<HTMLTextAreaElement>("textarea") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please fill out this field.";
    }

    if (textarea && !textarea.validity.valid) {
      const native = textarea.validity;
      flags.badInput ||= native.badInput;
      flags.patternMismatch ||= native.patternMismatch;
      flags.rangeOverflow ||= native.rangeOverflow;
      flags.rangeUnderflow ||= native.rangeUnderflow;
      flags.stepMismatch ||= native.stepMismatch;
      flags.tooLong ||= native.tooLong;
      flags.tooShort ||= native.tooShort;
      flags.typeMismatch ||= native.typeMismatch;
      flags.valueMissing ||= native.valueMissing;
      message ||= textarea.validationMessage;
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, textarea);
  }

  protected override updated(): void {
    this.sync();
  }

  formResetCallback(): void {
    this.value = this.getAttribute("value") ?? "";
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }
}

defineElement("anga-textarea", AngaTextarea);
