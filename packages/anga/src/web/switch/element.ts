import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { switchManifest } from "./manifest.ts";

export class AngaSwitch extends AngaElement {
  static override formAssociated = true;
  static override manifest = switchManifest;

  static override properties = {
    checked: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    value: { type: String },
    label: { type: String },
    hint: { type: String },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare checked: boolean;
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
    const id = nextId("anga-switch");
    this.ids = { control: id, hint: `${id}-hint` };
    this.checked = false;
    this.name = "";
    this.value = "";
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
        --anga-switch-width: 2.25rem;
        --anga-switch-height: 1.25rem;
        --anga-switch-thumb-size: 1rem;
        display: block;
      }

      .field {
        gap: var(--anga-space-1, 0.25rem);
      }

      .row {
        display: inline-flex;
        align-items: center;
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

      .track {
        position: relative;
        flex: none;
        inline-size: var(--anga-switch-width);
        block-size: var(--anga-switch-height);
        border-radius: var(--anga-radius-pill, 0rem);
        background: var(--anga-color-track, oklch(0.829 0.025 265.6));
        transition: background var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      .thumb {
        position: absolute;
        inset-block-start: 2px;
        inset-inline-start: 2px;
        inline-size: var(--anga-switch-thumb-size);
        block-size: var(--anga-switch-thumb-size);
        border-radius: var(--anga-radius-pill, 0rem);
        background: var(--anga-color-switch-thumb, var(--anga-color-bg, #fff));
        transition:
          inset-inline-start var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease),
          background var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      :host([checked]) .track {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      :host([checked]) .thumb {
        inset-inline-start: calc(var(--anga-switch-width) - var(--anga-switch-height) + 2px);
        background: var(--anga-color-accent-fg, #fff);
      }

      .native:focus-visible + .track {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([disabled]) .row,
      :host([data-anga-form-disabled]) .row {
        cursor: not-allowed;
        opacity: 0.5;
      }

      :host([size="sm"]) {
        --anga-switch-width: 1.75rem;
        --anga-switch-height: 1rem;
        --anga-switch-thumb-size: 0.75rem;
      }

      :host([size="lg"]) {
        --anga-switch-width: 2.75rem;
        --anga-switch-height: 1.5rem;
        --anga-switch-thumb-size: 1.25rem;
      }

      .label-text {
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
      }

      @media (forced-colors: active) {
        .track {
          outline: 1px solid ButtonText;
        }
        :host([checked]) .track {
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
            role="switch"
            .checked=${this.checked}
            name=${this.name || nothing}
            ?disabled=${this.isDisabled}
            ?required=${this.required}
            aria-describedby=${this.hint ? this.ids.hint : nothing}
            @change=${this.onChange}
          />
          <span class="track" part="track" aria-hidden="true">
            <span class="thumb" part="thumb"></span>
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
      message = "This setting must be enabled.";
    }

    if (this.customValidity) {
      flags.customError = true;
      message = this.customValidity;
    }

    this.setValidity(flags, message, control);
  }

  protected override updated(): void {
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

defineElement("anga-switch", AngaSwitch);
