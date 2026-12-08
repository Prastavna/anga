import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { drawerManifest } from "./manifest.ts";

const FOCUSABLE =
  'a[href], area[href], button, input, select, textarea, summary, iframe, object, embed, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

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

type CloseReason = "escape" | "backdrop" | "button" | "drag" | "api";

export class AngaDrawer extends AngaElement {
  static override manifest = drawerManifest;

  static override properties = {
    open: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    modal: { type: Boolean, attribute: false },
    closable: { type: Boolean },
    label: { type: String },
    closeLabel: { type: String, attribute: "close-label" },
    draggable: { type: Boolean },
  };

  declare open: boolean;
  declare size: string;
  declare modal: boolean;
  declare closable: boolean;
  declare label: string;
  declare closeLabel: string;
  declare draggable: boolean;

  private hasTitle = false;
  private hasFooter = false;
  private hasBody = false;
  private scrollLocked = false;
  private keydownBound = false;
  private previousFocus: HTMLElement | null = null;
  private dragging = false;
  private dragStartY = 0;
  private dragOffset = 0;
  private dragPointerId: number | null = null;
  private upgradingModal = false;

  constructor() {
    super();
    this.open = false;
    this.size = "md";
    this.modal = true;
    this.closable = true;
    this.label = "";
    this.closeLabel = "Close";
    this.draggable = true;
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
        inline-size: 100%;
        block-size: 100%;
        max-inline-size: none;
        max-block-size: none;
        margin: 0;
        padding: 0;
        overflow: hidden;
        border: 0;
        background: transparent;
        color: inherit;
      }

      dialog:not([open]) {
        display: none;
      }

      dialog::backdrop {
        background: transparent;
      }

      .backdrop {
        position: fixed;
        inset: 0;
        background: var(--anga-backdrop, oklch(0.251 0.05 265 / 0.45));
      }

      .backdrop[hidden] {
        display: none;
      }

      .panel {
        position: fixed;
        inset-inline: 0;
        inset-block-end: 0;
        z-index: 1;
        display: flex;
        flex-direction: column;
        inline-size: min(var(--anga-drawer-width, 32rem), 100vw);
        max-block-size: var(--anga-drawer-height, 90dvh);
        margin-inline: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, #101319);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-block-end: 0;
        border-start-start-radius: var(--anga-radius-lg, 0rem);
        border-start-end-radius: var(--anga-radius-lg, 0rem);
        box-shadow: var(--anga-shadow-dialog, 0 18px 48px -12px oklch(0.251 0.05 265 / 0.28));
        transition: transform 160ms ease;
        touch-action: none;
      }

      :host([size="sm"]) .panel {
        --anga-drawer-width: 24rem;
      }

      :host([size="lg"]) .panel {
        --anga-drawer-width: 48rem;
      }

      :host([size="full"]) .panel {
        --anga-drawer-width: 100vw;
        --anga-drawer-height: 100dvh;
        max-block-size: 100dvh;
        min-block-size: 100dvh;
        border-radius: 0;
      }

      .handle {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        block-size: 1.5rem;
        cursor: grab;
        touch-action: none;
      }

      .handle::before {
        content: "";
        inline-size: 2.5rem;
        block-size: 0.25rem;
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 0.5;
      }

      .handle[hidden] {
        display: none;
      }

      .handle:active {
        cursor: grabbing;
      }

