import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating, type Placement } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { tourManifest } from "./manifest.ts";

/** One stop in the tour. */
export interface TourStep {
  /** CSS selector for the element to anchor to. */
  target: string;
  title: string;
  description?: string;
  /** Preferred placement; flips when it would overflow. */
  placement?: string;
}

const PLACEMENTS = new Set([
  "top",
  "top-start",
  "top-center",
  "top-end",
  "bottom",
  "bottom-start",
  "bottom-center",
  "bottom-end",
  "left",
  "left-start",
  "left-center",
  "left-end",
  "right",
  "right-start",
  "right-center",
  "right-end",
]);

function placementOf(value: string | undefined): Placement {
  return value && PLACEMENTS.has(value) ? (value as Placement) : "bottom-start";
}

function isStep(value: unknown): value is TourStep {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as TourStep).target === "string" &&
    typeof (value as TourStep).title === "string"
  );
}

/**
 * A non-modal guided tour.
 *
 * The panel is a manual popover anchored to the current step target with the
 * shared positioning helper. When the target is missing it centres instead.
 * Focus moves into the panel on open and returns to the trigger on close.
 */
export class AngaTour extends AngaElement {
  static override manifest = tourManifest;

  static override properties = {
    steps: { type: Array, attribute: false },
    open: { type: Boolean, reflect: true },
    index: { type: Number },
    nextLabel: { type: String, attribute: "next-label" },
    previousLabel: { type: String, attribute: "previous-label" },
    doneLabel: { type: String, attribute: "done-label" },
    closeLabel: { type: String, attribute: "close-label" },
    label: { type: String },
  };

  declare steps: TourStep[];
  declare open: boolean;
  declare index: number;
  declare nextLabel: string;
  declare previousLabel: string;
  declare doneLabel: string;
  declare closeLabel: string;
  declare label: string;

  private readonly titleId: string;
  private previousFocus: HTMLElement | null = null;
  private listening = false;

  constructor() {
    super();
    this.titleId = `${nextId("anga-tour")}-title`;
    this.steps = [];
    this.open = false;
    this.index = 0;
    this.nextLabel = "Next";
    this.previousLabel = "Previous";
    this.doneLabel = "Done";
    this.closeLabel = "Close tour";
    this.label = "Tour";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: contents;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: contents;
      }

      .panel {
        position: fixed;
        inline-size: min(var(--anga-tour-width, 20rem), calc(100vw - 2rem));
        max-block-size: calc(100dvh - 2rem);
        margin: 0;
        padding: var(--anga-space-4, 1rem);
        overflow: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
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
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .header {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-2, 0.5rem);
      }

      .title {
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-family: var(--anga-font-heading, inherit);
        font-size: var(--anga-font-size-lg, 1.125rem);
        font-weight: 700;
        line-height: 1.25;
      }

      .close {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1.5rem;
        block-size: 1.5rem;
        margin: -0.125rem -0.25rem 0 0;
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: pointer;
      }

