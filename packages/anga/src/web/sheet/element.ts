import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { sheetManifest } from "./manifest.ts";

export type SheetCloseReason = "escape" | "backdrop" | "button" | "api";

let scrollLocks = 0;
let previousOverflow = "";

function lockScroll(): void {
  if (typeof document === "undefined") return;
  if (scrollLocks === 0) {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
  }
  scrollLocks += 1;
}

function unlockScroll(): void {
  if (typeof document === "undefined") return;
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) document.documentElement.style.overflow = previousOverflow;
}

/** A panel that slides in from one edge of the viewport. */
export class AngaSheet extends AngaElement {
  static override manifest = sheetManifest;

  static override properties = {
    open: { type: Boolean, reflect: true },
    side: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
    closeLabel: { type: String, attribute: "close-label" },
    closable: { type: Boolean, reflect: true },
    modal: { type: Boolean, attribute: false },
  };

  declare open: boolean;
  declare side: string;
  declare size: string;
  declare label: string;
  declare closeLabel: string;
  declare closable: boolean;
  declare modal: boolean;

  private scrollLocked = false;
  private upgradingModal = false;
  private previousFocus: HTMLElement | null = null;
  private hasTitle = false;
  private hasFooter = false;

  constructor() {
    super();
    this.open = false;
    this.side = "right";
    this.size = "md";
    this.label = "";
    this.closeLabel = "Close";
    this.closable = true;
    this.modal = true;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: contents;
      }

      dialog {
        position: fixed;
        inset: 0;
        inline-size: 100vw;
        block-size: 100dvh;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        max-inline-size: none;
        max-block-size: none;
        overflow: visible;
        pointer-events: none;
      }

      dialog[open] {
        display: block;
      }

      dialog::backdrop {
        background: transparent;
      }

      .backdrop {
        position: absolute;
        inset: 0;
        background: var(--anga-backdrop, oklch(0.251 0.05 265 / 0.45));
        pointer-events: auto;
      }

