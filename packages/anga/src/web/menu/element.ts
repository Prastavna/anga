import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { menuManifest } from "./manifest.ts";
import {
  entryFromEvent,
  entryLabel,
  focusEntry,
  isSubmenu,
  menuEntries,
  moveEntry,
  selectionDetail,
  toggleEntry,
  type MenuEntry,
} from "./navigation.ts";

/**
 * Menu button.
 *
 * The trigger stays in the light DOM (so it is the app's own button); the
 * menu itself is a top-layer popover in the shadow root. Items are light-DOM
 * children, which lets the menu move real focus with the keyboard without
 * needing cross-root id references.
 */
export class AngaMenu extends AngaElement {
  static override manifest = menuManifest;

  static override properties = {
    open: { type: Boolean, attribute: false },
    label: { type: String },
    placement: { type: String, reflect: true },
    closeOnSelect: { type: Boolean, attribute: "close-on-select" },
  };

  declare open: boolean;
  declare label: string;
  declare placement: string;
  declare closeOnSelect: boolean;

  private readonly panelId = nextId("anga-menu");
  private triggerEl: HTMLElement | null = null;
  private focusAfterOpen: "first" | "last" | "none" = "none";
  private typeahead = "";
  private typeaheadTimer: number | undefined;

  constructor() {
    super();
    this.open = false;
    this.label = "";
    this.placement = "bottom-start";
    this.closeOnSelect = true;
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
        max-block-size: var(--anga-menu-max-height, 20rem);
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

  private get items(): MenuEntry[] {
    return menuEntries(this);
  }

  private get enabledItems(): MenuEntry[] {
    return this.items.filter((item) => !item.disabled);
  }

  private bindTrigger(el: HTMLElement | null): void {
    if (this.triggerEl === el) return;
    if (this.triggerEl) {
      this.triggerEl.removeEventListener("click", this.onTriggerClick);
      this.triggerEl.removeEventListener("keydown", this.onTriggerKeydown);
      this.triggerEl.removeAttribute("aria-haspopup");
      this.triggerEl.removeAttribute("aria-expanded");
    }
    this.triggerEl = el;
    if (!el) {
      if (this.open) this.closeMenu(false);
      return;
    }
    el.setAttribute("aria-haspopup", "menu");
    el.setAttribute("aria-expanded", String(this.open));
    el.addEventListener("click", this.onTriggerClick);
    el.addEventListener("keydown", this.onTriggerKeydown);
  }

  private bindTriggerFromSlot = (): void => {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const el = slot?.assignedElements({ flatten: true })[0];
    this.bindTrigger(el instanceof HTMLElement ? el : null);
  };

  private openMenu(focus: "first" | "last" | "none" = "first"): void {
    if (this.open) return;
    this.focusAfterOpen = focus;
    this.open = true;
  }

  private closeMenu(restoreFocus: boolean): void {
    if (!this.open) return;
    for (const item of this.items) {
      if (isSubmenu(item)) item.close(false);
    }
    this.open = false;
    this.focusAfterOpen = "none";
    this.typeahead = "";
    if (typeof window !== "undefined") window.clearTimeout(this.typeaheadTimer);
    if (restoreFocus) this.triggerEl?.focus();
  }

  private focusItem(index: number): void {
    focusEntry(this.items, index);
  }

  private moveItem(from: MenuEntry | undefined, delta: 1 | -1): void {
    moveEntry(this.items, from, delta);
  }

  private itemFromEvent(event: Event): MenuEntry | undefined {
    return entryFromEvent(this, event);
  }

  private select(item: MenuEntry): void {
    if (item.disabled || isSubmenu(item)) return;

    toggleEntry(item, this.items);

    this.emit("select", selectionDetail(item));
    this.typeahead = "";
    if (this.closeOnSelect) this.closeMenu(true);
  }

  /** A submenu item's select event bubbles here; it still closes the menu. */
  private onNestedSelect = (event: Event): void => {
    if (event.target === this) return;
    this.typeahead = "";
    if (this.closeOnSelect) this.closeMenu(true);
  };

  private onTriggerClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.open) this.closeMenu(false);
    else this.openMenu("first");
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.openMenu("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.openMenu("last");
    }
  };

  private onDocumentPointerDown = (event: MouseEvent): void => {
    if (event.composedPath().includes(this)) return;
    this.closeMenu(false);
  };

  private reposition = (): void => {
    if (!this.open) return;
    const panel = this.panelEl;
    if (panel && this.triggerEl) {
      positionFloating(panel, this.triggerEl, this.placement as Placement, 4);
    }
  };

  private onHostKeydown = (event: KeyboardEvent): void => {
    if (!this.open) return;
    const current = this.itemFromEvent(event);
    const key = event.key;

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
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        this.closeMenu(true);
        return;
      case "Tab":
        this.closeMenu(false);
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

    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.typeahead += key.toLocaleLowerCase();
      const buffer = this.typeahead;
      if (typeof window !== "undefined") {
        window.clearTimeout(this.typeaheadTimer);
        this.typeaheadTimer = window.setTimeout(() => {
          this.typeahead = "";
        }, 500);
      }
      const match = this.enabledItems.find((item) =>
        entryLabel(item).toLocaleLowerCase().startsWith(buffer),
      );
      match?.focus();
    }
  };

  private onHostClick = (event: MouseEvent): void => {
    const item = this.itemFromEvent(event);
    if (item) this.select(item);
  };

  /** Close a sibling submenu as soon as focus leaves it. */
  private onFocusIn = (event: FocusEvent): void => {
    for (const item of this.items) {
      if (!isSubmenu(item) || !item.open) continue;
      if (!event.composedPath().includes(item)) item.close(false);
    }
  };

  protected override updated(changed: Map<string, unknown>): void {
    if (!changed.has("open")) return;
    const panel = this.panelEl;
    if (!panel) return;

    if (this.open) {
      showPopover(panel);
      this.reposition();
      if (typeof document !== "undefined") {
        document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
        window.addEventListener("resize", this.reposition);
        document.addEventListener("scroll", this.reposition, true);
      }
      const focus = this.focusAfterOpen;
      this.focusAfterOpen = "none";
      if (focus === "first") this.focusItem(0);
      else if (focus === "last") this.focusItem(-1);
    } else {
      hidePopover(panel);
      if (typeof document !== "undefined") {
        document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
        window.removeEventListener("resize", this.reposition);
        document.removeEventListener("scroll", this.reposition, true);
      }
    }

    this.triggerEl?.setAttribute("aria-expanded", String(this.open));
  }

  protected override firstUpdated(): void {
    queueMicrotask(this.bindTriggerFromSlot);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onHostKeydown);
    this.addEventListener("click", this.onHostClick);
    this.addEventListener("focusin", this.onFocusIn);
    this.addEventListener("select", this.onNestedSelect);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onHostKeydown);
    this.removeEventListener("click", this.onHostClick);
    this.removeEventListener("focusin", this.onFocusIn);
    this.removeEventListener("select", this.onNestedSelect);
    this.bindTrigger(null);
    if (typeof window !== "undefined") {
      window.clearTimeout(this.typeaheadTimer);
      document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
    }
  }

  override render() {
    return html`
      <div class="trigger" part="trigger">
        <slot name="trigger" @slotchange=${this.bindTriggerFromSlot}></slot>
      </div>
      <div
        class="panel"
        part="panel"
        id=${this.panelId}
        popover="manual"
        role="menu"
        aria-label=${this.label || nothing}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-menu", AngaMenu);
