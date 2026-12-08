import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { scrollAreaManifest } from "./manifest.ts";

/**
 * A natively scrolling region.
 *
 * The scrollbar is styled, never simulated: wheel, touch, scroll keys and
 * scrollbar dragging stay the platform's. The viewport is a labelled region and
 * receives the tab index, so a keyboard user can scroll it directly.
 */
export class AngaScrollArea extends AngaElement {
  static override manifest = scrollAreaManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    orientation: { type: String, reflect: true },
    scrollbar: { type: String, reflect: true },
    label: { type: String },
    tabindex: { type: Number },
  };

  declare orientation: "vertical" | "horizontal" | "both";
  declare scrollbar: "auto" | "always" | "hidden";
  declare label: string;
  declare tabindex: number;

  private hasContent = false;

  constructor() {
    super();
    this.orientation = "vertical";
    this.scrollbar = "auto";
    this.label = "";
    this.tabindex = 0;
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
        position: relative;
        inline-size: 100%;
        block-size: 100%;
        min-inline-size: 0;
        min-block-size: 0;
      }

      .viewport {
        inline-size: 100%;
        block-size: 100%;
        min-inline-size: 0;
        min-block-size: 0;
        overscroll-behavior: contain;
        scrollbar-color: var(--anga-scrollbar-thumb, oklch(0.829 0.025 265.6))
          var(--anga-scrollbar-track, transparent);
        scrollbar-width: thin;
      }

      .viewport-vertical {
        overflow-x: hidden;
        overflow-y: auto;
      }

      .viewport-horizontal {
        overflow-x: auto;
        overflow-y: hidden;
      }

      .viewport-both {
        overflow: auto;
      }

      .viewport:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .viewport::-webkit-scrollbar {
        inline-size: var(--anga-scrollbar-size, 0.5rem);
        block-size: var(--anga-scrollbar-size, 0.5rem);
      }

      .viewport::-webkit-scrollbar-thumb {
        background: var(--anga-scrollbar-thumb, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-scrollbar-radius, 0);
      }

      .viewport::-webkit-scrollbar-track {
        background: var(--anga-scrollbar-track, transparent);
      }

      .scrollbar-always {
        scrollbar-gutter: stable;
      }

      .scrollbar-hidden {
        scrollbar-width: none;
      }

      .scrollbar-hidden::-webkit-scrollbar {
        display: none;
      }
    `,
  ];

  /** Focus the inner scroll region, where the keyboard scrolls it. */
  override focus(options?: FocusOptions): void {
    const viewport = this.viewport;
    if (viewport) viewport.focus(options);
    else super.focus(options);
  }

  /** Scroll the viewport to its start. */
  scrollToStart(): void {
    const viewport = this.viewport;
    if (!viewport) return;
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
  }

  /** Scroll the viewport to its end on the active axis. */
  scrollToEnd(): void {
    const viewport = this.viewport;
    if (!viewport) return;
    if (this.orientation === "horizontal") {
      viewport.scrollLeft = viewport.scrollWidth;
    } else if (this.orientation === "both") {
      viewport.scrollLeft = viewport.scrollWidth;
      viewport.scrollTop = viewport.scrollHeight;
    } else {
      viewport.scrollTop = viewport.scrollHeight;
    }
  }

  /** Scroll the viewport by a relative amount on the active axis. */
  override scrollBy(options?: ScrollToOptions): void;
  override scrollBy(x: number, y: number): void;
  override scrollBy(delta: number): void;
  override scrollBy(deltaOrOptions: number | ScrollToOptions = 0, y?: number): void {
    const viewport = this.viewport;
    if (!viewport) return;

    if (typeof deltaOrOptions === "object") {
      viewport.scrollBy(deltaOrOptions);
      return;
    }

    if (typeof y === "number") {
      viewport.scrollBy(deltaOrOptions, y);
      return;
    }

    const delta = deltaOrOptions;
    if (!Number.isFinite(delta)) return;
    if (this.orientation === "horizontal") {
      viewport.scrollLeft += delta;
    } else if (this.orientation === "both") {
      viewport.scrollLeft += delta;
      viewport.scrollTop += delta;
    } else {
      viewport.scrollTop += delta;
    }
  }

  override willUpdate(): void {
    this.hasContent = slotHasContent(this);
  }

  override render() {
    return html`
      <div part="root" class="root">
        <div
          part="viewport"
          class="viewport viewport-${this.orientation} scrollbar-${this.scrollbar}"
          data-empty=${this.hasContent ? nothing : "true"}
          role="region"
          aria-label=${this.label || nothing}
          tabindex=${this.tabindex}
        >
          <slot @slotchange=${this.onSlotChange}></slot>
        </div>
      </div>
    `;
  }

  private get viewport(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".viewport") ?? null;
  }

  private onSlotChange = (): void => {
    this.requestUpdate();
  };
}

defineElement("anga-scroll-area", AngaScrollArea);
