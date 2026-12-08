import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { inputGroupManifest } from "./manifest.ts";

/** A bordered row that joins an input with leading or trailing addons. */
export class AngaInputGroup extends AngaElement {
  static override manifest = inputGroupManifest;

  static override properties = {
    label: { type: String },
    size: { type: String, reflect: true },
  };

  declare label: string;
  declare size: string;

  private hasPrefix = false;
  private hasSuffix = false;
  private observer: MutationObserver | null = null;

  constructor() {
    super();
    this.label = "";
    this.size = "md";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof MutationObserver !== "undefined") {
      this.observer = new MutationObserver(() => this.requestUpdate());
      this.observer.observe(this, {
        childList: true,
        attributes: true,
        attributeFilter: ["slot"],
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.observer = null;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        align-items: stretch;
        inline-size: 100%;
        min-block-size: var(--anga-control-height, 2.25rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        overflow: hidden;
      }

      .root:focus-within {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      .addon {
        display: flex;
        align-items: center;
        flex: none;
        gap: var(--anga-space-2, 0.5rem);
        padding-inline: var(--anga-control-padding, 0.625rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .control {
        display: flex;
        align-items: center;
        flex: 1;
        min-inline-size: 0;
        padding-inline: var(--anga-control-padding, 0.625rem);
      }

      .control ::slotted(*) {
        flex: 1;
        min-inline-size: 0;
      }

      .control ::slotted(input) {
        border: 0;
        padding: 0;
        background: transparent;
        color: inherit;
        font: inherit;
      }

      :host([size="sm"]) .root {
        min-block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) .root {
        min-block-size: var(--anga-control-height-lg, 2.5rem);
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  protected override willUpdate(): void {
    this.hasPrefix = slotHasContent(this, "prefix");
    this.hasSuffix = slotHasContent(this, "suffix");
  }

  override render() {
    return html`
      <div part="root" class="root" role="group" aria-label=${this.label || nothing}>
        <div part="prefix" class="addon" ?hidden=${!this.hasPrefix}>
          <slot name="prefix" @slotchange=${this.onSlotChange}></slot>
        </div>
        <div part="control" class="control"><slot @slotchange=${this.onSlotChange}></slot></div>
        <div part="suffix" class="addon" ?hidden=${!this.hasSuffix}>
          <slot name="suffix" @slotchange=${this.onSlotChange}></slot>
        </div>
      </div>
    `;
  }

  private onSlotChange = (): void => {
    this.requestUpdate();
  };
}

defineElement("anga-input-group", AngaInputGroup);
