import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { itemManifest } from "./manifest.ts";

/**
 * A list row.
 *
 * It is presentational. The author supplies the list element, and the row only
 * lays out media, text and actions.
 */
export class AngaItem extends AngaElement {
  static override manifest = itemManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    interactive: { type: Boolean, reflect: true },
    href: { type: String },
    target: { type: String },
    rel: { type: String },
    disabled: { type: Boolean, reflect: true },
  };

  declare variant: string;
  declare size: string;
  declare interactive: boolean;
  declare href: string;
  declare target: string;
  declare rel: string;
  declare disabled: boolean;

  private hasMedia = false;
  private hasTitle = false;
  private hasDescription = false;
  private hasContent = false;
  private hasActions = false;

  constructor() {
    super();
    this.variant = "default";
    this.size = "md";
    this.interactive = false;
    this.href = "";
    this.target = "";
    this.rel = "";
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        align-items: center;
        gap: var(--anga-space-3, 0.75rem);
        padding-block: var(--anga-space-3, 0.75rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg, oklch(1 0 0));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        text-decoration: none;
        transition:
          background-color var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease),
          border-color var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      :host([size="sm"]) .root {
        gap: var(--anga-space-2, 0.5rem);
        padding-block: var(--anga-space-2, 0.5rem);
        padding-inline: var(--anga-space-2, 0.5rem);
      }

      :host([size="lg"]) .root {
        gap: var(--anga-space-4, 1rem);
        padding-block: var(--anga-space-4, 1rem);
        padding-inline: var(--anga-space-4, 1rem);
      }

      :host([variant="outline"]) .root {
        background: transparent;
      }

      :host([variant="muted"]) .root {
        border-color: transparent;
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      :host([interactive]:not([disabled])) .root:hover {
        border-color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      :host([interactive]:not([disabled])) .root:focus-within {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      :host([disabled]) .root {
        opacity: 0.6;
      }

      .media {
        display: flex;
        flex: none;
        align-items: center;
      }

      .content {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      .title {
        font-family: var(--anga-font-heading, inherit);
        font-size: var(--anga-font-size-md, 0.875rem);
        font-weight: 600;
        line-height: 1.3;
      }

      :host([size="sm"]) .title {
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([size="lg"]) .title {
        font-size: var(--anga-font-size-lg, 1.125rem);
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .actions {
        display: flex;
        flex: none;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        margin-inline-start: auto;
      }

      .media[hidden],
      .content[hidden],
      .title[hidden],
      .description[hidden],
      .actions[hidden],
      .body[hidden] {
        display: none;
      }
    `,
  ];

  override willUpdate(): void {
    this.hasMedia = slotHasContent(this, "media");
    this.hasTitle = slotHasContent(this, "title");
    this.hasDescription = slotHasContent(this, "description");
    this.hasContent = slotHasContent(this);
    this.hasActions = slotHasContent(this, "actions");
  }

  override render() {
    const panes = html`
      <div part="media" class="media" ?hidden=${!this.hasMedia}>
        <slot name="media" @slotchange=${this.onMedia}></slot>
      </div>
      <div
        part="content"
        class="content"
        ?hidden=${!this.hasTitle && !this.hasDescription && !this.hasContent}
      >
        <div part="title" class="title" ?hidden=${!this.hasTitle}>
          <slot name="title" @slotchange=${this.onTitle}></slot>
        </div>
        <div part="description" class="description" ?hidden=${!this.hasDescription}>
          <slot name="description" @slotchange=${this.onDescription}></slot>
        </div>
        <div class="body" ?hidden=${!this.hasContent}>
          <slot @slotchange=${this.onContent}></slot>
        </div>
      </div>
      <div part="actions" class="actions" ?hidden=${!this.hasActions}>
        <slot name="actions" @slotchange=${this.onActions}></slot>
      </div>
    `;

    if (this.href) {
      return html`
        <a
          part="root"
          class="root"
          href=${this.href}
          target=${this.target || nothing}
          rel=${this.rel || nothing}
          aria-disabled=${this.disabled ? "true" : nothing}
          tabindex=${this.disabled ? "-1" : nothing}
          @click=${this.onClick}
        >
          ${panes}
        </a>
      `;
    }

    return html`
      <div
        part="root"
        class="root"
        aria-disabled=${this.disabled ? "true" : nothing}
        @click=${this.onClick}
      >
        ${panes}
      </div>
    `;
  }

  private assigned(event: Event): boolean {
    const slot = event.target as HTMLSlotElement;
    return slot.assignedNodes({ flatten: true }).length > 0;
  }

  private onClick = (event: MouseEvent): void => {
    if (this.disabled) event.preventDefault();
  };

  private onMedia = (event: Event) => {
    this.hasMedia = this.assigned(event);
    this.requestUpdate();
  };

  private onTitle = (event: Event) => {
    this.hasTitle = this.assigned(event);
    this.requestUpdate();
  };

  private onDescription = (event: Event) => {
    this.hasDescription = this.assigned(event);
    this.requestUpdate();
  };

  private onContent = (event: Event) => {
    this.hasContent = this.assigned(event);
    this.requestUpdate();
  };

  private onActions = (event: Event) => {
    this.hasActions = this.assigned(event);
    this.requestUpdate();
  };
}

defineElement("anga-item", AngaItem);
