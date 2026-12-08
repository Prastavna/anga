import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { alertManifest } from "./manifest.ts";

/** An inline alert. */
export class AngaAlert extends AngaElement {
  static override manifest = alertManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    title: { type: String },
    description: { type: String },
    live: { type: Boolean, reflect: true },
    dismissible: { type: Boolean, reflect: true },
    closeLabel: { type: String, attribute: "close-label" },
  };

  declare variant: string;
  declare title: string;
  declare description: string;
  declare live: boolean;
  declare dismissible: boolean;
  declare closeLabel: string;

  private hasIcon = false;
  private hasActions = false;
  private hasTitleSlot = false;
  private hasDescriptionSlot = false;

  constructor() {
    super();
    this.variant = "info";
    this.title = "";
    this.description = "";
    this.live = false;
    this.dismissible = false;
    this.closeLabel = "Dismiss";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-3, 0.75rem);
        padding: var(--anga-space-3, 0.75rem) var(--anga-space-4, 1rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-inline-start: 3px solid var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        border-radius: var(--anga-radius-md, 0);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      :host([variant="info"]) .root {
        border-inline-start-color: var(--anga-color-carbon, oklch(0.416 0.133 287.9));
      }

      :host([variant="success"]) .root {
        border-inline-start-color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([variant="warning"]) .root {
        border-inline-start-color: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      :host([variant="danger"]) .root {
        border-inline-start-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .icon {
        display: flex;
        flex: none;
        padding-block-start: 0.125rem;
        color: var(--anga-color-carbon, oklch(0.416 0.133 287.9));
      }

      :host([variant="success"]) .icon {
        color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([variant="warning"]) .icon {
        color: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      :host([variant="danger"]) .icon {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .glyph {
        inline-size: 1rem;
        block-size: 1rem;
      }

      .icon[hidden] .glyph {
        display: none;
      }

      .content {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .title {
        font-weight: 600;
        line-height: 1.3;
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .title[hidden],
      .description[hidden],
      .actions[hidden] {
        display: none;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        margin-block-start: var(--anga-space-2, 0.5rem);
      }

      .close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        inline-size: 1.5rem;
        block-size: 1.5rem;
        padding: 0;
        background: transparent;
        color: inherit;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        cursor: pointer;
        opacity: 0.7;
      }

      .close:hover {
        opacity: 1;
      }

      .close[hidden] {
        display: none;
      }
    `,
  ];

  override willUpdate(): void {
    this.hasIcon = slotHasContent(this, "icon");
    this.hasActions = slotHasContent(this, "actions");
    this.hasTitleSlot = slotHasContent(this, "title");
    this.hasDescriptionSlot = slotHasContent(this);
  }

  override render() {
    const role = this.live ? (this.variant === "danger" ? "alert" : "status") : nothing;
    const live = this.live ? (this.variant === "danger" ? "assertive" : "polite") : nothing;

    return html`
      <div part="root" class="root" role=${role} aria-live=${live}>
        <div part="icon" class="icon" aria-hidden="true">
          <slot name="icon" @slotchange=${this.onIcon}></slot>
          ${this.hasIcon ? nothing : this.glyph()}
        </div>
        <div part="content" class="content">
          <div part="title" class="title" ?hidden=${!this.title && !this.hasTitleSlot}>
            <slot name="title" @slotchange=${this.onTitleSlot}>${this.title || nothing}</slot>
          </div>
          <div
            part="description"
            class="description"
            ?hidden=${!this.description && !this.hasDescriptionSlot}
          >
            <slot @slotchange=${this.onDescriptionSlot}>${this.description || nothing}</slot>
          </div>
          <div part="actions" class="actions" ?hidden=${!this.hasActions}>
            <slot name="actions" @slotchange=${this.onActions}></slot>
          </div>
        </div>
        <button
          part="close"
          class="close"
          type="button"
          ?hidden=${!this.dismissible}
          aria-label=${this.closeLabel}
          @click=${this.onDismiss}
        >
          <svg class="glyph" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </button>
      </div>
    `;
  }

  private glyph() {
    const path =
      this.variant === "success"
        ? "M3 8.5l3 3 7-7"
        : this.variant === "warning"
          ? "M8 4v5M8 11.5v.5"
          : this.variant === "danger"
            ? "M8 4v5M8 11.5v.5"
            : "M8 7.5v5M8 4.5v.5";
    return html`<svg class="glyph" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d=${path} stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </svg>`;
  }

  private onDismiss = (): void => {
    this.emit("dismiss");
  };

  private assigned(event: Event): boolean {
    const slot = event.target as HTMLSlotElement;
    return slot.assignedNodes({ flatten: true }).length > 0;
  }

  private onIcon = (event: Event) => {
    this.hasIcon = this.assigned(event);
    this.requestUpdate();
  };

  private onActions = (event: Event) => {
    this.hasActions = this.assigned(event);
    this.requestUpdate();
  };

  private onTitleSlot = (event: Event) => {
    this.hasTitleSlot = this.assigned(event);
    this.requestUpdate();
  };

  private onDescriptionSlot = (event: Event) => {
    this.hasDescriptionSlot = this.assigned(event);
    this.requestUpdate();
  };
}

defineElement("anga-alert", AngaAlert);
