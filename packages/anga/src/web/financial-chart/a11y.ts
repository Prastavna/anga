/**
 * Text alternatives for the financial chart.
 *
 * Candles are a visual encoding; screen-reader users get a capped data table
 * and a one-paragraph summary. Both are built from the same normalised bars
 * the chart draws, so they never diverge.
 */

import type { DataTableModel } from "../chart/core/a11y.ts";
import { formatDate, formatValue } from "../chart/core/format.ts";
import type { Candle, Drawing } from "../chart/core/types.ts";
import { normalizeCandles } from "../chart/core/financial.ts";
import type { BuiltComparison, BuiltOverlay, BuiltPane } from "./data.ts";
import { drawingTypeLabel } from "./drawings.ts";
import type { FinancialPriceFormat } from "./types.ts";

export interface FinancialTextOptions {
  locale?: string;
  timeZone?: string;
  priceFormat?: FinancialPriceFormat;
  maxRows?: number;
  overlays?: readonly BuiltOverlay[];
  comparisons?: readonly BuiltComparison[];
  panes?: readonly BuiltPane[];
}

function priceOptions(format: FinancialPriceFormat | undefined, locale: string) {
  const digits =
    format?.precision !== undefined
      ? {
          minimumFractionDigits: format.precision,
          maximumFractionDigits: format.precision,
        }
      : {};
  const kind = format?.currency
    ? ("currency" as const)
    : format?.type === "percent"
      ? ("percent" as const)
      : ("number" as const);
  return {
    locale,
    format: kind,
    currency: format?.currency,
    ...digits,
  };
}

interface TableSeries {
  name: string;
  data: readonly { time: number; value?: number }[];
}

/** Every drawn series, in a stable order, for the text alternative. */
function tableSeries(options: FinancialTextOptions): TableSeries[] {
  const overlays = (options.overlays ?? []).map((item) => ({ name: item.name, data: item.data }));
  const comparisons = (options.comparisons ?? []).map((item) => ({
    name: item.name,
    data: item.data,
  }));
  const panes = (options.panes ?? []).flatMap((pane) =>
    pane.series.map((series) => ({ name: series.name, data: series.data })),
  );
  return [...overlays, ...comparisons, ...panes];
}

function timeLabel(time: number, locale: string, timeZone: string): string {
  return formatDate(time * 1000, locale, {
    timeZone: timeZone || undefined,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Build a table of the last `maxRows` bars. Older rows are dropped, not clipped. */
export function buildFinancialTable(
  label: string,
  candles: readonly Candle[] | undefined,
  options: FinancialTextOptions = {},
): DataTableModel {
  const bars = normalizeCandles(candles);
  const locale = options.locale ?? "";
  const timeZone = options.timeZone ?? "";
  const price = priceOptions(options.priceFormat, locale);
  const extras = tableSeries(options);
  const columns = [
    "Time",
    "Open",
    "High",
    "Low",
    "Close",
    "Volume",
    ...extras.map((item) => item.name),
  ];
  const maxRows = Math.max(0, options.maxRows ?? 30);
  const start = maxRows > 0 && bars.length > maxRows ? bars.length - maxRows : 0;
  const capped = start > 0;
  const extraByTime = extras.map(
    (item) => new Map(item.data.map((point) => [point.time, point.value])),
  );

  const rows = bars.slice(start).map((bar) => {
    const row = [
      timeLabel(bar.time, locale, timeZone),
      formatValue(bar.open, price),
      formatValue(bar.high, price),
      formatValue(bar.low, price),
      formatValue(bar.close, price),
      formatValue(bar.volume, price),
    ];
    for (const values of extraByTime) {
      row.push(formatValue(values.get(bar.time) ?? null, price));
    }
    return row;
  });

  return {
    caption: capped ? `${label}. Showing the last ${maxRows} of ${bars.length} bars.` : label,
    columns,
    rows,
  };
}

/** One line for the hidden drawing list and announcements. */
export function describeDrawing(
  drawing: Drawing,
  options: Pick<FinancialTextOptions, "locale" | "timeZone" | "priceFormat"> = {},
): string {
  const locale = options.locale ?? "";
  const timeZone = options.timeZone ?? "";
  const price = priceOptions(options.priceFormat, locale);
  const kind = drawingTypeLabel(drawing.type);
  const first = drawing.points[0];
  if (!first) return kind;
  const start = `${timeLabel(first.time, locale, timeZone)} ${formatValue(first.price, price)}`;
  if (drawing.type === "text") {
    const text = drawing.label?.trim() ? drawing.label.trim().slice(0, 120) : "Text";
    return `${kind}, ${text}, ${start}`;
  }
  // A horizontal level has no span, even if a host supplies a second point.
  const last = drawing.type === "horizontal" ? undefined : drawing.points[1];
  if (!last) return `${kind}, ${start}`;
  const end = `${timeLabel(last.time, locale, timeZone)} ${formatValue(last.price, price)}`;
  if (drawing.type === "channel") {
    const offset = drawing.points[2];
    return offset
      ? `${kind}, ${start} to ${end}, offset ${formatValue(offset.price, price)}`
      : `${kind}, ${start} to ${end}`;
  }
  return `${kind}, ${start} to ${end}`;
}

/** One visible summary sentence for sighted users and the live region. */
export function financialSummary(
  label: string,
  candles: readonly Candle[] | undefined,
  options: FinancialTextOptions = {},
): string {
  const bars = normalizeCandles(candles);
  if (bars.length === 0) return `${label}. No data.`;

  const locale = options.locale ?? "";
  const timeZone = options.timeZone ?? "";
  const price = priceOptions(options.priceFormat, locale);
  const first = bars[0];
  const last = bars[bars.length - 1];
  const change = first.close === 0 ? null : ((last.close - first.close) / first.close) * 100;
  const direction = change === null || change === 0 ? "unchanged" : change > 0 ? "up" : "down";
  const changeText =
    change === null
      ? ""
      : `, ${direction} ${formatValue(Math.abs(change), { locale, maximumFractionDigits: 2 })} percent`;
  const overlayNames = (options.overlays ?? []).map((item) => item.name).filter(Boolean);
  const comparisonNames = (options.comparisons ?? []).map((item) => item.name).filter(Boolean);
  const paneNames = (options.panes ?? [])
    .flatMap((pane) => pane.series.map((series) => series.name))
    .filter(Boolean);
  const overlayText = overlayNames.length > 0 ? ` Overlays: ${overlayNames.join(", ")}.` : "";
  const comparisonText =
    comparisonNames.length > 0 ? ` Comparisons: ${comparisonNames.join(", ")}.` : "";
  const paneText = paneNames.length > 0 ? ` Panes: ${paneNames.join(", ")}.` : "";

  return (
    `${label}. ${bars.length} bars from ${timeLabel(first.time, locale, timeZone)} ` +
    `to ${timeLabel(last.time, locale, timeZone)}. ` +
    `Last close ${formatValue(last.close, price)}${changeText}.` +
    `${overlayText}${comparisonText}${paneText}`
  );
}
