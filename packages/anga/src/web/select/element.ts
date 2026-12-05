import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { selectManifest } from "./manifest.ts";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * Select built on a native `<select>`.
 *
 * The popup, mobile picker, type-ahead and keyboard model are the platform's.
 * Options are data because a native select only reads `<option>` children in its
 * own tree; slotted options in the light DOM would be ignored.
 */
export class AngaSelect extends AngaElement {
  static override formAssociated = true;
  static override manifest = selectManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    options: { type: Array, attribute: false },
    name: { type: String, reflect: true },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare value: string;
  declare options: SelectOption[];
  declare name: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare required: boolean;
  declare disabled: boolean;
  declare invalid: boolean;
  declare size: string;

  private readonly ids: { control: string; hint: string; error: string };

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get items(): SelectOption[] {
    return Array.isArray(this.options) ? this.options : [];
  }

  constructor() {
    super();
    const id = nextId("anga-select");
    this.ids = { control: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = "";
    this.options = [];
    this.name = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "";
    this.required = false;
    this.disabled = false;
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
        position: relative;
        display: flex;
        align-items: center;
      }

      select {
        appearance: none;
        inline-size: 100%;
        block-size: var(--anga-control-height, 2.25rem);
        padding-block: 0;
        padding-inline: var(--anga-control-padding, 0.625rem) 2rem;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        cursor: pointer;
        transition:
          border-color 120ms ease,
          box-shadow 120ms ease;
      }

      select:focus {
        outline: none;
      }

      select:focus-visible {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([invalid]) select {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([invalid]) select:focus-visible {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-danger, rgb(220 38 38 / 0.2));
      }

      :host([disabled]) select,
      :host([data-anga-form-disabled]) select {
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 50%, transparent);
        cursor: not-allowed;
      }

      select:disabled {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 0.5;
      }

      select option {
        color: var(--anga-color-fg, CanvasText);
        background: var(--anga-color-bg, #fff);
      }

      .chevron {
        position: absolute;
        inset-inline-end: var(--anga-control-padding, 0.625rem);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        pointer-events: none;
      }

      :host([disabled]) .chevron,
      :host([data-anga-form-disabled]) .chevron {
        opacity: 0.5;
      }

      :host([size="sm"]) select {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) select {
        block-size: var(--anga-control-height-lg, 2.5rem);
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
          <select
            id=${this.ids.control}
            part="select"
            name=${this.name || nothing}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @change=${this.onChange}
          >
            ${
              this.placeholder
                ? html`<option value="" disabled ?selected=${!this.value}>
                    ${this.placeholder}
                  </option>`
                : nothing
            }
            ${this.items.map(
              (option) => html`
                <option
                  value=${option.value}
                  ?disabled=${option.disabled}
                  ?selected=${option.value === this.value}
                >
                  ${option.label}
                </option>
              `,
            )}
          </select>
          <span class="chevron" part="chevron" aria-hidden="true">
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M3.5 5.25 7 8.75l3.5-3.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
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
    const select = event.target as HTMLSelectElement;
    this.value = select.value;
    this.sync();
    this.emit("change", { value: this.value });
  };

  /**
   * Keep the native select and the `value` property in step. Without a
   * placeholder, choosing the first enabled option mirrors the browser's own
   * default selection so the visible option and `value` never disagree.
   */
  private syncSelection(): void {
    const select = this.renderRoot.querySelector<HTMLSelectElement>("select");
    if (!select) return;

    const items = this.items;
    if (items.some((option) => option.value === this.value)) {
      select.value = this.value;
      return;
    }

    if (this.placeholder) {
      if (select.options.length > 0) select.selectedIndex = 0;
      return;
    }

    const first = items.findIndex((option) => !option.disabled);
    if (first >= 0 && select.options[first]) {
      select.selectedIndex = first;
      if (this.value !== items[first]!.value) this.value = items[first]!.value;
      return;
    }

    if (items.length > 0) {
      select.selectedIndex = 0;
      if (this.value !== select.value) this.value = select.value;
      return;
    }

    if (this.value !== "") this.value = "";
  }

  private sync(): void {
    if (!this.internals) return;
    // A select is a successful control even when empty, matching native
    // <select> FormData semantics.
    this.setFormValue(this.value);

    const select = this.renderRoot.querySelector<HTMLSelectElement>("select") ?? undefined;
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

    this.setValidity(flags, message, select);
  }

  protected override updated(): void {
    this.syncSelection();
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

defineElement("anga-select", AngaSelect);
