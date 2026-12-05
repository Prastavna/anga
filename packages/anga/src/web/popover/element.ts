import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { popoverManifest } from "./manifest.ts";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A non-modal anchored surface.
 *
 * The panel is a manual top-layer popover, positioned against the slotted
 * trigger. The element owns open/close, light dismiss, Escape and optional
 * initial focus; the app owns the content and any modal behaviour.
 */
export class AngaPopover extends AngaElement {
  static override manifest = popoverManifest;

  static override properties = {
    open: { type: Boolean, attribute: false },
    placement: { type: String, reflect: true },
    offset: { type: Number },
    label: { type: String },
    panelRole: { type: String, attribute: "panel-role", reflect: true },
    focusOnOpen: { type: Boolean, attribute: "focus-on-open", reflect: true },
    dismissible: { type: Boolean, reflect: true },
  };

  declare open: boolean;
  declare placement: string;
  declare offset: number;
  declare label: string;
  declare panelRole: "dialog" | "region" | "none";
  declare focusOnOpen: boolean;
  declare dismissible: boolean;

  private triggerEl: HTMLElement | null = null;
  private focusRequested = false;

  constructor() {
    super();
    this.open = false;
    this.placement = "bottom-start";
    this.offset = 6;
    this.label = "Popover";
    this.panelRole = "dialog";
    this.focusOnOpen = false;
    this.dismissible = true;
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
        max-inline-size: min(var(--anga-popover-max-width, 24rem), calc(100vw - 1rem));
        max-block-size: var(--anga-popover-max-height, 20rem);
        margin: 0;
        padding: var(--anga-space-3, 0.75rem);
        overflow: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px oklch(0.251 0.05 265 / 0.24));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .panel:not([open]):not(:popover-open) {
        display: none;
      }

      .panel:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: 2px;
      }
    `,
  ];

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  private get resolvedLabel(): string {
    return this.label || "Popover";
  }

  private bindTrigger(el: HTMLElement | null): void {
    if (this.triggerEl === el) {
      this.syncTrigger();
      return;
    }
    if (this.triggerEl) {
      this.triggerEl.removeEventListener("click", this.onTriggerClick);
      this.triggerEl.removeEventListener("keydown", this.onTriggerKeydown);
      this.triggerEl.removeAttribute("aria-haspopup");
      this.triggerEl.removeAttribute("aria-expanded");
    }
    this.triggerEl = el;
    if (!el) {
      if (this.open) this.setOpen(false, false, false);
      return;
    }
    el.addEventListener("click", this.onTriggerClick);
    el.addEventListener("keydown", this.onTriggerKeydown);
    this.syncTrigger();
  }

  private bindTriggerFromSlot = (): void => {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const el = slot?.assignedElements({ flatten: true })[0];
    this.bindTrigger(el instanceof HTMLElement ? el : null);
  };

  private syncTrigger(): void {
    const trigger = this.triggerEl;
    if (!trigger) return;
    trigger.setAttribute("aria-expanded", String(this.open));
    if (this.panelRole === "none") trigger.removeAttribute("aria-haspopup");
    else trigger.setAttribute("aria-haspopup", this.panelRole === "dialog" ? "dialog" : "true");
  }

  private setOpen(open: boolean, restoreFocus: boolean, notify = true): void {
    if (this.open === open) {
      if (!open && restoreFocus) this.triggerEl?.focus();
      return;
    }
    this.focusRequested = false;
    this.open = open;
    if (notify) this.emit("change", { open });
    if (!open && restoreFocus) this.triggerEl?.focus();
  }

  private onTriggerClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.open) this.setOpen(false, false);
    else this.setOpen(true, false);
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowDown" || this.open) return;
    event.preventDefault();
    this.setOpen(true, false);
    // setOpen resets the request; set it after opening so the next update
    // moves focus into the panel.
    this.focusRequested = true;
  };

  private onDocumentPointerDown = (event: MouseEvent): void => {
    if (!this.dismissible) return;
    if (event.composedPath().includes(this)) return;
    this.setOpen(false, false);
  };

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open || !this.dismissible) return;
    event.preventDefault();
    event.stopPropagation();
    this.setOpen(false, true);
  };

  private reposition = (): void => {
    if (!this.open) return;
    const panel = this.panelEl;
    if (panel && this.triggerEl) {
      positionFloating(panel, this.triggerEl, this.placement as Placement, this.offset);
    }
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

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open")) {
      const panel = this.panelEl;
      if (panel) {
        if (this.open) {
          showPopover(panel);
          this.reposition();
          if (typeof document !== "undefined") {
            document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
            document.addEventListener("keydown", this.onDocumentKeydown, true);
            window.addEventListener("resize", this.reposition);
            document.addEventListener("scroll", this.reposition, true);
          }
          if (this.focusOnOpen || this.focusRequested) this.focusFirst();
          this.focusRequested = false;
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
      this.syncTrigger();
    }

    if (this.open && (changed.has("placement") || changed.has("offset"))) this.reposition();
    if (changed.has("panelRole")) this.syncTrigger();
  }

  protected override firstUpdated(): void {
    queueMicrotask(this.bindTriggerFromSlot);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.bindTrigger(null);
    if (typeof document !== "undefined") {
      document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
      document.removeEventListener("keydown", this.onDocumentKeydown, true);
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
    }
  }

  override render() {
    const labelled = this.panelRole !== "none";

    return html`
      <div class="trigger" part="trigger">
        <slot name="trigger" @slotchange=${this.bindTriggerFromSlot}></slot>
      </div>
      <div
        class="panel"
        part="panel"
        popover="manual"
        role=${labelled ? this.panelRole : nothing}
        aria-label=${labelled ? this.resolvedLabel : nothing}
        tabindex="-1"
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-popover", AngaPopover);
