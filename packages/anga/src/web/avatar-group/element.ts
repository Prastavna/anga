import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import "../avatar/element.ts";
import { avatarGroupManifest } from "./manifest.ts";

export interface AvatarGroupItem {
  src?: string;
  alt?: string;
  name?: string;
}

/**
 * A compact row of avatars with an overflow badge.
 *
 * Each avatar is a real `anga-avatar`, so the image, initials fallback and
 * accessible name stay in one place. The group only decides how many are
 * visible and how many are summarised.
 */
export class AngaAvatarGroup extends AngaElement {
  static override manifest = avatarGroupManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    max: { type: Number },
    total: { type: Number },
    size: { type: String, reflect: true },
    label: { type: String },
  };

  declare items: AvatarGroupItem[];
  declare max: number;
  declare total: number;
  declare size: string;
  declare label: string;

  private get allItems(): AvatarGroupItem[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  private get limit(): number {
    return Math.max(0, Math.floor(this.max));
  }

  private get visibleItems(): AvatarGroupItem[] {
    return this.allItems.slice(0, this.limit);
  }

  private get overflowCount(): number {
    const total = this.total > 0 ? this.total : this.allItems.length;
    return Math.max(0, total - this.limit);
  }

  constructor() {
    super();
    this.items = [];
    this.max = 4;
    this.total = 0;
    this.size = "md";
    this.label = "People";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-avatar-group-size: 2rem;

        display: inline-block;
        vertical-align: middle;
      }

      :host([size="sm"]) {
        --anga-avatar-group-size: 1.5rem;
      }

      :host([size="lg"]) {
        --anga-avatar-group-size: 2.5rem;
      }

      :host([size="xl"]) {
        --anga-avatar-group-size: 3.5rem;
      }

      .root {
        display: inline-flex;
        align-items: center;
      }

      .avatar {
        display: inline-flex;
        flex: none;
        margin-inline-start: calc(-1 * var(--anga-avatar-group-overlap, 0.5rem));
        border: var(--anga-avatar-group-ring, 2px) solid var(--anga-color-bg, oklch(1 0 0));
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-bg, oklch(1 0 0));
      }

      .avatar:first-child {
        margin-inline-start: 0;
      }

      .overflow {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-avatar-group-size, 2rem);
        block-size: var(--anga-avatar-group-size, 2rem);
        margin-inline-start: calc(-1 * var(--anga-avatar-group-overlap, 0.5rem));
        border: var(--anga-avatar-group-ring, 2px) solid var(--anga-color-bg, oklch(1 0 0));
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: calc(var(--anga-avatar-group-size, 2rem) * 0.34);
        font-weight: 600;
        line-height: 1;
        user-select: none;
      }

      .overflow[hidden] {
        display: none;
      }
    `,
  ];

  override render() {
    const overflow = this.overflowCount;

    return html`
      <span part="root" class="root" role="group" aria-label=${this.label || undefined}>
        ${this.visibleItems.map(
          (item) => html`
            <span part="avatar" class="avatar">
              <anga-avatar
                src=${item.src || nothing}
                alt=${item.alt || nothing}
                name=${item.name || nothing}
                size=${this.size}
              ></anga-avatar>
            </span>
          `,
        )}
        <span
          part="overflow"
          class="overflow"
          role="img"
          aria-label=${`${overflow} more`}
          ?hidden=${overflow === 0}
          >+${overflow}</span
        >
      </span>
    `;
  }
}

defineElement("anga-avatar-group", AngaAvatarGroup);
