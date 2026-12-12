/**
 * Waterfall chart maths.
 *
 * Pure functions only. The element passes explicit dimensions, so tests run
 * the same code without a browser.
 *
 * The running total starts at zero. An increase adds its absolute value, a
 * decrease subtracts its absolute value, and a total draws a full bar from
 * zero to the running total without changing it. A missing type is inferred
 * from the sign. Non-finite values read as zero.
 */

import type { DataTableModel } from "./a11y.ts";
import { formatValue } from "./format.ts";
import { bandScale, clamp, round2 } from "./scale.ts";
import { niceTicks, tickCountForHeight } from "./ticks.ts";
import type { ChartTone } from "./types.ts";

/** Fixed view width for the server and the client. */
export const WATERFALL_DEFAULT_WIDTH = 640;
/** Default plot height in pixels. */
export const WATERFALL_DEFAULT_HEIGHT = 320;
/** Smallest accepted view width. */
export const WATERFALL_MIN_WIDTH = 80;
/** Smallest accepted plot height. */
export const WATERFALL_MIN_HEIGHT = 120;
/** Space between the plot edge and the bars. */
export const WATERFALL_PADDING = 8;
/** Smallest drawn bar height, in pixels, so a zero change stays visible. */
export const WATERFALL_MIN_BAR_SIZE = 1;
/** Default body row cap for the hidden table. */
export const WATERFALL_TABLE_MAX_ROWS = 200;

export type WaterfallType = "increase" | "decrease" | "total";

export interface WaterfallItem {
  /** Stable key for events and the table. Defaults to `item-${index + 1}`. */
  id?: string;
  label: string;
  value: number;
  /** Missing types are inferred from the sign. Zero reads as an increase. */
  type?: WaterfallType;
}

export interface NormalizedWaterfallItem {
  id: string;
  label: string;
  /** Signed effect. A total carries the running total. */
  value: number;
  type: WaterfallType;
  /** Running total before the item. */
  start: number;
  /** Running total after the item. */
  end: number;
  tone: ChartTone;
}

export interface WaterfallDomain {
  min: number;
  max: number;
}

export interface WaterfallModel {
  items: NormalizedWaterfallItem[];
  domain: WaterfallDomain;
  /** Running total after the last item. */
  total: number;
}

export interface WaterfallBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WaterfallPoint {
  x: number;
  y: number;
}

export interface WaterfallBarGeometry extends NormalizedWaterfallItem {
  index: number;
  /** Bar rectangle inside the plot. */
  x: number;
  y: number;
  width: number;
  height: number;
  center: WaterfallPoint;
  /** Anchor for the value label. */
  valueX: number;
  valueY: number;
  /** True when the value label sits below the bar. */
  valueBelow: boolean;
}

export interface WaterfallConnectorGeometry {
  /** Index of the bar that starts the connector. */
  index: number;
  x1: number;
  x2: number;
  y: number;
}

export interface WaterfallTick {
  value: number;
  y: number;
}

export interface WaterfallGeometry {
  width: number;
  height: number;
  rtl: boolean;
  plot: WaterfallBox;
  domain: WaterfallDomain;
  /** Pixel position of zero. */
  baseline: number;
  bars: WaterfallBarGeometry[];
  connectors: WaterfallConnectorGeometry[];
  ticks: WaterfallTick[];
}

export interface WaterfallGeometryOptions {
  width?: number;
  height?: number;
  /** Mirror the bar order. Glyphs stay upright. */
  rtl?: boolean;
  padding?: number;
  minBarSize?: number;
}

export interface WaterfallTableOptions {
  caption?: string;
  /** Body row cap. 0 means no cap. Defaults to 200. */
  maxRows?: number;
  formatValue?: (value: number) => string;
  emptyText?: string;
}

export interface WaterfallSummaryOptions {
  title?: string;
  formatValue?: (value: number) => string;
  emptyText?: string;
}

function finiteNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function isWaterfallModel(value: unknown): value is WaterfallModel {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Array.isArray((value as WaterfallModel).items) &&
    typeof (value as WaterfallModel).total === "number"
  );
}

function modelOf(input: WaterfallModel | readonly WaterfallItem[] | undefined): WaterfallModel {
  return isWaterfallModel(input)
    ? input
    : normalizeWaterfall(input as readonly WaterfallItem[] | undefined);
}

/** Resolve a missing type from the sign of the value. */
export function waterfallType(type: WaterfallType | undefined, value: number): WaterfallType {
  if (type === "increase" || type === "decrease" || type === "total") return type;
  return value < 0 ? "decrease" : "increase";
}

