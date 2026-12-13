import { css, html, LitElement } from "lit";
import { defineElement } from "../../core/define.ts";
import { tabManifest } from "./manifest.ts";

/**
 * A tab. The host is the ARIA element (`role=tab`); light DOM children are
 * distributed through the slot so authors keep ownership of the label markup.
 */
export class AngaTab extends LitElement {
  static manifest = tabManifest;

  static override properties = {
    panel: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    /**
     * Reflected so the role is present in server-rendered markup, where
     * `connectedCallback` is not called.
     */
    role: { type: String, reflect: true },
  };

  declare panel: string;
  declare disabled: boolean;
  declare role: string;

  constructor() {
    super();
    this.panel = "";
    this.disabled = false;
    this.role = "tab";
  }

  static override styles = css`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
      padding: 0 0 var(--anga-space-3, 0.75rem);
      margin-block-end: -1px;
      border: 0;
      border-block-end: 2px solid transparent;
      background: transparent;
      color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      font: inherit;
      font-size: var(--anga-font-size-sm, 0.875rem);
      font-weight: 500;
      line-height: 1.4;
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
      transition:
        color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
        border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
    }

    :host(:hover) {
      color: var(--anga-color-fg, oklch(0.251 0.05 265));
    }

    :host([aria-selected="true"]) {
      color: var(--anga-color-fg, oklch(0.251 0.05 265));
      border-block-end-color: var(--anga-color-fg, oklch(0.251 0.05 265));
    }

    :host(:focus-visible) {
      outline: var(--anga-focus-ring-width, 3px) solid
        var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      outline-offset: 2px;
    }

    :host([disabled]) {
      opacity: 0.5;
      cursor: not-allowed;
      pointer-events: none;
    }

    @media (forced-colors: active) {
      :host([aria-selected="true"]) {
        background: Highlight;
        border-block-end-color: Highlight;
        color: HighlightText;
        forced-color-adjust: none;
      }
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "tab");
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "-1");
  }

  override render() {
    return html`<slot></slot>`;
  }
}

defineElement("anga-tab", AngaTab);
