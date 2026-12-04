import { css, html, LitElement } from "lit";
import { defineElement } from "../../core/define.ts";
import { menuItemManifest } from "./manifest.ts";

/**
 * A menu command. The host is the ARIA element (`role=menuitem`); the label is
 * light DOM so authors own the markup, and the menu owns focus.
 */
export class AngaMenuItem extends LitElement {
  static manifest = menuItemManifest;

  static override properties = {
    value: { type: String },
    disabled: { type: Boolean, reflect: true },
    /** Reflected so the role is present in server-rendered markup. */
    role: { type: String, reflect: true },
  };

  declare value: string;
  declare disabled: boolean;
  declare role: string;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
    this.role = "menuitem";
  }

  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: var(--anga-space-2, 0.5rem);
      padding: 0.4rem 0.6rem;
      border-radius: var(--anga-radius-sm, 0rem);
      font-size: var(--anga-font-size-sm, 0.875rem);
      line-height: 1.4;
      color: var(--anga-color-fg, inherit);
      cursor: pointer;
      user-select: none;
      outline: none;
      white-space: nowrap;
    }

    :host(:hover),
    :host(:focus) {
      background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
    }

    :host(:focus-visible) {
      outline: var(--anga-focus-ring-width, 2px) solid
        var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      outline-offset: -2px;
    }

    :host([disabled]) {
      opacity: 0.5;
      cursor: not-allowed;
      pointer-events: none;
    }

    @media (forced-colors: active) {
      :host(:focus) {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "menuitem");
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "-1");
    this.syncDisabled();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("disabled")) this.syncDisabled();
  }

  private syncDisabled(): void {
    if (this.disabled) this.setAttribute("aria-disabled", "true");
    else this.removeAttribute("aria-disabled");
  }

  override render() {
    return html`<slot></slot>`;
  }
}

defineElement("anga-menu-item", AngaMenuItem);
