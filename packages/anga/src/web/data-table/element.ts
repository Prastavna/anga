import { css, html, nothing, type TemplateResult } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { dataTableManifest } from "./manifest.ts";

export type { ColumnAlign, SortDirection, TableColumn, TableRow } from "../table/model.ts";
export type { AggregateOperation } from "../table/model.ts";
import {
  aggregateNumbers,
  ariaSortFor,
  cellText,
  clampPage,
  compareValues,
  cycleSort,
  normalizeDirection,
  pageCountFor,
  rowKeyOf,
  type AggregateOperation,
  type TableColumn,
  type TableRow,
} from "../table/model.ts";

interface Entry {
  row: TableRow;
  index: number;
}

interface WindowRange {
  start: number;
  end: number;
  top: number;
  bottom: number;
}

interface GroupInfo {
  label: string;
  count: number;
  numbers: Record<string, number[]>;
}

/** 4rem at the default root size. */
const MIN_COLUMN_WIDTH = 64;
const DEFAULT_ROW_HEIGHT = 40;
const DEFAULT_VIEWPORT_HEIGHT = 320;
const OVERSCAN = 3;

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
    filterable: { type: Boolean, reflect: true },
    filters: { type: Object, attribute: false },
    emptyText: { type: String, attribute: "empty-text" },
    caption: { type: String },
    loading: { type: Boolean, reflect: true },
    error: { type: String },
    rowCount: { type: Number, attribute: "row-count" },
    serverSide: { type: Boolean, attribute: "server-side", reflect: true },
    hiddenColumns: { type: Array, attribute: false },
    columnToggle: { type: Boolean, attribute: "column-toggle", reflect: true },
    resizableColumns: { type: Boolean, attribute: "resizable-columns", reflect: true },
    columnWidths: { type: Object, attribute: false },
    stickyFirstColumn: { type: Boolean, attribute: "sticky-first-column", reflect: true },
    groupBy: { type: String, attribute: "group-by" },
    aggregations: { type: Object, attribute: false },
    virtual: { type: Boolean, reflect: true },
    rowHeight: { type: Number, attribute: "row-height" },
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
  declare filterable: boolean;
  declare filters: Record<string, string>;
  declare emptyText: string;
  declare caption: string;
  declare loading: boolean;
  declare error: string;
  declare rowCount: number;
  declare serverSide: boolean;
  declare hiddenColumns: string[];
  declare columnToggle: boolean;
  declare resizableColumns: boolean;
  declare columnWidths: Record<string, number>;
  declare stickyFirstColumn: boolean;
  declare groupBy: string;
  declare aggregations: Record<string, AggregateOperation>;
  declare virtual: boolean;
  declare rowHeight: number;

  private readonly searchId = nextId("anga-data-table-search");
  private query = "";
  private widths: Record<string, number> = {};
  private virtualScrollTop = 0;
  private viewportHeight = DEFAULT_VIEWPORT_HEIGHT;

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
    this.filterable = false;
    this.filters = {};
    this.emptyText = "No rows";
    this.caption = "";
    this.loading = false;
    this.error = "";
    this.rowCount = 0;
    this.serverSide = false;
    this.hiddenColumns = [];
    this.columnToggle = false;
    this.resizableColumns = false;
    this.columnWidths = {};
    this.stickyFirstColumn = false;
    this.groupBy = "";
    this.aggregations = {};
    this.virtual = false;
    this.rowHeight = DEFAULT_ROW_HEIGHT;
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
        position: relative;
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

      .column-toggle {
        position: relative;
        margin-inline-start: auto;
      }

      .column-toggle summary {
        display: inline-flex;
        align-items: center;
        min-block-size: var(--anga-control-height, 2.25rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
        list-style: none;
      }

      .column-toggle summary::-webkit-details-marker {
        display: none;
      }

      .column-menu {
        position: absolute;
        inset-block-start: calc(100% + var(--anga-space-1, 0.25rem));
        inset-inline-end: 0;
        z-index: var(--anga-z-dropdown, 100);
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 10rem;
        padding: var(--anga-space-2, 0.5rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        box-shadow: 0 8px 24px oklch(0 0 0 / 0.12);
      }

      .column-option {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
      }

      .loading {
        position: absolute;
        inset: 0;
        z-index: var(--anga-z-overlay, 200);
        display: grid;
        place-items: center;
        padding: var(--anga-space-3, 0.75rem);
        background: color-mix(in oklab, var(--anga-color-bg, oklch(1 0 0)) 70%, transparent);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .error {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--anga-space-3, 0.75rem);
        padding: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .content {
        overflow: auto;
      }

      .content.virtual {
        max-block-size: 20rem;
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
        position: relative;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .filter-row .head-cell {
        padding-block: var(--anga-space-1, 0.25rem);
      }

      .filter-input {
        inline-size: 100%;
        min-inline-size: 6rem;
        block-size: var(--anga-control-height-sm, 2rem);
        padding-inline: var(--anga-space-2, 0.5rem);
        background: var(--anga-color-bg, oklch(1 0 0));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 400;
        letter-spacing: normal;
        text-transform: none;
      }

      .filter-input:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .sticky {
        position: sticky;
        inset-inline-start: 0;
        z-index: var(--anga-z-sticky, 10);
        background: var(--anga-color-bg, oklch(1 0 0));
      }

      .group-cell {
        padding-block: var(--anga-space-2, 0.5rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        text-align: start;
      }

      .group-count {
        margin-inline-start: var(--anga-space-2, 0.5rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 400;
      }

      .group-summary .cell {
        background: color-mix(
          in oklab,
          var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5)) 60%,
          var(--anga-color-bg, oklch(1 0 0))
        );
        font-weight: 600;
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

      .sort:hover:not(:disabled) {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
      }

      .sort:disabled {
        cursor: not-allowed;
        opacity: 0.55;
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

      .resizer {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        inline-size: var(--anga-space-2, 0.5rem);
        cursor: col-resize;
        touch-action: none;
      }

      .resizer::after {
        content: "";
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        inline-size: var(--anga-border-width, 1px);
        background: var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .resizer:hover::after {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .resizer:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, color-mix(in oklab, currentColor 40%, transparent));
        outline-offset: var(--anga-focus-ring-offset, 0);
      }

      .spacer-cell {
        padding: 0;
        border: 0;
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

  private get pageSizeValue(): number {
    return Number.isFinite(this.pageSize) && this.pageSize > 0 ? Math.floor(this.pageSize) : 1;
  }

  private get rowHeightValue(): number {
    return Number.isFinite(this.rowHeight) && this.rowHeight > 0
      ? this.rowHeight
      : DEFAULT_ROW_HEIGHT;
  }

  private visibleColumns(): TableColumn[] {
    const hidden = this.hiddenColumns ?? [];
    return this.columns.filter((column) => !hidden.includes(column.key));
  }

  private entries(): Entry[] {
    if (this.serverSide) {
      return this.rows.map((row, index) => ({ row, index }));
    }

    const needle = this.query.trim().toLowerCase();
    const filters = this.activeFilters();
    const entries = this.rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => {
        if (
          needle &&
          !this.columns.some((column) => cellText(row[column.key]).toLowerCase().includes(needle))
        ) {
          return false;
        }
        return filters.every(([key, value]) => cellText(row[key]).toLowerCase().includes(value));
      });

    const direction = normalizeDirection(this.sortDirection);
    if (this.sortKey && direction) {
      entries.sort((left, right) => {
        const result = compareValues(left.row[this.sortKey], right.row[this.sortKey]);
        return direction === "asc" ? result : -result;
      });
    }
    if (this.groupBy) {
      // The column sort runs first; this stable sort then makes the group the
      // primary order while keeping the column order inside each group.
      entries.sort((left, right) => compareValues(left.row[this.groupBy], right.row[this.groupBy]));
    }
    return entries;
  }

  private serverRowCount(): number {
    return this.rowCount > 0 ? this.rowCount : this.rows.length;
  }

  /** Trimmed, non-empty column filters as [key, lowercase needle] pairs. */
  private activeFilters(): Array<[string, string]> {
    return Object.entries(this.filters ?? {})
      .map(([key, value]): [string, string] => [
        key,
        String(value ?? "")
          .trim()
          .toLowerCase(),
      ])
      .filter(([, value]) => value.length > 0);
  }

  private filterableColumns(): TableColumn[] {
    return this.visibleColumns().filter((column) => this.filterable || column.filterable === true);
  }

  /** Grouping is local; server-side pages arrive already grouped. */
  private groupingActive(): boolean {
    return Boolean(this.groupBy) && !this.serverSide;
  }

  private groupLabel(entry: Entry): string {
    return cellText(entry.row[this.groupBy]) || message("noValue");
  }

  private groupsFor(entries: Entry[]): Map<string, GroupInfo> {
    const groups = new Map<string, GroupInfo>();
    const aggregations = Object.entries(this.aggregations ?? {});
    for (const entry of entries) {
      const label = this.groupLabel(entry);
      let group = groups.get(label);
      if (!group) {
        group = { label, count: 0, numbers: {} };
        groups.set(label, group);
      }
      group.count += 1;
      for (const [key] of aggregations) {
        const value = entry.row[key];
        if (typeof value === "number" && Number.isFinite(value)) {
          (group.numbers[key] ??= []).push(value);
        }
      }
    }
    return groups;
  }

  private aggregateValue(
    group: GroupInfo,
    key: string,
    operation: AggregateOperation,
  ): number | "" {
    if (operation === "count") return group.count;
    return aggregateNumbers(group.numbers[key] ?? [], operation);
  }

  private aggregateLabel(operation: AggregateOperation): string {
    switch (operation) {
      case "sum":
        return message("sum");
      case "avg":
        return message("average");
      case "min":
        return message("minimum");
      case "max":
        return message("maximum");
      default:
        return message("count");
    }
  }

  private pageInfo(): { entries: Entry[]; pageCount: number; page: number; visible: Entry[] } {
    const entries = this.entries();
    const total = this.serverSide ? this.serverRowCount() : entries.length;
    const pageCount = pageCountFor(total, this.pageSizeValue);
    const page = clampPage(this.page, pageCount);
    if (this.serverSide) {
      return { entries, pageCount, page, visible: entries };
    }
    const start = (page - 1) * this.pageSizeValue;
    return {
      entries,
      pageCount,
      page,
      visible: entries.slice(start, start + this.pageSizeValue),
    };
  }

  private windowFor(total: number): WindowRange {
    const rowHeight = this.rowHeightValue;
    const viewport = this.viewportHeight > 0 ? this.viewportHeight : DEFAULT_VIEWPORT_HEIGHT;
    const start = Math.max(
      0,
      Math.min(total, Math.floor(this.virtualScrollTop / rowHeight) - OVERSCAN),
    );
    const count = Math.ceil(viewport / rowHeight) + OVERSCAN * 2;
    const end = Math.max(start, Math.min(total, start + count));
    return {
      start,
      end,
      top: start * rowHeight,
      bottom: (total - end) * rowHeight,
    };
  }

  override willUpdate(): void {
    const total = this.serverSide ? this.serverRowCount() : this.entries().length;
    const count = pageCountFor(total, this.pageSizeValue);
    const next = clampPage(this.page, count);
    if (next !== this.page) this.page = next;
  }

  private emitQuery(): void {
    if (!this.serverSide) return;
    this.emit("query", {
      search: this.query,
      filters: { ...this.filters },
      sortKey: this.sortKey,
      sortDirection: this.sortDirection,
      page: this.page,
      pageSize: this.pageSizeValue,
    });
  }

  private onFilter = (event: Event, key: string): void => {
    event.stopPropagation();
    const value = (event.target as HTMLInputElement).value;
    this.filters = { ...this.filters, [key]: value };
    this.page = 1;
    this.emit("filter", { key, value, filters: { ...this.filters } });
    this.emitQuery();
  };

  private onSearch = (event: Event): void => {
    this.query = (event.target as HTMLInputElement).value;
    this.page = 1;
    this.requestUpdate();
    this.emitQuery();
  };

  private onSort = (event: Event, key: string): void => {
    event.stopPropagation();
    const next = cycleSort(key, this.sortKey, this.sortDirection);
    this.sortKey = next.key;
    this.sortDirection = next.direction;
    this.emit("sort", { key, direction: next.direction });
    this.emitQuery();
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
    const total = this.serverSide ? this.serverRowCount() : this.entries().length;
    const count = pageCountFor(total, this.pageSizeValue);
    const next = clampPage(page, count);
    this.page = next;
    this.emit("page", { page: next, pageCount: count });
    this.emitQuery();
  }

  private onToggleColumn = (event: Event, key: string): void => {
    event.stopPropagation();
    const checked = (event.target as HTMLInputElement).checked;
    const hidden = new Set(this.hiddenColumns);
    if (checked) hidden.delete(key);
    else hidden.add(key);
    this.hiddenColumns = [...hidden];
    this.emit("columns-change", { hiddenColumns: this.hiddenColumns });
  };

  private onRetry = (): void => {
    this.emit("retry");
  };

  private onScroll = (event: Event): void => {
    if (!this.virtual) return;
    const element = event.currentTarget as HTMLElement;
    this.virtualScrollTop = element.scrollTop;
    this.viewportHeight = element.clientHeight || DEFAULT_VIEWPORT_HEIGHT;
    this.requestUpdate();
  };

  private widthFor(key: string): number | null {
    const tracked = this.widths[key];
    if (typeof tracked === "number" && Number.isFinite(tracked)) {
      return Math.max(MIN_COLUMN_WIDTH, tracked);
    }
    const initial = this.columnWidths?.[key];
    const numeric = typeof initial === "number" ? initial : Number(initial);
    if (Number.isFinite(numeric) && numeric > 0) return Math.max(MIN_COLUMN_WIDTH, numeric);
    return null;
  }

  private columnStyle(column: TableColumn): string | typeof nothing {
    const width = this.widthFor(column.key);
    if (width !== null) return `inline-size: ${width}px`;
    if (column.width) return `inline-size: ${column.width}`;
    return nothing;
  }

  private renderDataRow(entry: Entry, columns: TableColumn[], virtual: boolean) {
    const { row, index } = entry;
    const key = rowKeyOf(row, this.rowKey, index);
    return html`
      <tr
        part="row"
        class="row"
        style=${virtual ? `block-size: ${this.rowHeightValue}px` : nothing}
        @click=${(event: MouseEvent) => this.onRowClick(event, index)}
      >
        <td
          part=${this.stickyFirstColumn && this.selectable ? "cell sticky" : "cell"}
          class="cell select-cell"
          ?hidden=${!this.selectable}
        >
          <input
            part="checkbox"
            class="checkbox"
            type="checkbox"
            aria-label=${message("selectRow", { index: index + 1 })}
            .checked=${this.selected.includes(key)}
            ?disabled=${this.loading}
            @change=${(event: Event) => this.onSelectRow(event, index)}
          />
        </td>
        ${columns.map((column, columnIndex) => {
          const sticky = this.stickyFirstColumn && !this.selectable && columnIndex === 0;
          return html`
            <td
              part=${sticky ? "cell sticky" : "cell"}
              class="cell align-${column.align ?? "start"}"
            >
              ${cellText(row[column.key])}
            </td>
          `;
        })}
        <td part="cell" class="cell" hidden></td>
      </tr>
    `;
  }

  private renderGroupRow(group: GroupInfo, columnCount: number) {
    return html`
      <tr part="group-row" class="group-row">
        <th part="group-cell" class="group-cell" scope="colgroup" colspan=${columnCount}>
          <span class="group-label">${group.label}</span>
          <span class="group-count">${message("groupRows", { count: group.count })}</span>
        </th>
      </tr>
    `;
  }

  private renderGroupSummary(group: GroupInfo, columns: TableColumn[]) {
    return html`
      <tr part="group-summary" class="group-summary">
        <td part="cell" class="cell select-cell" ?hidden=${!this.selectable}></td>
        ${columns.map((column, columnIndex) => {
          const operation = this.aggregations?.[column.key];
          const value = operation ? this.aggregateValue(group, column.key, operation) : "";
          return html`
            <td part="cell" class="cell align-${column.align ?? "start"} aggregate">
              ${
                columnIndex === 0
                  ? html`<span class="subtotal-label">${message("subtotal")}</span>`
                  : nothing
              }
              ${
                operation
                  ? html`<span class="visually-hidden"
                        >${this.aggregateLabel(operation)} ${column.label}: </span
                      >${value === "" ? "" : cellText(value)}`
                  : nothing
              }
            </td>
          `;
        })}
        <td part="cell" class="cell" hidden></td>
      </tr>
    `;
  }

  /** Keyboard resize for the separator handle: arrows move, Shift steps further. */
  private onResizeKey = (event: KeyboardEvent, key: string): void => {
    const step = event.shiftKey ? 64 : 16;
    const rtl = typeof window !== "undefined" && getComputedStyle(this).direction === "rtl";
    let delta = 0;
    if (event.key === "ArrowRight") delta = rtl ? -step : step;
    else if (event.key === "ArrowLeft") delta = rtl ? step : -step;
    else return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement | null;
    const header = handle?.closest("th") as HTMLElement | null;
    const base =
      this.widthFor(key) ?? header?.getBoundingClientRect().width ?? MIN_COLUMN_WIDTH * 2;
    const width = Math.max(MIN_COLUMN_WIDTH, Math.round(base + delta));
    this.widths = { ...this.widths, [key]: width };
    this.requestUpdate();
    this.emit("column-resize", { key, width });
  };

  private onResizeStart = (event: PointerEvent, key: string): void => {
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement | null;
    const header = handle?.closest("th") as HTMLElement | null;
    const startWidth = this.widthFor(key) ?? header?.getBoundingClientRect().width ?? 0;
    const startX = event.clientX;

    if (handle && typeof handle.setPointerCapture === "function" && event.pointerId !== undefined) {
      try {
        handle.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is an optimisation; window listeners still work.
      }
    }

    const onMove = (moveEvent: PointerEvent): void => {
      const width = Math.max(MIN_COLUMN_WIDTH, Math.round(startWidth + moveEvent.clientX - startX));
      this.widths = { ...this.widths, [key]: width };
      this.requestUpdate();
      this.emit("column-resize", { key, width });
    };

    const onEnd = (): void => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      if (
        handle &&
        typeof handle.releasePointerCapture === "function" &&
        event.pointerId !== undefined
      ) {
        try {
          handle.releasePointerCapture(event.pointerId);
        } catch {
          // The element may already be detached after a re-render.
        }
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  };

  override render() {
    const info = this.pageInfo();
    const columns = this.visibleColumns();
    const hasColumns = columns.length > 0;
    const hasError = this.error.length > 0;
    const hasRows = info.visible.length > 0 && !hasError;
    const direction = normalizeDirection(this.sortDirection);
    const allSelected = this.entriesSelected(info.entries);
    const someSelected = info.entries.some(({ row, index }) =>
      this.selected.includes(rowKeyOf(row, this.rowKey, index)),
    );
    const columnCount = Math.max(1, columns.length + (this.selectable ? 1 : 0));
    const grouped = this.groupingActive();
    const virtual = this.virtual && !grouped;
    const groups = grouped ? this.groupsFor(info.entries) : null;
    const positions = grouped
      ? new Map<Entry, number>(
          info.entries.map((entry, position): [Entry, number] => [entry, position]),
        )
      : null;
    const rowTotal = hasError ? 0 : info.visible.length;
    const range = virtual
      ? this.windowFor(rowTotal)
      : { start: 0, end: rowTotal, top: 0, bottom: 0 };
    const rendered = hasError
      ? []
      : virtual
        ? info.visible.slice(range.start, range.end)
        : info.visible;
    const showEmpty = !hasError && !this.loading && !hasRows;

    return html`
      <div part="root" class="root">
        <div
          part="loading"
          class="loading"
          role="status"
          aria-live="polite"
          ?hidden=${!this.loading}
        >
          ${message("loading")}
        </div>
        <div part="toolbar" class="toolbar" ?hidden=${!(this.searchable || this.columnToggle)}>
          <label class="visually-hidden" for=${this.searchId}>${message("searchRows")}</label>
          <input
            part="search"
            id=${this.searchId}
            class="search"
            type="search"
            aria-label=${message("searchRows")}
            placeholder=${this.searchPlaceholder}
            .value=${this.query}
            ?disabled=${this.loading}
            ?hidden=${!this.searchable}
            @input=${this.onSearch}
          />
          <details part="column-toggle" class="column-toggle" ?hidden=${!this.columnToggle}>
            <summary>${message("columns")}</summary>
            <div part="column-menu" class="column-menu">
              ${this.columns.map(
                (column) => html`
                  <label class="column-option">
                    <input
                      class="checkbox"
                      type="checkbox"
                      .checked=${!this.hiddenColumns.includes(column.key)}
                      @change=${(event: Event) => this.onToggleColumn(event, column.key)}
                    />
                    <span>${column.label}</span>
                  </label>
                `,
              )}
            </div>
          </details>
        </div>
        <div part="error" class="error" role="alert" ?hidden=${!hasError}>
          <span>${this.error}</span>
          <button part="retry" class="page-button" type="button" @click=${this.onRetry}>
            ${message("retry")}
          </button>
        </div>
        <div class="content ${virtual ? "virtual" : ""}" @scroll=${this.onScroll}>
          <table part="table" class="table" aria-busy=${this.loading ? "true" : nothing}>
            <caption class="caption" ?hidden=${!this.caption}>
              ${this.caption}
            </caption>
            <thead part="thead" class="thead" ?hidden=${!hasColumns}>
              <tr part="row" class="head-row" ?hidden=${!hasColumns}>
                <th
                  part=${
                    this.stickyFirstColumn && this.selectable ? "header-cell sticky" : "header-cell"
                  }
                  class="head-cell select-cell"
                  scope="col"
                  ?hidden=${!this.selectable}
                >
                  <input
                    part="checkbox"
                    class="checkbox"
                    type="checkbox"
                    aria-label=${message("selectAllRows")}
                    .checked=${allSelected}
                    .indeterminate=${someSelected && !allSelected}
                    ?disabled=${this.loading || info.entries.length === 0}
                    @change=${this.onSelectAll}
                  />
                </th>
                ${columns.map((column, columnIndex) => {
                  const sticky = this.stickyFirstColumn && !this.selectable && columnIndex === 0;
                  return html`
                    <th
                      part=${sticky ? "header-cell sticky" : "header-cell"}
                      class="head-cell align-${column.align ?? "start"}"
                      scope="col"
                      style=${this.columnStyle(column)}
                      aria-sort=${ariaSortFor(column.key, this.sortKey, direction) ?? nothing}
                    >
                      ${
                        column.sortable
                          ? html`
                              <button
                                part="sort"
                                class="sort"
                                type="button"
                                ?disabled=${this.loading}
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
                      ${
                        this.resizableColumns
                          ? html`
                              <span
                                part="resizer"
                                class="resizer"
                                role="separator"
                                tabindex="0"
                                aria-orientation="vertical"
                                aria-label=${message("resizeColumn", { column: column.label })}
                                aria-valuenow=${this.widthFor(column.key) ?? nothing}
                                aria-valuemin=${MIN_COLUMN_WIDTH}
                                @pointerdown=${(event: PointerEvent) =>
                                  this.onResizeStart(event, column.key)}
                                @keydown=${(event: KeyboardEvent) =>
                                  this.onResizeKey(event, column.key)}
                              ></span>
                            `
                          : nothing
                      }
                    </th>
                  `;
                })}
                <th part="header-cell" class="head-cell" hidden aria-hidden="true">
                  <button part="sort" class="sort" type="button" tabindex="-1" hidden></button>
                </th>
              </tr>
              ${
                this.filterableColumns().length > 0
                  ? html`
                      <tr part="filter-row" class="filter-row">
                        <th
                          class="head-cell select-cell"
                          scope="col"
                          ?hidden=${!this.selectable}
                        ></th>
                        ${columns.map(
                          (column) => html`
                            <th
                              class="head-cell align-${column.align ?? "start"}"
                              scope="col"
                              style=${this.columnStyle(column)}
                            >
                              ${
                                this.filterable || column.filterable
                                  ? html`<input
                                      part="filter"
                                      class="filter-input"
                                      type="search"
                                      autocomplete="off"
                                      aria-label=${message("filterColumn", {
                                        column: column.label,
                                      })}
                                      .value=${this.filters?.[column.key] ?? ""}
                                      ?disabled=${this.loading}
                                      @input=${(event: Event) => this.onFilter(event, column.key)}
                                    />`
                                  : nothing
                              }
                            </th>
                          `,
                        )}
                        <th class="head-cell" scope="col" aria-hidden="true" hidden></th>
                      </tr>
                    `
                  : nothing
              }
            </thead>
            <tbody part="tbody" class="tbody">
              ${
                virtual
                  ? html`
                      <tr part="spacer" class="spacer" aria-hidden="true">
                        <td
                          class="spacer-cell"
                          colspan=${columnCount}
                          style=${`block-size: ${range.top}px`}
                        ></td>
                      </tr>
                    `
                  : nothing
              }
              ${
                groups && positions
                  ? rendered.flatMap((entry, index) => {
                      const label = this.groupLabel(entry);
                      const previous = index > 0 ? this.groupLabel(rendered[index - 1]!) : null;
                      const group = groups.get(label);
                      const nodes: TemplateResult[] = [];
                      if (group && label !== previous)
                        nodes.push(this.renderGroupRow(group, columnCount));
                      nodes.push(this.renderDataRow(entry, columns, virtual));
                      const position = positions.get(entry) ?? -1;
                      const next = position >= 0 ? info.entries[position + 1] : undefined;
                      if (group && (!next || this.groupLabel(next) !== label)) {
                        nodes.push(this.renderGroupSummary(group, columns));
                      }
                      return nodes;
                    })
                  : rendered.map((entry) => this.renderDataRow(entry, columns, virtual))
              }
              <tr part="row" class="row empty-row" ?hidden=${!showEmpty}>
                <td part="cell empty" class="cell empty" colspan=${columnCount}>
                  ${this.emptyText}
                </td>
              </tr>
              ${
                virtual
                  ? html`
                      <tr part="spacer" class="spacer" aria-hidden="true">
                        <td
                          class="spacer-cell"
                          colspan=${columnCount}
                          style=${`block-size: ${range.bottom}px`}
                        ></td>
                      </tr>
                    `
                  : nothing
              }
            </tbody>
          </table>
        </div>
        <div part="footer" class="footer">
          <div part="pagination" class="pagination">
            <button
              class="page-button"
              type="button"
              aria-label=${message("previousPage")}
              ?disabled=${this.loading || info.page <= 1}
              @click=${() => this.goTo(info.page - 1)}
            >
              ${message("previous")}
            </button>
            <span class="status" aria-live="polite"
              >${message("pageOf", { page: info.page, pages: info.pageCount })}</span
            >
            <button
              class="page-button"
              type="button"
              aria-label=${message("nextPage")}
              ?disabled=${this.loading || info.page >= info.pageCount}
              @click=${() => this.goTo(info.page + 1)}
            >
              ${message("next")}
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
