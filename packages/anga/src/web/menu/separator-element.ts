import { css, html, LitElement } from "lit";
import { defineElement } from "../../core/define.ts";
import { menuSeparatorManifest } from "./manifest.ts";

/** A divider between menu item groups. Not focusable by design. */
export class AngaMenuSeparator extends LitElement {
  static manifest = menuSeparatorManifest;

  static override properties = {
    /** Reflected so the role is present in server-rendered markup. */
    role: { type: String, reflect: true },
  };

  declare role: string;

  constructor() {
    super();
    this.role = "separator";
  }

  static override styles = css`
    :host {
      display: block;
      block-size: 1px;
      margin: var(--anga-space-1, 0.25rem) 0;
      background: var(--anga-color-border, oklch(0.891 0.016 266.3));
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "separator");
  }

  override render() {
    return html``;
  }
}

defineElement("anga-menu-separator", AngaMenuSeparator);
