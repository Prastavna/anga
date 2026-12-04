import { css, html, LitElement } from "lit";
import { tabPanelManifest } from "./manifest.ts";

/** The content panel. The host is the ARIA element and stays focusable. */
export class AngaTabPanel extends LitElement {
  static manifest = tabPanelManifest;

  static override properties = {
    name: { type: String, reflect: true },
  };

  declare name: string;

  static override styles = css`
    :host {
      display: block;
      padding-block-start: var(--anga-space-4, 1rem);
    }

    :host([hidden]) {
      display: none !important;
    }

    :host(:focus-visible) {
      outline: var(--anga-focus-ring-width, 2px) solid
        var(--anga-focus-ring-color, var(--anga-color-accent, #2563eb));
      outline-offset: var(--anga-focus-ring-offset, 2px);
      border-radius: var(--anga-radius-sm, 0.375rem);
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "tabpanel");
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "0");
  }

  override render() {
    return html`<slot></slot>`;
  }
}

if (!customElements.get("anga-tab-panel")) {
  customElements.define("anga-tab-panel", AngaTabPanel);
}
