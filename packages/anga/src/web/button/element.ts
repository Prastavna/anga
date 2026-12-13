import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { buttonManifest } from "./manifest.ts";

/**
 * Attributes that describe the native button's state. The host is not the
 * element assistive technology sees: the inner native button is. Anything an
 * author puts on the host therefore has to be forwarded to it.
 */
const ARIA_ATTRIBUTES = ["aria-label", "aria-pressed", "aria-expanded", "aria-haspopup"] as const;
const FORWARDED = new Set<string>(ARIA_ATTRIBUTES);

/**
 * A button.
 *
 * Native `<button>` keeps role, keyboard activation and the disabled state.
 * The element is form-associated so `type=submit` and `type=reset` can act on
 * an enclosing form even though the native button sits in a shadow root.
 */
export class AngaButton extends AngaElement {
  static override formAssociated = true;
  static override manifest = buttonManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    type: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    name: { type: String, reflect: true },
    value: { type: String },
    disabled: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
  };

  declare type: string;
  declare variant: string;
  declare size: string;
  declare name: string;
  declare value: string;
  declare disabled: boolean;
  declare loading: boolean;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm || this.loading;
  }

  constructor() {
    super();
    this.type = "button";
    this.variant = "primary";
    this.size = "md";
    this.name = "";
    this.value = "";
    this.disabled = false;
    this.loading = false;
  }

  /**
   * Forwarded ARIA attributes are not reactive properties, so observe them
   * explicitly. Without this, changing `aria-label` after the first render
   * would leave the native button with the old name.
   */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...ARIA_ATTRIBUTES];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (FORWARDED.has(name)) this.requestUpdate();
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--anga-space-2, 0.5rem);
        block-size: var(--anga-control-height, 2.25rem);
        padding-block: 0;
        padding-inline: var(--anga-control-padding, 0.625rem);
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid transparent;
        border-radius: var(--anga-radius-md, 0rem);
        box-shadow: var(--anga-button-shadow, none);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        transition:
          background var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          transform var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      button:hover:not(:disabled) {
        background: color-mix(
          in oklab,
          var(--anga-color-accent, oklch(0.289 0.062 263.9)) 90%,
          transparent
        );
      }

      button:active:not(:disabled) {
        transform: translateY(1px);
      }

      button:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 0;
      }

      button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      :host([loading]) button {
        cursor: progress;
      }

      :host([variant="secondary"]) button {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      :host([variant="secondary"]) button:hover:not(:disabled) {
        background: color-mix(
          in oklab,
          var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5)) 82%,
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6))
        );
      }

      :host([variant="outline"]) button {
        background: var(--anga-color-bg, oklch(1 0 0));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border-color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      :host([variant="outline"]) button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      :host([variant="danger"]) button {
        background: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        color: var(--anga-color-danger-fg, oklch(1 0 0));
      }

      :host([variant="danger"]) button:hover:not(:disabled) {
        background: color-mix(
          in oklab,
          var(--anga-color-danger, oklch(0.53 0.207 22.3)) 90%,
          transparent
        );
      }

      :host([size="sm"]) button {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) button {
        block-size: var(--anga-control-height-lg, 2.5rem);
      }

      .label {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      slot[name="prefix"],
      slot[name="suffix"] {
        display: inline-flex;
        align-items: center;
        flex: none;
      }

      .spinner {
        inline-size: 0.875rem;
        block-size: 0.875rem;
        border: 2px solid currentColor;
        border-block-start-color: transparent;
        border-radius: var(--anga-radius-pill, 50%);
        animation: anga-button-spin var(--anga-duration-slower, 700ms)
          var(--anga-ease-linear, linear) infinite;
      }

      @keyframes anga-button-spin {
        to {
          transform: rotate(360deg);
        }
      }

      @media (forced-colors: active) {
        button {
          border: 1px solid ButtonText;
        }
      }
    `,
  ];

  override render() {
    return html`
      <button
        part="button"
        type="button"
        ?disabled=${this.isDisabled}
        aria-busy=${this.loading ? "true" : nothing}
        aria-label=${this.getAttribute("aria-label") || nothing}
        aria-pressed=${this.getAttribute("aria-pressed") || nothing}
        aria-expanded=${this.getAttribute("aria-expanded") || nothing}
        aria-haspopup=${this.getAttribute("aria-haspopup") || nothing}
        @click=${this.onClick}
        @focus=${this.onFocus}
        @blur=${this.onBlur}
      >
        ${this.loading ? html`<span class="spinner" part="spinner" aria-hidden="true"></span>` : nothing}
        <slot name="prefix"></slot>
        <span class="label" part="label"><slot></slot></span>
        <slot name="suffix"></slot>
      </button>
    `;
  }

  private onClick = (): void => {
    if (this.isDisabled) return;
    if (this.type === "submit") {
      this.submit();
    } else if (this.type === "reset") {
      this.form?.reset();
    }
  };

  /**
   * Submit through the form owner. The native button is in the shadow root and
   * cannot submit by itself, and a form-associated custom element is not a
   * native submitter. A temporary hidden input carries name/value into the
   * submit event, then disappears.
   */
  private submit(): void {
    const form = this.form;
    if (!form) return;

    let marker: HTMLInputElement | null = null;
    if (this.name) {
      marker = document.createElement("input");
      marker.type = "hidden";
      marker.name = this.name;
      marker.value = this.value ?? "";
      form.append(marker);
    }

    try {
      form.requestSubmit();
    } finally {
      marker?.remove();
    }
  }

  private onFocus = () => {
    this.dispatchEvent(new FocusEvent("focus", { composed: true }));
  };

  private onBlur = () => {
    this.dispatchEvent(new FocusEvent("blur", { composed: true }));
  };
}

defineElement("anga-button", AngaButton);
