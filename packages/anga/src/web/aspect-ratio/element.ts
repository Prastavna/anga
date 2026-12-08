import { css, html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { aspectRatioManifest } from "./manifest.ts";

/** A ratio box for media. */
export class AngaAspectRatio extends AngaElement {
  static override manifest = aspectRatioManifest;

  static override properties = {
    ratio: { type: Number },
    fit: { type: String, reflect: true },
  };

  declare ratio: number;
  declare fit: string;

  constructor() {
    super();
    this.ratio = 1.7777778;
    this.fit = "cover";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: block;
        inline-size: 100%;
        overflow: hidden;
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .root ::slotted(*) {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
      }

      :host([fit="contain"]) .root ::slotted(*) {
        object-fit: contain;
      }
    `,
  ];

  override render() {
    return html`
      <div part="root" class="root" style=${styleMap({ aspectRatio: String(this.ratio) })}>
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-aspect-ratio", AngaAspectRatio);
