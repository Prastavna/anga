import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { hoverCardManifest } from "./manifest.ts";

/**
 * A hover card.
 *
 * The panel is a manual top-layer popover. Opening is delayed on both hover and
 * focus; closing is delayed so the pointer can travel into the panel. The card
 * does not trap focus: Tab reaches its content and can leave it.
 */
export class AngaHoverCard extends AngaElement {
  static override manifest = hoverCardManifest;

  static override properties = {
    open: { type: Boolean, attribute: false },
    delay: { type: Number },
    closeDelay: { type: Number, attribute: "close-delay" },
    placement: { type: String, reflect: true },
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
  };

  declare open: boolean;
  declare delay: number;
  declare closeDelay: number;
  declare placement: string;
  declare label: string;
  declare disabled: boolean;

  private hasTrigger = false;
  private hasContent = false;
  private triggerEl: HTMLElement | null = null;
  private openTimer: number | undefined;
  private closeTimer: number | undefined;
  private documentBound = false;

  constructor() {
    super();
    this.open = false;
    this.delay = 400;
    this.closeDelay = 200;
    this.placement = "bottom-start";
    this.label = "";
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
        inline-size: max-content;
        min-inline-size: 12rem;
        max-inline-size: min(var(--anga-hover-card-max-width, 24rem), calc(100vw - 1rem));
        margin: 0;
        padding: var(--anga-space-3, 0.75rem);
        overflow: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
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
    `,
  ];

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  protected override willUpdate(): void {
    this.hasTrigger = slotHasContent(this, "trigger");
    this.hasContent = slotHasContent(this);
  }

  private setOpen(open: boolean): void {
    if (this.open === open) return;
    this.open = open;
  }

  private clearOpenTimer(): void {
    if (typeof window === "undefined") return;
    window.clearTimeout(this.openTimer);
    this.openTimer = undefined;
  }

  private clearCloseTimer(): void {
    if (typeof window === "undefined") return;
    window.clearTimeout(this.closeTimer);
    this.closeTimer = undefined;
  }

  private scheduleOpen(): void {
    if (this.disabled) return;
    this.clearOpenTimer();
    this.clearCloseTimer();
    if (this.open) return;
    if (this.delay <= 0) {
      this.setOpen(true);
      return;
    }
    if (typeof window === "undefined") return;
    this.openTimer = window.setTimeout(() => {
      this.openTimer = undefined;
      this.setOpen(true);
    }, this.delay);
  }

  private scheduleClose(): void {
    this.clearOpenTimer();
    if (!this.open) return;
    this.clearCloseTimer();
    if (this.closeDelay <= 0) {
      this.setOpen(false);
      return;
    }
    if (typeof window === "undefined") return;
    this.closeTimer = window.setTimeout(() => {
      this.closeTimer = undefined;
      this.setOpen(false);
    }, this.closeDelay);
  }

  private closeAndRestore(): void {
    this.clearOpenTimer();
    this.clearCloseTimer();
    this.setOpen(false);
    this.triggerEl?.focus();
  }

  private bindTrigger(el: HTMLElement | null): void {
    if (this.triggerEl === el) return;
    if (this.triggerEl) {
      this.triggerEl.removeEventListener("pointerenter", this.onTriggerPointerEnter);
      this.triggerEl.removeEventListener("pointerleave", this.onTriggerPointerLeave);
      this.triggerEl.removeEventListener("focusin", this.onTriggerFocusIn);
    }
    this.triggerEl = el;
    if (!el) return;
    el.addEventListener("pointerenter", this.onTriggerPointerEnter);
    el.addEventListener("pointerleave", this.onTriggerPointerLeave);
    el.addEventListener("focusin", this.onTriggerFocusIn);
  }

  private bindTriggerFromSlot = (): void => {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const el = slot?.assignedElements({ flatten: true })[0];
    this.bindTrigger(el instanceof HTMLElement ? el : null);
  };

  private onTriggerPointerEnter = (): void => {
    this.scheduleOpen();
  };

  private onTriggerPointerLeave = (event: PointerEvent): void => {
    if (this.owns(event.relatedTarget)) return;
    this.scheduleClose();
  };

  private onTriggerFocusIn = (): void => {
    this.scheduleOpen();
  };

  private onPanelPointerEnter = (): void => {
    this.clearCloseTimer();
  };

  private onPanelPointerLeave = (): void => {
    this.scheduleClose();
  };

  private onPanelFocusIn = (): void => {
    this.clearCloseTimer();
  };

  private onHostFocusOut = (event: FocusEvent): void => {
    if (this.owns(event.relatedTarget)) return;
    this.scheduleClose();
  };

  private owns(node: EventTarget | null): boolean {
    if (!(node instanceof Node)) return false;
    if (this.contains(node)) return true;
    const panel = this.panelEl;
    return Boolean(panel && (panel === node || panel.contains(node)));
  }

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    this.closeAndRestore();
  };

  private reposition = (): void => {
    if (!this.open) return;
    const panel = this.panelEl;
    if (panel && this.triggerEl) {
      positionFloating(panel, this.triggerEl, this.placement as Placement, 8);
    }
  };

  private syncOpen(): void {
    const panel = this.panelEl;
    if (!panel) return;
    if (this.open) {
      showPopover(panel);
      this.reposition();
      if (!this.documentBound && typeof document !== "undefined") {
        document.addEventListener("keydown", this.onDocumentKeydown);
        window.addEventListener("resize", this.reposition);
        document.addEventListener("scroll", this.reposition, true);
        this.documentBound = true;
      }
    } else {
      hidePopover(panel);
      this.unbindDocument();
    }
  }

  private unbindDocument(): void {
    if (!this.documentBound) return;
    document.removeEventListener("keydown", this.onDocumentKeydown);
    window.removeEventListener("resize", this.reposition);
    document.removeEventListener("scroll", this.reposition, true);
    this.documentBound = false;
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("disabled") && this.disabled) {
      this.clearOpenTimer();
      this.clearCloseTimer();
      this.setOpen(false);
    }

    if (changed.has("open") && this.open && this.disabled) {
      this.setOpen(false);
      return;
    }

    if (changed.has("open")) {
      if (!this.open) {
        this.clearOpenTimer();
        this.clearCloseTimer();
      }
      this.syncOpen();
    }

    if (this.open && (changed.has("placement") || changed.has("delay"))) this.reposition();
  }

  protected override firstUpdated(): void {
    queueMicrotask(this.bindTriggerFromSlot);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("focusout", this.onHostFocusOut);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("focusout", this.onHostFocusOut);
    this.clearOpenTimer();
    this.clearCloseTimer();
    this.unbindDocument();
    this.bindTrigger(null);
  }

  override render() {
    return html`
      <div
        class="trigger"
        part="trigger"
        data-has-trigger=${String(this.hasTrigger)}
        data-has-content=${String(this.hasContent)}
      >
        <slot name="trigger" @slotchange=${this.bindTriggerFromSlot}></slot>
      </div>
      <div
        class="panel"
        part="panel"
        popover="manual"
        role=${this.label ? "dialog" : "group"}
        aria-label=${this.label || nothing}
        data-has-content=${String(this.hasContent)}
        @pointerenter=${this.onPanelPointerEnter}
        @pointerleave=${this.onPanelPointerLeave}
        @focusin=${this.onPanelFocusIn}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-hover-card", AngaHoverCard);
