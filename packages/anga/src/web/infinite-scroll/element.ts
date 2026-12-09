import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { infiniteScrollManifest } from "./manifest.ts";

/**
 * Loads more content when a sentinel approaches the viewport.
 *
 * Observation is the only automatic trigger. The sentinel also holds a plain
 * button, so a reader without IntersectionObserver support, or with a screen
 * reader, can request the next page explicitly. The host never mutates
 * `loading`; the consumer owns that state and the guard resets when it goes
 * false.
 */
export class AngaInfiniteScroll extends AngaElement {
  static override manifest = infiniteScrollManifest;

  static override properties = {
    loading: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    threshold: { type: Number },
    root: { type: String },
    label: { type: String },
    loadingText: { type: String, attribute: "loading-text" },
  };

  declare loading: boolean;
  declare disabled: boolean;
  declare threshold: number;
  declare root: string;
  declare label: string;
  declare loadingText: string;

  private observer: IntersectionObserver | null = null;
  private fired = false;

  constructor() {
    super();
    this.loading = false;
    this.disabled = false;
    this.threshold = 200;
    this.root = "";
    this.label = "Load more";
    this.loadingText = "Loading more";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: block;
      }

      .content {
        display: block;
      }

      .sentinel {
        display: flex;
        justify-content: center;
        padding-block: 0.5rem;
      }

      .status {
        display: block;
        padding-block: 0.25rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        text-align: center;
      }

      .status[hidden] {
        display: none;
      }

      .load {
        padding: 0.35rem 0.75rem;
        background: var(--anga-color-bg, transparent);
        color: var(--anga-color-fg, inherit);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-sm, 0rem);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
      }

      .load:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .load:disabled {
        cursor: not-allowed;
        opacity: 0.6;
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    this.observe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.observer = null;
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("loading") && !this.loading) this.fired = false;
    if (changed.has("root") || changed.has("threshold") || !this.observer) {
      this.observer?.disconnect();
      this.observer = null;
      this.observe();
    }
  }

  private resolveRoot(): Element | null {
    if (!this.root) return null;
    if (typeof document === "undefined") return null;
    return document.querySelector(this.root);
  }

  private observe(): void {
    if (typeof IntersectionObserver === "undefined" || !this.isConnected) return;
    const sentinel = this.renderRoot?.querySelector<HTMLElement>(".sentinel");
    if (!sentinel) return;

    const threshold = Number.isFinite(this.threshold) ? Math.max(0, this.threshold) : 200;
    this.observer = new IntersectionObserver(this.onIntersect, {
      root: this.resolveRoot(),
      rootMargin: `0px 0px ${threshold}px 0px`,
    });
    this.observer.observe(sentinel);
  }

  private onIntersect = (entries: IntersectionObserverEntry[]): void => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    this.requestLoad();
  };

  private requestLoad(): void {
    if (this.loading || this.disabled || this.fired) return;
    this.fired = true;
    this.emit("load");
  }

  private onButtonClick = (): void => {
    this.requestLoad();
  };

  override render() {
    return html`
      <div part="root" class="root" aria-busy=${this.loading ? "true" : nothing}>
        <div part="content" class="content">
          <slot></slot>
        </div>
        <div part="sentinel" class="sentinel">
          <button
            type="button"
            class="load"
            ?disabled=${this.disabled || this.loading}
            @click=${this.onButtonClick}
          >
            ${this.label}
          </button>
        </div>
        <span
          part="status"
          class="status"
          role="status"
          aria-live="polite"
          ?hidden=${!this.loading}
        >
          ${this.loading ? this.loadingText : ""}
        </span>
      </div>
    `;
  }
}

defineElement("anga-infinite-scroll", AngaInfiniteScroll);
