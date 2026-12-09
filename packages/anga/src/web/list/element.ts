import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { listManifest } from "./manifest.ts";

export interface ListItem {
  id: string;
  title: string;
  description?: string;
  meta?: string;
  href?: string;
  disabled?: boolean;
  selected?: boolean;
}

type SelectionMode = "none" | "single" | "multiple";

function normalizeMode(mode: string): SelectionMode {
  return mode === "single" || mode === "multiple" ? mode : "none";
}

/** A list of rows. Links, buttons and native selection controls do the work. */
export class AngaList extends AngaElement {
  static override manifest = listManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    selectionMode: { type: String, attribute: "selection-mode", reflect: true },
    selected: { type: Array, attribute: false },
    bordered: { type: Boolean, reflect: true },
    dense: { type: Boolean, reflect: true },
    label: { type: String },
  };

  declare items: ListItem[];
  declare selectionMode: SelectionMode;
  declare selected: string[];
  declare bordered: boolean;
  declare dense: boolean;
  declare label: string;

  private readonly groupName: string;

  constructor() {
    super();
    this.groupName = nextId("anga-list");
    this.items = [];
    this.selectionMode = "none";
    this.selected = [];
    this.bordered = false;
    this.dense = false;
    this.label = "List";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: block;
        min-inline-size: 0;
      }

      .list {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        list-style: none;
        overflow: hidden;
      }

      :host([bordered]) .list {
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
      }

      .item {
        display: flex;
        align-items: center;
        min-inline-size: 0;
      }

      :host([bordered]) .item + .item {
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .item[data-selected="true"] {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .row {
        display: flex;
        flex: 1;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
        padding-block: var(--anga-space-3, 0.75rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        border: 0;
        background: transparent;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        text-align: start;
        text-decoration: none;
        cursor: pointer;
      }

      :host([bordered]) .row {
        padding-inline: var(--anga-space-3, 0.75rem);
      }

      :host([dense]) .row {
        padding-block: var(--anga-space-2, 0.5rem);
        padding-inline: var(--anga-space-2, 0.5rem);
      }

      div.row {
        cursor: default;
      }

      .row:hover {
        background: color-mix(
          in oklab,
          var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5)) 60%,
          transparent
        );
      }

      :host([bordered]) .row:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .row:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: -2px;
      }

      .item[data-disabled="true"] .row,
      .item[data-disabled="true"] .action {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .item[data-disabled="true"] .row:hover {
        background: transparent;
      }

      .content {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.1rem;
        min-inline-size: 0;
      }

      .title {
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.4;
        overflow-wrap: anywhere;
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
      }

      .meta {
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.4;
        white-space: nowrap;
      }

      .action {
        display: inline-flex;
        flex: none;
        align-items: center;
        padding-inline-end: var(--anga-space-3, 0.75rem);
      }

      :host([dense]) .action {
        padding-inline-end: var(--anga-space-2, 0.5rem);
      }

      .action input {
        margin: 0;
        accent-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        cursor: pointer;
      }

      .empty {
        padding-block: var(--anga-space-3, 0.75rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private get mode(): SelectionMode {
    return normalizeMode(this.selectionMode);
  }

  private get rows(): ListItem[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  private get selectedIds(): string[] {
    return Array.isArray(this.selected) ? this.selected : [];
  }

  private isSelected(id: string): boolean {
    return this.selectedIds.includes(id);
  }

  private toggle(id: string): void {
    const mode = this.mode;
    if (mode === "none") return;

    const current = this.selectedIds;
    let next: string[];
    if (mode === "multiple") {
      next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
    } else {
      next = [id];
    }

    this.selected = next;
    this.requestUpdate();
    this.emit("select", { selected: [...next] });
  }

  private onRowClick = (item: ListItem, event: MouseEvent): void => {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (!item.href) this.toggle(item.id);
  };

  private onControlChange = (item: ListItem): void => {
    this.toggle(item.id);
  };

  private renderRow(item: ListItem, selectable: boolean, selected: boolean) {
    const content = html`
      <span part="content" class="content">
        <span part="title" class="title">${item.title}</span>
        <span part="description" class="description" ?hidden=${!item.description}>
          ${item.description}
        </span>
        <span part="meta" class="meta" ?hidden=${!item.meta}>${item.meta}</span>
      </span>
    `;

    if (item.href) {
      return html`
        <a
          class="row"
          href=${item.href}
          aria-disabled=${item.disabled ? "true" : nothing}
          @click=${(event: MouseEvent) => this.onRowClick(item, event)}
        >
          ${content}
        </a>
      `;
    }

    if (selectable) {
      return html`
        <button
          class="row"
          type="button"
          ?disabled=${item.disabled}
          aria-pressed=${this.mode === "multiple" ? String(selected) : nothing}
          @click=${(event: MouseEvent) => this.onRowClick(item, event)}
        >
          ${content}
        </button>
      `;
    }

    return html`<div class="row">${content}</div>`;
  }

  override render() {
    const rows = this.rows;
    const selectable = this.mode !== "none";

    return html`
      <div part="root" class="root">
        <ul part="list" class="list" aria-label=${this.label || nothing}>
          ${rows.map((item) => {
            const selected = this.isSelected(item.id);
            return html`
              <li
                part="item"
                class="item"
                data-selected=${String(selected)}
                data-disabled=${String(Boolean(item.disabled))}
              >
                ${this.renderRow(item, selectable, selected)}
                <span part="action" class="action" ?hidden=${!selectable}>
                  <input
                    type=${this.mode === "multiple" ? "checkbox" : "radio"}
                    name=${this.groupName}
                    .checked=${selected}
                    ?disabled=${item.disabled}
                    aria-label=${`Select ${item.title}`}
                    @change=${() => this.onControlChange(item)}
                  />
                </span>
              </li>
            `;
          })}
          <li part="empty" class="empty" ?hidden=${rows.length > 0}>${this.label} is empty.</li>
        </ul>
      </div>
    `;
  }
}

defineElement("anga-list", AngaList);
