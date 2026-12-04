import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { dialogManifest } from "./manifest.ts";

const FOCUSABLE =
  'a[href], area[href], button, input, select, textarea, summary, iframe, object, embed, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/**
 * Collect focusable elements in flat-tree order, crossing shadow roots and
 * slots. Native modal dialogs only trap focus inside their *DOM* subtree, and
 * slotted content lives outside it, so ANGA has to cycle focus itself.
 */
function collectFocusable(node: ParentNode, out: HTMLElement[]): void {
  const children =
    node instanceof HTMLSlotElement
      ? node.assignedElements({ flatten: true })
      : Array.from(node.children);

  for (const child of children) {
    const element = child as HTMLElement;
    if (
      element.matches(FOCUSABLE) &&
      element.tabIndex >= 0 &&
      !element.hasAttribute("disabled") &&
      !element.closest("[hidden], [inert]")
    ) {
      out.push(element);
    }
    if (element instanceof HTMLSlotElement) collectFocusable(element, out);
    else {
      if (element.shadowRoot) collectFocusable(element.shadowRoot, out);
      collectFocusable(element, out);
    }
  }
}

/** Find the deepest focused element, crossing shadow roots. */
function deepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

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

export class AngaDialog extends AngaElement {
  static override manifest = dialogManifest;

  static override properties = {
    open: { type: Boolean, reflect: true },
    modal: { type: Boolean, attribute: false },
    closable: { type: Boolean, reflect: true },
    label: { type: String },
    closeLabel: { type: String, attribute: "close-label" },
    size: { type: String, reflect: true },
    hasTitle: { type: Boolean, state: true },
    hasFooter: { type: Boolean, state: true },
    titleText: { type: String, state: true },
  };

  declare open: boolean;
  declare modal: boolean;
  declare closable: boolean;
  declare label: string;
  declare closeLabel: string;
  declare size: string;
  declare hasTitle: boolean;
  declare hasFooter: boolean;
  declare titleText: string;

  private scrollLocked = false;
  private upgradingModal = false;
  private observer: MutationObserver | null = null;

  constructor() {
    super();
    this.open = false;
    this.modal = true;
    this.closable = true;
    this.label = "";
    this.closeLabel = "Close";
    this.size = "md";
    this.hasTitle = false;
    this.hasFooter = false;
    this.titleText = "";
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

      .surface {
        display: flex;
        flex-direction: column;
        inline-size: min(var(--anga-dialog-width, 32rem), calc(100vw - 2rem));
        max-block-size: calc(100dvh - 2rem);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, #101319);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-lg, 0rem);
        box-shadow: var(--anga-shadow-dialog, 0 18px 48px -12px oklch(0.251 0.05 265 / 0.28));
        overflow: hidden;
      }

      :host([size="sm"]) .surface {
        --anga-dialog-width: 24rem;
      }

      :host([size="lg"]) .surface {
        --anga-dialog-width: 48rem;
      }

      :host([size="full"]) .surface {
        --anga-dialog-width: 100vw;
        max-block-size: 100dvh;
        min-block-size: 100dvh;
        border-radius: 0;
      }

      .header {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-3, 0.75rem);
        padding: var(--anga-space-4, 1rem) var(--anga-space-5, 1.25rem);
      }

      .header[hidden] {
        display: none;
      }

