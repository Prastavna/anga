import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { tableManifest } from "./manifest.ts";

export type { ColumnAlign, SortDirection, TableColumn, TableRow } from "./model.ts";
import {
  ariaSortFor,
  cellText,
  cycleSort,
  normalizeDirection,
  rowKeyOf,
  type TableColumn,
  type TableRow,
} from "./model.ts";

/** A table with a caption, sortable headers, optional selection and an empty row. */
export class AngaTable extends AngaElement {
  static override manifest = tableManifest;

  static override properties = {
    caption: { type: String },
    columns: { type: Array, attribute: false },
    rows: { type: Array, attribute: false },
    rowKey: { type: String, attribute: "row-key" },
    striped: { type: Boolean, reflect: true },
    dense: { type: Boolean, reflect: true },
    stickyHeader: { type: Boolean, attribute: "sticky-header", reflect: true },
    selectable: { type: Boolean, reflect: true },
    selected: { type: Array, attribute: false },
    sortKey: { type: String, attribute: "sort-key" },
    sortDirection: { type: String, attribute: "sort-direction" },
    emptyText: { type: String, attribute: "empty-text" },
  };

  declare caption: string;
  declare columns: TableColumn[];
  declare rows: TableRow[];
  declare rowKey: string;
  declare striped: boolean;
  declare dense: boolean;
  declare stickyHeader: boolean;
  declare selectable: boolean;
  declare selected: string[];
  declare sortKey: string;
  declare sortDirection: string;
  declare emptyText: string;

