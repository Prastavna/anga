/**
 * Shared table model.
 *
 * The plain data helpers live here so `anga-table` and `anga-data-table` agree
 * on keys, sorting and text. This file is not an element module, so the element
 * glob and the registry ignore it.
 */

export type SortDirection = "" | "asc" | "desc";

export type ColumnAlign = "start" | "center" | "end";

export interface TableColumn {
  key: string;
  label: string;
  align?: ColumnAlign;
  width?: string;
  sortable?: boolean;
  /** Shows a filter field for this column when the table is filterable. */
  filterable?: boolean;
  /** Allows cells in this column to be edited. */
  editable?: boolean;
}

export type TableRow = Record<string, unknown>;

/** Text for a primitive cell value. Objects and booleans render as an empty string. */
function primitiveText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

/** Render a cell value as text. Null and undefined become an empty string. */
export function cellText(value: unknown): string {
  return value === null || value === undefined ? "" : primitiveText(value);
}

/** Stable key for a row, falling back to its position. */
export function rowKeyOf(row: TableRow, rowKey: string, index: number): string {
  const value = row[rowKey];
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return String(index);
}

/** Only the three documented directions are valid. Anything else means none. */
export function normalizeDirection(direction: string): SortDirection {
  return direction === "asc" || direction === "desc" ? direction : "";
}

/** Order values with numbers first and empty values last. */
export function compareValues(left: unknown, right: unknown): number {
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  if (typeof left === "number" && typeof right === "number") {
    return left < right ? -1 : 1;
  }
  return primitiveText(left).localeCompare(primitiveText(right), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

/** Cycle a sortable column: none -> asc -> desc -> none. */
export function cycleSort(
  key: string,
  sortKey: string,
  direction: string,
): { key: string; direction: SortDirection } {
  const current = normalizeDirection(direction);
  if (key !== sortKey || current === "") return { key, direction: "asc" };
  if (current === "asc") return { key, direction: "desc" };
  return { key: "", direction: "" };
}

/** aria-sort value for a header. */
export function ariaSortFor(
  key: string,
  sortKey: string,
  direction: string,
): "ascending" | "descending" | undefined {
  if (key !== sortKey) return undefined;
  const current = normalizeDirection(direction);
  if (current === "asc") return "ascending";
  if (current === "desc") return "descending";
  return undefined;
}

/** Number of pages. Always at least one so the status line stays honest. */
export function pageCountFor(total: number, pageSize: number): number {
  const size = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 1;
  return Math.max(1, Math.ceil(total / size));
}

/** Keep a page inside 1..pageCount. */
export function clampPage(page: number, pageCount: number): number {
  const count = Math.max(1, Math.floor(Number.isFinite(pageCount) ? pageCount : 1));
  const value = Math.floor(Number.isFinite(page) ? page : 1);
  return Math.min(Math.max(value, 1), count);
}

export type AggregateOperation = "sum" | "avg" | "min" | "max" | "count";

/**
 * Window over measured row heights. `heights` are in index order; overscan adds
 * rows above and below the viewport. The returned `top` and `bottom` are the
 * spacer sizes that keep the scroll height stable.
 */
export function windowForHeights(
  heights: number[],
  scrollTop: number,
  viewport: number,
  overscan = 3,
): { start: number; end: number; top: number; bottom: number } {
  const offsets = Array.from<number>({ length: heights.length + 1 }).fill(0);
  offsets[0] = 0;
  for (let index = 0; index < heights.length; index += 1) {
    offsets[index + 1] = offsets[index]! + heights[index]!;
  }
  const total = offsets[heights.length] ?? 0;
  const top = Math.max(0, scrollTop);
  let start = 0;
  while (start < heights.length && offsets[start + 1]! <= top) start += 1;
  let end = start;
  while (end < heights.length && offsets[end]! < top + viewport) end += 1;
  const first = Math.max(0, start - overscan);
  const last = Math.min(heights.length, end + overscan);
  return {
    start: first,
    end: last,
    top: offsets[first] ?? 0,
    bottom: total - (offsets[last] ?? total),
  };
}

/**
 * Aggregate a list of numeric cell values. Non-numeric cells are ignored by the
 * caller. `count` counts rows, not numbers, so an empty group still reports 0.
 */
export function aggregateNumbers(values: number[], operation: AggregateOperation): number | "" {
  if (operation === "count") return values.length;
  if (values.length === 0) return operation === "sum" ? 0 : "";
  let total = 0;
  switch (operation) {
    case "sum":
      for (const value of values) total += value;
      return roundNumber(total);
    case "avg":
      for (const value of values) total += value;
      return roundNumber(total / values.length);
    case "min":
      return Math.min(...values);
    case "max":
      return Math.max(...values);
    default:
      return "";
  }
}

/** Trim floating-point noise without turning integers into decimals. */
function roundNumber(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
