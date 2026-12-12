/**
 * Heatmap maths.
 *
 * Pure functions only. The element passes explicit dimensions, so tests can
 * exercise the same code without a browser.
 *
 * Colour rules:
 * - Sequential maps the low end of the domain to the surface colour and the
 *   high end to the series accent.
 * - Diverging maps the low end to the down colour, the midpoint to the surface
 *   colour and the high end to the up colour. The midpoint is 0 when the domain
 *   crosses 0, otherwise it is the domain midpoint.
 * - A constant domain has no contrast, so every finite cell sits at 0.5.
 */

import { clamp, clamp01, round2 } from "./scale.ts";
import { clean, niceTicks } from "./ticks.ts";

export type HeatmapScale = "sequential" | "diverging";

export interface HeatmapDomain {
  min: number;
  max: number;
}

export interface HeatmapCell {
  row: number;
  column: number;
  rowLabel: string;
  columnLabel: string;
  value: number | null;
  /** 0..1, or null for a missing value. */
  intensity: number | null;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface HeatmapCellOptions {
  /** Plot width in view units. Defaults to 1000. */
  width?: number;
  /** Plot height in view units. Defaults to 1000. */
  height?: number;
  /** Mirror the column order. Rows stay top to bottom. */
  rtl?: boolean;
  /** Gap between cells in view units. Clamped to a quarter of a cell. */
  gap?: number;
  /** Domain override. Defaults to the extent of the values. */
  domain?: HeatmapDomain;
  scale?: HeatmapScale;
  formatValue?: (value: number) => string;
  emptyText?: string;
}

export interface HeatmapTableModel {
  caption: string;
  columns: string[];
  rows: string[][];
}

export interface HeatmapTableOptions {
  caption?: string;
  /** Body row cap. Never above 200. */
  maxRows?: number;
  formatValue?: (value: number) => string;
  emptyText?: string;
}

export interface HeatmapPreviewModel {
  /** Labels after sampling. */
  rows: string[];
  columns: string[];
  /** Sampled values, already normalised to finite numbers or null. */
  values: (number | null)[][];
  /** Original index of each sampled row and column. */
  rowIndexes: number[];
  columnIndexes: number[];
  totalCells: number;
  shownCells: number;
  preview: boolean;
}

type NumericRow = readonly (number | null | undefined)[] | undefined;
type NumericMatrix = readonly NumericRow[] | undefined;

function finiteOr(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function boundsOf(domain: HeatmapDomain): { lo: number; hi: number } {
  let lo = finiteOr(domain?.min, 0);
  let hi = finiteOr(domain?.max, 0);
  if (lo > hi) [lo, hi] = [hi, lo];
  return { lo, hi };
}

function labelOf(value: string | null | undefined, prefix: string, index: number): string {
  const text = value === null || value === undefined ? "" : String(value).trim();
  return text.length > 0 ? text : `${prefix} ${index + 1}`;
}

function rowLabels(rows: readonly (string | null | undefined)[] | undefined): string[] {
  return Array.isArray(rows) ? rows.map((row, index) => labelOf(row, "Row", index)) : [];
}

function columnLabels(columns: readonly (string | null | undefined)[] | undefined): string[] {
  return Array.isArray(columns)
    ? columns.map((column, index) => labelOf(column, "Column", index))
    : [];
}

function valueOf(raw: unknown): number | null {
  const number = Number(raw);
  return raw === null || raw === undefined || !Number.isFinite(number) ? null : number;
}

/** Smallest and largest finite value. Empty input reads as `{ min: 0, max: 0 }`. */
export function heatmapDomain(values: NumericMatrix): HeatmapDomain {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let found = false;

  if (Array.isArray(values)) {
    for (const row of values) {
      if (!Array.isArray(row)) continue;
      for (const raw of row) {
        if (raw === null || raw === undefined) continue;
        const value = Number(raw);
        if (!Number.isFinite(value)) continue;
        found = true;
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
  }

  return found ? { min, max } : { min: 0, max: 0 };
}

/** Diverging pivot: 0 across zero, otherwise the domain midpoint. */
export function heatmapPivot(domain: HeatmapDomain): number {
  const { lo, hi } = boundsOf(domain);
  return lo < 0 && hi > 0 ? 0 : (lo + hi) / 2;
}

/**
 * Map a value to 0..1.
 *
 * Values outside the domain are clamped. Null, NaN and infinite values return
 * null so callers keep a real gap. A constant domain has no contrast and
 * returns 0.5 for both scales.
 */
export function heatmapIntensity(
  value: number | null | undefined,
  domain: HeatmapDomain,
  scale: HeatmapScale = "sequential",
): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;

  const { lo, hi } = boundsOf(domain);
  if (hi === lo) return 0.5;

  if (scale === "diverging") {
    const pivot = heatmapPivot({ min: lo, max: hi });
    if (number <= pivot) {
      const span = pivot - lo;
      return span > 0 ? 0.5 * clamp01((number - lo) / span) : 0.5;
    }
    const span = hi - pivot;
    return span > 0 ? 0.5 + 0.5 * clamp01((number - pivot) / span) : 0.5;
  }

  return clamp01((number - lo) / (hi - lo));
}

/**
 * Flat, row-major cell list with clamped geometry.
 *
 * Ragged input is tolerated: a missing value is null and an extra value is
 * ignored. No coordinate is NaN.
 */
export function heatmapCells(
  rows: readonly string[] | undefined,
  columns: readonly string[] | undefined,
  values: NumericMatrix,
  options: HeatmapCellOptions = {},
): HeatmapCell[] {
  const rowText = rowLabels(rows);
  const columnText = columnLabels(columns);
  const rowCount = rowText.length;
  const columnCount = columnText.length;
  if (rowCount === 0 || columnCount === 0) return [];

  const width = Math.max(1, finiteOr(options.width, 1000));
  const height = Math.max(1, finiteOr(options.height, 1000));
  const scale: HeatmapScale = options.scale === "diverging" ? "diverging" : "sequential";
  const domain = options.domain ?? heatmapDomain(values);
  const emptyText = options.emptyText ?? "No data";
  const rtl = options.rtl === true;
  const cellWidth = width / columnCount;
  const cellHeight = height / rowCount;
  const gap = clamp(finiteOr(options.gap, 0), 0, Math.min(cellWidth, cellHeight) * 0.4);
  const innerWidth = Math.max(0, cellWidth - gap);
  const innerHeight = Math.max(0, cellHeight - gap);
  const cells: HeatmapCell[] = [];

  for (let row = 0; row < rowCount; row += 1) {
    const source = Array.isArray(values) ? values[row] : undefined;
    for (let column = 0; column < columnCount; column += 1) {
      const raw = Array.isArray(source) ? source[column] : null;
      const value = valueOf(raw);
      const intensity = heatmapIntensity(value, domain, scale);
      const physical = rtl ? columnCount - 1 - column : column;
      const x = clamp(round2(physical * cellWidth + gap / 2), 0, width);
      const y = clamp(round2(row * cellHeight + gap / 2), 0, height);
      const cellW = clamp(round2(innerWidth), 0, width - x);
      const cellH = clamp(round2(innerHeight), 0, height - y);
      const text =
        value === null
          ? emptyText
          : options.formatValue
            ? String(options.formatValue(value))
            : String(value);

      cells.push({
        row,
        column,
        rowLabel: rowText[row],
        columnLabel: columnText[column],
        value,
        intensity,
        x,
        y,
        width: cellW,
        height: cellH,
        label: `${rowText[row]}, ${columnText[column]}: ${text}`,
      });
    }
  }

  return cells;
}

/**
 * Legend ticks.
 *
 * The domain ends are always included, and 0 is included when the domain
 * crosses it. The result is finite, unique and ascending.
 */
export function heatmapTicks(domain: HeatmapDomain, count = 5): number[] {
  const { lo, hi } = boundsOf(domain);
  if (hi === lo) return [clean(lo)];

  const wanted = Number.isFinite(count) ? Math.round(count) : 5;
  const base = niceTicks(lo, hi, Math.max(2, Math.min(9, wanted)));
  const ticks = new Set<number>();
  ticks.add(clean(lo));
  for (const tick of base) {
    const value = clean(tick);
    if (value >= lo && value <= hi) ticks.add(value);
  }
  ticks.add(clean(hi));
  if (lo < 0 && hi > 0) ticks.add(0);

  return [...ticks].filter((tick) => Number.isFinite(tick)).sort((a, b) => a - b);
}

/** Hidden data table. The first 200 body rows are kept, never more. */
export function heatmapTable(
  rows: readonly string[] | undefined,
  columns: readonly string[] | undefined,
  values: NumericMatrix,
  options: HeatmapTableOptions = {},
): HeatmapTableModel {
  const rowText = rowLabels(rows);
  const columnText = columnLabels(columns);
  const rowCount = rowText.length;
  const limit = Math.max(1, Math.min(200, Math.floor(finiteOr(options.maxRows, 200))));
  const capped = rowCount > limit;
  const emptyText = options.emptyText ?? "No data";
  const body: string[][] = [];

  for (let row = 0; row < Math.min(rowCount, limit); row += 1) {
    const source = Array.isArray(values) ? values[row] : undefined;
    const line = [rowText[row]];
    for (let column = 0; column < columnText.length; column += 1) {
      const raw = Array.isArray(source) ? source[column] : null;
      const value = valueOf(raw);
      line.push(
        value === null
          ? emptyText
          : options.formatValue
            ? String(options.formatValue(value))
            : String(value),
      );
    }
    body.push(line);
  }

  const title = (options.caption ?? "").trim() || "Heatmap";
  return {
    caption: capped ? `${title}. Showing the first ${limit} of ${rowCount} rows.` : title,
    columns: ["Row", ...columnText],
    rows: body,
  };
}

function sampleIndexes(count: number, keep: number): number[] {
  if (count <= 0 || keep <= 0) return [];
  if (keep >= count) return Array.from({ length: count }, (_, index) => index);
  if (keep === 1) return [0];
  const indexes: number[] = [];
  for (let step = 0; step < keep; step += 1) {
    indexes.push(Math.round((step * (count - 1)) / (keep - 1)));
  }
  return [...new Set(indexes)];
}

/**
 * Reduce a huge matrix to at most `maxCells` sampled cells.
 *
 * Sampling keeps evenly spaced rows and columns. Callers state the reduction in
 * the summary so the reader knows the preview is not the full data.
 */
export function heatmapPreview(
  rows: readonly string[] | undefined,
  columns: readonly string[] | undefined,
  values: NumericMatrix,
  maxCells = 40000,
): HeatmapPreviewModel {
  const rowText = rowLabels(rows);
  const columnText = columnLabels(columns);
  const rowCount = rowText.length;
  const columnCount = columnText.length;
  const totalCells = rowCount * columnCount;
  const cap = Math.max(1, Math.floor(finiteOr(maxCells, 40000)));

  let rowKeep = rowCount;
  let columnKeep = columnCount;
  if (totalCells > cap) {
    const factor = Math.sqrt(cap / Math.max(1, totalCells));
    rowKeep = Math.max(1, Math.min(rowCount, Math.round(rowCount * factor)));
    columnKeep = Math.max(1, Math.min(columnCount, Math.floor(cap / rowKeep)));
    rowKeep = Math.max(1, Math.min(rowKeep, Math.floor(cap / Math.max(1, columnKeep))));
  }

  const rowIndexes = sampleIndexes(rowCount, rowKeep);
  const columnIndexes = sampleIndexes(columnCount, columnKeep);
  const sampledRows = rowIndexes.map((index) => rowText[index]);
  const sampledColumns = columnIndexes.map((index) => columnText[index]);
  const sampledValues = rowIndexes.map((row) => {
    const source = Array.isArray(values) ? values[row] : undefined;
    return columnIndexes.map((column) => valueOf(Array.isArray(source) ? source[column] : null));
  });
  const shownCells = sampledRows.length * sampledColumns.length;

  return {
    rows: sampledRows,
    columns: sampledColumns,
    values: sampledValues,
    rowIndexes,
    columnIndexes,
    totalCells,
    shownCells,
    preview: shownCells < totalCells,
  };
}
