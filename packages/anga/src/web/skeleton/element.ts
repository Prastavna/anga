import { css, html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { skeletonManifest } from "./manifest.ts";

/** A loading placeholder. Always decorative. */
export class AngaSkeleton extends AngaElement {
  static override manifest = skeletonManifest;

  static override properties = {
    variant: { type: String, reflect: true },
    animation: { type: String, reflect: true },
    width: { type: String },
    height: { type: String },
  };

  declare variant: string;
  declare animation: string;
  declare width: string;
  declare height: string;

  constructor() {
    super();
    this.variant = "rect";
    this.animation = "pulse";
    this.width = "";
    this.height = "";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .skeleton {
        display: block;
        inline-size: 100%;
        block-size: var(--anga-font-size-sm, 0.875rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border-radius: var(--anga-radius-sm, 0);
      }

      :host([variant="text"]) .skeleton {
        block-size: 1em;
        margin-block: 0.125em;
      }

      :host([variant="circle"]) .skeleton {
        inline-size: var(--anga-skeleton-size, 2.5rem);
        block-size: var(--anga-skeleton-size, 2.5rem);
        border-radius: var(--anga-radius-pill, 999px);
      }

      :host([animation="pulse"]) .skeleton {
        animation: anga-skeleton-pulse var(--anga-duration-pulse, 1.6s)
          var(--anga-ease-in-out, ease-in-out) infinite;
      }

      :host([animation="wave"]) .skeleton {
        position: relative;
        overflow: hidden;
      }

      :host([animation="wave"]) .skeleton::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(
          90deg,
          transparent,
          var(--anga-color-border, oklch(0.891 0.016 266.3)),
          transparent
        );
        transform: translateX(-100%);
        animation: anga-skeleton-wave var(--anga-duration-pulse, 1.6s)
          var(--anga-ease-in-out, ease-in-out) infinite;
      }

      @keyframes anga-skeleton-pulse {
        0%,
        100% {
          opacity: 1;
        }
        50% {
          opacity: 0.5;
        }
      }

      @keyframes anga-skeleton-wave {
        to {
          transform: translateX(100%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .skeleton {
          animation: none !important;
        }
        .skeleton::after {
          content: none;
        }
      }
    `,
  ];

  override render() {
    const style = {
      ...(this.width ? { inlineSize: this.width } : {}),
      ...(this.height ? { blockSize: this.height } : {}),
    };
    return html`<span part="skeleton" class="skeleton" style=${styleMap(style)}></span>`;
  }
}

defineElement("anga-skeleton", AngaSkeleton);
