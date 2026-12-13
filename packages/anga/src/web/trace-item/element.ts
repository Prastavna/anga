import { css, html, nothing } from "lit";
import "../disclosure/element.ts";
import "../spinner/element.ts";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { traceItemManifest } from "./manifest.ts";

function hasSlotContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
    return node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim());
  });
}

/**
 * One agent step.
 *
 * The row is presentational; the optional detail uses `<anga-disclosure>`, so
 * the expansion and keyboard behaviour stay in one primitive.
 */
export class AngaTraceItem extends AngaElement {
  static override manifest = traceItemManifest;

  static override properties = {
    title: { type: String },
    status: { type: String, reflect: true },
    duration: { type: String },
    open: { type: Boolean, reflect: true },
    collapsible: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare title: string;
  declare status: "pending" | "running" | "done" | "error";
  declare duration: string;
  declare open: boolean;
  declare collapsible: boolean;
  declare disabled: boolean;

  private hasTitleSlot = false;

  constructor() {
    super();
    this.title = "";
    this.status = "done";
    this.duration = "";
    this.open = false;
    this.collapsible = true;
    this.disabled = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "listitem");
  }

  private get statusLabel(): string {
    switch (this.status) {
      case "pending":
        return message("statusPending");
      case "running":
        return message("statusRunning");
      case "done":
        return message("statusDone");
      case "error":
        return message("statusError");
      default:
        return message("statusStep");
    }
  }

  private get statusIcon() {
    if (this.status === "running") {
      return html`<anga-spinner size="sm"></anga-spinner>`;
    }
    if (this.status === "done") {
      return iconTemplate("check", { strokeWidth: 2.5 });
    }
    if (this.status === "error") {
      return iconTemplate("alert-triangle", { strokeWidth: 2.5 });
    }
    return html`<span class="dot" aria-hidden="true"></span>`;
  }

  private onTitleSlotChange = (event: Event): void => {
    const next = hasSlotContent(event.target as HTMLSlotElement);
    if (next === this.hasTitleSlot) return;
    this.hasTitleSlot = next;
    this.requestUpdate();
  };

  private onDisclosureChange = (event: Event): void => {
    if (event.target !== event.currentTarget) return;
    // The inner disclosure's event is an implementation detail; stop it from
    // leaking so consumers see exactly one change event from the trace item.
    event.stopPropagation();
    const { open } = (event as unknown as CustomEvent<{ open: boolean }>).detail;
    this.open = open;
    this.emit("change", { open });
  };

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .row {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
        min-inline-size: 0;
      }

      .row--static {
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
      }

      .status {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        color: var(--anga-color-fg-muted, currentColor);
      }

      .status svg {
        inline-size: 1rem;
        block-size: 1rem;
      }

      :host([status="running"]) .status {
        color: var(--anga-color-pending, currentColor);
      }

      :host([status="done"]) .status {
        color: var(--anga-color-gain, currentColor);
      }

      :host([status="error"]) .status {
        color: var(--anga-color-danger, currentColor);
      }

      .dot {
        inline-size: 0.5rem;
        block-size: 0.5rem;
        border: 1.5px solid currentColor;
        border-radius: 50%;
      }

      .title {
        flex: 1;
        min-inline-size: 0;
        overflow: hidden;
        color: var(--anga-color-fg, currentColor);
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .duration {
        flex: none;
        color: var(--anga-color-fg-muted, currentColor);
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  override render() {
    const title = this.title || "Step";
    const row = html`
      <span class="status" part="status">
        ${this.statusIcon}
        <span class="visually-hidden">${this.statusLabel}</span>
      </span>
      <span class="title" part="title">
        <slot name="title" @slotchange=${this.onTitleSlotChange}></slot>
        ${this.hasTitleSlot ? nothing : title}
      </span>
      ${
        this.duration
          ? html`<span class="duration" part="duration">${this.duration}</span>`
          : nothing
      }
    `;

    if (!this.collapsible) {
      return html`
        <div class="row row--static" part="item">${row}</div>
        <div class="content" part="content" hidden><slot></slot></div>
      `;
    }

    return html`
      <anga-disclosure
        variant="plain"
        .open=${this.open}
        ?disabled=${this.disabled}
        @change=${this.onDisclosureChange}
      >
        <span slot="summary" class="row" part="item">${row}</span>
        <div class="content" part="content"><slot></slot></div>
      </anga-disclosure>
    `;
  }
}

defineElement("anga-trace-item", AngaTraceItem);
