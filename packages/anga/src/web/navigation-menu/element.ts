import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import type { AngaNavigationMenuItem } from "../navigation-menu-item/element.ts";
import { navigationMenuManifest } from "./manifest.ts";

const TRIGGER = "[data-anga-navigation-trigger]";

/**
 * A navigation bar.
 *
 * Items own their trigger and panel. The menu owns the shared order: roving
 * focus between trigger buttons and a single open panel.
 */
export class AngaNavigationMenu extends AngaElement {
  static override manifest = navigationMenuManifest;

  static override properties = {
    label: { type: String },
    delay: { type: Number },
  };

  declare label: string;
  declare delay: number;

  private hasItems = false;
  private activeItem: AngaNavigationMenuItem | null = null;

  constructor() {
    super();
    this.label = "Main";
    this.delay = 150;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .list {
        display: flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        margin: 0;
        padding: 0;
        list-style: none;
      }
    `,
  ];

  private get items(): AngaNavigationMenuItem[] {
    return Array.from(
      this.querySelectorAll<AngaNavigationMenuItem>("anga-navigation-menu-item"),
    ).filter((item) => item.closest("anga-navigation-menu") === this);
  }

  private get enabledItems(): AngaNavigationMenuItem[] {
    return this.items.filter((item) => !item.disabled);
  }

  private itemFromEvent(event: Event): AngaNavigationMenuItem | undefined {
    return event
      .composedPath()
      .find(
        (node): node is AngaNavigationMenuItem =>
          node instanceof HTMLElement && node.localName === "anga-navigation-menu-item",
      );
  }

  private onOpenChange = (event: Event): void => {
    const detail = (event as CustomEvent<{ open: boolean }>).detail;
    if (!detail?.open) return;
    const item = this.itemFromEvent(event);
    if (!item) return;
    this.closeOthers(item);
  };

  /** Close every item except `item`. Used by items when they open. */
  closeOthers(item: AngaNavigationMenuItem): void {
    if (item.closest("anga-navigation-menu") !== this) return;
    for (const other of this.items) {
      if (other !== item) other.open = false;
    }
  }

  /** Recompute the single tab stop after an item changes its disabled state. */
  refreshRoving(): void {
    this.syncRoving();
  }

  private syncRoving(): void {
    const items = this.enabledItems;
    if (items.length === 0) {
      for (const item of this.items) item.setRovingTabindex(false);
      return;
    }

    if (!this.activeItem || !items.includes(this.activeItem)) {
      this.activeItem = items[0]!;
    }

    for (const item of this.items) {
      item.setRovingTabindex(item === this.activeItem && !item.disabled);
    }
  }

  private focusItem(item: AngaNavigationMenuItem | undefined): void {
    if (!item) return;
    this.activeItem = item;
    this.syncRoving();
    item.focusTrigger();
  }

  private onFocusIn = (event: FocusEvent): void => {
    const item = this.itemFromEvent(event);
    if (!item || item.disabled) return;
    this.activeItem = item;
    this.syncRoving();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    const path = event.composedPath();
    if (!path.some((node) => node instanceof HTMLElement && node.matches(TRIGGER))) return;

    const items = this.enabledItems;
    if (items.length === 0) return;

    const current = this.itemFromEvent(event);
    const index = current ? items.indexOf(current) : -1;
    if (current && index < 0) return;

    switch (event.key) {
      case "ArrowRight": {
        event.preventDefault();
        const next = index < 0 ? 0 : (index + 1) % items.length;
        this.focusItem(items[next]);
        return;
      }
      case "ArrowLeft": {
        event.preventDefault();
        const next = index < 0 ? items.length - 1 : (index - 1 + items.length) % items.length;
        this.focusItem(items[next]);
        return;
      }
      case "Home":
        event.preventDefault();
        this.focusItem(items[0]);
        return;
      case "End":
        event.preventDefault();
        this.focusItem(items.at(-1));
        return;
      default:
    }
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("open-change", this.onOpenChange);
    this.addEventListener("keydown", this.onKeydown);
    this.addEventListener("focusin", this.onFocusIn);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("open-change", this.onOpenChange);
    this.removeEventListener("keydown", this.onKeydown);
    this.removeEventListener("focusin", this.onFocusIn);
  }

  protected override firstUpdated(): void {
    queueMicrotask(() => this.syncRoving());
  }

  private onSlotChange = (): void => {
    this.syncRoving();
  };

  override willUpdate(): void {
    this.hasItems = slotHasContent(this);
  }

  override render() {
    return html`
      <nav
        part="root"
        class="root"
        aria-label=${this.label || "Main"}
        data-empty=${this.hasItems ? nothing : ""}
      >
        <ul part="list" class="list" role="list">
          <slot @slotchange=${this.onSlotChange}></slot>
        </ul>
      </nav>
    `;
  }
}

defineElement("anga-navigation-menu", AngaNavigationMenu);