function domainOf(items: readonly NormalizedWaterfallItem[]): WaterfallDomain {
  let min = 0;
  let max = 0;
  for (const item of items) {
    if (item.start < min) min = item.start;
    if (item.end < min) min = item.end;
    if (item.start > max) max = item.start;
    if (item.end > max) max = item.end;
  }
  if (!(max > min)) max = min + 1;
  return { min, max };
}

function toneFor(type: WaterfallType): ChartTone {
  if (type === "increase") return "gain";
  if (type === "decrease") return "danger";
  return "accent";
}

/**
 * Turn raw items into the model the element draws.
 *
 * The running total starts at zero. A decrease subtracts the absolute input,
 * so a positive value with `type="decrease"` still falls. A total ignores the
 * input value and reports the running total.
 */
export function normalizeWaterfall(items: readonly WaterfallItem[] | undefined): WaterfallModel {
  const source = Array.isArray(items) ? items : [];
  const normalized: NormalizedWaterfallItem[] = [];
  let running = 0;

  for (let index = 0; index < source.length; index += 1) {
    const item = source[index];
    if (typeof item !== "object" || item === null) continue;
    const rawId = item.id === null || item.id === undefined ? "" : String(item.id).trim();
    const rawLabel = item.label === null || item.label === undefined ? "" : String(item.label);
    const label = rawLabel.trim().length > 0 ? rawLabel : `Item ${index + 1}`;
    const number = finiteNumber(item.value) ?? 0;
    const type = waterfallType(item.type, number);
    const start = running;
    let value = 0;
    let end = running;

    if (type === "increase") {
      value = Math.abs(number);
      end = running + value;
    } else if (type === "decrease") {
      value = -Math.abs(number);
      end = running + value;
    } else {
      value = running;
      end = running;
    }

    normalized.push({
      id: rawId.length > 0 ? rawId : `item-${index + 1}`,
      label,
      value,
      type,
      start,
      end,
      tone: toneFor(type),
    });
    running = end;
  }

  return { items: normalized, domain: domainOf(normalized), total: running };
}

/** Extent of the running total, always including zero. */
export function waterfallDomain(
  input: WaterfallModel | readonly WaterfallItem[] | undefined,
): WaterfallDomain {
  return modelOf(input).domain;
}

function signedValue(value: number, type: WaterfallType, text: (value: number) => string): string {
  if (type !== "total" && value > 0) return `+${text(value)}`;
  return text(value);
}

/**
 * Fixed geometry for one waterfall frame.
 *
 * Bars sit in an even band scale. The domain covers every start and end value
 * and always includes zero, so a negative running total keeps the baseline
 * inside the plot. Connectors join consecutive bars at the shared running
 * total. RTL mirrors the bar order and the connector ends.
 */
