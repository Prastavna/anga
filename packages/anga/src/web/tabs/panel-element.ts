import { css, html, LitElement } from "lit";
import { defineElement } from "../../core/define.ts";
import { tabPanelManifest } from "./manifest.ts";

/** The content panel. The host is the ARIA element and stays focusable. */
export class AngaTabPanel extends LitElement {
  static manifest = tabPanelManifest;

  static override properties = {
    name: { type: String, reflect: true },
    /** Reflected for server-rendered markup; see <anga-tab>. */
    role: { type: String, reflect: true },
  };

  declare name: string;
  declare role: string;

  constructor() {
    super();
    this.name = "";
    this.role = "tabpanel";
  }

  static override styles = css`
    :host {
      display: block;
      padding-block-start: var(--anga-space-4, 1rem);
    }

    /*
     * Hidden until the parent marks it active. This matters on the server,
     * where light-DOM children are serialised before the tabs element can
     * reconcile them: showing every panel would flash the wrong content.
     */
    :host(:not([data-anga-active])) {
      display: none;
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

defineElement("anga-tab-panel", AngaTabPanel);
