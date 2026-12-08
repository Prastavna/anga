import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { alertDialogManifest } from "./manifest.ts";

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

/** A modal dialog that asks the reader to confirm or cancel. */
export class AngaAlertDialog extends AngaElement {
  static override manifest = alertDialogManifest;

  static override properties = {
    open: { type: Boolean, reflect: true },
    label: { type: String },
    title: { type: String },
    description: { type: String },
    confirmLabel: { type: String, attribute: "confirm-label" },
    cancelLabel: { type: String, attribute: "cancel-label" },
    variant: { type: String, reflect: true },
    loading: { type: Boolean },
    closable: { type: Boolean, reflect: true },
  };

  declare open: boolean;
  declare label: string;
  declare title: string;
  declare description: string;
  declare confirmLabel: string;
  declare cancelLabel: string;
  declare variant: string;
  declare loading: boolean;
  declare closable: boolean;

  private scrollLocked = false;
  private upgradingModal = false;
  private previousFocus: HTMLElement | null = null;
  private hasTitleSlot = false;
  private hasDescriptionSlot = false;
  private hasActions = false;

  constructor() {
    super();
    this.open = false;
    this.label = "";
    this.title = "";
    this.description = "";
    this.confirmLabel = "Confirm";
    this.cancelLabel = "Cancel";
    this.variant = "default";
    this.loading = false;
    this.closable = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: contents;
      }

      dialog {
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        max-inline-size: none;
        max-block-size: none;
        overflow: visible;
      }

      dialog::backdrop {
        background: var(--anga-backdrop, oklch(0.251 0.05 265 / 0.45));
      }

      .panel {
        display: flex;
        flex-direction: column;
        inline-size: min(28rem, calc(100vw - 2rem));
        max-block-size: calc(100dvh - 2rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-lg, 0rem);
        box-shadow: var(--anga-shadow-dialog, 0 18px 48px -12px oklch(0.251 0.05 265 / 0.28));
        overflow: hidden;
      }

