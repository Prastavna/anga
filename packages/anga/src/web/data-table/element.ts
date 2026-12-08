import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { dataTableManifest } from "./manifest.ts";

export type { ColumnAlign, SortDirection, TableColumn, TableRow } from "../table/model.ts";
import {
  ariaSortFor,
  cellText,
  clampPage,
  compareValues,
  cycleSort,
  normalizeDirection,
  pageCountFor,
  rowKeyOf,
  type TableColumn,
  type TableRow,
} from "../table/model.ts";

interface Entry {
  row: TableRow;
  index: number;
}

/** A table with search, sorting, paging and row selection. */
export class AngaDataTable extends AngaElement {
  static override manifest = dataTableManifest;

  static override properties = {
    columns: { type: Array, attribute: false },
    rows: { type: Array, attribute: false },
    rowKey: { type: String, attribute: "row-key" },
    selectable: { type: Boolean, reflect: true },
    selected: { type: Array, attribute: false },
    sortKey: { type: String, attribute: "sort-key" },
    sortDirection: { type: String, attribute: "sort-direction" },
    pageSize: { type: Number, attribute: "page-size" },
    page: { type: Number },
    searchable: { type: Boolean, reflect: true },
    searchPlaceholder: { type: String, attribute: "search-placeholder" },
    emptyText: { type: String, attribute: "empty-text" },
    caption: { type: String },
  };

  declare columns: TableColumn[];
  declare rows: TableRow[];
  declare rowKey: string;
  declare selectable: boolean;
  declare selected: string[];
  declare sortKey: string;
  declare sortDirection: string;
  declare pageSize: number;
  declare page: number;
  declare searchable: boolean;
  declare searchPlaceholder: string;
  declare emptyText: string;
  declare caption: string;

  private readonly searchId = nextId("anga-data-table-search");
  private query = "";

  constructor() {
    super();
    this.columns = [];
    this.rows = [];
    this.rowKey = "id";
    this.selectable = false;
    this.selected = [];
    this.sortKey = "";
    this.sortDirection = "";
    this.pageSize = 10;
    this.page = 1;
    this.searchable = false;
    this.searchPlaceholder = "Search";
    this.emptyText = "No rows";
    this.caption = "";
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
        display: flex;
        flex-direction: column;
        inline-size: 100%;
        overflow: hidden;
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
      }

      .toolbar {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-3, 0.75rem);
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .search {
        inline-size: min(18rem, 100%);
        block-size: var(--anga-control-height, 2.25rem);
        padding-block: 0;
        padding-inline: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .search:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .content {
        overflow: auto;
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

      .empty {
        padding-block: var(--anga-space-6, 1.5rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        text-align: center;
      }

      .footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--anga-space-3, 0.75rem);
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .pagination {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      .status {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .page-button {
        block-size: var(--anga-control-height-sm, 2rem);
        padding-block: 0;
        padding-inline: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
      }

      .page-button:hover:not(:disabled) {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .page-button:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .page-button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }
    `,
  ];

  private get pageSizeValue(): number {
    return Number.isFinite(this.pageSize) && this.pageSize > 0 ? Math.floor(this.pageSize) : 1;
  }

  private entries(): Entry[] {
    const needle = this.query.trim().toLowerCase();
    const entries = this.rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => {
        if (!needle) return true;
        return this.columns.some((column) =>
          cellText(row[column.key]).toLowerCase().includes(needle),
        );
      });

    const direction = normalizeDirection(this.sortDirection);
    if (this.sortKey && direction) {
      entries.sort((left, right) => {
        const result = compareValues(left.row[this.sortKey], right.row[this.sortKey]);
        return direction === "asc" ? result : -result;
      });
    }
    return entries;
  }

  private pageInfo(): { entries: Entry[]; pageCount: number; page: number; visible: Entry[] } {
    const entries = this.entries();
    const pageCount = pageCountFor(entries.length, this.pageSizeValue);
    const page = clampPage(this.page, pageCount);
    const start = (page - 1) * this.pageSizeValue;
    return {
      entries,
      pageCount,
      page,
      visible: entries.slice(start, start + this.pageSizeValue),
    };
  }

  override willUpdate(): void {
    const count = pageCountFor(this.entries().length, this.pageSizeValue);
    const next = clampPage(this.page, count);
    if (next !== this.page) this.page = next;
  }

  private onSearch = (event: Event): void => {
    this.query = (event.target as HTMLInputElement).value;
    this.page = 1;
    this.requestUpdate();
  };

  private onSort = (event: Event, key: string): void => {
    event.stopPropagation();
    const next = cycleSort(key, this.sortKey, this.sortDirection);
    this.sortKey = next.key;
    this.sortDirection = next.direction;
    this.emit("sort", { key, direction: next.direction });
  };

  private entriesSelected(entries: Entry[]): boolean {
    return (
      entries.length > 0 &&
      entries.every(({ row, index }) => this.selected.includes(rowKeyOf(row, this.rowKey, index)))
    );
  }

  private onSelectAll = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const entries = this.entries();
    const keys = entries.map(({ row, index }) => rowKeyOf(row, this.rowKey, index));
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

  private goTo(page: number): void {
    const count = pageCountFor(this.entries().length, this.pageSizeValue);
    const next = clampPage(page, count);
    this.page = next;
    this.emit("page", { page: next, pageCount: count });
  }

  override render() {
    const info = this.pageInfo();
    const hasColumns = this.columns.length > 0;
    const hasRows = info.visible.length > 0;
    const direction = normalizeDirection(this.sortDirection);
    const allSelected = this.entriesSelected(info.entries);
    const someSelected = info.entries.some(({ row, index }) =>
      this.selected.includes(rowKeyOf(row, this.rowKey, index)),
    );
    const columnCount = Math.max(1, this.columns.length + (this.selectable ? 1 : 0));

    return html`
      <div part="root" class="root">
        <div part="toolbar" class="toolbar" ?hidden=${!this.searchable}>
          <label class="visually-hidden" for=${this.searchId}>Search rows</label>
          <input
            part="search"
            id=${this.searchId}
            class="search"
            type="search"
            aria-label="Search rows"
            placeholder=${this.searchPlaceholder}
            .value=${this.query}
            ?hidden=${!this.searchable}
            @input=${this.onSearch}
          />
        </div>
        <div class="content">
          <table part="table" class="table">
            <caption class="caption" ?hidden=${!this.caption}>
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
                    aria-label="Select all rows"
                    .checked=${allSelected}
                    .indeterminate=${someSelected && !allSelected}
                    ?disabled=${info.entries.length === 0}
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
              ${info.visible.map(({ row, index }) => {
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
                        aria-label="Select row ${index + 1}"
                        .checked=${this.selected.includes(key)}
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
                <td part="cell empty" class="cell empty" colspan=${columnCount}>
                  ${this.emptyText}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div part="footer" class="footer">
          <div part="pagination" class="pagination">
            <button
              class="page-button"
              type="button"
              aria-label="Previous page"
              ?disabled=${info.page <= 1}
              @click=${() => this.goTo(info.page - 1)}
            >
              Previous
            </button>
            <span class="status" aria-live="polite">Page ${info.page} of ${info.pageCount}</span>
            <button
              class="page-button"
              type="button"
              aria-label="Next page"
              ?disabled=${info.page >= info.pageCount}
              @click=${() => this.goTo(info.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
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

defineElement("anga-data-table", AngaDataTable);
