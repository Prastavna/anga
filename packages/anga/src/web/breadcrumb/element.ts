import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { breadcrumbManifest } from "./manifest.ts";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

type VisibleEntry = { kind: "item"; item: BreadcrumbItem } | { kind: "ellipsis" };

/** Resolve the current item and collapse the middle when maxItems is set. */
function visibleEntries(items: BreadcrumbItem[], maxItems: number): VisibleEntry[] {
  const explicit = items.findIndex((item) => item.current === true);
  const currentIndex = explicit >= 0 ? explicit : items.length - 1;
  const resolved = items.map((item, index) => ({
    ...item,
    current: index === currentIndex,
  }));

  const limit = Number.isFinite(maxItems) ? Math.max(0, Math.floor(maxItems)) : 0;
  if (limit === 0 || resolved.length <= limit || resolved.length <= 2) {
    return resolved.map((item) => ({ kind: "item", item }));
  }

  const visibleLimit = Math.max(3, limit);
  const tail = Math.max(1, visibleLimit - 2);
  return [
    { kind: "item", item: resolved[0] },
    { kind: "ellipsis" },
    ...resolved.slice(resolved.length - tail).map((item) => ({ kind: "item" as const, item })),
  ];
}

/** A breadcrumb trail with links, a current item and optional collapsing. */
export class AngaBreadcrumb extends AngaElement {
  static override manifest = breadcrumbManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    label: { type: String },
    separator: { type: String },
    maxItems: { type: Number, attribute: "max-items" },
  };

  declare items: BreadcrumbItem[];
  declare label: string;
  declare separator: string;
  declare maxItems: number;

  constructor() {
    super();
    this.items = [];
    this.label = "Breadcrumb";
    this.separator = "/";
    this.maxItems = 0;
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

      .list {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        margin: 0;
        padding: 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        list-style: none;
      }

      .item {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      .link {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        text-decoration: underline;
        text-underline-offset: 0.15em;
        border-radius: var(--anga-radius-sm, 0);
      }

      .link:hover {
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .link:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .current {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-weight: 600;
      }

      .text {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .separator {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        user-select: none;
      }

      .ellipsis {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      @media (forced-colors: active) {
        .link {
          color: LinkText;
        }
      }
    `,
  ];

  override render() {
    const entries = visibleEntries(this.items, this.maxItems);

    return html`
      <nav part="root" class="root" aria-label=${this.label || "Breadcrumb"}>
        <ol part="list" class="list">
          ${entries.map((entry, index) => {
            const trailing =
              index < entries.length - 1
                ? html`<span part="separator" class="separator" aria-hidden="true"
                    >${this.separator}</span
                  >`
                : nothing;

            if (entry.kind === "ellipsis") {
              return html`
                <li part="item ellipsis" class="item ellipsis" aria-hidden="true">
                  <span part="ellipsis">…</span>
                  ${trailing}
                </li>
              `;
            }

            const item = entry.item;
            return html`
              <li part="item" class="item">
                ${
                  item.current
                    ? html`<span part="current" class="current" aria-current="page"
                        >${item.label}</span
                      >`
                    : item.href
                      ? html`<a part="link" class="link" href=${item.href}>${item.label}</a>`
                      : html`<span class="text">${item.label}</span>`
                }
                ${trailing}
              </li>
            `;
          })}
          <li part="item" class="item" hidden aria-hidden="true">
            <span part="link" class="link" hidden></span>
            <span part="current" class="current" hidden></span>
            <span part="separator" class="separator" hidden></span>
            <span part="ellipsis" hidden></span>
          </li>
        </ol>
      </nav>
    `;
  }
}

defineElement("anga-breadcrumb", AngaBreadcrumb);