      .header {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-3, 0.75rem);
        padding: var(--anga-space-5, 1.25rem) var(--anga-space-5, 1.25rem)
          var(--anga-space-2, 0.5rem);
      }

      .icon {
        display: flex;
        flex: none;
        padding-block-start: 0.125rem;
        color: var(--anga-color-carbon, oklch(0.416 0.133 287.9));
      }

      :host([variant="danger"]) .icon {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .glyph {
        inline-size: 1.25rem;
        block-size: 1.25rem;
      }

      .heading {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      .title {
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

      .body {
        padding: 0 var(--anga-space-5, 1.25rem) var(--anga-space-4, 1rem);
        overflow: auto;
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.6;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-3, 0.75rem) var(--anga-space-5, 1.25rem);
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .cancel,
      .confirm {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        block-size: var(--anga-control-height, 2.25rem);
        padding-inline: var(--anga-control-padding, 0.625rem);
        border: var(--anga-border-width, 1px) solid transparent;
        border-radius: var(--anga-radius-lg, 0rem);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        line-height: 1;
        cursor: pointer;
      }

      .cancel {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border-color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
      }

      .confirm {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, oklch(1 0 0));
      }

      :host([variant="danger"]) .confirm {
        background: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        color: var(--anga-color-danger-fg, oklch(1 0 0));
      }

      .cancel:disabled,
      .confirm:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      .close:focus-visible,
      .cancel:focus-visible,
      .confirm:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 0;
      }

      .title[hidden],
      .description[hidden],
      .close[hidden],
      .cancel[hidden],
      .confirm[hidden] {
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

  private get cancelButton(): HTMLButtonElement | null {
    return this.renderRoot.querySelector('[part="cancel"]');
  }

  private get confirmButton(): HTMLButtonElement | null {
    return this.renderRoot.querySelector('[part="confirm"]');
  }

  private get closeButton(): HTMLButtonElement | null {
    return this.renderRoot.querySelector(".close");
  }

  protected override firstUpdated(): void {
    this.syncOpen();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open")) this.syncOpen();
  }

  override willUpdate(): void {
    this.hasTitleSlot = slotHasContent(this, "title");
    this.hasDescriptionSlot = slotHasContent(this);
    this.hasActions = slotHasContent(this, "actions");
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
        if (!this.isModalOpen(dialog)) {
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
        }
      } else {
        try {
          dialog.showModal();
        } catch {
          dialog.show();
        }
      }

      if (!this.scrollLocked) {
        lockScroll();
        this.scrollLocked = true;
      }

      queueMicrotask(() => {
        if (this.open) this.focusInitial();
      });
    } else if (dialog.open) {
      dialog.close();
      this.unlock();
      this.restoreFocus();
    }
  }

  private focusInitial(): void {
    const target = this.hasActions
      ? (this.querySelector<HTMLElement>('[slot="actions"] button, [slot="actions"] [tabindex]') ??
        this.confirmButton)
      : this.cancelButton;
    target?.focus();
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

  private closeWith(): void {
    if (!this.open) return;
    this.open = false;
    const dialog = this.dialogEl;
    if (dialog?.open) dialog.close();
    this.unlock();
    this.restoreFocus();
  }

  private cancelWithEvents(): void {
    if (!this.open) return;
    this.emit("cancel");
    this.closeWith();
    this.emit("close", {});
  }

  private onCancelClick = (): void => {
    if (this.loading) return;
    this.cancelWithEvents();
  };

  private onConfirmClick = (): void => {
    if (this.loading) return;
    this.emit("confirm");
  };

  private onCloseClick = (): void => {
    this.closeWith();
    this.emit("close", {});
  };

  private onNativeCancel = (event: Event): void => {
    event.preventDefault();
    this.cancelWithEvents();
  };

  private onNativeClose = (): void => {
    if (this.upgradingModal || this.dialogEl?.open) return;
    this.unlock();
    if (this.open) this.open = false;
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (!this.open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.cancelWithEvents();
      return;
    }
    if (event.key !== "Enter" || this.loading) return;
    const confirm = this.confirmButton;
    if (!confirm || confirm.hasAttribute("hidden")) return;
    const active = this.shadowRoot?.activeElement;
    if (!event.composedPath().includes(confirm) && active !== confirm) return;
    event.preventDefault();
    this.emit("confirm");
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydown);
    this.unlock();
  }

  private onTitleSlot = (): void => {
    this.hasTitleSlot = slotHasContent(this, "title");
    this.requestUpdate();
  };

  private onDescriptionSlot = (): void => {
    this.hasDescriptionSlot = slotHasContent(this);
    this.requestUpdate();
  };

  private onActionsSlot = (): void => {
    this.hasActions = slotHasContent(this, "actions");
    this.requestUpdate();
  };

  override render() {
    const showTitle = Boolean(this.title) || this.hasTitleSlot;
    const showDescription = Boolean(this.description) || this.hasDescriptionSlot;

    return html`
      <dialog
        part="dialog"
        ?open=${this.open}
        role="alertdialog"
        aria-modal="true"
        aria-busy=${this.loading ? "true" : nothing}
        aria-label=${this.label || this.title || nothing}
        @cancel=${this.onNativeCancel}
        @close=${this.onNativeClose}
      >
        <div part="panel" class="panel" aria-busy=${this.loading ? "true" : nothing}>
          <header class="header">
            <div part="icon" class="icon" aria-hidden="true">${this.glyph()}</div>
            <div class="heading">
              <div part="title" class="title" ?hidden=${!showTitle}>
                <slot name="title" @slotchange=${this.onTitleSlot}>${this.title}</slot>
              </div>
            </div>
            <button
              class="close"
              type="button"
              ?hidden=${!this.closable}
              aria-label="Close"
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
          <div part="body" class="body">
            <div part="description" class="description" ?hidden=${!showDescription}>
              <slot @slotchange=${this.onDescriptionSlot}>${this.description}</slot>
            </div>
          </div>
          <div part="actions" class="actions">
            <slot name="actions" @slotchange=${this.onActionsSlot}></slot>
            <button
              part="cancel"
              class="cancel"
              type="button"
              ?hidden=${this.hasActions}
              ?disabled=${this.loading}
              @click=${this.onCancelClick}
            >
              ${this.cancelLabel}
            </button>
            <button
              part="confirm"
              class="confirm"
              type="button"
              ?hidden=${this.hasActions}
              ?disabled=${this.loading}
              @click=${this.onConfirmClick}
            >
              ${this.confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    `;
  }

  private glyph() {
    const path = this.variant === "danger" ? "M8 4l6 10H2L8 4zm0 3v3m0 2v.5" : "M8 7.5v5M8 4.5v.5";
    return html`<svg class="glyph" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d=${path} stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </svg>`;
  }
}

defineElement("anga-alert-dialog", AngaAlertDialog);
