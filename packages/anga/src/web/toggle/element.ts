import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { toggleManifest } from "./manifest.ts";

/** A two-state button. */
export class AngaToggle extends AngaElement {
  static override manifest = toggleManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    pressed: { type: Boolean, reflect: true },
    value: { type: String },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare pressed: boolean;
  declare value: string;
  declare variant: string;
  declare size: string;
  declare disabled: boolean;

  private hasIcon = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    this.pressed = false;
    this.value = "";
    this.variant = "default";
    this.size = "md";
    this.disabled = false;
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
        background: transparent;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid transparent;
        border-radius: var(--anga-radius-md, 0);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        transition:
          background var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      :host([variant="outline"]) button {
        background: var(--anga-color-bg, oklch(1 0 0));
        border-color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      :host([pressed]) button {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, oklch(1 0 0));
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      :host([pressed]) button:hover:not(:disabled) {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      :host([size="sm"]) button {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) button {
        block-size: var(--anga-control-height-lg, 2.5rem);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
      }

      .label {
        display: inline-flex;
        align-items: center;
      }

      slot[name="prefix"],
      slot[name="suffix"] {
        display: inline-flex;
        align-items: center;
        flex: none;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  protected override willUpdate(): void {
    this.hasIcon = slotHasContent(this, "icon");
  }

  private onSlotChange = (): void => {
    this.requestUpdate();
  };

  override render() {
    return html`
      <button
        part="button"
        type="button"
        ?disabled=${this.isDisabled}
        aria-pressed=${this.pressed ? "true" : "false"}
        @click=${this.onClick}
      >
        <span part="icon" class="icon" ?hidden=${!this.hasIcon}
          ><slot name="icon" @slotchange=${this.onSlotChange}></slot
        ></span>
        <slot name="prefix"></slot>
        <span part="label" class="label"><slot></slot></span>
        <slot name="suffix"></slot>
      </button>
    `;
  }

  private onClick = (): void => {
    if (this.isDisabled) return;
    this.pressed = !this.pressed;
    this.emit("change", { pressed: this.pressed, value: this.value });
  };
}

defineElement("anga-toggle", AngaToggle);