      .panel {
        position: absolute;
        display: flex;
        flex-direction: column;
        max-inline-size: 100vw;
        max-block-size: 100dvh;
        background: var(--anga-color-bg, oklch(1 0 0));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-lg, 0rem);
        box-shadow: var(--anga-shadow-dialog, 0 18px 48px -12px oklch(0.251 0.05 265 / 0.28));
        overflow: hidden;
        pointer-events: auto;
      }

      :host([side="right"]) .panel {
        inset-block: 0;
        inset-inline-end: 0;
        inline-size: 24rem;
      }

      :host([side="left"]) .panel {
        inset-block: 0;
        inset-inline-start: 0;
        inline-size: 24rem;
      }

      :host([side="top"]) .panel {
        inset-inline: 0;
        inset-block-start: 0;
        block-size: 24rem;
      }

      :host([side="bottom"]) .panel {
        inset-inline: 0;
        inset-block-end: 0;
        block-size: 24rem;
      }

      :host([side="right"][size="sm"]) .panel,
      :host([side="left"][size="sm"]) .panel {
        inline-size: 18rem;
      }

      :host([side="right"][size="md"]) .panel,
      :host([side="left"][size="md"]) .panel {
        inline-size: 24rem;
      }

      :host([side="right"][size="lg"]) .panel,
      :host([side="left"][size="lg"]) .panel {
        inline-size: 32rem;
      }

      :host([side="right"][size="full"]) .panel,
      :host([side="left"][size="full"]) .panel {
        inline-size: 100vw;
      }

      :host([side="top"][size="sm"]) .panel,
      :host([side="bottom"][size="sm"]) .panel {
        block-size: 25dvh;
      }

      :host([side="top"][size="md"]) .panel,
      :host([side="bottom"][size="md"]) .panel {
        block-size: 40dvh;
      }

      :host([side="top"][size="lg"]) .panel,
      :host([side="bottom"][size="lg"]) .panel {
        block-size: 60dvh;
      }

      :host([side="top"][size="full"]) .panel,
      :host([side="bottom"][size="full"]) .panel {
        block-size: 100dvh;
      }

      .header {
        display: flex;
        flex: none;
        align-items: flex-start;
        gap: var(--anga-space-3, 0.75rem);
        padding: var(--anga-space-4, 1rem) var(--anga-space-5, 1.25rem);
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .title {
        flex: 1;
        min-inline-size: 0;
        font-family: var(--anga-font-heading, inherit);
        font-size: var(--anga-font-size-lg, 1.125rem);
        font-weight: 700;
        line-height: 1.25;
        letter-spacing: -0.01em;
      }

      .close {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1.75rem;
        block-size: 1.75rem;
        margin: -0.125rem -0.25rem 0 0;
        padding: 0;
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        border: 0;
        border-radius: var(--anga-radius-lg, 0rem);
        cursor: pointer;
      }

      .close:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      .close:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 0;
      }

      .body {
        flex: 1;
        min-block-size: 0;
        padding: var(--anga-space-5, 1.25rem);
        overflow: auto;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.6;
      }

      .footer {
        display: flex;
        flex: none;
        justify-content: flex-end;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-3, 0.75rem) var(--anga-space-5, 1.25rem);
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        background: color-mix(
          in oklab,
          var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5)) 40%,
          transparent
        );
      }

      .header[hidden],
      .title[hidden],
      .footer[hidden],
      .close[hidden],
      .backdrop[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .panel {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  private get dialogEl(): HTMLDialogElement | null {
    return this.renderRoot.querySelector("dialog");
  }

  private get backdropEl(): HTMLElement | null {
    return this.renderRoot.querySelector('[part="backdrop"]');
  }

  protected override firstUpdated(): void {
    this.syncOpen();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("modal")) this.syncOpen();
  }

  override willUpdate(): void {
    this.hasTitle = slotHasContent(this, "title");
    this.hasFooter = slotHasContent(this, "footer");
  }

  /** Close the sheet and emit a close event with the given reason. */
  close(reason: SheetCloseReason = "api"): void {
    this.closeWith(reason);
  }

  private isModalOpen(dialog: HTMLDialogElement): boolean {
    try {
      return dialog.matches(":modal");
    } catch {
      return false;
    }
  }

  private syncOpen(): void {
    const dialog = this.dialogEl;
    if (!dialog) return;

    if (this.open) {
      if (!this.previousFocus && typeof document !== "undefined") {
        this.previousFocus =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
      }

      if (dialog.open) {
        if (this.modal && !this.isModalOpen(dialog)) {
          this.upgradingModal = true;
          dialog.close();
          try {
            dialog.showModal();
          } catch {
            dialog.show();
          }
          queueMicrotask(() => {
            this.upgradingModal = false;
          });
        } else if (!this.modal && this.isModalOpen(dialog)) {
          this.upgradingModal = true;
          dialog.close();
          dialog.show();
          queueMicrotask(() => {
            this.upgradingModal = false;
          });
        }
      } else if (this.modal) {
        try {
          dialog.showModal();
        } catch {
          dialog.show();
        }
      } else {
        dialog.show();
      }

      if (this.modal && !this.scrollLocked) {
        lockScroll();
        this.scrollLocked = true;
      }
    } else if (dialog.open) {
      dialog.close();
      this.unlock();
      this.restoreFocus();
    }
  }

  private unlock(): void {
    if (!this.scrollLocked) return;
    unlockScroll();
    this.scrollLocked = false;
  }

  private restoreFocus(): void {
    const target = this.previousFocus;
    this.previousFocus = null;
    if (target && target.isConnected && typeof target.focus === "function") target.focus();
  }

  private closeWith(reason: SheetCloseReason): void {
    if (!this.open) return;
    this.open = false;
    const dialog = this.dialogEl;
    if (dialog?.open) dialog.close();
    this.unlock();
    this.restoreFocus();
    this.emit("close", { reason });
  }

  private onCloseClick = (): void => {
    this.closeWith("button");
  };

  private onCancel = (event: Event): void => {
    event.preventDefault();
    if (!this.closable) return;
    this.closeWith("escape");
  };

  private onDialogClick = (event: MouseEvent): void => {
    if (!this.closable) return;
    if (event.target === this.dialogEl || event.target === this.backdropEl) {
      this.closeWith("backdrop");
    }
  };

  private onNativeClose = (): void => {
    if (this.upgradingModal || this.dialogEl?.open) return;
    this.unlock();
    if (this.open) this.open = false;
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKeydownCapture, true);
    this.addEventListener("cancel", this.onCancel);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydownCapture, true);
    this.removeEventListener("cancel", this.onCancel);
    this.unlock();
  }

  private onKeydownCapture = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open) return;
    // The native cancel event is not guaranteed in every engine. Handle the
    // key here and keep the native path for engines that do dispatch cancel.
    event.preventDefault();
    if (!this.closable) return;
    this.closeWith("escape");
  };

  private onTitleSlot = (): void => {
    this.hasTitle = slotHasContent(this, "title");
    this.requestUpdate();
  };

  private onFooterSlot = (): void => {
    this.hasFooter = slotHasContent(this, "footer");
    this.requestUpdate();
  };

  override render() {
    const showHeader = this.hasTitle || this.closable;

    return html`
      <dialog
        part="dialog"
        ?open=${this.open}
        aria-modal=${this.modal ? "true" : nothing}
        aria-label=${this.label || nothing}
        @click=${this.onDialogClick}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
      >
        <div part="backdrop" class="backdrop" ?hidden=${!this.modal}></div>
        <div part="panel" class="panel">
          <header class="header" part="header" ?hidden=${!showHeader}>
            <div part="title" class="title" ?hidden=${!this.hasTitle}>
              <slot name="title" @slotchange=${this.onTitleSlot}></slot>
            </div>
            <button
              part="close"
              class="close"
              type="button"
              ?hidden=${!this.closable}
              aria-label=${this.closeLabel}
              @click=${this.onCloseClick}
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
          <div part="body" class="body"><slot></slot></div>
          <footer part="footer" class="footer" ?hidden=${!this.hasFooter}>
            <slot name="footer" @slotchange=${this.onFooterSlot}></slot>
          </footer>
        </div>
      </dialog>
    `;
  }
}

defineElement("anga-sheet", AngaSheet);
