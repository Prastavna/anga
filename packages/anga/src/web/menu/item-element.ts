import { css, html, LitElement, nothing } from "lit";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { menuItemManifest } from "./manifest.ts";

/**
 * A menu command. The host is the ARIA element; the label is light DOM so
 * authors own the markup, and the menu owns focus.
 */
export class AngaMenuItem extends LitElement {
  static manifest = menuItemManifest;

  static override properties = {
    value: { type: String },
    disabled: { type: Boolean, reflect: true },
    type: { type: String, reflect: true },
    checked: { type: Boolean, reflect: true },
    shortcut: { type: String },
    description: { type: String },
    name: { type: String },
    /** Reflected so the role is present in server-rendered markup. */
    role: { type: String, reflect: true },
  };

  declare value: string;
  declare disabled: boolean;
  declare type: string;
  declare checked: boolean;
  declare shortcut: string;
  declare description: string;
  declare name: string;
  declare role: string;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
    this.type = "item";
    this.checked = false;
    this.shortcut = "";
    this.description = "";
    this.name = "";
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

    .indicator {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      inline-size: 0.875rem;
      block-size: 0.875rem;
      color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
    }

    .indicator[hidden] {
      display: none;
    }

    .indicator svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    .text {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.125rem;
      min-inline-size: 0;
    }

    .description {
      color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      font-size: var(--anga-font-size-xs, 0.75rem);
    }

    .description[hidden] {
      display: none;
    }

    .shortcut {
      flex: none;
      margin-inline-start: var(--anga-space-4, 1rem);
      color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      font-family: var(--anga-font-mono, ui-monospace, monospace);
      font-size: var(--anga-font-size-xs, 0.75rem);
    }

    .shortcut[hidden] {
      display: none;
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
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "-1");
    this.syncState();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (
      changed.has("disabled") ||
      changed.has("type") ||
      changed.has("checked") ||
      changed.has("role")
    ) {
      this.syncState();
    }
  }

  private syncState(): void {
    if (this.disabled) this.setAttribute("aria-disabled", "true");
    else this.removeAttribute("aria-disabled");

    const role =
      this.type === "checkbox"
        ? "menuitemcheckbox"
        : this.type === "radio"
          ? "menuitemradio"
          : "menuitem";
    if (this.role !== role) this.role = role;
    if (this.getAttribute("role") !== role) this.setAttribute("role", role);

    if (this.type === "item") this.removeAttribute("aria-checked");
    else this.setAttribute("aria-checked", String(this.checked));
  }

  override render() {
    const checked = this.type !== "item" && this.checked;
    return html`
      <span part="indicator" class="indicator" ?hidden=${this.type === "item"} aria-hidden="true">
        ${
          checked
            ? this.type === "radio"
              ? html`<svg viewBox="0 0 16 16" inline-size="0.5rem" aria-hidden="true">
                  <circle cx="8" cy="8" r="4" fill="currentColor" />
                </svg>`
              : html`${iconTemplate("check", { strokeWidth: 2.5 })}`
            : nothing
        }
      </span>
      <span part="text" class="text">
        <span><slot></slot></span>
        <span part="description" class="description" ?hidden=${!this.description}
          >${this.description}</span
        >
      </span>
      <span part="shortcut" class="shortcut" ?hidden=${!this.shortcut}>${this.shortcut}</span>
    `;
  }
}

defineElement("anga-menu-item", AngaMenuItem);