      .header {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-3, 0.75rem);
        padding: 0 var(--anga-space-5, 1.25rem) var(--anga-space-4, 1rem);
      }

      .header[hidden] {
        display: none;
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

      .close[hidden] {
        display: none;
      }

      .body {
        flex: 1;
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
        .panel {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  private get dialogEl(): HTMLDialogElement | null {
    return this.renderRoot.querySelector("dialog");
  }

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  private get handleEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".handle");
  }

  protected override willUpdate(): void {
    this.hasTitle = slotHasContent(this, "title");
    this.hasFooter = slotHasContent(this, "footer");
    this.hasBody = slotHasContent(this);
  }

  close(): void {
    this.closeWith("api");
  }

  show(): void {
    this.open = true;
  }

  private closeWith(reason: CloseReason): void {
    if (!this.open) return;
    this.open = false;
    this.resetDrag();
    this.unlockIfLocked();
    this.emit("close", { reason });
    this.restoreFocus();
    this.dialogEl?.close();
  }

  private restoreFocus(): void {
    const target = this.previousFocus;
    this.previousFocus = null;
    if (target?.isConnected && !this.contains(target)) target.focus();
  }

  private unlockIfLocked(): void {
    if (!this.scrollLocked) return;
    unlockScroll();
    this.scrollLocked = false;
  }

  private requestClose(reason: CloseReason): void {
    if (!this.closable) return;
    this.closeWith(reason);
  }

  private onCloseClick = (): void => {
    this.requestClose("button");
  };

  private onBackdropClick = (event: MouseEvent): void => {
    if (event.target !== this.dialogEl && event.target !== this.backdropEl) return;
    this.requestClose("backdrop");
  };

  private get backdropEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".backdrop");
  }

  private onCancel = (event: Event): void => {
    // ANGA owns the close reason, so the native close event is only a fallback.
    event.preventDefault();
    this.requestClose("escape");
  };

  private onNativeClose = (): void => {
    // The modal upgrade briefly closes and reopens the dialog. Ignore that
    // close event, or one that arrives after the dialog is open again.
    if (this.upgradingModal || this.dialogEl?.open) return;
    if (!this.open) {
      this.unlockIfLocked();
      return;
    }
    this.open = false;
    this.resetDrag();
    this.unlockIfLocked();
    this.emit("close", { reason: "api" as CloseReason });
    this.restoreFocus();
  };

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.open || event.defaultPrevented) return;
    if (!this.closable) return;
    event.preventDefault();
    this.closeWith("escape");
  };

  private onHostKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Tab" || !this.open || !this.modal) return;
    const items: HTMLElement[] = [];
    if (this.renderRoot) collectFocusable(this.renderRoot, items);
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

  private onSlotChange = (): void => {
    this.requestUpdate();
  };

  private onHandlePointerDown = (event: PointerEvent): void => {
    if (!this.draggable || !this.open) return;
    if (event.button !== undefined && event.button !== 0) return;
    const panel = this.panelEl;
    const handle = this.handleEl;
    if (!panel || !handle) return;

    this.dragging = true;
    this.dragStartY = event.clientY;
    this.dragOffset = 0;
    this.dragPointerId = event.pointerId ?? null;
    panel.style.transition = "none";
    event.preventDefault();

    handle.addEventListener("pointermove", this.onDragMove);
    handle.addEventListener("pointerup", this.onDragEnd);
    handle.addEventListener("pointercancel", this.onDragCancel);
    if (typeof window !== "undefined") {
      window.addEventListener("pointermove", this.onDragMove);
      window.addEventListener("pointerup", this.onDragEnd);
      window.addEventListener("pointercancel", this.onDragCancel);
    }
    try {
      handle.setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture is optional; the document listeners still track it.
    }
  };

  private onDragMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    if (
      this.dragPointerId !== null &&
      event.pointerId !== undefined &&
      event.pointerId !== this.dragPointerId
    ) {
      return;
    }
    const panel = this.panelEl;
    if (!panel) return;
    const offset = Math.max(0, event.clientY - this.dragStartY);
    this.dragOffset = offset;
    panel.style.transform = `translateY(${offset}px)`;
  };

  private onDragEnd = (): void => {
    if (!this.dragging) return;
    const offset = this.dragOffset;
    const panel = this.panelEl;
    this.stopDragging();

    const height = panel?.getBoundingClientRect().height ?? 0;
    const threshold = height > 0 ? height * 0.25 : 48;
    if (this.closable && offset > threshold) {
      this.closeWith("drag");
      return;
    }
    this.snapBack();
  };

  private onDragCancel = (): void => {
    if (!this.dragging) return;
    this.stopDragging();
    this.snapBack();
  };

  private stopDragging(): void {
    this.dragging = false;
    this.dragOffset = 0;
    this.dragPointerId = null;
    const handle = this.handleEl;
    handle?.removeEventListener("pointermove", this.onDragMove);
    handle?.removeEventListener("pointerup", this.onDragEnd);
    handle?.removeEventListener("pointercancel", this.onDragCancel);
    if (typeof window !== "undefined") {
      window.removeEventListener("pointermove", this.onDragMove);
      window.removeEventListener("pointerup", this.onDragEnd);
      window.removeEventListener("pointercancel", this.onDragCancel);
    }
  }

  private snapBack(): void {
    const panel = this.panelEl;
    if (!panel) return;
    panel.style.transform = "";
    panel.style.transition = "";
  }

  private resetDrag(): void {
    this.stopDragging();
    this.snapBack();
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
      if (!this.previousFocus) {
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
    }

    if (!this.open) this.unlockIfLocked();
    this.bindKeydown();
  }

  private bindKeydown(): void {
    if (typeof document === "undefined") return;
    if (this.open && !this.keydownBound) {
      document.addEventListener("keydown", this.onDocumentKeydown);
      this.keydownBound = true;
    } else if (!this.open && this.keydownBound) {
      document.removeEventListener("keydown", this.onDocumentKeydown);
      this.keydownBound = false;
    }
  }

  protected override firstUpdated(): void {
    this.syncOpen();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("modal")) this.syncOpen();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onHostKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onHostKeydown);
    if (typeof document !== "undefined") {
      document.removeEventListener("keydown", this.onDocumentKeydown);
    }
    this.keydownBound = false;
    this.resetDrag();
    this.unlockIfLocked();
  }

  override render() {
    return html`
      <dialog
        part="dialog"
        ?open=${this.open}
        aria-modal=${this.modal ? "true" : nothing}
        aria-label=${this.label || nothing}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
        @click=${this.onBackdropClick}
      >
        <div class="backdrop" part="backdrop" ?hidden=${!this.modal}></div>
        <div class="panel" part="panel">
          <div
            class="handle"
            part="handle"
            ?hidden=${!this.draggable}
            aria-hidden="true"
            @pointerdown=${this.onHandlePointerDown}
          ></div>
          <header class="header" part="header" ?hidden=${!this.hasTitle && !this.closable}>
            <div class="title" part="title">
              <slot name="title" @slotchange=${this.onSlotChange}></slot>
            </div>
            <button
              class="close"
              part="close"
              type="button"
              aria-label=${this.closeLabel}
              ?hidden=${!this.closable}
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
          <div class="body" part="body" data-has-content=${String(this.hasBody)}>
            <slot @slotchange=${this.onSlotChange}></slot>
          </div>
          <footer class="footer" part="footer" ?hidden=${!this.hasFooter}>
            <slot name="footer" @slotchange=${this.onSlotChange}></slot>
          </footer>
        </div>
      </dialog>
    `;
  }
}

defineElement("anga-drawer", AngaDrawer);