      .header[data-has-title="true"] {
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
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 1.75rem;
        block-size: 1.75rem;
        margin: -0.125rem -0.25rem 0 0;
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-sm, 0rem);
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: pointer;
      }

      .close:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, inherit);
      }

      .close:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 0;
      }

      .body {
        padding: var(--anga-space-5, 1.25rem);
        overflow: auto;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.6;
      }

      .footer {
        display: flex;
        justify-content: flex-end;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-3, 0.75rem) var(--anga-space-5, 1.25rem);
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 40%, transparent);
      }

      .footer[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .surface {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  private get dialogEl(): HTMLDialogElement | null {
    return this.renderRoot.querySelector("dialog");
  }

  /** Focusable elements in flat-tree order, crossing shadow roots and slots. */
  private focusables(): HTMLElement[] {
    const items: HTMLElement[] = [];
    if (this.renderRoot) collectFocusable(this.renderRoot, items);
    return items;
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Tab" || !this.open || !this.modal) return;
    const items = this.focusables();
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const active = deepActiveElement();
    const index = active instanceof HTMLElement ? items.indexOf(active) : -1;

    if (index === -1) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0])?.focus();
      return;
    }
    if (!event.shiftKey && index === items.length - 1) {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.shiftKey && index === 0) {
      event.preventDefault();
      items.at(-1)?.focus();
    }
  };

  /** Close the dialog. Safe to call when already closed. */
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.dialogEl?.close();
  }

  show(): void {
    this.open = true;
  }

  private onCloseClick = (): void => {
    this.close();
  };

  private requestClose(): void {
    if (!this.closable) return;
    this.close();
  }

  protected override firstUpdated(): void {
    queueMicrotask(() => this.refreshTitle());
    this.syncOpen();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("modal")) this.syncOpen();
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
      if (dialog.open) {
        // SSR renders `open` as a plain attribute, which is non-modal. Upgrade
        // it to the top layer once the element is live.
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
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKeydown);
    this.observer = new MutationObserver(() => this.refreshTitle());
    this.observer.observe(this, { childList: true, subtree: true, characterData: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydown);
    this.observer?.disconnect();
    this.observer = null;
    if (this.scrollLocked) {
      unlockScroll();
      this.scrollLocked = false;
    }
  }

  private onNativeClose = (): void => {
    // A modal upgrade briefly closes and reopens the dialog. Ignore the close
    // event while that is in progress, or if the dialog is already open again.
    if (this.upgradingModal || this.dialogEl?.open) return;
    if (this.scrollLocked) {
      unlockScroll();
      this.scrollLocked = false;
    }
    const wasOpen = this.open;
    this.open = false;
    this.emit("close", {});
    if (!wasOpen) return;
  };

  private onCancel = (event: Event): void => {
    if (!this.closable) {
      event.preventDefault();
      return;
    }
    if (this.scrollLocked) {
      unlockScroll();
      this.scrollLocked = false;
    }
  };

  private onBackdropClick = (event: MouseEvent): void => {
    if (event.target === this.dialogEl) this.requestClose();
  };

  private onTitleSlot = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    this.hasTitle = slot.assignedNodes({ flatten: true }).some((node) => isMeaningful(node));
    this.refreshTitle();
  };

  private refreshTitle(): void {
    const title = this.querySelector('[slot="title"]');
    const text = (title?.textContent ?? "").replace(/\s+/g, " ").trim();
    if (text !== this.titleText) this.titleText = text;
  }

  private onFooterSlot = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    this.hasFooter = slot.assignedNodes({ flatten: true }).some((node) => isMeaningful(node));
  };

  override render() {
    const showHeader = this.hasTitle || this.closable;
    // A slotted title is the accessible name; the label attribute is the
    // fallback for a title-less dialog.
    const label = this.titleText || this.label;

    return html`
      <dialog
        part="dialog"
        ?open=${this.open}
        aria-modal=${this.modal ? "true" : nothing}
        aria-label=${label || nothing}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
        @click=${this.onBackdropClick}
      >
        <div class="surface" part="surface">
          <header
            class="header"
            part="header"
            data-has-title=${String(this.hasTitle)}
            ?hidden=${!showHeader}
          >
            <div class="title" part="title">
              <slot name="title" @slotchange=${this.onTitleSlot}></slot>
            </div>
            ${
              this.closable
                ? html`<button
                    class="close"
                    part="close"
                    type="button"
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
                  </button>`
                : nothing
            }
          </header>
          <div class="body" part="body"><slot></slot></div>
          <footer class="footer" part="footer" ?hidden=${!this.hasFooter}>
            <slot name="footer" @slotchange=${this.onFooterSlot}></slot>
          </footer>
        </div>
      </dialog>
    `;
  }
}

function isMeaningful(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return Boolean(node.textContent?.trim());
  return node.nodeType === Node.ELEMENT_NODE;
}

defineElement("anga-dialog", AngaDialog);
