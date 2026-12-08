import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { resizableManifest } from "./manifest.ts";

/**
 * A two-pane split.
 *
 * The divider is a real `role="separator"` with a value, so screen readers can
 * announce and adjust the split. Pointer and keyboard input share one clamped
 * percentage, and both panes can shrink to zero.
 */
export class AngaResizable extends AngaElement {
  static override manifest = resizableManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    orientation: { type: String, reflect: true },
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
  };

  declare orientation: "horizontal" | "vertical";
  declare value: number;
  declare min: number;
  declare max: number;
  declare step: number;

  private hasStart = false;
  private hasEnd = false;

  private dragging = false;
  private startPointerX = 0;
  private startPointerY = 0;
  private startValue = 0;
  private dragTargets: EventTarget[] = [];
  private readonly handledKeys = new WeakSet<Event>();

  private readonly startId: string;

  constructor() {
    super();
    this.orientation = "horizontal";
    this.value = 50;
    this.min = 10;
    this.max = 90;
    this.step = 1;
    this.startId = nextId("anga-resizable-start");
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
        min-block-size: 0;
      }

      .root {
        display: flex;
        inline-size: 100%;
        block-size: 100%;
        min-inline-size: 0;
        min-block-size: 0;
      }

      .root-horizontal {
        flex-direction: row;
      }

      .root-vertical {
        flex-direction: column;
      }

      .pane {
        min-inline-size: 0;
        min-block-size: 0;
        overflow: auto;
        background: var(--anga-color-bg, transparent);
      }

      .start {
        flex: 0 0 auto;
      }

      .end {
        flex: 1 1 0;
      }

      .handle {
        position: relative;
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: 0;
        background: var(--anga-color-border, oklch(0.891 0.016 266.3));
        touch-action: none;
        user-select: none;
      }

      .root-horizontal > .handle {
        inline-size: var(--anga-resizable-handle-size, 0.5rem);
        block-size: auto;
        cursor: col-resize;
      }

      .root-vertical > .handle {
        block-size: var(--anga-resizable-handle-size, 0.5rem);
        inline-size: auto;
        cursor: row-resize;
      }

      .handle::before {
        content: "";
        display: block;
        inline-size: 2px;
        block-size: 1.5rem;
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-color-border-strong, currentColor);
      }

      .root-vertical > .handle::before {
        inline-size: 1.5rem;
        block-size: 2px;
      }

      .handle:hover,
      .handle:focus-visible {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .handle:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }
    `,
  ];

  /** The start percentage, clamped to the current bounds. */
  private get clampedValue(): number {
    return this.clamp(this.value);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydown);
    this.stopDragging();
  }

  override willUpdate(): void {
    this.hasStart = slotHasContent(this, "start");
    this.hasEnd = slotHasContent(this, "end");

    const next = this.clamp(this.value);
    if (next !== this.value) this.value = next;
  }

  override render() {
    const next = this.clamp(this.value);

    return html`
      <div part="root" class="root root-${this.orientation}">
        <div
          part="start"
          class="pane start"
          id=${this.startId}
          data-empty=${this.hasStart ? nothing : "true"}
          style=${`flex-basis:${next}%`}
        >
          <slot name="start"></slot>
        </div>
        <div
          part="handle"
          class="handle"
          role="separator"
          aria-orientation=${this.orientation === "horizontal" ? "vertical" : "horizontal"}
          aria-valuenow=${String(this.round(next))}
          aria-valuemin=${String(this.lowerBound)}
          aria-valuemax=${String(this.upperBound)}
          aria-controls=${this.startId}
          tabindex="0"
          @pointerdown=${this.onPointerDown}
          @keydown=${this.onKeydown}
        ></div>
        <div part="end" class="pane end" data-empty=${this.hasEnd ? nothing : "true"}>
          <slot name="end"></slot>
        </div>
      </div>
    `;
  }

  /** Focus the separator handle. */
  override focus(options?: FocusOptions): void {
    const handle = this.handleEl;
    if (handle) handle.focus(options);
    else super.focus(options);
  }

  private get handleEl(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".handle") ?? null;
  }

  private get minBound(): number {
    return Number.isFinite(this.min) ? this.min : 10;
  }

  private get maxBound(): number {
    return Number.isFinite(this.max) ? this.max : 90;
  }

  private get lowerBound(): number {
    return Math.min(this.minBound, this.maxBound);
  }

  private get upperBound(): number {
    return Math.max(this.minBound, this.maxBound);
  }

  private get stepSize(): number {
    const step = Number.isFinite(this.step) ? Math.abs(this.step) : 1;
    return step || 1;
  }

  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private clamp(value: number): number {
    const fallback = this.lowerBound;
    const numeric = Number.isFinite(value) ? value : fallback;
    return Math.min(Math.max(numeric, this.lowerBound), this.upperBound);
  }

  private setValue(value: number, emitChange: boolean): void {
    const next = this.clamp(value);
    if (next === this.value) return;
    this.value = next;
    if (emitChange) this.emit("change", { value: next });
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.handledKeys.has(event)) return;
    this.handledKeys.add(event);
    if (event.defaultPrevented) return;

    const path = event.composedPath();
    const editing = path.some(
      (node) =>
        node instanceof HTMLElement &&
        (node.tagName === "INPUT" ||
          node.tagName === "TEXTAREA" ||
          node.tagName === "SELECT" ||
          node.isContentEditable),
    );
    if (editing) return;

    let next: number | null = null;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = this.clampedValue - this.stepSize;
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = this.clampedValue + this.stepSize;
        break;
      case "Home":
        next = this.lowerBound;
        break;
      case "End":
        next = this.upperBound;
        break;
      default:
        return;
    }

    event.preventDefault();
    this.setValue(next, true);
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button > 0) return;
    event.preventDefault();

    this.dragging = true;
    this.startPointerX = event.clientX;
    this.startPointerY = event.clientY;
    this.startValue = this.clampedValue;
    this.handleEl?.focus();

    try {
      this.handleEl?.setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture is a progressive enhancement.
    }

    this.addDragListeners();
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    const delta = this.pointerDelta(event);
    this.setValue(this.startValue + delta, true);
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.dragging) return;
    try {
      this.handleEl?.releasePointerCapture?.(event.pointerId);
    } catch {
      // The pointer may already be released.
    }
    this.stopDragging();
  };

  /**
   * Percentage moved since pointerdown. The split axis wins when it has a
   * measurable box; otherwise the other axis is used so a test or a layout
   * without measurements still moves the divider.
   */
  private pointerDelta(event: PointerEvent): number {
    const rect = this.containerRect();
    const dx = event.clientX - this.startPointerX;
    const dy = event.clientY - this.startPointerY;
    const xPercent = rect.width > 0 ? (dx / rect.width) * 100 : dx;
    const yPercent = rect.height > 0 ? (dy / rect.height) * 100 : dy;
    const horizontal = this.orientation === "horizontal";

    if (horizontal) {
      return Math.abs(xPercent) >= Math.abs(yPercent) ? xPercent : yPercent;
    }
    return Math.abs(yPercent) >= Math.abs(xPercent) ? yPercent : xPercent;
  }

  private containerRect(): DOMRect {
    const host = this.getBoundingClientRect();
    if (host.width > 0 || host.height > 0) return host;

    const root = this.renderRoot?.querySelector<HTMLElement>(".root");
    const rect = root?.getBoundingClientRect();
    if (rect && (rect.width > 0 || rect.height > 0)) return rect;

    return host;
  }

  private addDragListeners(): void {
    const targets: EventTarget[] = [this];
    if (typeof window !== "undefined") targets.push(window);
    if (typeof document !== "undefined") targets.push(document);
    const handle = this.handleEl;
    if (handle) targets.push(handle);

    this.dragTargets = targets;
    for (const target of targets) {
      target.addEventListener("pointermove", this.onPointerMove as unknown as EventListener);
      target.addEventListener("pointerup", this.onPointerUp as unknown as EventListener);
      target.addEventListener("pointercancel", this.onPointerUp as unknown as EventListener);
    }
  }

  private stopDragging(): void {
    this.dragging = false;
    for (const target of this.dragTargets) {
      target.removeEventListener("pointermove", this.onPointerMove as unknown as EventListener);
      target.removeEventListener("pointerup", this.onPointerUp as unknown as EventListener);
      target.removeEventListener("pointercancel", this.onPointerUp as unknown as EventListener);
    }
    this.dragTargets = [];
  }
}

defineElement("anga-resizable", AngaResizable);
