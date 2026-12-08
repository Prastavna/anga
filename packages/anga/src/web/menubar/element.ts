import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { menubarManifest } from "./manifest.ts";

type MenuElement = HTMLElement & { open?: boolean };

/**
 * A menubar.
 *
 * It only moves focus between the triggers of its child menus. Each child menu
 * keeps its own open, roving-focus and typeahead model, so the menubar never
 * handles a key while a menu panel is open.
 */
export class AngaMenubar extends AngaElement {
  static override manifest = menubarManifest;

  static override properties = {
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
  };

  declare label: string;
  declare disabled: boolean;

  private hasMenus = false;

  constructor() {
    super();
    this.label = "";
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        padding: var(--anga-space-1, 0.25rem);
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-sm, 0rem);
      }
    `,
  ];

  protected override willUpdate(): void {
    this.hasMenus = slotHasContent(this);
  }

  private menus(): MenuElement[] {
    return Array.from(this.querySelectorAll<MenuElement>("anga-menu")).filter(
      (menu) => menu.closest("anga-menubar") === this,
    );
  }

  private triggers(): HTMLElement[] {
    return this.menus()
      .map((menu) => menu.querySelector<HTMLElement>('[slot="trigger"]'))
      .filter((trigger): trigger is HTMLElement => trigger instanceof HTMLElement);
  }

  private hasOpenMenu(): boolean {
    return this.menus().some((menu) => Boolean(menu.open));
  }

  private onHostKeydown = (event: KeyboardEvent): void => {
    if (this.disabled || !this.hasMenus) return;

    const path = event.composedPath();
    if (path.some((node) => node instanceof HTMLElement && node.localName === "anga-menu-item")) {
      return;
    }
    if (this.hasOpenMenu()) return;

    const triggers = this.triggers();
    if (triggers.length === 0) return;
    let current = triggers.findIndex((trigger) => path.includes(trigger));
    if (current === -1) {
      const active = document.activeElement;
      if (active instanceof Node) {
        current = triggers.findIndex((trigger) => trigger === active || trigger.contains(active));
      }
    }
    if (current === -1) return;

    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = (current + 1) % triggers.length;
        break;
      case "ArrowLeft":
        next = (current - 1 + triggers.length) % triggers.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = triggers.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    event.stopPropagation();
    triggers[next]?.focus();
  };

  private onSlotChange = (): void => {
    this.requestUpdate();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onHostKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onHostKeydown);
  }

  override render() {
    return html`
      <div
        class="root"
        part="root"
        role="menubar"
        aria-label=${this.label || nothing}
        aria-disabled=${this.disabled ? "true" : nothing}
      >
        <slot @slotchange=${this.onSlotChange}></slot>
      </div>
    `;
  }
}

defineElement("anga-menubar", AngaMenubar);