  constructor() {
    super();
    this.caption = "";
    this.columns = [];
    this.rows = [];
    this.rowKey = "id";
    this.striped = false;
    this.dense = false;
    this.stickyHeader = false;
    this.selectable = false;
    this.selected = [];
    this.sortKey = "";
    this.sortDirection = "";
    this.emptyText = "No rows";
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

      .root {
        inline-size: 100%;
        overflow: auto;
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
      }

      .table {
        inline-size: 100%;
        border-collapse: collapse;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-variant-numeric: tabular-nums;
        text-align: start;
      }

      .caption {
        padding-block: var(--anga-space-2, 0.5rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        text-align: start;
      }

      .head-cell,
      .cell {
        padding-block: var(--anga-space-3, 0.75rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        text-align: start;
        vertical-align: middle;
      }

      .head-cell {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        white-space: nowrap;
      }

      :host([dense]) .head-cell,
      :host([dense]) .cell {
        padding-block: var(--anga-space-1, 0.25rem);
        padding-inline: var(--anga-space-2, 0.5rem);
      }

      :host([striped]) .tbody .row:nth-child(even) .cell {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      :host([sticky-header]) .head-cell {
        position: sticky;
        inset-block-start: 0;
        z-index: var(--anga-z-sticky, 10);
        background: var(--anga-color-bg, oklch(1 0 0));
      }

      .sort {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        min-block-size: 1.5rem;
        margin: 0;
        padding: 0;
        background: none;
        border: 0;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-transform: inherit;
        cursor: pointer;
      }

      .sort:hover {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      .sort:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .indicator {
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .align-center {
        text-align: center;
      }

      .align-end {
        text-align: end;
      }

      .select-cell {
        inline-size: var(--anga-control-height, 2.25rem);
        text-align: center;
      }

      .checkbox {
        inline-size: 1rem;
        block-size: 1rem;
        margin: 0;
        accent-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        cursor: pointer;
      }

      .row {
        cursor: default;
      }

      .empty {
        padding-block: var(--anga-space-6, 1.5rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        text-align: center;
      }

      @media print {
        thead {
          display: table-header-group;
        }

        tr {
          break-inside: avoid;
        }
      }
    `,
  ];

  private get keys(): string[] {
    return this.rows.map((row, index) => rowKeyOf(row, this.rowKey, index));
  }

  private get allSelected(): boolean {
    const keys = this.keys;
    return keys.length > 0 && keys.every((key) => this.selected.includes(key));
  }

  private get someSelected(): boolean {
    return this.keys.some((key) => this.selected.includes(key));
  }

  private isSelected(key: string): boolean {
    return this.selected.includes(key);
  }

  private onSort = (event: Event, key: string): void => {
    event.stopPropagation();
    const next = cycleSort(key, this.sortKey, this.sortDirection);
    this.sortKey = next.key;
    this.sortDirection = next.direction;
    this.emit("sort", { key, direction: next.direction });
  };

  private onSelectAll = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const keys = this.keys;
    this.selected = input.checked ? [...keys] : [];
    this.emit("select", { selected: this.selected });
  };

  private onSelectRow = (event: Event, index: number): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const key = rowKeyOf(this.rows[index], this.rowKey, index);
    const next = new Set(this.selected);
    if (input.checked) next.add(key);
    else next.delete(key);
    this.selected = [...next];
    this.emit("select", { selected: this.selected });
  };

  private onRowClick = (event: MouseEvent, index: number): void => {
    const target = event.target as HTMLElement;
    if (target.closest("input, button, a")) return;
    const row = this.rows[index];
    this.emit("row-click", {
      key: rowKeyOf(row, this.rowKey, index),
      row,
      index,
    });
  };

  override render() {
    const hasColumns = this.columns.length > 0;
    const hasRows = this.rows.length > 0;
    const direction = normalizeDirection(this.sortDirection);
    const columnCount = Math.max(1, this.columns.length + (this.selectable ? 1 : 0));

    return html`
      <div part="root" class="root">
        <table part="table" class="table">
          <caption part="caption" class="caption" ?hidden=${!this.caption}>
            ${this.caption}
          </caption>
          <thead part="thead" class="thead" ?hidden=${!hasColumns}>
            <tr part="row" class="head-row" ?hidden=${!hasColumns}>
              <th
                part="header-cell"
                class="head-cell select-cell"
                scope="col"
                ?hidden=${!this.selectable}
              >
                <input
                  part="checkbox"
                  class="checkbox"
                  type="checkbox"
                  aria-label=${message("selectAllRows")}
                  .checked=${this.allSelected}
                  .indeterminate=${this.someSelected && !this.allSelected}
                  ?disabled=${!hasRows}
                  @change=${this.onSelectAll}
                />
              </th>
              ${this.columns.map(
                (column) => html`
                  <th
                    part="header-cell"
                    class="head-cell align-${column.align ?? "start"}"
                    scope="col"
                    style=${column.width ? `inline-size: ${column.width}` : nothing}
                    aria-sort=${ariaSortFor(column.key, this.sortKey, direction) ?? nothing}
                  >
                    ${
                      column.sortable
                        ? html`
                            <button
                              part="sort"
                              class="sort"
                              type="button"
                              @click=${(event: Event) => this.onSort(event, column.key)}
                            >
                              <span>${column.label}</span>
                              <span class="indicator" aria-hidden="true"
                                >${indicatorFor(column.key, this.sortKey, direction)}</span
                              >
                            </button>
                          `
                        : html`<span>${column.label}</span>`
                    }
                  </th>
                `,
              )}
              <th part="header-cell" class="head-cell" hidden aria-hidden="true">
                <button part="sort" class="sort" type="button" tabindex="-1" hidden></button>
              </th>
            </tr>
          </thead>
          <tbody part="tbody" class="tbody">
            ${this.rows.map((row, index) => {
              const key = rowKeyOf(row, this.rowKey, index);
              return html`
                <tr
                  part="row"
                  class="row"
                  @click=${(event: MouseEvent) => this.onRowClick(event, index)}
                >
                  <td part="cell" class="cell select-cell" ?hidden=${!this.selectable}>
                    <input
                      part="checkbox"
                      class="checkbox"
                      type="checkbox"
                      aria-label=${message("selectRow", { index: index + 1 })}
                      .checked=${this.isSelected(key)}
                      @change=${(event: Event) => this.onSelectRow(event, index)}
                    />
                  </td>
                  ${this.columns.map(
                    (column) => html`
                      <td part="cell" class="cell align-${column.align ?? "start"}">
                        ${cellText(row[column.key])}
                      </td>
                    `,
                  )}
                  <td part="cell" class="cell" hidden></td>
                </tr>
              `;
            })}
            <tr part="row" class="row empty-row" ?hidden=${hasRows}>
              <td part="cell empty" class="cell empty" colspan=${columnCount}>${this.emptyText}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }
}

function indicatorFor(key: string, sortKey: string, direction: string): string {
  if (key !== sortKey) return "";
  if (direction === "asc") return "↑";
  if (direction === "desc") return "↓";
  return "";
}

defineElement("anga-table", AngaTable);
