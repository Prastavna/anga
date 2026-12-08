import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { toastManifest } from "./manifest.ts";

/** A short status message. */
export class AngaToast extends AngaElement {
  static override manifest = toastManifest;

  static override properties = {
    title: { type: String },
    description: { type: String },
    variant: { type: String, reflect: true },
    duration: { type: Number },
    dismissible: { type: Boolean },
    open: { type: Boolean, reflect: true },
    actionLabel: { type: String, attribute: "action-label" },
    closeLabel: { type: String, attribute: "close-label" },
  };

  declare title: string;
  declare description: string;
  declare variant: string;
  declare duration: number;
  declare dismissible: boolean;
  declare open: boolean;
  declare actionLabel: string;
  declare closeLabel: string;

  private timer: ReturnType<typeof setTimeout> | null = null;
  private remaining = 0;
  private startedAt = 0;
  private paused = false;

  constructor() {
    super();
    this.title = "";
    this.description = "";
    this.variant = "default";
    this.duration = 5000;
    this.dismissible = true;
    this.open = true;
    this.actionLabel = "";
    this.closeLabel = "Dismiss";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-3, 0.75rem);
        inline-size: 22rem;
        max-inline-size: calc(100vw - 2rem);
        padding: var(--anga-space-3, 0.75rem) var(--anga-space-4, 1rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-inline-start: 3px solid var(--anga-color-carbon, oklch(0.416 0.133 287.9));
        border-radius: var(--anga-radius-md, 0rem);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px oklch(0.251 0.05 265 / 0.24));
        overflow: hidden;
      }

      :host([variant="success"]) .root {
        border-inline-start-color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([variant="warning"]) .root {
        border-inline-start-color: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      :host([variant="danger"]) .root {
        border-inline-start-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .icon {
        display: flex;
        flex: none;
        padding-block-start: 0.125rem;
        color: var(--anga-color-carbon, oklch(0.416 0.133 287.9));
      }

      .glyph {
        inline-size: 1rem;
        block-size: 1rem;
      }

      :host([variant="success"]) .icon {
        color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([variant="warning"]) .icon,
      :host([variant="danger"]) .icon {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .content {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .title {
        font-weight: 600;
        line-height: 1.3;
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .action {
        align-self: flex-start;
        margin-block-start: var(--anga-space-2, 0.5rem);
        padding: 0;
        background: transparent;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        font: inherit;
        font-weight: 600;
        line-height: 1.2;
        padding-block: var(--anga-space-1, 0.25rem);
        padding-inline: var(--anga-space-2, 0.5rem);
        cursor: pointer;
      }

      .close {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1.5rem;
        block-size: 1.5rem;
        padding: 0;
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        border: 0;
        border-radius: var(--anga-radius-md, 0rem);
        cursor: pointer;
      }

      .close:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      .title[hidden],
      .description[hidden],
      .action[hidden],
      .close[hidden],
      .progress[hidden] {
        display: none;
      }

      .progress {
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0;
        block-size: 2px;
        background: var(--anga-color-track, oklch(0.829 0.025 265.6));
      }

      .bar {
        display: block;
        block-size: 100%;
        inline-size: 100%;
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        transform-origin: left;
        animation-name: anga-toast-progress;
        animation-timing-function: linear;
        animation-fill-mode: forwards;
      }

      :host([variant="success"]) .bar {
        background: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([variant="warning"]) .bar {
        background: var(--anga-color-pending, oklch(0.55 0.137 76.3));
      }

      :host([variant="danger"]) .bar {
        background: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .progress[data-paused="true"] .bar {
        animation-play-state: paused;
      }

      @keyframes anga-toast-progress {
        from {
          transform: scaleX(1);
        }

        to {
          transform: scaleX(0);
        }
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("pointerenter", this.onPointerEnter);
    this.addEventListener("pointerleave", this.onPointerLeave);
    this.addEventListener("focusin", this.onFocusIn);
    this.addEventListener("focusout", this.onFocusOut);
    this.addEventListener("keydown", this.onKeydown);
    this.restartTimer();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("pointerenter", this.onPointerEnter);
    this.removeEventListener("pointerleave", this.onPointerLeave);
    this.removeEventListener("focusin", this.onFocusIn);
    this.removeEventListener("focusout", this.onFocusOut);
    this.removeEventListener("keydown", this.onKeydown);
    this.clearTimer();
    this.paused = false;
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("duration")) this.restartTimer();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private restartTimer(): void {
    this.clearTimer();
    this.paused = false;
    this.remaining = this.duration;
    if (!this.isConnected || !this.open || this.duration <= 0) return;
    this.schedule(this.remaining);
  }

  private schedule(delay: number): void {
    this.startedAt = Date.now();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.paused = false;
      this.remaining = 0;
      this.open = false;
      this.emit("dismiss", { reason: "timeout" });
    }, delay);
  }

  private pauseTimer(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.remaining = Math.max(0, this.remaining - (Date.now() - this.startedAt));
    this.paused = true;
    this.requestUpdate();
  }

  private resumeTimer(): void {
    if (!this.paused || !this.open || this.duration <= 0) return;
    this.paused = false;
    this.schedule(Math.max(0, this.remaining));
    this.requestUpdate();
  }

  private onPointerEnter = (): void => this.pauseTimer();
  private onPointerLeave = (): void => this.resumeTimer();
  private onFocusIn = (): void => this.pauseTimer();
  private onFocusOut = (): void => this.resumeTimer();

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open) return;
    event.preventDefault();
    this.closeWith("escape");
  };

  private closeWith(reason: "user" | "escape" | "action"): void {
    this.clearTimer();
    this.paused = false;
    this.open = false;
    this.emit("dismiss", { reason });
  }

  private onCloseClick = (): void => {
    this.closeWith("user");
  };

  private onActionClick = (): void => {
    this.emit("action");
    this.closeWith("action");
  };

  override render() {
    const live = this.variant === "danger";
    const role = live ? "alert" : "status";
    const ariaLive = live ? "assertive" : "polite";
    const showProgress = this.duration > 0;

    return html`
      <div part="root" class="root" role=${role} aria-live=${ariaLive} aria-atomic="true">
        <div part="icon" class="icon" aria-hidden="true">${this.glyph()}</div>
        <div part="content" class="content">
          <div part="title" class="title" ?hidden=${!this.title}>${this.title}</div>
          <div part="description" class="description" ?hidden=${!this.description}>
            ${this.description}
          </div>
          <button
            part="action"
            class="action"
            type="button"
            ?hidden=${!this.actionLabel}
            @click=${this.onActionClick}
          >
            ${this.actionLabel}
          </button>
        </div>
        <button
          part="close"
          class="close"
          type="button"
          ?hidden=${!this.dismissible}
          aria-label=${this.closeLabel}
          @click=${this.onCloseClick}
        >
          <svg class="glyph" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <div
          part="progress"
          class="progress"
          aria-hidden="true"
          data-paused=${this.paused ? "true" : nothing}
          style="animation-duration:${this.duration}ms"
          ?hidden=${!showProgress}
        >
          <span class="bar" style="animation-duration:${this.duration}ms"></span>
        </div>
      </div>
    `;
  }

  private glyph() {
    const path =
      this.variant === "success"
        ? "M3 8.5l3 3 7-7"
        : this.variant === "warning" || this.variant === "danger"
          ? "M8 4v5M8 11.5v.5"
          : "M8 7.5v5M8 4.5v.5";
    return html`<svg class="glyph" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d=${path} stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </svg>`;
  }
}

defineElement("anga-toast", AngaToast);
