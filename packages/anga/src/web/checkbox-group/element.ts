import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { checkboxGroupManifest } from "./manifest.ts";

export interface CheckboxGroupOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

/**
 * A checkbox group.
 *
 * Options are data so every native checkbox lands in one shadow tree, matching
 * the radio group. A group needs a shared label, hint and error, which separate
 * `anga-checkbox` elements cannot provide; checked values submit as repeated
 * entries under one name.
 */
export class AngaCheckboxGroup extends AngaElement {
  static override formAssociated = true;
  static override manifest = checkboxGroupManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: Array, attribute: false },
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

  declare value: string[];
  declare options: CheckboxGroupOption[];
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
  private defaultValues: string[] = [];
  private defaultCaptured = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get items(): CheckboxGroupOption[] {
    return Array.isArray(this.options) ? this.options : [];
  }

  private get selected(): string[] {
    return Array.isArray(this.value) ? this.value : [];
  }

  constructor() {
    super();
    const id = nextId("anga-checkbox-group");
    this.ids = { group: id, label: `${id}-label`, hint: `${id}-hint`, error: `${id}-error` };
    this.value = [];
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

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      this.defaultValues = [...this.selected];
      this.defaultCaptured = true;
    }
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        --anga-checkbox-size: 1.125rem;
        display: block;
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
        gap: var(--anga-space-3, 0.75rem);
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

      .box {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-checkbox-size);
        block-size: var(--anga-checkbox-size);
        margin-block-start: 0.1em;
        color: var(--anga-color-accent-fg, #fff);
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0rem);
        transition:
          background 120ms ease,
          border-color 120ms ease;
      }

      .box svg {
        inline-size: 0.75rem;
        block-size: 0.75rem;
      }

      .check {
        opacity: 0;
      }

      .native:checked + .box {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .native:checked + .box .check {
        opacity: 1;
      }

      .native:focus-visible + .box {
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
        --anga-checkbox-size: 1rem;
      }

      :host([size="lg"]) {
        --anga-checkbox-size: 1.375rem;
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
        .box {
          border: 1px solid ButtonText;
        }
        .native:checked + .box {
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
    const selected = this.selected;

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
          role="group"
          aria-labelledby=${this.label ? this.ids.label : nothing}
          aria-describedby=${describedBy}
          aria-invalid=${invalid ? "true" : nothing}
          aria-required=${this.required ? "true" : nothing}
        >
          ${this.items.map(
            (option, index) => html`
              <label class="option" part="option">
                <input
                  class="native"
                  type="checkbox"
                  name=${this.ids.group}
                  value=${option.value}
                  .checked=${selected.includes(option.value)}
                  ?disabled=${this.isDisabled || Boolean(option.disabled)}
                  aria-describedby=${
                    option.description ? `${this.ids.group}-option-${index}-description` : nothing
                  }
                  @change=${this.onChange}
                />
                <span class="box" part="checkbox" aria-hidden="true">
                  <svg
                    class="check"
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M2.5 6.25 5 8.75l4.5-5.5"
                      stroke="currentColor"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </span>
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
    const checked = Array.from(
      this.renderRoot.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked'),
    ).map((input) => input.value);
    this.value = checked;
    this.sync();
    this.emit("change", { value: [...checked] });
  };

  private sync(): void {
    if (!this.internals) return;
    const available = new Set(this.items.map((option) => option.value));
    const selected = this.selected.filter((value) => available.has(value));

    if (this.name) {
      const data = new FormData();
      for (const value of selected) data.append(this.name, value);
      this.setFormValue(data);
    } else {
      this.setFormValue(null);
    }

    const control =
      this.renderRoot.querySelector<HTMLInputElement>('input[type="checkbox"]') ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && selected.length === 0) {
      flags.valueMissing = true;
      message = "Please select at least one option.";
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
    this.value = [...this.defaultValues];
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof FormData !== "undefined" && state instanceof FormData) {
      this.value = state.getAll(this.name).map(String);
      return;
    }
    if (Array.isArray(state)) {
      this.value = state.map(String);
      return;
    }
    if (typeof state === "string") {
      this.value = state ? [state] : [];
    }
  }
}

defineElement("anga-checkbox-group", AngaCheckboxGroup);
