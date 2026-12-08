import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { badgeManifest } from "./manifest.ts";

/** A badge. Static text, so it adds no role of its own. */
export class AngaBadge extends AngaElement {
  static override manifest = badgeManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    pill: { type: Boolean, reflect: true },
    dot: { type: Boolean, reflect: true },
  };

  declare variant: string;
  declare size: string;
  declare pill: boolean;
  declare dot: boolean;

  constructor() {
    super();
    this.variant = "default";
    this.size = "md";
    this.pill = false;
    this.dot = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        padding-block: 0.125rem;
        padding-inline: var(--anga-space-2, 0.5rem);
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid transparent;
        border-radius: var(--anga-radius-sm, 0);
        font-family: inherit;
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 500;
        line-height: 1.5;
        white-space: nowrap;
      }

      :host([pill]) .badge {
        border-radius: var(--anga-radius-pill, 999px);
        padding-inline: var(--anga-space-3, 0.75rem);
      }

      :host([size="sm"]) .badge {
        padding-inline: var(--anga-space-1, 0.25rem);
        font-size: 0.6875rem;
      }

      :host([size="lg"]) .badge {
        padding-block: var(--anga-space-1, 0.25rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([variant="secondary"]) .badge {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      :host([variant="outline"]) .badge {
        background: transparent;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border-color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      :host([variant="danger"]) .badge {
        background: transparent;
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([variant="success"]) .badge {
        background: transparent;
        color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
        border-color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([variant="warning"]) .badge {
        background: transparent;
        color: var(--anga-color-pending, oklch(0.55 0.137 76.3));
        border-color: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      :host([variant="info"]) .badge {
        background: transparent;
        color: var(--anga-color-carbon, oklch(0.416 0.133 287.9));
        border-color: var(--anga-color-carbon, oklch(0.416 0.133 287.9));
      }

      .dot {
        inline-size: 0.375rem;
        block-size: 0.375rem;
        flex: none;
        border-radius: 50%;
        background: currentColor;
      }

      .dot[hidden],
      .icon[hidden] {
        display: none;
      }

      .icon,
      .label {
        display: inline-flex;
        align-items: center;
      }
    `,
  ];

  override render() {
    return html`
      <span part="badge" class="badge">
        <span part="dot" class="dot" ?hidden=${!this.dot} aria-hidden="true"></span>
        <span part="icon" class="icon" ?hidden=${!this.hasIcon()}>
          <slot name="icon" @slotchange=${this.onIcon}></slot>
        </span>
        <span part="label" class="label"><slot></slot></span>
      </span>
    `;
  }

  private iconAssigned = false;

  override willUpdate(): void {
    this.iconAssigned = slotHasContent(this, "icon");
  }

  private hasIcon(): boolean {
    return this.iconAssigned;
  }

  private onIcon = (event: Event) => {
    const slot = event.target as HTMLSlotElement;
    this.iconAssigned = slot.assignedNodes({ flatten: true }).length > 0;
    this.requestUpdate();
  };
}

defineElement("anga-badge", AngaBadge);
