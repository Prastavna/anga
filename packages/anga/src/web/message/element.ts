import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { messageManifest } from "./manifest.ts";

function hasSlotContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
    return node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim());
  });
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/**
 * One conversation turn.
 *
 * Props cover the common case (avatar image or initials, sender name, time,
 * status). Named slots take over each part when the app needs custom markup.
 */
export class AngaMessage extends AngaElement {
  static override manifest = messageManifest;

  static override properties = {
    align: { type: String, reflect: true },
    name: { type: String },
    time: { type: String },
    status: { type: String },
    avatarSrc: { type: String, attribute: "avatar-src" },
    avatarAlt: { type: String, attribute: "avatar-alt" },
  };

  declare align: "start" | "end";
  declare name: string;
  declare time: string;
  declare status: string;
  declare avatarSrc: string;
  declare avatarAlt: string;

  private hasAvatarSlot = false;
  private hasHeaderSlot = false;
  private hasFooterSlot = false;

  constructor() {
    super();
    this.align = "start";
    this.name = "";
    this.time = "";
    this.status = "";
    this.avatarSrc = "";
    this.avatarAlt = "";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .row {
        display: flex;
        align-items: flex-end;
        gap: var(--anga-space-3, 0.75rem);
        inline-size: 100%;
        max-inline-size: var(--anga-chat-max-width, 48rem);
        margin-inline: auto;
      }

      :host([align="end"]) .row {
        flex-direction: row-reverse;
      }

      .avatar {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: var(--anga-chat-avatar-size, 2rem);
        block-size: var(--anga-chat-avatar-size, 2rem);
        overflow: hidden;
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-bg-subtle, color-mix(in oklab, currentColor 8%, transparent));
        color: var(--anga-chat-name-color, currentColor);
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 600;
        line-height: 1;
      }

      .avatar-image,
      ::slotted(img) {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
      }

      .content {
        display: flex;
        flex: 1;
        flex-direction: column;
        align-items: flex-start;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      :host([align="end"]) .content {
        align-items: flex-end;
        text-align: end;
      }

      .header,
      .footer {
        display: flex;
        align-items: baseline;
        gap: var(--anga-space-2, 0.5rem);
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.2;
      }

      .footer {
        align-items: center;
      }

      .name {
        color: var(--anga-chat-name-color, currentColor);
        font-weight: 600;
      }

      .time,
      .status {
        color: var(--anga-chat-meta-color, currentColor);
        font-variant-numeric: tabular-nums;
      }

      .body {
        max-inline-size: 100%;
        min-inline-size: 0;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private onAvatarSlotChange = (event: Event): void => {
    this.setSlotFlag("hasAvatarSlot", hasSlotContent(event.target as HTMLSlotElement));
  };

  private onHeaderSlotChange = (event: Event): void => {
    this.setSlotFlag("hasHeaderSlot", hasSlotContent(event.target as HTMLSlotElement));
  };

  private onFooterSlotChange = (event: Event): void => {
    this.setSlotFlag("hasFooterSlot", hasSlotContent(event.target as HTMLSlotElement));
  };

  private setSlotFlag(
    key: "hasAvatarSlot" | "hasHeaderSlot" | "hasFooterSlot",
    value: boolean,
  ): void {
    if (this[key] === value) return;
    this[key] = value;
    this.requestUpdate();
  }

  override render() {
    const fallbackInitials = initials(this.name);
    const avatarAlt = this.avatarAlt || this.name;
    const showAvatar = this.hasAvatarSlot || Boolean(this.avatarSrc) || Boolean(this.name);
    const showHeader = this.hasHeaderSlot || Boolean(this.name) || Boolean(this.time);
    const showFooter = this.hasFooterSlot || Boolean(this.status);

    return html`
      <div class="row" part="row">
        <div class="avatar" part="avatar" ?hidden=${!showAvatar}>
          <slot name="avatar" @slotchange=${this.onAvatarSlotChange}></slot>
          ${
            !this.hasAvatarSlot && this.avatarSrc
              ? html`<img class="avatar-image" src=${this.avatarSrc} alt=${avatarAlt} />`
              : !this.hasAvatarSlot && fallbackInitials
                ? html`<span class="avatar-fallback" aria-hidden="true">${fallbackInitials}</span>`
                : nothing
          }
        </div>

        <div class="content" part="content">
          <div class="header" part="header" ?hidden=${!showHeader}>
            <slot name="header" @slotchange=${this.onHeaderSlotChange}></slot>
            ${
              !this.hasHeaderSlot
                ? html`
                    ${this.name ? html`<span class="name">${this.name}</span>` : nothing}
                    ${this.time ? html`<span class="time">${this.time}</span>` : nothing}
                  `
                : nothing
            }
          </div>

          <div class="body"><slot></slot></div>

          <div class="footer" part="footer" ?hidden=${!showFooter}>
            <slot name="footer" @slotchange=${this.onFooterSlotChange}></slot>
            ${
              !this.hasFooterSlot && this.status
                ? html`<span class="status">${this.status}</span>`
                : nothing
            }
          </div>
        </div>
      </div>
    `;
  }
}

defineElement("anga-message", AngaMessage);
