import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { paginationManifest } from "./manifest.ts";

type PageItem = number | "ellipsis";

function countOf(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}

function pageOf(value: number, pageCount: number): number {
  const page = Number.isFinite(value) ? Math.floor(value) : 1;
  return Math.min(Math.max(page, 1), pageCount);
}

/** Page numbers with an ellipsis for each collapsed gap. */
function pageItems(page: number, pageCount: number, siblingCount: number): PageItem[] {
  const siblings = Number.isFinite(siblingCount) ? Math.max(0, Math.floor(siblingCount)) : 1;
  const items: PageItem[] = [1];
  const start = Math.max(2, page - siblings);
  const end = Math.min(pageCount - 1, page + siblings);

  if (start > 2) {
    items.push("ellipsis");
  } else {
    for (let value = 2; value < start; value += 1) items.push(value);
  }

  for (let value = start; value <= end; value += 1) items.push(value);

  if (end < pageCount - 1) {
    if (end === pageCount - 2) items.push(pageCount - 1);
    else items.push("ellipsis");
  }

  if (pageCount > 1) items.push(pageCount);
  return items;
}

/** A page list with previous, next and optional first and last buttons. */
export class AngaPagination extends AngaElement {
  static override manifest = paginationManifest;

  static override properties = {
    page: { type: Number },
    pageCount: { type: Number, attribute: "page-count" },
    siblingCount: { type: Number, attribute: "sibling-count" },
    showEdges: { type: Boolean, attribute: "show-edges" },
    label: { type: String },
    disabled: { type: Boolean },
    size: { type: String, reflect: true },
  };

  declare page: number;
  declare pageCount: number;
  declare siblingCount: number;
  declare showEdges: boolean;
  declare label: string;
  declare disabled: boolean;
  declare size: string;

  constructor() {
    super();
    this.page = 1;
    this.pageCount = 1;
    this.siblingCount = 1;
    this.showEdges = true;
    this.label = "Pagination";
    this.disabled = false;
    this.size = "md";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: block;
      }

      .list {
        display: flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .item {
        display: inline-flex;
        margin: 0;
        padding: 0;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-inline-size: var(--anga-control-height, 2.25rem);
        block-size: var(--anga-control-height, 2.25rem);
        padding-block: 0;
        padding-inline: var(--anga-space-2, 0.5rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }

      .button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .button:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .button:disabled {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: not-allowed;
        opacity: 0.55;
      }

      .current {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, oklch(1 0 0));
        font-weight: 600;
      }

      .current:hover:not(:disabled) {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      @media (forced-colors: active) {
        .current {
          background: Highlight;
          border-color: Highlight;
          color: HighlightText;
          forced-color-adjust: none;
        }
      }

      .ellipsis {
        align-items: center;
        justify-content: center;
        min-inline-size: var(--anga-control-height, 2.25rem);
        block-size: var(--anga-control-height, 2.25rem);
      }

      .ellipsis-mark {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        user-select: none;
      }

      :host([size="sm"]) .button,
      :host([size="sm"]) .ellipsis {
        min-inline-size: var(--anga-control-height-sm, 2rem);
        block-size: var(--anga-control-height-sm, 2rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }
    `,
  ];

  override willUpdate(): void {
    const count = countOf(this.pageCount);
    const next = pageOf(this.page, count);
    if (next !== this.page) this.page = next;
  }

  private goTo(target: number): void {
    if (this.disabled) return;
    const count = countOf(this.pageCount);
    const next = pageOf(target, count);
    if (next === this.page) return;
    this.page = next;
    this.emit("change", { page: next });
  }

  override render() {
    const count = countOf(this.pageCount);
    const page = pageOf(this.page, count);
    const items = pageItems(page, count, this.siblingCount);
    const hasEllipsis = items.includes("ellipsis");

    return html`
      <nav part="root" class="root" aria-label=${this.label || message("pagination")}>
        <ul part="list" class="list">
          <li part="item" class="item" ?hidden=${!this.showEdges}>
            <button
              part="button first"
              class="button"
              type="button"
              aria-label=${message("firstPage")}
              ?disabled=${this.disabled || page <= 1}
              @click=${() => this.goTo(1)}
            >
              «
            </button>
          </li>
          <li part="item" class="item">
            <button
              part="button previous"
              class="button"
              type="button"
              aria-label=${message("previousPage")}
              ?disabled=${this.disabled || page <= 1}
              @click=${() => this.goTo(page - 1)}
            >
              ‹
            </button>
          </li>
          ${items.map((item) =>
            item === "ellipsis"
              ? html`
                  <li part="item ellipsis" class="item ellipsis" aria-hidden="true">
                    <span part="ellipsis" class="ellipsis-mark">…</span>
                  </li>
                `
              : html`
                  <li part="item" class="item">
                    <button
                      part="button${item === page ? " current" : ""}"
                      class="button${item === page ? " current" : ""}"
                      type="button"
                      aria-current=${item === page ? "page" : nothing}
                      ?disabled=${this.disabled}
                      @click=${() => this.goTo(item)}
                    >
                      ${item}
                    </button>
                  </li>
                `,
          )}
          <li part="item" class="item">
            <button
              part="button next"
              class="button"
              type="button"
              aria-label=${message("nextPage")}
              ?disabled=${this.disabled || page >= count}
              @click=${() => this.goTo(page + 1)}
            >
              ›
            </button>
          </li>
          <li part="item" class="item" ?hidden=${!this.showEdges}>
            <button
              part="button last"
              class="button"
              type="button"
              aria-label=${message("lastPage")}
              ?disabled=${this.disabled || page >= count}
              @click=${() => this.goTo(count)}
            >
              »
            </button>
          </li>
          ${
            hasEllipsis
              ? nothing
              : html`
                  <li part="item ellipsis" class="item ellipsis" hidden aria-hidden="true">
                    <span part="ellipsis" class="ellipsis-mark">…</span>
                  </li>
                `
          }
        </ul>
      </nav>
    `;
  }
}

defineElement("anga-pagination", AngaPagination);
