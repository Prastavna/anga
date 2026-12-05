import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { checkboxManifest } from "./manifest.ts";

export class AngaCheckbox extends AngaElement {
  static override formAssociated = true;
  static override manifest = checkboxManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    checked: { type: Boolean, reflect: true },
    indeterminate: { type: Boolean, attribute: false },
    name: { type: String, reflect: true },
    value: { type: String },
    label: { type: String },
    hint: { type: String },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare checked: boolean;
  declare indeterminate: boolean;
  declare name: string;
  declare value: string;
  declare label: string;
  declare hint: string;
  declare disabled: boolean;
  declare required: boolean;
  declare size: string;

  private readonly ids: { control: string; hint: string };
  private defaultChecked = false;
  private defaultCaptured = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-checkbox");
    this.ids = { control: id, hint: `${id}-hint` };
    this.checked = false;
    this.indeterminate = false;
    this.name = "";
    this.value = "on";
    this.label = "";
    this.hint = "";
    this.disabled = false;
    this.required = false;
    this.size = "md";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      // Capture the markup default before Lit reflects user changes back to
      // the attribute. `checked` is reflected for styling, so reading the
      // attribute during reset would return the *current* state.
      this.defaultChecked = this.hasAttribute("checked");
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

      .field {
        gap: var(--anga-space-1, 0.25rem);
      }

      .row {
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

      .check,
      .dash {
        opacity: 0;
      }

      :host([checked]) .box,
      :host([indeterminate]) .box {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      :host([checked]) .check {
        opacity: 1;
      }

      :host([indeterminate]) .check {
        opacity: 0;
      }

      :host([indeterminate]) .dash {
        opacity: 1;
      }

      .native:focus-visible + .box {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([disabled]) .row,
      :host([data-anga-form-disabled]) .row {
        cursor: not-allowed;
        opacity: 0.5;
      }

      :host([size="sm"]) {
        --anga-checkbox-size: 1rem;
      }

      :host([size="lg"]) {
        --anga-checkbox-size: 1.375rem;
      }

      .label-text {
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
      }

      .hint {
        margin-inline-start: calc(var(--anga-checkbox-size) + var(--anga-space-3, 0.75rem));
      }

      @media (forced-colors: active) {
        .box {
          border: 1px solid ButtonText;
        }
        :host([checked]) .box,
        :host([indeterminate]) .box {
          background: Highlight;
          forced-color-adjust: none;
        }
      }
    `,
  ];

  override render() {
    return html`
      <div class="field" part="field">
        <label class="row">
          <input
            class="native"
            id=${this.ids.control}
            type="checkbox"
            .checked=${this.checked}
            name=${this.name || nothing}
            value=${this.value || "on"}
            ?disabled=${this.isDisabled}
            ?required=${this.required}
            aria-describedby=${this.hint ? this.ids.hint : nothing}
            @change=${this.onChange}
          />
          <span class="box" part="box" aria-hidden="true">
            <svg class="check" viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
              <path
                d="M2.5 6.25 5 8.75l4.5-5.5"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <svg class="dash" viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
              <path d="M3 6h6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
            </svg>
          </span>
          <span class="label-text" part="label">
            <slot name="label">${this.label}</slot>
            ${this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing}
          </span>
        </label>
        ${
          this.hint
            ? html`<div class="hint" part="hint" id=${this.ids.hint}>
                <slot name="hint">${this.hint}</slot>
              </div>`
            : nothing
        }
      </div>
    `;
  }

  private onChange = (event: Event) => {
    event.stopPropagation();
    this.checked = (event.target as HTMLInputElement).checked;
    // Toggling a mixed checkbox clears the native mixed state.
    this.indeterminate = false;
    this.sync();
    this.emit("change", { checked: this.checked });
  };

  private sync(): void {
    if (!this.internals) return;
    this.setFormValue(this.checked ? this.value || "on" : null);

    const control = this.renderRoot.querySelector<HTMLInputElement>(".native") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.checked) {
      flags.valueMissing = true;
      message = "Please check this box.";
    }

    if (this.customValidity) {
      flags.customError = true;
      message = this.customValidity;
    }

    this.setValidity(flags, message, control);
  }

  protected override updated(): void {
    const control = this.renderRoot.querySelector<HTMLInputElement>(".native");
    if (control) control.indeterminate = this.indeterminate;
    this.sync();
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.checked = state === this.value || state === "on";
    }
  }
}

defineElement("anga-checkbox", AngaCheckbox);
