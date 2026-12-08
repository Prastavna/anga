import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { contextMenuManifest } from "./manifest.ts";

type MenuItemElement = HTMLElement & { value?: string; disabled?: boolean };

/**
 * A context menu.
 *
 * The host is the target area. A right click, Shift+F10 or the ContextMenu key
 * opens a manual top-layer panel at the pointer or at the target centre. Items
 * are real menu items in the light DOM, so the menu can move real focus.
 */
export class AngaContextMenu extends AngaElement {
  static override manifest = contextMenuManifest;

  static override properties = {
    label: { type: String },
    open: { type: Boolean, attribute: false },
    disabled: { type: Boolean, reflect: true },
  };

  declare label: string;
  declare open: boolean;
  declare disabled: boolean;

  private hasTarget = false;
  private hasItems = false;
  private pendingX: number | null = null;
  private pendingY: number | null = null;
  private focusAfterOpen = false;
  private documentBound = false;

  constructor() {
    super();
    this.label = "Context menu";
    this.open = false;
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      .trigger {
        display: contents;
      }

      .panel {
        min-inline-size: 12rem;
        max-block-size: var(--anga-context-menu-max-height, 20rem);
        margin: 0;
        padding: var(--anga-space-1, 0.25rem);
        overflow: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, inherit);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px oklch(0.251 0.05 265 / 0.24));
      }

      .panel:not([open]):not(:popover-open) {
        display: none;
      }
    `,
  ];

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  protected override willUpdate(): void {
    this.hasTarget = slotHasContent(this);
    this.hasItems = slotHasContent(this, "items");
  }

  private items(): MenuItemElement[] {
    return Array.from(this.querySelectorAll<MenuItemElement>("anga-menu-item")).filter(
      (item) => item.closest("anga-context-menu") === this,
    );
  }

  private enabledItems(): MenuItemElement[] {
    return this.items().filter((item) => !item.disabled);
  }

  private focusItem(index: number): void {
    const items = this.enabledItems();
    if (items.length === 0) return;
    const target = index < 0 ? items.at(-1) : items[index];
    target?.focus();
  }

  private moveItem(from: MenuItemElement | undefined, delta: 1 | -1): void {
    const items = this.enabledItems();
    if (items.length === 0) return;
    const current = from ? items.indexOf(from) : -1;
    const next =
      current < 0
        ? delta > 0
          ? 0
          : items.length - 1
        : (current + delta + items.length) % items.length;
    items[next]?.focus();
  }

  private itemFromEvent(event: Event): MenuItemElement | undefined {
    const item = event
      .composedPath()
      .find(
        (node): node is MenuItemElement =>
          node instanceof HTMLElement && node.localName === "anga-menu-item",
      );
    if (item && this.items().includes(item)) return item;

    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active.localName === "anga-menu-item" &&
      this.items().includes(active as MenuItemElement)
    ) {
      return active as MenuItemElement;
    }
    return undefined;
  }

  private pathInPanel(event: Event): boolean {
    const panel = this.panelEl;
    return Boolean(panel && event.composedPath().includes(panel));
  }

  private select(item: MenuItemElement): void {
    if (item.disabled) return;
    this.emit("select", { value: item.value ?? "" });
    this.closeMenu(false);
  }

  private closeMenu(restoreFocus: boolean): void {
    if (!this.open) return;
    this.open = false;
    this.emit("close", {});
    if (restoreFocus) {
      const target = Array.from(this.children).find((child) => !child.hasAttribute("slot"));
      if (target instanceof HTMLElement) target.focus();
    }
  }

  private center(): { x: number; y: number } {
    const target = Array.from(this.children).find((child) => !child.hasAttribute("slot"));
    const targetRect = target instanceof HTMLElement ? target.getBoundingClientRect() : null;
    const hostRect = (this as HTMLElement).getBoundingClientRect();
    const rect =
      targetRect && (targetRect.width > 0 || targetRect.height > 0) ? targetRect : hostRect;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  private openAt(x: number, y: number): void {
    if (this.disabled) return;
    const point = this.center();
    this.pendingX = Number.isFinite(x) ? x : point.x;
    this.pendingY = Number.isFinite(y) ? y : point.y;
    if (this.open) {
      this.placeAt(this.pendingX, this.pendingY);
      return;
    }
    this.focusAfterOpen = true;
    this.open = true;
  }

  private openAtCenter(): void {
    const point = this.center();
    this.openAt(point.x, point.y);
  }

  private placeAt(x: number, y: number): void {
    const panel = this.panelEl;
    if (!panel || typeof window === "undefined") return;

    Object.assign(panel.style, { position: "fixed", inset: "auto", margin: "0" });
    const rect = panel.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const maxLeft = vw > 0 ? Math.max(8, vw - rect.width - 8) : x;
    const maxTop = vh > 0 ? Math.max(8, vh - rect.height - 8) : y;
    const left = Math.min(Math.max(8, x), maxLeft);
    const top = Math.min(Math.max(8, y), maxTop);

    Object.assign(panel.style, {
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
    });
  }

  private onContextMenu = (event: MouseEvent): void => {
    if (this.disabled || this.pathInPanel(event)) return;
    event.preventDefault();
    this.openAt(event.clientX, event.clientY);
  };

  private onHostKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;

    if (!this.open) {
      const keyboardMenu = event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
      if (!keyboardMenu) return;
      event.preventDefault();
      this.openAtCenter();
      return;
    }

    const key = event.key;
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.closeMenu(true);
      return;
    }
    if (key === "Tab") {
      this.closeMenu(false);
      return;
    }

    const current = this.itemFromEvent(event);
    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        this.moveItem(current, 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        this.moveItem(current, -1);
        return;
      case "Home":
        event.preventDefault();
        this.focusItem(0);
        return;
      case "End":
        event.preventDefault();
        this.focusItem(-1);
        return;
      case "Enter":
      case " ":
        if (current) {
          event.preventDefault();
          this.select(current);
        }
        return;
      default:
    }
  };

  private onHostClick = (event: MouseEvent): void => {
    if (!this.open) return;
    const item = this.itemFromEvent(event);
    if (item) this.select(item);
  };

  private onDocumentPointerDown = (event: MouseEvent): void => {
    if (event.composedPath().includes(this)) return;
    this.closeMenu(false);
  };

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open || event.defaultPrevented) return;
    event.preventDefault();
    this.closeMenu(true);
  };

  private bindDocument(): void {
    if (this.documentBound || typeof document === "undefined") return;
    document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
    document.addEventListener("keydown", this.onDocumentKeydown);
    this.documentBound = true;
  }

  private unbindDocument(): void {
    if (!this.documentBound) return;
    document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    document.removeEventListener("keydown", this.onDocumentKeydown);
    this.documentBound = false;
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("disabled") && this.disabled) this.closeMenu(false);
    if (this.open && this.disabled) {
      this.open = false;
      return;
    }
    if (!changed.has("open")) return;
    const panel = this.panelEl;
    if (!panel) return;

    if (this.open) {
      showPopover(panel);
      const point = this.center();
      this.placeAt(this.pendingX ?? point.x, this.pendingY ?? point.y);
      this.bindDocument();
      if (this.focusAfterOpen) {
        this.focusAfterOpen = false;
        this.focusItem(0);
      }
    } else {
      hidePopover(panel);
      this.unbindDocument();
      this.pendingX = null;
      this.pendingY = null;
      this.focusAfterOpen = false;
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("contextmenu", this.onContextMenu);
    this.addEventListener("keydown", this.onHostKeydown);
    this.addEventListener("click", this.onHostClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("contextmenu", this.onContextMenu);
    this.removeEventListener("keydown", this.onHostKeydown);
    this.removeEventListener("click", this.onHostClick);
    this.unbindDocument();
    const panel = this.panelEl;
    if (panel) hidePopover(panel);
  }

  override render() {
    return html`
      <div
        class="trigger"
        part="trigger"
        data-has-target=${String(this.hasTarget)}
        data-has-items=${String(this.hasItems)}
      >
        <slot></slot>
      </div>
      <div
        class="panel"
        part="panel"
        popover="manual"
        role="menu"
        aria-label=${this.label}
        data-has-items=${String(this.hasItems)}
        tabindex="-1"
      >
        <slot name="items"></slot>
      </div>
    `;
  }
}

defineElement("anga-context-menu", AngaContextMenu);