      .close:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, inherit);
      }

      .description {
        margin: var(--anga-space-2, 0.5rem) 0 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .progress {
        margin-block-start: var(--anga-space-3, 0.75rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
      }

      .actions {
        display: flex;
        justify-content: flex-end;
        gap: var(--anga-space-2, 0.5rem);
        margin-block-start: var(--anga-space-3, 0.75rem);
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-block-size: var(--anga-control-height-sm, 2rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
      }

      .button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      .primary {
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, #fff);
      }

      .primary:hover:not(:disabled) {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .arrow {
        position: absolute;
        inline-size: 0.5rem;
        block-size: 0.5rem;
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        transform: rotate(45deg);
        pointer-events: none;
      }

      @media (forced-colors: active) {
        .panel,
        .button {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  private get items(): TourStep[] {
    return Array.isArray(this.steps) ? this.steps.filter(isStep) : [];
  }

  private get currentIndex(): number {
    const total = this.items.length;
    if (total === 0) return 0;
    const index = Number.isFinite(this.index) ? Math.floor(this.index) : 0;
    return Math.min(Math.max(index, 0), total - 1);
  }

  private get currentStep(): TourStep | undefined {
    return this.items[this.currentIndex];
  }

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".panel");
  }

  private resolveTarget(): Element | null {
    if (typeof document === "undefined") return null;
    const selector = this.currentStep?.target;
    if (!selector) return null;
    try {
      return document.querySelector(selector);
    } catch {
      return null;
    }
  }

  private center(panel: HTMLElement): void {
    Object.assign(panel.style, {
      position: "fixed",
      inset: "auto",
      margin: "0",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    });
    panel.dataset.placement = "center";
  }

  private reposition = (): void => {
    if (!this.open) return;
    const panel = this.panelEl;
    if (!panel) return;
    const target = this.resolveTarget();
    if (!target) {
      this.center(panel);
      return;
    }
    panel.style.transform = "";
    positionFloating(panel, target, placementOf(this.currentStep?.placement), 10);
  };

  private startListening(): void {
    if (this.listening || typeof document === "undefined") return;
    this.listening = true;
    document.addEventListener("keydown", this.onDocumentKeydown, true);
    window.addEventListener("resize", this.reposition);
    document.addEventListener("scroll", this.reposition, true);
  }

  private stopListening(): void {
    if (!this.listening || typeof document === "undefined") return;
    this.listening = false;
    document.removeEventListener("keydown", this.onDocumentKeydown, true);
    window.removeEventListener("resize", this.reposition);
    document.removeEventListener("scroll", this.reposition, true);
  }

  private openTour(): void {
    const panel = this.panelEl;
    if (!panel) return;
    const active = typeof document === "undefined" ? null : document.activeElement;
    this.previousFocus = active instanceof HTMLElement ? active : null;
    showPopover(panel);
    this.reposition();
    panel.focus();
    this.startListening();
  }

  private closeTour(): void {
    const panel = this.panelEl;
    if (panel) hidePopover(panel);
    this.stopListening();
    const focus = this.previousFocus;
    this.previousFocus = null;
    if (focus && focus.isConnected) focus.focus();
  }

  private goTo(target: number): void {
    const total = this.items.length;
    if (total === 0) return;
    const next = Math.min(Math.max(target, 0), total - 1);
    if (next === this.currentIndex && next === this.index) return;
    this.index = next;
    this.emit("change", { index: next });
  }

  private goNext = (): void => {
    const total = this.items.length;
    if (total === 0) return;
    if (this.currentIndex >= total - 1) {
      this.complete();
      return;
    }
    this.goTo(this.currentIndex + 1);
  };

  private goPrevious = (): void => {
    if (this.currentIndex <= 0) return;
    this.goTo(this.currentIndex - 1);
  };

  private complete(): void {
    if (!this.open) return;
    this.open = false;
    this.emit("close", { reason: "done" });
    this.emit("complete");
  }

  private requestClose(reason: "escape" | "close"): void {
    if (!this.open) return;
    this.open = false;
    this.emit("close", { reason });
  }

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (!this.open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.requestClose("escape");
      return;
    }
    const panel = this.panelEl;
    if (!panel || !event.composedPath().includes(panel)) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      this.goNext();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.goPrevious();
    }
  };

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open")) {
      if (this.open) this.openTour();
      else this.closeTour();
    }
    if (this.open && (changed.has("index") || changed.has("steps"))) this.reposition();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    const panel = this.panelEl;
    if (panel) hidePopover(panel);
    this.stopListening();
    this.previousFocus = null;
  }

  override render() {
    const items = this.items;
    const total = items.length;
    const index = this.currentIndex;
    const step = this.currentStep;
    const title = step?.title ?? "";
    const description = step?.description ?? "";
    const hasTarget = Boolean(this.resolveTarget());
    const progress = total > 0 ? `Step ${index + 1} of ${total}` : "No steps";

    return html`
      <div class="root" part="root">
        <div
          class="panel"
          part="panel"
          popover="manual"
          role="dialog"
          aria-modal="false"
          aria-labelledby=${this.titleId}
          aria-label=${this.label || nothing}
          tabindex="-1"
        >
          <header class="header" part="header">
            <h2 class="title" part="title" id=${this.titleId}>${title}</h2>
            <button
              class="close"
              part="close"
              type="button"
              aria-label=${this.closeLabel}
              @click=${() => this.requestClose("close")}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M4 4l8 8M12 4l-8 8"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </header>
          <p class="description" part="description" ?hidden=${!description}>${description}</p>
          <div class="progress" part="progress">${progress}</div>
          <div class="actions" part="actions">
            <button
              class="button"
              part="previous"
              type="button"
              ?disabled=${index <= 0 || total === 0}
              @click=${this.goPrevious}
            >
              ${this.previousLabel}
            </button>
            <button
              class="button primary"
              part="next"
              type="button"
              ?disabled=${total === 0}
              @click=${this.goNext}
            >
              ${index >= total - 1 ? this.doneLabel : this.nextLabel}
            </button>
          </div>
          <span class="arrow" part="arrow" ?hidden=${!hasTarget} aria-hidden="true"></span>
        </div>
      </div>
    `;
  }
}

defineElement("anga-tour", AngaTour);