export function waterfallGeometry(
  input: WaterfallModel | readonly WaterfallItem[] | undefined,
  options: WaterfallGeometryOptions = {},
): WaterfallGeometry {
  const model = modelOf(input);
  const width = Math.max(
    WATERFALL_MIN_WIDTH,
    finiteNumber(options.width) ?? WATERFALL_DEFAULT_WIDTH,
  );
  const height = Math.max(
    WATERFALL_MIN_HEIGHT,
    finiteNumber(options.height) ?? WATERFALL_DEFAULT_HEIGHT,
  );
  const rtl = options.rtl === true;
  const requestedPadding = finiteNumber(options.padding) ?? WATERFALL_PADDING;
  const padding = clamp(
    Number.isFinite(requestedPadding) ? requestedPadding : WATERFALL_PADDING,
    0,
    Math.min(width, height) / 4,
  );
  // Reserve room for the value labels above and below the bars.
  const plot: WaterfallBox = {
    x: padding,
    y: padding + 12,
    width: Math.max(0, width - padding * 2),
    height: Math.max(0, height - padding * 2 - 34),
  };
  const span = model.domain.max - model.domain.min;
  const yFor = (value: number): number => {
    if (!(span > 0)) return plot.y + plot.height / 2;
    return round2(plot.y + ((model.domain.max - value) / span) * plot.height);
  };
  const baseline = yFor(0);
  const count = model.items.length;

  if (count === 0) {
    return {
      width,
      height,
      rtl,
      plot,
      domain: model.domain,
      baseline,
      bars: [],
      connectors: [],
      ticks: [],
    };
  }

  const scale = bandScale(count, [plot.x, plot.x + plot.width]);
  const requestedMinBar = finiteNumber(options.minBarSize) ?? WATERFALL_MIN_BAR_SIZE;
  const minBarSize = Math.max(1, Number.isFinite(requestedMinBar) ? requestedMinBar : 1);
  const bars: WaterfallBarGeometry[] = [];

  for (let index = 0; index < count; index += 1) {
    const item = model.items[index];
    if (!item) continue;
    const normalStart = scale.start(index);
    const x = rtl
      ? round2(plot.x + plot.width - (normalStart - plot.x) - scale.bandwidth)
      : round2(normalStart);
    const barWidth = round2(Math.max(1, scale.bandwidth));
    const startY = yFor(item.start);
    const endY = yFor(item.end);
    const rawHeight = Math.abs(endY - startY);
    const barHeight = round2(Math.max(minBarSize, rawHeight));
    const top = round2(Math.min(startY, endY) - (barHeight - rawHeight) / 2);
    const valueBelow = item.end < item.start;
    bars.push({
      ...item,
      index,
      x,
      y: top,
      width: barWidth,
      height: barHeight,
      center: { x: round2(x + barWidth / 2), y: round2(top + barHeight / 2) },
      valueX: round2(x + barWidth / 2),
      valueY: valueBelow ? round2(top + barHeight + 4) : round2(top - 4),
      valueBelow,
    });
  }

  const connectors: WaterfallConnectorGeometry[] = [];
  for (let index = 0; index < bars.length - 1; index += 1) {
    const from = bars[index];
    const to = bars[index + 1];
    if (!from || !to) continue;
    connectors.push({
      index,
      x1: rtl ? from.x : from.x + from.width,
      x2: rtl ? to.x + to.width : to.x,
      y: yFor(from.end),
    });
  }

  const ticks = niceTicks(model.domain.min, model.domain.max, tickCountForHeight(plot.height)).map(
    (value) => ({ value, y: yFor(value) }),
  );

  return { width, height, rtl, plot, domain: model.domain, baseline, bars, connectors, ticks };
}

/**
 * Hidden data table. One row per item, capped at 200 rows by default.
 *
 * The first rows are kept because the running total reads from the start. A
 * sign carries an increase or a decrease without the colour.
 */
export function waterfallTable(
  input: WaterfallModel | readonly WaterfallItem[] | undefined,
  options: WaterfallTableOptions = {},
): DataTableModel {
  const model = modelOf(input);
  const title = (options.caption ?? "").trim() || "Waterfall";
  const emptyText = options.emptyText ?? "No data";
  const valueText = options.formatValue ?? ((value: number) => formatValue(value));
  const requested = Math.floor(finiteNumber(options.maxRows) ?? WATERFALL_TABLE_MAX_ROWS);
  const maxRows = Math.max(0, requested);
  const limit = maxRows > 0 ? Math.min(model.items.length, maxRows) : model.items.length;

  const body = model.items
    .slice(0, limit)
    .map((item) => [
      item.label,
      item.type === "increase" ? "Increase" : item.type === "decrease" ? "Decrease" : "Total",
      signedValue(item.value, item.type, valueText),
      valueText(item.end),
    ]);

  return {
    caption:
      limit < model.items.length
        ? `${title}. Showing the first ${limit} of ${model.items.length} items.`
        : model.items.length === 0
          ? `${title}. ${emptyText}`
          : title,
    columns: ["Item", "Type", "Value", "Running total"],
    rows: body,
  };
}

/** One visible sentence that summarises the waterfall. */
export function waterfallSummary(
  input: WaterfallModel | readonly WaterfallItem[] | undefined,
  options: WaterfallSummaryOptions = {},
): string {
  const model = modelOf(input);
  const title = (options.title ?? "").trim() || "Waterfall";
  const emptyText = options.emptyText ?? "No data";
  if (model.items.length === 0) return `${title}. ${emptyText}`;

  const valueText = options.formatValue ?? ((value: number) => formatValue(value));
  let increases = 0;
  let decreases = 0;
  let totals = 0;
  for (const item of model.items) {
    if (item.type === "increase") increases += 1;
    else if (item.type === "decrease") decreases += 1;
    else totals += 1;
  }
  const parts = [
    `${title}.`,
    `${model.items.length} items.`,
    `${increases} increases, ${decreases} decreases, ${totals} totals.`,
    `Final total ${valueText(model.total)}.`,
    `Range ${valueText(model.domain.min)} to ${valueText(model.domain.max)}.`,
  ];
  return parts.join(" ");
}
