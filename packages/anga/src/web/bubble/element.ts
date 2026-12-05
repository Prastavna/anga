import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { bubbleManifest } from "./manifest.ts";

function hasSlotContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
    return node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim());
  });
}

/**
 * The visible surface of a message.
 *
 * Presentational: the app owns text, markdown, links and whatever else lives
 * inside. Actions and reactions are slots so they stay ordinary light DOM.
 */
export class AngaBubble extends AngaElement {
  static override manifest = bubbleManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    align: { type: String, reflect: true },
  };

  declare variant: "solid" | "muted" | "outline";
  declare align: "start" | "end";

  private hasActions = false;
  private hasReactions = false;

  constructor() {
    super();
    this.variant = "muted";
    this.align = "start";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: flex;
        justify-content: flex-start;
        min-inline-size: 0;
      }

      :host([align="end"]) {
        justify-content: flex-end;
      }

      .bubble {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: fit-content;
        max-inline-size: min(100%, var(--anga-chat-bubble-max-width, 42rem));
        min-inline-size: 0;
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
        border-radius: var(--anga-chat-bubble-radius, 0);
        background: var(--anga-chat-bubble-bg, Canvas);
        color: var(--anga-chat-bubble-fg, CanvasText);
      }

      :host([variant="solid"]) .bubble {
        background: var(--anga-chat-user-bg, var(--anga-color-accent, CanvasText));
        color: var(--anga-chat-user-fg, var(--anga-color-accent-fg, Canvas));
      }

      :host([variant="outline"]) .bubble {
        background: transparent;
        border: var(--anga-border-width, 1px) solid var(--anga-chat-bubble-border, currentColor);
      }

      .content {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      ::slotted(p) {
        margin: 0;
      }

      ::slotted(*:first-child) {
        margin-block-start: 0;
      }

      ::slotted(*:last-child) {
        margin-block-end: 0;
      }

      .actions,
      .reactions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private onActionsSlotChange = (event: Event): void => {
    const next = hasSlotContent(event.target as HTMLSlotElement);
    if (next === this.hasActions) return;
    this.hasActions = next;
    this.requestUpdate();
  };

  private onReactionsSlotChange = (event: Event): void => {
    const next = hasSlotContent(event.target as HTMLSlotElement);
    if (next === this.hasReactions) return;
    this.hasReactions = next;
    this.requestUpdate();
  };

  override render() {
    return html`
      <div class="bubble" part="bubble">
        <div class="content" part="content"><slot></slot></div>
        <div class="actions" part="actions" ?hidden=${!this.hasActions}>
          <slot name="actions" @slotchange=${this.onActionsSlotChange}></slot>
        </div>
        <div class="reactions" part="reactions" ?hidden=${!this.hasReactions}>
          <slot name="reactions" @slotchange=${this.onReactionsSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

defineElement("anga-bubble", AngaBubble);
