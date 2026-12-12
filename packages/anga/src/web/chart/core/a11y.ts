/**
 * Accessible text models.
 *
 * The chart draws marks; these helpers produce the words that assistive
 * technology reads: the hidden table, the point announcement and the summary.
 */

import type { DepthModel, NormalizedSeries } from "./types.ts";

export interface DataTableModel {
  caption: string;
  columns: string[];
  rows: string[][];
}

export interface TableOptions {
  /** Row labels. Missing entries fall back to the row number. */
  labels?: readonly string[];
  /** Maximum body rows. 0 means no cap. */
  maxRows?: number;
  emptyText?: string;
}

/**
 * Build a table for the hidden data alternative.
 *
 * The last rows are kept when a cap applies, because a financial chart usually
 * cares about the newest data. A caption states the cap.
 */
export function chartTable(
  caption: string,
  series: readonly NormalizedSeries[],
  format: (value: number | null) => string,
  options: TableOptions = {},
): DataTableModel {
  const labels = options.labels ?? [];
  let length = labels.length;
  for (const item of series) length = Math.max(length, item.data.length);
  const maxRows = Math.max(0, options.maxRows ?? 0);
  const start = maxRows > 0 && length > maxRows ? length - maxRows : 0;
  const capped = start > 0;
  const emptyText = options.emptyText ?? "No data";
  const columns = ["Label", ...series.map((item, index) => item.name || `Series ${index + 1}`)];
  const rows: string[][] = [];

  for (let index = start; index < length; index += 1) {
    const row = [labels[index] ?? String(index + 1)];
    for (const item of series) {
      const value = item.data[index] ?? null;
      row.push(value === null ? emptyText : format(value));
    }
    rows.push(row);
  }

  return {
    caption: capped ? `${caption}. Showing the last ${maxRows} of ${length} rows.` : caption,
    columns,
    rows,
  };
}

export function pointAnnouncement(
  label: string,
  seriesName: string,
  formattedValue: string,
  index: number,
  count: number,
): string {
  const parts = [label, seriesName, formattedValue].filter((part) => part.length > 0);
  return `${parts.join(". ")}. Point ${index + 1} of ${count}.`;
}

export function chartInstructions(rtl = false): string {
  const next = rtl ? "Left" : "Right";
  const previous = rtl ? "Right" : "Left";
  return (
    `Use ${next} and ${previous} arrows to move between data points. ` +
    "Use Up and Down arrows to change series. Home and End jump to the first and last point. " +
    "Press Escape to clear the active point."
  );
}

export function depthSummary(
  model: DepthModel,
  priceFormat: (value: number) => string,
  quantityFormat: (value: number) => string,
): string {
  const spread = model.spread >= 0 ? model.spread : 0;
  const spreadPercent = model.spreadPercent >= 0 ? model.spreadPercent : 0;
  const crossed = model.crossed ? " The book is crossed. " : " ";
  return (
    `Mid ${priceFormat(model.mid)}. Spread ${priceFormat(spread)}, ` +
    `${spreadPercent.toFixed(4)} percent.${crossed}` +
    `Bids total ${quantityFormat(model.totalBid)} across ${model.bids.length} levels. ` +
    `Asks total ${quantityFormat(model.totalAsk)} across ${model.asks.length} levels.`
  );
}
