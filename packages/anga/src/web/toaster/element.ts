import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import "../toast/element.ts";
import type { AngaToast } from "../toast/element.ts";
import { toasterManifest } from "./manifest.ts";

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: "default" | "success" | "warning" | "danger";
  duration?: number;
  dismissible?: boolean;
  actionLabel?: string;
  id?: string;
}

/** A fixed live region that holds toasts. */
export class AngaToaster extends AngaElement {
  static override manifest = toasterManifest;

  static override properties = {
    position: { type: String, reflect: true },
    label: { type: String },
    max: { type: Number },
  };

  declare position: string;
  declare label: string;
  declare max: number;

  constructor() {
    super();
    this.position = "bottom-end";
    this.label = message("notifications");
    this.max = 3;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: contents;
      }

      .root {
        display: contents;
      }

      .region {
        position: fixed;
        inset-block-end: var(--anga-space-4, 1rem);
        inset-inline-end: var(--anga-space-4, 1rem);
        z-index: var(--anga-toast-z-index, var(--anga-z-toast, 400));
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: min(var(--anga-toast-max-width, 24rem), calc(100vw - 2rem));
        pointer-events: none;
      }

      slot::slotted(anga-toast) {
        pointer-events: auto;
      }

      :host([position="top-start"]) .region {
        inset-block-start: var(--anga-space-4, 1rem);
        inset-block-end: auto;
        inset-inline-start: var(--anga-space-4, 1rem);
        inset-inline-end: auto;
        align-items: flex-start;
      }

      :host([position="top-center"]) .region {
        inset-block-start: var(--anga-space-4, 1rem);
        inset-block-end: auto;
        inset-inline-start: 50%;
        inset-inline-end: auto;
        align-items: center;
        transform: translateX(-50%);
      }

      :host([position="top-end"]) .region {
        inset-block-start: var(--anga-space-4, 1rem);
        inset-block-end: auto;
        inset-inline-end: var(--anga-space-4, 1rem);
        align-items: flex-end;
      }

      :host([position="bottom-start"]) .region {
        inset-inline-start: var(--anga-space-4, 1rem);
        inset-inline-end: auto;
        align-items: flex-start;
      }

      :host([position="bottom-center"]) .region {
        inset-inline-start: 50%;
        inset-inline-end: auto;
        align-items: center;
        transform: translateX(-50%);
      }

      :host([position="bottom-end"]) .region {
        align-items: flex-end;
      }
    `,
  ];

  /** Add a toast and return its id. */
  show(options: ToastOptions): string {
    const id = options.id ?? nextId("anga-toast");
    const toast = document.createElement("anga-toast") as AngaToast;

    toast.setAttribute("data-toast-id", id);
    toast.title = options.title;
    if (options.description !== undefined) toast.description = options.description;
    if (options.variant !== undefined) {
      toast.variant = options.variant;
      // Reflect immediately so callers can inspect the host after show().
      toast.setAttribute("variant", options.variant);
    }
    if (options.duration !== undefined) toast.duration = options.duration;
    if (options.dismissible !== undefined) toast.dismissible = options.dismissible;
    if (options.actionLabel !== undefined) toast.actionLabel = options.actionLabel;

    toast.addEventListener("dismiss", () => toast.remove());
    this.append(toast);

    const limit = Math.max(0, this.max);
    while (this.toasts().length > limit) this.toasts()[0]?.remove();

    return id;
  }

  /** Remove the toast with the given id. */
  dismiss(id: string): void {
    for (const toast of this.toasts()) {
      if (toast.getAttribute("data-toast-id") === id) {
        toast.remove();
        return;
      }
    }
  }

  /** Remove every toast. */
  clear(): void {
    for (const toast of this.toasts()) toast.remove();
  }

  private toasts(): AngaToast[] {
    return Array.from(this.querySelectorAll<AngaToast>("anga-toast"));
  }

  override render() {
    return html`
      <div part="root" class="root">
        <div part="region" class="region" role="region" aria-label=${this.label}>
          <slot></slot>
        </div>
      </div>
    `;
  }
}

defineElement("anga-toaster", AngaToaster);

function ensureToaster(): AngaToaster | null {
  if (typeof document === "undefined") return null;
  const existing = document.querySelector<AngaToaster>("anga-toaster");
  if (existing) return existing;
  const toaster = document.createElement("anga-toaster") as AngaToaster;
  document.body.append(toaster);
  return toaster;
}

/** Create a toast in a shared toaster. Returns the toast id. */
export function toast(options: ToastOptions): string {
  const toaster = ensureToaster();
  return toaster ? toaster.show(options) : "";
}

/** Remove a toast by id from the shared toaster. */
export function dismissToast(id: string): void {
  if (typeof document === "undefined") return;
  document.querySelector<AngaToaster>("anga-toaster")?.dismiss(id);
}
