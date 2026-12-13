import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { submenuManifest } from "./manifest.ts";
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
 * A nested menu.
 *
 * The host is the `menuitem` row: it joins the parent menu's roving order and
 * owns its own top-layer panel. The label is a property because the default
 * slot belongs to the submenu's items.
 */
export class AngaSubmenu extends AngaElement {
  static override manifest = submenuManifest;

  static override properties = {
    open: { type: Boolean, attribute: false },
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
  };

  declare open: boolean;
  declare label: string;
  declare disabled: boolean;

  private readonly panelId = nextId("anga-submenu");
  private focusAfterOpen: "first" | "last" | "none" = "none";
  private typeahead = "";
  private typeaheadTimer: number | undefined;

  constructor() {
    super();
    this.open = false;
    this.label = "";
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        color: var(--anga-color-fg, inherit);
      }

      /* The row is the menuitem, not the host: the panel is its sibling. */
      .row {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        padding: 0.4rem 0.6rem;
        border-radius: var(--anga-radius-sm, 0rem);
        cursor: pointer;
        user-select: none;
        outline: none;
        white-space: nowrap;
      }

      .row:hover,
      .row:focus {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .row:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: -2px;
      }

      :host([disabled]) {
        opacity: 0.5;
        cursor: not-allowed;
        pointer-events: none;
      }

