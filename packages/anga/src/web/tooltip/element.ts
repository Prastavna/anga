import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { tooltipManifest } from "./manifest.ts";

/**
 * Tooltip wrapper.
 *
 * The slotted trigger keeps its own semantics; ANGA only adds
 * `aria-describedby` and shows a top-layer bubble on hover or focus. Hover has
 * a delay, focus does not, and Escape always dismisses without moving focus.
 */
export class AngaTooltip extends AngaElement {
  static override manifest = tooltipManifest;

  static override properties = {
    content: { type: String, reflect: true },
    placement: { type: String, reflect: true },
    delay: { type: Number },
    disabled: { type: Boolean, reflect: true },
    open: { type: Boolean, state: true },
  };

  declare content: string;
  declare placement: string;
  declare delay: number;
  declare disabled: boolean;
  declare open: boolean;

  private readonly bubbleId = nextId("anga-tooltip");
  private readonly descriptionId = nextId("anga-tooltip-description");
  private triggerEl: HTMLElement | null = null;
  private descriptionEl: HTMLElement | null = null;
  private timer: number | undefined;
  private previousDescribedBy = "";
  private pointerDown = false;

  constructor() {
    super();
    this.content = "";
    this.placement = "top";
    this.delay = 300;
    this.disabled = false;
    this.open = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      .bubble {
        max-inline-size: 16rem;
        margin: 0;
        padding: 0.3rem 0.5rem;
        background: var(--anga-color-tooltip-bg, var(--anga-color-fg, #101319));
        color: var(--anga-color-tooltip-fg, var(--anga-color-bg, #fff));
        border-radius: var(--anga-radius-sm, 0rem);
        box-shadow: var(--anga-shadow-popover, 0 8px 24px -8px oklch(0.251 0.05 265 / 0.3));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.4;
        pointer-events: none;
      }

      .bubble:not([open]):not(:popover-open) {
        display: none;
      }
    `,
  ];

  private get bubbleEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".bubble");
  }

  private ensureDescription(): HTMLElement {
    if (this.descriptionEl?.isConnected) return this.descriptionEl;
    const el = document.createElement("span");
    el.id = this.descriptionId;
    el.hidden = true;
    el.dataset.angaTooltipDescription = "";
    this.append(el);
    this.descriptionEl = el;
    return el;
  }

  private bindTrigger(el: HTMLElement | null): void {
    if (this.triggerEl === el) return;
    if (this.triggerEl) {
      this.triggerEl.removeEventListener("pointerenter", this.onPointerEnter);
      this.triggerEl.removeEventListener("pointerleave", this.onPointerLeave);
      this.triggerEl.removeEventListener("focus", this.onFocus);
      this.triggerEl.removeEventListener("blur", this.onBlur);
      this.triggerEl.removeEventListener("pointerdown", this.onPointerDown);
      this.triggerEl.removeEventListener("pointerup", this.onPointerUp);
      this.triggerEl.removeEventListener("pointercancel", this.onPointerUp);
      this.removeDescribedBy();
    }
    this.triggerEl = el;
    this.previousDescribedBy = "";
    if (!el) return;
    el.addEventListener("pointerenter", this.onPointerEnter);
    el.addEventListener("pointerleave", this.onPointerLeave);
    el.addEventListener("focus", this.onFocus);
    el.addEventListener("blur", this.onBlur);
    el.addEventListener("pointerdown", this.onPointerDown);
    el.addEventListener("pointerup", this.onPointerUp);
    el.addEventListener("pointercancel", this.onPointerUp);
    this.syncDescribedBy();
  }

  private bindTriggerFromSlot = (): void => {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>("slot");
    const el = slot
      ?.assignedElements({ flatten: true })
      .find(
        (node) =>
          !(node instanceof HTMLElement && node.hasAttribute("data-anga-tooltip-description")),
      );
    this.bindTrigger(el instanceof HTMLElement ? el : null);
  };

  private syncDescribedBy(): void {
    const trigger = this.triggerEl;
    if (!trigger) return;
    if (!this.content || this.disabled) {
      this.removeDescribedBy();
      return;
    }
    // The trigger is light DOM, so the description must live in the same tree.
    // An id inside the shadow root would be ignored by the accessibility tree.
    this.ensureDescription().textContent = this.content;
    if (!this.previousDescribedBy) {
      this.previousDescribedBy = trigger.getAttribute("aria-describedby") ?? "";
    }
    const ids = new Set(this.previousDescribedBy.split(/\s+/).filter(Boolean));
    ids.add(this.descriptionId);
    trigger.setAttribute("aria-describedby", [...ids].join(" "));
  }

  private removeDescribedBy(): void {
    const trigger = this.triggerEl;
    if (!trigger) return;
    if (this.previousDescribedBy) {
      trigger.setAttribute("aria-describedby", this.previousDescribedBy);
    } else {
      trigger.removeAttribute("aria-describedby");
    }
  }

  private show(): void {
    if (this.disabled || !this.content) return;
    if (typeof window !== "undefined") window.clearTimeout(this.timer);
    this.open = true;
  }

  private hide(): void {
    if (typeof window !== "undefined") window.clearTimeout(this.timer);
    this.open = false;
  }

  private onPointerEnter = (event: PointerEvent): void => {
    if (event.pointerType === "touch" || this.disabled || !this.content) return;
    this.clearTimer();
    if (this.delay <= 0) {
      this.show();
      return;
    }
    if (typeof window !== "undefined") {
      this.timer = window.setTimeout(() => this.show(), this.delay);
    }
  };

  private onPointerLeave = (): void => {
    this.hide();
  };

  private onFocus = (): void => {
    // A click focuses the trigger after pointerdown. Do not turn that into a
    // tooltip: APG tooltips are for hover and keyboard focus, not activation.
    if (this.pointerDown) {
      this.pointerDown = false;
      return;
    }
    this.show();
  };

  private onBlur = (): void => {
    this.hide();
  };

  private onPointerDown = (): void => {
    this.pointerDown = true;
    this.hide();
  };

  private onPointerUp = (): void => {
    this.pointerDown = false;
  };

  private clearTimer(): void {
    if (typeof window !== "undefined") window.clearTimeout(this.timer);
  }

  private reposition = (): void => {
    const bubble = this.bubbleEl;
    if (!bubble || !this.triggerEl) return;
    positionFloating(bubble, this.triggerEl, this.placement as Placement, 8);
  };

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("content")) {
      if (!this.content) this.hide();
      this.syncDescribedBy();
      if (this.open) this.reposition();
    }
    if (changed.has("disabled")) {
      if (this.disabled) this.hide();
      this.syncDescribedBy();
    }

    if (changed.has("open")) {
      const bubble = this.bubbleEl;
      if (bubble) {
        if (this.open) {
          showPopover(bubble);
          this.reposition();
          if (typeof document !== "undefined") {
            document.addEventListener("keydown", this.onDocumentKeydown, true);
            window.addEventListener("resize", this.reposition);
            document.addEventListener("scroll", this.reposition, true);
          }
        } else {
          hidePopover(bubble);
          if (typeof document !== "undefined") {
            document.removeEventListener("keydown", this.onDocumentKeydown, true);
            window.removeEventListener("resize", this.reposition);
            document.removeEventListener("scroll", this.reposition, true);
          }
        }
      }
    }
  }

  protected override firstUpdated(): void {
    queueMicrotask(this.bindTriggerFromSlot);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydown);
    if (typeof document !== "undefined") {
      document.removeEventListener("keydown", this.onDocumentKeydown, true);
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
    }
    this.clearTimer();
    this.bindTrigger(null);
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open) return;
    event.stopPropagation();
    this.hide();
  };

  /** Escape must dismiss a hover-triggered tooltip even when focus is elsewhere. */
  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.open) this.hide();
  };

  override render() {
    return html`
      <slot @slotchange=${this.bindTriggerFromSlot}></slot>
      <div class="bubble" part="bubble" id=${this.bubbleId} popover="manual" role="tooltip">
        ${this.content}
      </div>
    `;
  }
}

defineElement("anga-tooltip", AngaTooltip);
