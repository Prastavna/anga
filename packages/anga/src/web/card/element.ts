import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { cardManifest } from "./manifest.ts";

/**
 * A card.
 *
 * Every region is a slot with a fallback wrapper. Empty regions are hidden so
 * the spacing stays honest, and the wrappers always exist so `::part()` and the
 * documented part list are stable.
 */
export class AngaCard extends AngaElement {
  static override manifest = cardManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    orientation: { type: String, reflect: true },
    interactive: { type: Boolean, reflect: true },
  };

  declare variant: string;
  declare size: string;
  declare orientation: string;
  declare interactive: boolean;

  private hasMedia = false;
  private hasHeader = false;
  private hasTitle = false;
  private hasDescription = false;
  private hasActions = false;
  private hasFooter = false;

  constructor() {
    super();
    this.variant = "outline";
    this.size = "md";
    this.orientation = "vertical";
    this.interactive = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-4, 1rem);
        block-size: 100%;
        padding: var(--anga-card-padding, var(--anga-space-4, 1rem));
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        color: inherit;
        transition:
          border-color var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease),
          transform var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      :host([size="sm"]) .root {
        padding: var(--anga-space-3, 0.75rem);
        gap: var(--anga-space-3, 0.75rem);
      }

      :host([size="lg"]) .root {
        padding: var(--anga-space-6, 1.5rem);
        gap: var(--anga-space-5, 1.25rem);
      }

      :host([variant="elevated"]) .root {
        border-color: transparent;
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px rgb(0 0 0 / 0.24));
      }

      :host([variant="ghost"]) .root {
        background: transparent;
        border-color: transparent;
        padding-inline: 0;
      }

      :host([variant="accent"]) .root {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border-color: transparent;
      }

      :host([interactive]) .root:hover {
        border-color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px rgb(0 0 0 / 0.24));
        transform: translateY(-1px);
      }

      :host([interactive]) .root:focus-within {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      :host([orientation="horizontal"]) .root {
        flex-direction: row;
        align-items: stretch;
      }

      .media {
        display: flex;
        flex: none;
        overflow: hidden;
        border-radius: var(--anga-radius-sm, 0);
      }

      :host([orientation="vertical"]) .media {
        margin: calc(-1 * var(--anga-card-padding, var(--anga-space-4, 1rem)));
        margin-block-end: 0;
      }

      :host([orientation="horizontal"]) .media {
        inline-size: 30%;
        margin: calc(-1 * var(--anga-card-padding, var(--anga-space-4, 1rem)));
        margin-inline-end: 0;
      }

      .media[hidden] {
        display: none;
      }

      .body {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--anga-space-4, 1rem);
        min-inline-size: 0;
      }

      .header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--anga-space-3, 0.75rem);
      }

      .heading {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      .title {
        font-family: var(--anga-font-heading, inherit);
        font-size: var(--anga-font-size-lg, 1.125rem);
        font-weight: 600;
        line-height: 1.25;
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .content {
        flex: 1;
        min-inline-size: 0;
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--anga-space-2, 0.5rem);
      }

      @media print {
        :host {
          break-inside: avoid;
        }
      }
    `,
  ];

  override willUpdate(): void {
    this.hasMedia = slotHasContent(this, "media");
    this.hasHeader = slotHasContent(this, "header");
    this.hasTitle = slotHasContent(this, "title");
    this.hasDescription = slotHasContent(this, "description");
    this.hasActions = slotHasContent(this, "actions");
    this.hasFooter = slotHasContent(this, "footer");
  }

  override render() {
    return html`
      <div part="root" class="root">
        <div part="media" class="media" ?hidden=${!this.hasMedia}>
          <slot name="media" @slotchange=${this.onMedia}></slot>
        </div>
        <div class="body">
          <div
            part="header"
            class="header"
            ?hidden=${!this.hasHeader && !this.hasTitle && !this.hasDescription && !this.hasActions}
          >
            <slot name="header" @slotchange=${this.onHeader}>
              <div class="heading">
                <div part="title" class="title" ?hidden=${!this.hasTitle}>
                  <slot name="title" @slotchange=${this.onTitle}></slot>
                </div>
                <div part="description" class="description" ?hidden=${!this.hasDescription}>
                  <slot name="description" @slotchange=${this.onDescription}></slot>
                </div>
              </div>
            </slot>
            <div part="actions" class="actions" ?hidden=${!this.hasActions}>
              <slot name="actions" @slotchange=${this.onActions}></slot>
            </div>
          </div>
          <div part="content" class="content">
            <slot></slot>
          </div>
          <div part="footer" class="footer" ?hidden=${!this.hasFooter}>
            <slot name="footer" @slotchange=${this.onFooter}></slot>
          </div>
        </div>
      </div>
    `;
  }

  private hasAssigned(event: Event): boolean {
    const slot = event.target as HTMLSlotElement;
    return slot.assignedNodes({ flatten: true }).length > 0;
  }

  private onMedia = (event: Event) => {
    this.hasMedia = this.hasAssigned(event);
    this.requestUpdate();
  };

  private onHeader = (event: Event) => {
    this.hasHeader = this.hasAssigned(event);
    this.requestUpdate();
  };

  private onTitle = (event: Event) => {
    this.hasTitle = this.hasAssigned(event);
    this.requestUpdate();
  };

  private onDescription = (event: Event) => {
    this.hasDescription = this.hasAssigned(event);
    this.requestUpdate();
  };

  private onActions = (event: Event) => {
    this.hasActions = this.hasAssigned(event);
    this.requestUpdate();
  };

  private onFooter = (event: Event) => {
    this.hasFooter = this.hasAssigned(event);
    this.requestUpdate();
  };
}

defineElement("anga-card", AngaCard);
