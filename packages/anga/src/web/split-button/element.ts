import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { splitButtonManifest } from "./manifest.ts";

export interface SplitButtonItem {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * A primary action with a menu of related actions.
 *
 * Both halves are native buttons in one group. The menu is a top-layer
 * popover in the shadow root, so it escapes clipping ancestors and the host
 * keeps a single, predictable focus order.
 */
export class AngaSplitButton extends AngaElement {
  static override manifest = splitButtonManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    label: { type: String },
    items: { type: Array, attribute: false },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    menuLabel: { type: String, attribute: "menu-label" },
    placement: { type: String, reflect: true },
  };

  declare label: string;
  declare items: SplitButtonItem[];
  declare variant: string;
  declare size: string;
  declare disabled: boolean;
  declare loading: boolean;
  declare menuLabel: string;
  declare placement: string;

  private readonly panelId = nextId("anga-split-button");
  private menuOpen = false;
  private renderedOpen = false;
  private focusAfterOpen: "first" | "last" | "none" = "none";

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm || this.loading;
  }

  private get menuItems(): SplitButtonItem[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  constructor() {
    super();
    this.label = "";
    this.items = [];
    this.variant = "primary";
    this.size = "md";
    this.disabled = false;
    this.loading = false;
    this.menuLabel = message("moreOptions");
    this.placement = "bottom-end";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-split-bg: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        --anga-split-fg: var(--anga-color-accent-fg, oklch(1 0 0));
        --anga-split-border: transparent;

        display: inline-block;
        vertical-align: middle;
      }

      :host([variant="secondary"]) {
        --anga-split-bg: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        --anga-split-fg: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      :host([variant="outline"]) {
        --anga-split-bg: var(--anga-color-bg, oklch(1 0 0));
        --anga-split-fg: var(--anga-color-fg, oklch(0.251 0.05 265));
        --anga-split-border: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      :host([variant="danger"]) {
        --anga-split-bg: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        --anga-split-fg: var(--anga-color-danger-fg, oklch(1 0 0));
      }

      .root {
        display: inline-flex;
        align-items: stretch;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--anga-space-2, 0.5rem);
        block-size: var(--anga-control-height, 2.25rem);
        padding-block: 0;
        padding-inline: var(--anga-control-padding, 0.625rem);
        background: var(--anga-split-bg);
        color: var(--anga-split-fg);
        border: var(--anga-border-width, 1px) solid var(--anga-split-border);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        transition:
          background var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .primary {
        border-start-start-radius: var(--anga-radius-md, 0);
        border-end-start-radius: var(--anga-radius-md, 0);
      }

      .trigger {
        margin-inline-start: calc(-1 * var(--anga-border-width, 1px));
        padding-inline: var(--anga-space-2, 0.5rem);
        border-start-end-radius: var(--anga-radius-md, 0);
        border-end-end-radius: var(--anga-radius-md, 0);
      }

      .button:hover:not(:disabled) {
        background: color-mix(in oklab, var(--anga-split-bg) 90%, transparent);
      }

      .button:focus-visible {
        position: relative;
        z-index: var(--anga-z-raised, 1);
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 0;
      }

      .button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      :host([loading]) .button {
        cursor: progress;
      }

      :host([size="sm"]) .button {
        block-size: var(--anga-control-height-sm, 2rem);
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      :host([size="lg"]) .button {
        block-size: var(--anga-control-height-lg, 2.5rem);
      }

      .chevron {
        inline-size: 0.75rem;
        block-size: 0.75rem;
        flex: none;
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
        border-radius: var(--anga-radius-md, 0);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px oklch(0.251 0.05 265 / 0.24));
      }

      .panel:not([open]):not(:popover-open) {
        display: none;
      }

      .item {
        display: flex;
        align-items: center;
        inline-size: 100%;
        padding: var(--anga-space-2, 0.5rem) var(--anga-control-padding, 0.625rem);
        background: transparent;
        color: var(--anga-color-fg, inherit);
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        text-align: start;
        white-space: nowrap;
        cursor: pointer;
      }

      .item:hover:not(:disabled),
      .item:focus-visible {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .item:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: -2px;
      }

      .item:disabled {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: not-allowed;
        opacity: 0.5;
      }
    `,
  ];

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  private get triggerEl(): HTMLButtonElement | null {
    return this.renderRoot.querySelector(".trigger");
  }

  private get itemEls(): HTMLButtonElement[] {
    return Array.from(this.renderRoot.querySelectorAll<HTMLButtonElement>(".item")).filter(
      (item) => !item.disabled,
    );
  }

  private openMenu(focus: "first" | "last" | "none" = "first"): void {
    if (this.menuOpen || this.isDisabled || this.menuItems.length === 0) return;
    this.focusAfterOpen = focus;
    this.menuOpen = true;
    this.requestUpdate();
  }

  private closeMenu(restoreFocus: boolean): void {
    if (!this.menuOpen) return;
    this.menuOpen = false;
    this.focusAfterOpen = "none";
    this.requestUpdate();
    if (restoreFocus) this.triggerEl?.focus();
  }

  private focusItem(index: number): void {
    const items = this.itemEls;
    if (items.length === 0) return;
    const target = index < 0 ? items.at(-1) : items[index];
    target?.focus();
  }

  private moveItem(from: Element | undefined, delta: 1 | -1): void {
    const items = this.itemEls;
    if (items.length === 0) return;
    const current = from ? items.indexOf(from as HTMLButtonElement) : -1;
    const next =
      current < 0
        ? delta > 0
          ? 0
          : items.length - 1
        : (current + delta + items.length) % items.length;
    items[next]?.focus();
  }

  private select(item: SplitButtonItem): void {
    if (item.disabled) return;
    this.emit("select", { value: item.value });
    this.closeMenu(true);
  }

  private onTriggerClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.menuOpen) this.closeMenu(false);
    else this.openMenu("first");
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.openMenu("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.openMenu("last");
    } else if (event.key === "Escape" && this.menuOpen) {
      event.preventDefault();
      this.closeMenu(true);
    } else if (event.key === "Tab" && this.menuOpen) {
      this.closeMenu(false);
    }
  };

  private onPanelKeydown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        this.moveItem(target, 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        this.moveItem(target, -1);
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
      default:
    }
  };

  private onDocumentPointerDown = (event: MouseEvent): void => {
    if (event.composedPath().includes(this)) return;
    this.closeMenu(false);
  };

  private reposition = (): void => {
    if (!this.menuOpen) return;
    const panel = this.panelEl;
    const trigger = this.triggerEl;
    if (panel && trigger) {
      positionFloating(panel, trigger, this.placement as Placement, 4);
    }
  };

  protected override updated(): void {
    if (this.renderedOpen === this.menuOpen) return;
    this.renderedOpen = this.menuOpen;

    const panel = this.panelEl;
    if (!panel) return;

    if (this.menuOpen) {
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
  }

  protected override firstUpdated(): void {
    this.triggerEl?.setAttribute("aria-expanded", String(this.menuOpen));
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof document !== "undefined") {
      document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
    }
  }

  override render() {
    return html`
      <div part="root" class="root" role="group" aria-label=${this.label || nothing}>
        <button
          part="primary"
          class="button primary"
          type="button"
          ?disabled=${this.isDisabled}
          aria-busy=${this.loading ? "true" : nothing}
        >
          <slot name="label">${this.label}</slot>
        </button>
        <span part="menu" class="menu">
          <button
            part="trigger"
            class="button trigger"
            type="button"
            aria-haspopup="menu"
            aria-expanded=${this.menuOpen ? "true" : "false"}
            aria-controls=${this.panelId}
            aria-label=${this.menuLabel || nothing}
            ?disabled=${this.isDisabled}
            @click=${this.onTriggerClick}
            @keydown=${this.onTriggerKeydown}
          >
            ${iconTemplate("chevron-down", { class: "chevron" })}
          </button>
        </span>
        <div
          class="panel"
          part="panel"
          id=${this.panelId}
          popover="manual"
          role="menu"
          aria-label=${this.menuLabel || nothing}
          @keydown=${this.onPanelKeydown}
        >
          ${this.menuItems.map(
            (item) => html`
              <button
                part="item"
                class="item"
                type="button"
                role="menuitem"
                ?disabled=${item.disabled || false}
                @click=${() => this.select(item)}
              >
                ${item.label}
              </button>
            `,
          )}
        </div>
      </div>
    `;
  }
}

defineElement("anga-split-button", AngaSplitButton);