      .label {
        flex: 1;
        min-inline-size: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .chevron {
        display: inline-flex;
        flex: none;
        inline-size: 0.875rem;
        block-size: 0.875rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .chevron svg {
        display: block;
        inline-size: 100%;
        block-size: 100%;
      }

      /* The panel opens toward the inline end, so mirror the chevron in RTL. */
      :host(:dir(rtl)) .chevron svg {
        transform: scaleX(-1);
      }

      .panel {
        min-inline-size: 12rem;
        max-block-size: var(--anga-submenu-max-height, 20rem);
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

      @media (forced-colors: active) {
        .row:focus-visible {
          outline: 2px solid Highlight;
          outline-offset: -2px;
        }

        .panel {
          border-color: CanvasText;
        }

        .chevron {
          color: ButtonText;
        }
      }
    `,
  ];

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  private get entries(): MenuEntry[] {
    return menuEntries(this);
  }

  /** Open the submenu and move focus to the first or last entry. */
  openMenu(focus: "first" | "last" | "none" = "first"): void {
    if (this.disabled) return;
    if (this.open) {
      if (focus === "first") focusEntry(this.entries, 0);
      else if (focus === "last") focusEntry(this.entries, -1);
      return;
    }
    this.focusAfterOpen = focus;
    this.open = true;
  }

  /** Close the submenu, optionally returning focus to its row. */
  close(restoreFocus = false): void {
    for (const entry of this.entries) {
      if (isSubmenu(entry)) entry.close(false);
    }
    if (!this.open) {
      if (restoreFocus) this.focus();
      return;
    }
    this.open = false;
    this.focusAfterOpen = "none";
    this.typeahead = "";
    if (typeof window !== "undefined") window.clearTimeout(this.typeaheadTimer);
    if (restoreFocus) this.focus();
  }

  private isRtl(): boolean {
    if (typeof window === "undefined") return false;
    return getComputedStyle(this).direction === "rtl";
  }

  private placement(): Placement {
    return this.isRtl() ? "left-start" : "right-start";
  }

  private reposition = (): void => {
    if (!this.open) return;
    const panel = this.panelEl;
    if (panel) positionFloating(panel, this, this.placement(), 4);
  };

  private toggle(): void {
    if (this.disabled) return;
    if (this.open) this.close(true);
    else this.openMenu("first");
  }

  private activate(entry: MenuEntry): void {
    if (entry.disabled) return;
    toggleEntry(entry, this.entries);
    this.dispatchEvent(
      new CustomEvent("select", {
        detail: selectionDetail(entry),
        bubbles: true,
        composed: true,
      }),
    );
    // The parent menu closes the whole surface when close-on-select is on.
    this.close(false);
  }

  private onHostClick = (event: MouseEvent): void => {
    const entry = entryFromEvent(this, event);
    if (!entry) return;
    if (entry === this) {
      event.preventDefault();
      event.stopPropagation();
      this.toggle();
      return;
    }
    if (isSubmenu(entry)) return;
    event.preventDefault();
    event.stopPropagation();
    this.activate(entry);
  };

  private onHostKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const key = event.key;
    const expandKey = this.isRtl() ? "ArrowLeft" : "ArrowRight";
    const collapseKey = this.isRtl() ? "ArrowRight" : "ArrowLeft";

    if (!this.open) {
      if (key === expandKey || key === "Enter" || key === " ") {
        event.preventDefault();
        event.stopPropagation();
        this.openMenu("first");
      }
      return;
    }

    const current = entryFromEvent(this, event);
    // The row itself is the closed state; any owned entry means focus is inside.
    const inPanel = Boolean(current && current !== this);

    if (key === collapseKey) {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
      return;
    }

    switch (key) {
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
        return;
      case "Home":
        if (!inPanel) return;
        event.preventDefault();
        event.stopPropagation();
        focusEntry(this.entries, 0);
        return;
      case "End":
        if (!inPanel) return;
        event.preventDefault();
        event.stopPropagation();
        focusEntry(this.entries, -1);
        return;
      case "ArrowDown":
        if (!inPanel) return;
        event.preventDefault();
        event.stopPropagation();
        moveEntry(this.entries, current === this ? undefined : current, 1);
        return;
      case "ArrowUp":
        if (!inPanel) return;
        event.preventDefault();
        event.stopPropagation();
        moveEntry(this.entries, current === this ? undefined : current, -1);
        return;
      case "Enter":
      case " ":
        if (!current || current === this || isSubmenu(current)) return;
        event.preventDefault();
        event.stopPropagation();
        this.activate(current);
        return;
      case "Tab":
        this.close(false);
        return;
      default:
    }

    if (!inPanel) return;
    if (key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    event.stopPropagation();
    this.typeahead += key.toLocaleLowerCase();
    const buffer = this.typeahead;
    if (typeof window !== "undefined") {
      window.clearTimeout(this.typeaheadTimer);
      this.typeaheadTimer = window.setTimeout(() => {
        this.typeahead = "";
      }, 500);
    }
    const match = this.entries.find(
      (entry) => !entry.disabled && entryLabel(entry).toLocaleLowerCase().startsWith(buffer),
    );
    match?.focus();
  };

  /** Roving focus lives in the parent menu, but a sibling submenu must not stay
   * open once focus moves elsewhere. */
  private onFocusIn = (event: FocusEvent): void => {
    for (const entry of this.entries) {
      if (!isSubmenu(entry) || !entry.open) continue;
      if (!event.composedPath().includes(entry)) entry.close(false);
    }
  };

  /** The host is a wrapper; focus belongs on the inner menuitem row. */
  override focus(options?: FocusOptions): void {
    const row = this.renderRoot.querySelector<HTMLElement>(".row");
    if (row) row.focus(options);
    else super.focus(options);
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (!changed.has("open")) return;

    const panel = this.panelEl;
    if (!panel) return;

    if (this.open) {
      showPopover(panel);
      this.reposition();
      if (typeof window !== "undefined") {
        window.addEventListener("resize", this.reposition);
        document.addEventListener("scroll", this.reposition, true);
      }
      const focus = this.focusAfterOpen;
      this.focusAfterOpen = "none";
      if (focus === "first") focusEntry(this.entries, 0);
      else if (focus === "last") focusEntry(this.entries, -1);
    } else {
      hidePopover(panel);
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", this.reposition);
        document.removeEventListener("scroll", this.reposition, true);
      }
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.onHostClick);
    this.addEventListener("keydown", this.onHostKeydown);
    this.addEventListener("focusin", this.onFocusIn);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("click", this.onHostClick);
    this.removeEventListener("keydown", this.onHostKeydown);
    this.removeEventListener("focusin", this.onFocusIn);
    if (typeof window !== "undefined") {
      window.clearTimeout(this.typeaheadTimer);
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
    }
  }

  override render() {
    return html`
      <div
        part="row"
        class="row"
        role="menuitem"
        tabindex="-1"
        aria-haspopup="menu"
        aria-expanded=${String(this.open)}
        aria-disabled=${this.disabled ? "true" : nothing}
      >
        <span part="label" class="label">${this.label}</span>
        <span part="chevron" class="chevron" aria-hidden="true"
          >${iconTemplate("chevron-right", { strokeWidth: 2 })}</span
        >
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

defineElement("anga-submenu", AngaSubmenu);
