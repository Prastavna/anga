import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { accordionItemManifest } from "./manifest.ts";

/**
 * One accordion section.
 *
 * The header holds a real button. The panel is a labelled region that stays in
 * the DOM and is hidden when closed, so aria-controls always resolves.
 */
export class AngaAccordionItem extends AngaElement {
  static override manifest = accordionItemManifest;

  static override properties = {
    value: { type: String },
    title: { type: String },
    open: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare value: string;
  declare title: string;
  declare open: boolean;
  declare disabled: boolean;

  private readonly triggerId = nextId("anga-accordion-trigger");
  private readonly panelId = nextId("anga-accordion-panel");
  private hasTitleSlot = false;

  constructor() {
    super();
    this.value = "";
    this.title = "";
    this.open = false;
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        color: var(--anga-color-fg, inherit);
      }

      :host(:last-child) .root {
        border-block-end: 0;
      }

      .header {
        display: flex;
        align-items: stretch;
      }

      .trigger {
        display: flex;
        flex: 1;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
        padding: var(--anga-space-3, 0.75rem);
        margin: 0;
        background: transparent;
        border: 0;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        text-align: start;
        cursor: pointer;
        user-select: none;
      }

      .trigger:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: -2px;
      }

      :host([disabled]) .trigger {
        cursor: not-allowed;
        opacity: 0.6;
      }

      .icon {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        color: var(--anga-color-fg-muted, currentColor);
        transition: transform 140ms ease;
      }

      .icon svg {
        inline-size: 1rem;
        block-size: 1rem;
      }

      .root[data-open] .icon {
        transform: rotate(180deg);
      }

      .title {
        flex: 1;
        min-inline-size: 0;
      }

      .panel {
        padding: 0 var(--anga-space-3, 0.75rem) var(--anga-space-3, 0.75rem);
      }

      .panel[hidden] {
        display: none;
      }

      .content {
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }
    `,
  ];

  private setOpen(open: boolean, notify: boolean): void {
    if (this.disabled && open) return;
    if (this.open === open) return;
    this.open = open;
    if (notify) this.emit("change", { open: this.open, value: this.value });
  }

  private onTriggerClick = (event: MouseEvent): void => {
    event.preventDefault();
    if (this.disabled) return;
    this.setOpen(!this.open, true);
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (this.disabled) return;
    this.setOpen(!this.open, true);
  };

  private onTitleSlotChange = (): void => {
    const next = slotHasContent(this, "title");
    if (next === this.hasTitleSlot) return;
    this.hasTitleSlot = next;
    this.requestUpdate();
  };

  override willUpdate(): void {
    this.hasTitleSlot = slotHasContent(this, "title");
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") && this.open) {
      const accordion = this.closest("anga-accordion") as
        | (HTMLElement & { itemOpened?: (item: AngaAccordionItem) => void })
        | null;
      accordion?.itemOpened?.(this);
    }
  }

  /** Move focus to the trigger button. Used by the parent accordion. */
  focusTrigger(): void {
    const trigger = this.renderRoot.querySelector<HTMLButtonElement>(".trigger");
    trigger?.focus();
  }

  override render() {
    return html`
      <div part="root" class="root" data-open=${this.open ? "" : nothing}>
        <div part="header" class="header">
          <button
            part="trigger"
            class="trigger"
            id=${this.triggerId}
            type="button"
            data-anga-accordion-trigger
            aria-expanded=${String(this.open)}
            aria-controls=${this.panelId}
            aria-disabled=${this.disabled ? "true" : nothing}
            tabindex=${this.disabled ? "-1" : nothing}
            @click=${this.onTriggerClick}
            @keydown=${this.onTriggerKeydown}
          >
            <span part="icon" class="icon" aria-hidden="true">
              <svg viewBox="0 0 16 16" focusable="false">
                <path
                  d="M4 6l4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span class="title">
              <slot name="title" @slotchange=${this.onTitleSlotChange}></slot>
              ${this.hasTitleSlot ? nothing : this.title}
            </span>
          </button>
        </div>

        <div
          part="panel"
          class="panel"
          id=${this.panelId}
          role="region"
          aria-labelledby=${this.triggerId}
          ?hidden=${!this.open}
        >
          <div part="content" class="content"><slot></slot></div>
        </div>
      </div>
    `;
  }
}

defineElement("anga-accordion-item", AngaAccordionItem);
