import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { avatarManifest } from "./manifest.ts";

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ""}${words[words.length - 1]![0] ?? ""}`.toUpperCase();
}

/** An avatar with an image, an initials fallback and an optional presence dot. */
export class AngaAvatar extends AngaElement {
  static override manifest = avatarManifest;

  static override properties = {
    src: { type: String },
    alt: { type: String },
    name: { type: String },
    size: { type: String, reflect: true },
    shape: { type: String, reflect: true },
    status: { type: String, reflect: true },
  };

  declare src: string;
  declare alt: string;
  declare name: string;
  declare size: string;
  declare shape: string;
  declare status: string;

  /** Set when the image fails to load; reset whenever src changes. */
  private failed = false;

  private hasCustom = false;

  constructor() {
    super();
    this.src = "";
    this.alt = "";
    this.name = "";
    this.size = "md";
    this.shape = "circle";
    this.status = "";
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("src")) this.failed = false;
    this.hasCustom = slotHasContent(this);
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-avatar-size: var(--anga-chat-avatar-size, 2rem);

        display: inline-flex;
        vertical-align: middle;
      }

      :host([size="sm"]) {
        --anga-avatar-size: 1.5rem;
      }

      :host([size="lg"]) {
        --anga-avatar-size: 2.5rem;
      }

      :host([size="xl"]) {
        --anga-avatar-size: 3.5rem;
      }

      .root {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-avatar-size, 2rem);
        block-size: var(--anga-avatar-size, 2rem);
        overflow: visible;
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: calc(var(--anga-avatar-size, 2rem) * 0.375);
        font-weight: 600;
        line-height: 1;
        user-select: none;
      }

      :host([shape="square"]) .root {
        border-radius: var(--anga-radius-md, 0);
      }

      .frame {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 100%;
        block-size: 100%;
        overflow: hidden;
        border-radius: inherit;
      }

      .image {
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
      }

      .image[hidden],
      .fallback[hidden] {
        display: none;
      }

      .status {
        position: absolute;
        inset-block-end: 0;
        inset-inline-end: 0;
        inline-size: 28%;
        block-size: 28%;
        min-inline-size: 0.5rem;
        min-block-size: 0.5rem;
        border: 2px solid var(--anga-color-bg, oklch(1 0 0));
        border-radius: 50%;
        background: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      :host([status="online"]) .status {
        background: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([status="busy"]) .status {
        background: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([status="away"]) .status {
        background: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      .status[hidden] {
        display: none;
      }
    `,
  ];

  override render() {
    const label = this.alt || this.name;
    const showImage = Boolean(this.src) && !this.failed && !this.hasCustom;
    const fallback = initials(this.name || this.alt);

    return html`
      <span part="root" class="root" role=${label ? "img" : nothing} aria-label=${label || nothing}>
        <span class="frame">
          <slot @slotchange=${this.onSlot}></slot>
          <img
            part="image"
            class="image"
            ?hidden=${!showImage}
            src=${this.src || nothing}
            alt=""
            @error=${this.onError}
          />
          <span part="fallback" class="fallback" ?hidden=${showImage} aria-hidden="true">
            ${fallback}
          </span>
        </span>
        <span part="status" class="status" ?hidden=${!this.status} aria-hidden="true"></span>
      </span>
    `;
  }

  private onError = (): void => {
    this.failed = true;
    this.requestUpdate();
  };

  private onSlot = (event: Event) => {
    const slot = event.target as HTMLSlotElement;
    this.hasCustom = slot.assignedNodes({ flatten: true }).length > 0;
    this.requestUpdate();
  };
}

defineElement("anga-avatar", AngaAvatar);
