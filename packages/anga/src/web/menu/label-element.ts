import { css, html, LitElement } from "lit";
import { defineElement } from "../../core/define.ts";
import { menuLabelManifest } from "./manifest.ts";

/** A non-focusable label for a group of menu items. */
export class AngaMenuLabel extends LitElement {
  static manifest = menuLabelManifest;

  static override properties = {};

  static override styles = css`
    :host {
      display: block;
      padding: 0.35rem 0.6rem 0.25rem;
      color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      font-size: var(--anga-font-size-xs, 0.75rem);
      font-weight: 600;
      letter-spacing: 0.02em;
      line-height: 1.4;
      text-transform: uppercase;
      user-select: none;
    }
  `;

  override render() {
    return html`<span part="label" aria-hidden="true"><slot></slot></span>`;
  }
}

defineElement("anga-menu-label", AngaMenuLabel);
