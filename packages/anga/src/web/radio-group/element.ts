import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { radioGroupManifest } from "./manifest.ts";

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

/**
 * A radio group.
 *
 * The options are data so every native radio lands in one shadow tree. Radios
 * with the same name in *different* shadow roots are not grouped by the browser,
 * so slotted `<anga-radio>` elements would lose arrow-key selection.
 */
export class AngaRadioGroup extends AngaElement {
  static override formAssociated = true;
  static override manifest = radioGroupManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    options: { type: Array, attribute: false },
    name: { type: String, reflect: true },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    orientation: { type: String, reflect: true },
    size: { type: String, reflect: true },
  };

  declare value: string;
  declare options: RadioOption[];
  declare name: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare required: boolean;
  declare disabled: boolean;
  declare invalid: boolean;
  declare orientation: string;
  declare size: string;

  private readonly ids: { group: string; label: string; hint: string; error: string };

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get items(): RadioOption[] {
    return Array.isArray(this.options) ? this.options : [];
  }

  constructor() {
    super();
    const id = nextId("anga-radio-group");
    this.ids = { group: id, label: `${id}-label`, hint: `${id}-hint`, error: `${id}-error` };
    this.value = "";
    this.options = [];
    this.name = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.required = false;
    this.disabled = false;
    this.invalid = false;
    this.orientation = "vertical";
    this.size = "md";
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        --anga-radio-size: 1.125rem;
        display: block;
      }

      .field {
        gap: var(--anga-space-2, 0.5rem);
      }

      .group {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
      }

      :host([orientation="horizontal"]) .group {
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--anga-space-4, 1rem);
      }

      .option {
        position: relative;
        display: inline-flex;
        align-items: flex-start;
        gap: var(--anga-space-2, 0.5rem);
        cursor: pointer;
      }

      .native {
        position: absolute;
        opacity: 0;
        inline-size: 1px;
        block-size: 1px;
        margin: 0;
        pointer-events: none;
      }

      .dot {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-radio-size);
        block-size: var(--anga-radio-size);
        margin-block-start: 0.1em;
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-pill, 50%);
        transition:
          background var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .dot::after {
        content: "";
        inline-size: 0.5rem;
        block-size: 0.5rem;
        border-radius: var(--anga-radius-pill, 50%);
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        opacity: 0;
        transition: opacity var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .native:checked + .dot {
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .native:checked + .dot::after {
        opacity: 1;
      }

      .native:focus-visible + .dot {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      .option:has(.native:disabled) {
        cursor: not-allowed;
        opacity: 0.5;
      }

      :host([disabled]) .option,
      :host([data-anga-form-disabled]) .option {
        cursor: not-allowed;
        opacity: 0.5;
      }

      :host([size="sm"]) {
        --anga-radio-size: 1rem;
      }

      :host([size="lg"]) {
        --anga-radio-size: 1.375rem;
      }

      .option__text {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        min-inline-size: 0;
      }

      .option__label {
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
      }

      .option__description {
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      :host([invalid]) .label,
      :host([invalid]) .error {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      @media (forced-colors: active) {
        .dot {
          border: 1px solid ButtonText;
        }
        .native:checked + .dot::after {
          background: Highlight;
          forced-color-adjust: none;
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
    const options = this.items;

    return html`
      <div class="field" part="field">
        ${
          this.label
            ? html`<span class="label" part="label" id=${this.ids.label}
                >${this.label}${this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing}</span
              >`
            : nothing
        }
        <div
          class="group"
          part="group"
          role="radiogroup"
          aria-labelledby=${this.label ? this.ids.label : nothing}
          aria-describedby=${describedBy}
          aria-invalid=${invalid ? "true" : nothing}
          aria-required=${this.required ? "true" : nothing}
        >
          ${options.map(
            (option, index) => html`
              <label class="option" part="option">
                <input
                  class="native"
                  type="radio"
                  name=${this.ids.group}
                  value=${option.value}
                  .checked=${option.value === this.value}
                  ?disabled=${this.isDisabled || Boolean(option.disabled)}
                  aria-describedby=${
                    option.description ? `${this.ids.group}-option-${index}-description` : nothing
                  }
                  @change=${this.onChange}
                />
                <span class="dot" part="radio" aria-hidden="true"></span>
                <span class="option__text">
                  <span class="option__label" part="option-label">${option.label}</span>
                  ${
                    option.description
                      ? html`<span
                          class="option__description"
                          part="option-description"
                          id=${`${this.ids.group}-option-${index}-description`}
                          >${option.description}</span
                        >`
                      : nothing
                  }
                </span>
              </label>
            `,
          )}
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

  private onChange = (event: Event) => {
    event.stopPropagation();
    this.value = (event.target as HTMLInputElement).value;
    this.sync();
    this.emit("change", { value: this.value });
  };

  private sync(): void {
    if (!this.internals) return;
    // No checked radio submits nothing, matching a native radio group.
    this.setFormValue(this.value || null);

    const control = this.renderRoot.querySelector<HTMLInputElement>(".native") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please select an option.";
    }

    const custom = this.customValidity || this.error;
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
    this.value = this.getAttribute("value") ?? "";
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }
}

defineElement("anga-radio-group", AngaRadioGroup);
