import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating } from "../../core/position.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { navigationMenuItemManifest } from "./manifest.ts";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * One navigation entry.
 *
 * The trigger is a native button in the shadow root. The panel is a top-layer
 * popover in the same shadow root, so the default slot stays in the light DOM
 * and real links keep their own focus behaviour.
 */
export class AngaNavigationMenuItem extends AngaElement {
  static override manifest = navigationMenuItemManifest;

  static override properties = {
    label: { type: String },
    value: { type: String },
    open: { type: Boolean, attribute: false },
    disabled: { type: Boolean, reflect: true },
  };

  declare label: string;
  declare value: string;
  declare open: boolean;
  declare disabled: boolean;

  private readonly panelId = nextId("anga-navigation-menu-panel");
  private readonly triggerId = nextId("anga-navigation-menu-trigger");
  private focusAfterOpen = false;
  private hasContent = false;
  private rovingTabindex = true;
  private hoverTimer: number | undefined;

  constructor() {
    super();
    this.label = "";
    this.value = "";
    this.open = false;
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      .root {
        position: relative;
      }

      .trigger {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
        margin: 0;
        background: transparent;
        border: 0;
        border-radius: var(--anga-radius-md, 0rem);
        color: var(--anga-color-fg, inherit);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        text-align: start;
        cursor: pointer;
        user-select: none;
      }

      .trigger:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: -2px;
      }

      :host([disabled]) .trigger {
        cursor: not-allowed;
        opacity: 0.6;
      }

      .indicator {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 0.875rem;
        block-size: 0.875rem;
        color: var(--anga-color-fg-muted, currentColor);
        transition: transform 140ms ease;
      }

      .indicator svg {
        inline-size: 0.875rem;
        block-size: 0.875rem;
      }

      .root[data-open] .indicator {
        transform: rotate(180deg);
      }

