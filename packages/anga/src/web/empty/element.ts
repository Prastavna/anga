import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { emptyManifest } from "./manifest.ts";

/** An empty-state block. */
export class AngaEmpty extends AngaElement {
  static override manifest = emptyManifest;

  static override properties = {
    title: { type: String },
    description: { type: String },
    size: { type: String, reflect: true },
    bordered: { type: Boolean, reflect: true },
  };

  declare title: string;
  declare description: string;
  declare size: string;
  declare bordered: boolean;

  private hasIcon = false;
  private hasActions = false;
  private hasTitleSlot = false;
  private hasDescriptionSlot = false;

  constructor() {
    super();
    this.title = "";
    this.description = "";
    this.size = "md";
    this.bordered = false;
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
        align-items: center;
        justify-content: center;
        gap: var(--anga-space-3, 0.75rem);
        padding-block: var(--anga-space-6, 1.5rem);
        padding-inline: var(--anga-space-4, 1rem);
        text-align: center;
      }

      :host([bordered]) .root {
        border: var(--anga-border-width, 1px) dashed
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
      }

      :host([size="sm"]) .root {
        padding-block: var(--anga-space-4, 1rem);
        gap: var(--anga-space-2, 0.5rem);
      }

      :host([size="lg"]) .root {
        padding-block: var(--anga-space-6, 1.5rem);
        gap: var(--anga-space-4, 1rem);
      }

      .icon {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        display: flex;
      }

      .icon[hidden],
      .actions[hidden] {
        display: none;
      }

      .title {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-family: var(--anga-font-heading, inherit);
        font-size: var(--anga-font-size-lg, 1.125rem);
        font-weight: 600;
        line-height: 1.3;
      }

      .description {
        max-inline-size: 40ch;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.55;
      }

      .title[hidden],
      .description[hidden] {
        display: none;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: var(--anga-space-2, 0.5rem);
        margin-block-start: var(--anga-space-1, 0.25rem);
      }
    `,
  ];

  override willUpdate(): void {
    this.hasIcon = slotHasContent(this, "icon");
    this.hasActions = slotHasContent(this, "actions");
    this.hasTitleSlot = slotHasContent(this, "title");
    this.hasDescriptionSlot = slotHasContent(this, "description");
  }

  override render() {
    return html`
      <div part="root" class="root">
        <div part="icon" class="icon" ?hidden=${!this.hasIcon}>
          <slot name="icon" @slotchange=${this.onIcon}></slot>
        </div>
        <div part="title" class="title" ?hidden=${!this.title && !this.hasTitleSlot}>
          <slot name="title" @slotchange=${this.onTitleSlot}>${this.title || nothing}</slot>
        </div>
        <div
          part="description"
          class="description"
          ?hidden=${!this.description && !this.hasDescriptionSlot}
        >
          <slot name="description" @slotchange=${this.onDescriptionSlot}
            >${this.description || nothing}</slot
          >
        </div>
        <div part="actions" class="actions" ?hidden=${!this.hasActions}>
          <slot name="actions" @slotchange=${this.onActions}></slot>
        </div>
      </div>
    `;
  }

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

defineElement("anga-empty", AngaEmpty);
