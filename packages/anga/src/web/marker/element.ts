import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { markerManifest } from "./manifest.ts";

function hasSlotContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
    return node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim());
  });
}

/**
 * A quiet row between messages.
 *
 * The element owns the tone and the optional live-region role; the app owns
 * the text and the icon. Separators use `role="separator"`; status markers opt
 * into announcements with `live`.
 */
export class AngaMarker extends AngaElement {
  static override manifest = markerManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    tone: { type: String, reflect: true },
    live: { type: Boolean, reflect: true },
  };

  declare variant: "note" | "status" | "separator" | "date";
  declare tone: "neutral" | "info" | "running" | "error" | "success";
  declare live: boolean;

  private hasIcon = false;

  constructor() {
    super();
    this.variant = "note";
    this.tone = "neutral";
    this.live = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .marker {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        color: var(--anga-chat-marker-fg, currentColor);
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.2;
      }

      .line {
        display: none;
        flex: 1;
        block-size: var(--anga-border-width, 1px);
        background: var(--anga-color-border, currentColor);
      }

      :host([variant="separator"]) .line,
      :host([variant="date"]) .line {
        display: block;
      }

      :host([variant="separator"]) .marker,
      :host([variant="date"]) .marker {
        gap: var(--anga-space-3, 0.75rem);
      }

      :host([variant="date"]) .content {
        white-space: nowrap;
      }

      .icon {
        display: inline-flex;
        flex: none;
      }

      .content {
        min-inline-size: 0;
      }

      :host([tone="info"]) .marker {
        color: var(--anga-color-accent, currentColor);
      }

      :host([tone="running"]) .marker {
        color: var(--anga-color-pending, currentColor);
      }

      :host([tone="error"]) .marker {
        color: var(--anga-color-danger, currentColor);
      }

      :host([tone="success"]) .marker {
        color: var(--anga-color-gain, currentColor);
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private onIconSlotChange = (event: Event): void => {
    const next = hasSlotContent(event.target as HTMLSlotElement);
    if (next === this.hasIcon) return;
    this.hasIcon = next;
    this.requestUpdate();
  };

  override render() {
    const role = this.live ? "status" : this.variant === "separator" ? "separator" : nothing;

    return html`
      <div class="marker" part="marker" role=${role} aria-live=${this.live ? "polite" : nothing}>
        <span class="line line--start" part="line" aria-hidden="true"></span>
        <span class="icon" part="icon" ?hidden=${!this.hasIcon}>
          <slot name="icon" @slotchange=${this.onIconSlotChange}></slot>
        </span>
        <span class="content" part="content"><slot></slot></span>
        <span class="line line--end" part="line" aria-hidden="true"></span>
      </div>
    `;
  }
}

defineElement("anga-marker", AngaMarker);