      .panel {
        min-inline-size: 12rem;
        max-block-size: var(--anga-navigation-menu-max-height, 20rem);
        margin: 0;
        padding: var(--anga-space-3, 0.75rem);
        overflow: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, inherit);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px oklch(0.251 0.05 265 / 0.24));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .panel:not([open]):not(:popover-open) {
        display: none;
      }

      .panel[hidden] {
        display: none;
      }

      .content[hidden] {
        display: none;
      }
    `,
  ];

  private get triggerEl(): HTMLButtonElement | null {
    return this.renderRoot.querySelector(".trigger");
  }

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  private clearHover(): void {
    if (typeof window === "undefined" || this.hoverTimer === undefined) return;
    window.clearTimeout(this.hoverTimer);
    this.hoverTimer = undefined;
  }

  private openPanel(focusFirst = false): void {
    if (this.disabled || this.open) return;
    this.clearHover();
    this.focusAfterOpen = focusFirst;
    this.open = true;
    this.emit("open-change", { open: true });
  }

  private closePanel(restoreFocus = false): void {
    if (!this.open) return;
    this.clearHover();
    this.focusAfterOpen = false;
    this.open = false;
    this.emit("open-change", { open: false });
    if (restoreFocus) this.triggerEl?.focus();
  }

  private onTriggerClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled) return;
    if (this.open) this.closePanel(false);
    else this.openPanel(false);
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (this.open) this.focusFirst();
      else this.openPanel(true);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (this.open) this.closePanel(false);
      else this.openPanel(false);
    }
  };

  private onPointerEnter = (): void => {
    if (this.disabled || this.open || typeof window === "undefined") return;
    this.clearHover();
    const menu = this.closest("anga-navigation-menu") as (HTMLElement & { delay?: number }) | null;
    const delay = typeof menu?.delay === "number" ? menu.delay : 150;
    this.hoverTimer = window.setTimeout(() => {
      this.hoverTimer = undefined;
      if (this.isConnected && !this.disabled && !this.open) this.openPanel(false);
    }, delay);
  };

  private onPointerLeave = (): void => {
    this.clearHover();
  };

  private onFocusOut = (event: Event): void => {
    if (!this.open) return;
    const next = (event as FocusEvent).relatedTarget as Node | null;
    if (next && (this.contains(next) || this.renderRoot.contains(next))) return;
    this.closePanel(false);
  };

  private onPanelClick = (event: MouseEvent): void => {
    const target = event.composedPath()[0];
    if (!(target instanceof Element)) return;
    if (target.closest("a[href], button")) this.closePanel(false);
  };

  private onHostClick = (event: MouseEvent): void => {
    if (!this.open) return;
    const target = event.composedPath()[0];
    if (!(target instanceof Element)) return;
    if (target.closest("a[href], button")) this.closePanel(false);
  };

  private onDocumentPointerDown = (event: MouseEvent): void => {
    if (event.composedPath().includes(this)) return;
    this.closePanel(false);
  };

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open) return;
    event.preventDefault();
    event.stopPropagation();
    this.closePanel(true);
  };

  private reposition = (): void => {
    if (!this.open) return;
    const panel = this.panelEl;
    const trigger = this.triggerEl;
    if (panel && trigger) positionFloating(panel, trigger, "bottom-start", 6);
  };

  private focusFirst(): void {
    const panel = this.panelEl;
    if (!panel) return;
    const slot = panel.querySelector<HTMLSlotElement>("slot:not([name])");
    const roots = slot?.assignedElements({ flatten: true }) ?? [];
    const target = roots
      .flatMap((root) =>
        root instanceof HTMLElement && root.matches(FOCUSABLE)
          ? [root]
          : Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)),
      )
      .find((element) => !element.hasAttribute("disabled"));
    (target ?? panel).focus();
  }

  private onSlotChange = (): void => {
    const next = slotHasContent(this);
    if (next === this.hasContent) return;
    this.hasContent = next;
    this.requestUpdate();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("pointerenter", this.onPointerEnter);
    this.addEventListener("pointerleave", this.onPointerLeave);
    this.addEventListener("focusout", this.onFocusOut);
    this.addEventListener("click", this.onHostClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.clearHover();
    this.removeEventListener("pointerenter", this.onPointerEnter);
    this.removeEventListener("pointerleave", this.onPointerLeave);
    this.removeEventListener("focusout", this.onFocusOut);
    this.removeEventListener("click", this.onHostClick);
    this.renderRoot.removeEventListener("focusout", this.onFocusOut);
    if (typeof document !== "undefined") {
      document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
      document.removeEventListener("keydown", this.onDocumentKeydown, true);
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
    }
  }

  protected override firstUpdated(): void {
    this.renderRoot.addEventListener("focusout", this.onFocusOut);
  }

  override willUpdate(): void {
    this.hasContent = slotHasContent(this);
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") && this.open) {
      const menu = this.closest("anga-navigation-menu") as
        | (HTMLElement & { closeOthers?: (item: AngaNavigationMenuItem) => void })
        | null;
      menu?.closeOthers?.(this);
    }

    if (changed.has("disabled")) {
      const menu = this.closest("anga-navigation-menu") as
        | (HTMLElement & { refreshRoving?: () => void })
        | null;
      menu?.refreshRoving?.();
    }

    if (!changed.has("open")) return;
    const panel = this.panelEl;
    if (!panel) return;

    if (this.open) {
      showPopover(panel);
      this.reposition();
      if (typeof document !== "undefined") {
        document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
        document.addEventListener("keydown", this.onDocumentKeydown, true);
        window.addEventListener("resize", this.reposition);
        document.addEventListener("scroll", this.reposition, true);
      }
      const focus = this.focusAfterOpen;
      this.focusAfterOpen = false;
      if (focus) this.focusFirst();
    } else {
      hidePopover(panel);
      if (typeof document !== "undefined") {
        document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
        document.removeEventListener("keydown", this.onDocumentKeydown, true);
        window.removeEventListener("resize", this.reposition);
        document.removeEventListener("scroll", this.reposition, true);
      }
    }
  }

  /** Move focus to the trigger button. Used by the parent menu. */
  focusTrigger(): void {
    this.triggerEl?.focus();
  }

  /** Set this trigger as the single tab stop for the parent menu. */
  setRovingTabindex(active: boolean): void {
    if (this.rovingTabindex === active) return;
    this.rovingTabindex = active;
    this.requestUpdate();
  }

  override render() {
    return html`
      <div part="root" class="root" data-open=${this.open ? "" : nothing}>
        <button
          part="trigger"
          class="trigger"
          id=${this.triggerId}
          type="button"
          data-anga-navigation-trigger
          aria-haspopup="true"
          aria-expanded=${String(this.open)}
          aria-controls=${this.panelId}
          aria-disabled=${this.disabled ? "true" : nothing}
          tabindex=${this.disabled ? "-1" : this.rovingTabindex ? "0" : "-1"}
          @click=${this.onTriggerClick}
          @keydown=${this.onTriggerKeydown}
        >
          <span class="label">${this.label}</span>
          <span part="indicator" class="indicator" aria-hidden="true">
            <svg viewBox="0 0 16 16" focusable="false">
              <path
                d="M4 6l4 4 4-4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </button>

        <div
          part="panel"
          class="panel"
          id=${this.panelId}
          popover="manual"
          role="region"
          aria-labelledby=${this.triggerId}
          ?hidden=${!this.open}
          @click=${this.onPanelClick}
        >
          <div part="content" class="content" ?hidden=${!this.hasContent}>
            <slot @slotchange=${this.onSlotChange}></slot>
          </div>
        </div>
      </div>
    `;
  }
}

defineElement("anga-navigation-menu-item", AngaNavigationMenuItem);
