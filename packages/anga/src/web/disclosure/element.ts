import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { disclosureManifest } from "./manifest.ts";

function hasSlotContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
    return node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim());
  });
}

/**
 * A collapsible section.
 *
 * The trigger is a native `<summary>` inside a native `<details>`, so the
 * expanded state, keyboard activation and hidden content are the platform's.
 * The element only adds controlled `open`, a `change` event, the disabled
 * guard and the house styling.
 */
export class AngaDisclosure extends AngaElement {
  static override manifest = disclosureManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    open: { type: Boolean, reflect: true },
    summary: { type: String },
    disabled: { type: Boolean, reflect: true },
    variant: { type: String, reflect: true },
  };

  declare open: boolean;
  declare summary: string;
  declare disabled: boolean;
  declare variant: "plain" | "bordered";

  private hasSummarySlot = false;

  constructor() {
    super();
    this.open = false;
    this.summary = "Details";
    this.disabled = false;
    this.variant = "plain";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        color: var(--anga-color-fg, CanvasText);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([variant="bordered"]) .root {
        overflow: clip;
        border: var(--anga-border-width, 1px) solid var(--anga-color-border, currentColor);
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg, Canvas);
      }

      summary {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
        list-style: none;
        cursor: pointer;
        user-select: none;
      }

      summary::-webkit-details-marker {
        display: none;
      }

      summary:hover {
        background: color-mix(in oklab, currentColor 6%, transparent);
      }

      summary:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: -2px;
      }

      :host([disabled]) summary {
        cursor: not-allowed;
        opacity: 0.6;
      }

      :host([disabled]) summary:hover {
        background: transparent;
      }

      .icon {
        display: inline-flex;
        flex: none;
        color: var(--anga-color-fg-muted, currentColor);
        transition: transform 150ms ease;
      }

      .icon svg {
        inline-size: 1rem;
        block-size: 1rem;
      }

      .root[open] .icon {
        transform: rotate(90deg);
      }

      .label {
        flex: 1;
        min-inline-size: 0;
      }

      .content {
        padding: 0 var(--anga-space-3, 0.75rem) var(--anga-space-3, 0.75rem);
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private onSummarySlotChange = (event: Event): void => {
    const next = hasSlotContent(event.target as HTMLSlotElement);
    if (next === this.hasSummarySlot) return;
    this.hasSummarySlot = next;
    this.requestUpdate();
  };

  private onToggle = (): void => {
    const details = this.renderRoot.querySelector<HTMLDetailsElement>("details");
    if (!details) return;
    // Programmatic open changes also fire toggle. Only a real state change
    // needs to reach the app.
    if (details.open === this.open) return;
    this.open = details.open;
    this.emit("change", { open: this.open });
  };

  private onSummaryClick = (event: Event): void => {
    if (this.disabled) event.preventDefault();
  };

  private onSummaryKeyDown = (event: KeyboardEvent): void => {
    if (!this.disabled) return;
    if (event.key === "Enter" || event.key === " ") event.preventDefault();
  };

  override render() {
    const summary = this.summary || "Details";

    return html`
      <details class="root" part="root" ?open=${this.open} @toggle=${this.onToggle}>
        <summary
          part="trigger"
          aria-disabled=${this.disabled ? "true" : nothing}
          tabindex=${this.disabled ? "-1" : nothing}
          @click=${this.onSummaryClick}
          @keydown=${this.onSummaryKeyDown}
        >
          <span class="icon" part="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path
                d="M9 18l6-6-6-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span class="label" part="label">
            <slot name="summary" @slotchange=${this.onSummarySlotChange}></slot>
            ${this.hasSummarySlot ? nothing : summary}
          </span>
        </summary>

        <div class="content" part="content"><slot></slot></div>
      </details>
    `;
  }
}

defineElement("anga-disclosure", AngaDisclosure);
