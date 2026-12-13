import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { carouselManifest } from "./manifest.ts";

/**
 * A scroll-snap carousel.
 *
 * Slides stay in the light DOM so they keep their own markup, focus and
 * semantics. The element only adds the region, the controls, the live status
 * and the per-slide group labels. Native scrolling does the movement.
 */
export class AngaCarousel extends AngaElement {
  static override manifest = carouselManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    index: { type: Number },
    orientation: { type: String, reflect: true },
    loop: { type: Boolean, reflect: true },
    slidesPerView: { type: Number, attribute: "slides-per-view" },
    label: { type: String },
  };

  declare index: number;
  declare orientation: "horizontal" | "vertical";
  declare loop: boolean;
  declare slidesPerView: number;
  declare label: string;

  private hasSlides = false;
  private hasPreviousSlot = false;
  private hasNextSlot = false;

  private lastScrolledIndex = -1;
  private lastCount = -1;
  private lastOrientation: string | null = null;
  private readonly handledKeys = new WeakSet<Event>();
  private observer: MutationObserver | null = null;

  constructor() {
    super();
    this.index = 0;
    this.orientation = "horizontal";
    this.loop = false;
    this.slidesPerView = 1;
    this.label = "Carousel";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
      }

      .root {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
        outline: none;
      }

      .root:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .viewport {
        min-inline-size: 0;
        min-block-size: 0;
        overscroll-behavior: contain;
        scrollbar-width: thin;
      }

      .root-horizontal .viewport {
        overflow-x: auto;
        overflow-y: hidden;
        scroll-snap-type: x mandatory;
      }

      .root-vertical .viewport {
        overflow-x: hidden;
        overflow-y: auto;
        scroll-snap-type: y mandatory;
      }

      .track {
        display: flex;
        gap: var(--anga-carousel-gap, 0);
        min-inline-size: 0;
        min-block-size: 0;
      }

      .root-horizontal .track {
        flex-direction: row;
      }

      .root-vertical .track {
        flex-direction: column;
      }

      .track > slot {
        display: contents;
      }

      .track > slot::slotted(*) {
        flex: 0 0 calc(100% / var(--carousel-per-view, 1));
        min-inline-size: 0;
        min-block-size: 0;
        scroll-snap-align: start;
      }

      .controls {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      .nav {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-carousel-control-size, 2rem);
        block-size: var(--anga-carousel-control-size, 2rem);
        padding: 0;
        border: var(--anga-border-width, 1px) solid var(--anga-color-border, currentColor);
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-carousel-control-bg, var(--anga-color-bg, Canvas));
        color: var(--anga-carousel-control-fg, var(--anga-color-fg, CanvasText));
        font: inherit;
        line-height: 1;
        cursor: pointer;
      }

      .nav[hidden] {
        display: none;
      }

      .nav:disabled {
        opacity: 0.45;
        cursor: default;
      }

      .nav:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .status {
        margin: 0;
        margin-inline-start: auto;
        color: var(--anga-carousel-status-color, var(--anga-color-fg-muted, currentColor));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKeydown);
    if (typeof MutationObserver !== "undefined") {
      this.observer = new MutationObserver(() => this.requestUpdate());
      this.observer.observe(this, { childList: true });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydown);
    this.observer?.disconnect();
    this.observer = null;
  }

  override willUpdate(): void {
    this.hasSlides = slotHasContent(this);
    this.hasPreviousSlot = slotHasContent(this, "previous");
    this.hasNextSlot = slotHasContent(this, "next");

    const count = this.slides.length;
    const next = this.clampIndex(this.index, count);
    if (next !== this.index) this.index = next;
  }

  override updated(): void {
    const slides = this.slides;
    this.decorateSlides(slides);

    const count = slides.length;
    const active = this.clampIndex(this.index, count);
    if (
      active !== this.lastScrolledIndex ||
      count !== this.lastCount ||
      this.orientation !== this.lastOrientation
    ) {
      this.lastScrolledIndex = active;
      this.lastCount = count;
      this.lastOrientation = this.orientation;

      const slide = slides[active];
      if (slide && typeof slide.scrollIntoView === "function") {
        slide.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  }

  override render() {
    const count = this.slides.length;
    const active = this.clampIndex(this.index, count);
    const perView = Math.max(
      1,
      Math.floor(Number.isFinite(this.slidesPerView) ? this.slidesPerView : 1),
    );

    return html`
      <div
        part="root"
        class="root root-${this.orientation}"
        role="region"
        aria-roledescription="carousel"
        aria-label=${this.label || message("carousel")}
        tabindex="0"
        data-empty=${this.hasSlides ? nothing : "true"}
        style=${`--carousel-per-view:${perView}`}
        @keydown=${this.onKeydown}
      >
        <div part="viewport" class="viewport">
          <div part="track" class="track">
            <slot @slotchange=${this.onSlotChange}></slot>
          </div>
        </div>
        <div class="controls">
          <button
            part="previous"
            class="nav"
            type="button"
            ?hidden=${this.hasPreviousSlot}
            ?disabled=${this.previousDisabled(count, active)}
            aria-label=${message("previousSlide")}
            @click=${this.onPrevious}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <slot name="previous" @slotchange=${this.onSlotChange}></slot>
          <p part="status" class="status" role="status" aria-live="polite" aria-atomic="true">
            ${this.statusText(count, active)}
          </p>
          <button
            part="next"
            class="nav"
            type="button"
            ?hidden=${this.hasNextSlot}
            ?disabled=${this.nextDisabled(count, active)}
            aria-label=${message("nextSlide")}
            @click=${this.onNext}
          >
            <span aria-hidden="true">›</span>
          </button>
          <slot name="next" @slotchange=${this.onSlotChange}></slot>
        </div>
      </div>
    `;
  }

  /** Focus the carousel region so its arrow keys work. */
  override focus(options?: FocusOptions): void {
    const root = this.renderRoot?.querySelector<HTMLElement>(".root");
    if (root) root.focus(options);
    else super.focus(options);
  }

  private get slides(): HTMLElement[] {
    if (!this.children) return [];
    return Array.from(this.children).filter(
      (element) => (element.getAttribute("slot") ?? "") === "",
    ) as HTMLElement[];
  }

  private clampIndex(value: number, count: number): number {
    if (count <= 0) return 0;
    const numeric = Number.isFinite(value) ? Math.trunc(value) : 0;
    return Math.min(Math.max(numeric, 0), count - 1);
  }

  private statusText(count: number, active: number): string {
    if (count === 0) return "";
    return `Slide ${active + 1} of ${count}`;
  }

  private previousDisabled(count: number, active: number): boolean {
    if (count === 0) return true;
    return this.loop ? false : active <= 0;
  }

  private nextDisabled(count: number, active: number): boolean {
    if (count === 0) return true;
    return this.loop ? false : active >= count - 1;
  }

  private decorateSlides(slides: HTMLElement[]): void {
    const count = slides.length;
    slides.forEach((slide, index) => {
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "slide");
      if (!slide.hasAttribute("aria-label")) {
        slide.setAttribute("aria-label", `${index + 1} of ${count}`);
      }
    });
  }

  private step(direction: 1 | -1): void {
    const count = this.slides.length;
    if (count === 0) return;

    const current = this.clampIndex(this.index, count);
    let next = current + direction;
    if (next < 0) next = this.loop ? count - 1 : 0;
    else if (next > count - 1) next = this.loop ? 0 : count - 1;
    this.select(next);
  }

  private select(next: number): void {
    const count = this.slides.length;
    if (count === 0) return;

    const target = this.clampIndex(next, count);
    if (target === this.index) return;
    this.index = target;
    this.emit("change", { index: target });
  }

  private onPrevious = (): void => {
    this.step(-1);
  };

  private onNext = (): void => {
    this.step(1);
  };

  private onSlotChange = (): void => {
    this.requestUpdate();
  };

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

    if (this.orientation === "vertical") {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        this.step(1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        this.step(-1);
      }
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      this.step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.step(-1);
    }
  };
}

defineElement("anga-carousel", AngaCarousel);
