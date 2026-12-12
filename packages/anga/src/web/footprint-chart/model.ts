/**
 * View model for the footprint chart element.
 *
 * The core keeps the pure geometry. This module turns raw input into the
 * throttled summary and table snapshot, and owns the locale-aware text. No DOM
 * access, so the server renderer and the unit tests agree with the client.
 */

import { clamp, formatDate, formatValue } from "../chart/core/index.ts";
import {
  clampMaxBars,
  footprintBarStats,
  footprintTableRows,
  normalizeFootprintBars,
  type FootprintBar,
  type FootprintBarData,
  type FootprintBarStats,
  type FootprintCellGeometry,
  type FootprintTableRow,
} from "../chart/core/footprint.ts";

/** Body rows kept in the hidden table. */
export const FOOTPRINT_TABLE_ROWS = 200;

export type FootprintMode = "bid-ask" | "delta" | "total";

export interface FootprintSummary {
  /** Bars in the visible window. */
  bars: number;
  /** Price levels in the visible window. */
  levels: number;
  /** First and last bar time. */
  from: number;
  to: number;
  /** Stats of the newest bar. */
  pocPrice: number;
  delta: number;
  total: number;
  valueAreaLevels: number;
  /** Totals across the visible window. */
  windowDelta: number;
  windowTotal: number;
  priceMin: number;
  priceMax: number;
}

export interface FootprintSnapshot {
  summary: FootprintSummary | null;
  rows: FootprintTableRow[];
  rowTotal: number;
}

export interface FootprintBuildOptions {
  maxBars: number;
  valueArea: number;
}

export interface FootprintCellSelection {
  time: number;
  price: number;
  bid: number;
  ask: number;
  total: number;
  delta: number;
  /** True when this cell is the point of control of its bar. */
  poc: boolean;
}

export interface FootprintAnnouncementOptions {
  label: string;
  time: string;
  price: string;
  bid: string;
  ask: string;
  total: string;
  delta: string;
  poc: boolean;
  bar: number;
  bars: number;
  level: number;
  levels: number;
}

/** Accept only array-shaped bars with a finite time. */
export function readFootprintBars(value: unknown): FootprintBar[] {
  if (!Array.isArray(value)) return [];
  const bars: FootprintBar[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const bar = item as FootprintBar;
    const time = Number(bar.time);
    if (!Number.isFinite(time)) continue;
    const levels = Array.isArray(bar.levels) ? bar.levels : [];
    bars.push({ time, levels });
  }
  return bars;
}

/** Value area share, clamped to 0..1. Non-finite input keeps 0.7. */
export function valueAreaFraction(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? clamp(number, 0, 1) : 0.7;
}

/** Fixed decimal places for prices, capped at 8. */
export function pricePrecision(value: unknown): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return 2;
  return Math.max(0, Math.min(8, Math.trunc(number)));
}

export function formatPrice(value: number, digits: number, locale: string): string {
  return formatValue(value, {
    locale,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatVolume(value: number, locale: string): string {
  return formatValue(value, { locale, maximumFractionDigits: 2 });
}

/**
 * Short volume text for a crowded cell. The tooltip and the table keep the
 * exact value; the cell rounds to whole units so two halves still fit.
 */
export function formatCellVolume(value: number, locale: string, compact: boolean): string {
  if (!Number.isFinite(value)) return "";
  const magnitude = Math.abs(value);
  if (magnitude >= 1000) {
    return formatValue(value, { locale, format: "compact", maximumFractionDigits: 1 });
  }
  return formatValue(value, {
    locale,
    maximumFractionDigits: compact ? 0 : 2,
  });
}

export function formatDelta(value: number, locale: string): string {
  if (!Number.isFinite(value)) return "";
  if (value === 0) return formatValue(0, { locale, maximumFractionDigits: 2 });
  const magnitude = formatValue(Math.abs(value), { locale, maximumFractionDigits: 2 });
  return `${value > 0 ? "+" : "-"}${magnitude}`;
}

/**
 * Short time label. Spans of a day or more show the date, shorter spans show
 * the time. UTC keeps the server and the client in agreement.
 */
export function formatFootprintTime(time: number, locale: string, spanSeconds: number): string {
  if (!Number.isFinite(time)) return "";
  const daily = Number.isFinite(spanSeconds) && spanSeconds >= 86_400;
  return formatDate(
    time * 1000,
    locale,
    daily
      ? { month: "short", day: "numeric", timeZone: "UTC" }
      : { hour: "2-digit", minute: "2-digit", timeZone: "UTC" },
  );
}

/** Full timestamp for the hidden table and the tooltip. */
export function formatFootprintStamp(time: number, locale: string): string {
  if (!Number.isFinite(time)) return "";
  return formatDate(time * 1000, locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function visibleBars(
  bars: readonly FootprintBar[] | undefined,
  maxBars: number,
): FootprintBarData[] {
  const cap = clampMaxBars(maxBars);
  const normalized = normalizeFootprintBars(bars);
  return normalized.length > cap ? normalized.slice(normalized.length - cap) : normalized;
}

function summarize(
  visible: readonly FootprintBarData[],
  valueArea: number,
): FootprintSummary | null {
  if (visible.length === 0) return null;
  const last = visible[visible.length - 1];
  const stats: FootprintBarStats = footprintBarStats(last, valueArea);
  let levels = 0;
  let bidVolume = 0;
  let askVolume = 0;
  let priceMin = Number.POSITIVE_INFINITY;
  let priceMax = Number.NEGATIVE_INFINITY;

  for (const bar of visible) {
    for (const level of bar.levels) {
      levels += 1;
      bidVolume += level.bid;
      askVolume += level.ask;
      if (level.price < priceMin) priceMin = level.price;
      if (level.price > priceMax) priceMax = level.price;
    }
  }

  return {
    bars: visible.length,
    levels,
    from: visible[0].time,
    to: last.time,
    pocPrice: stats.pocPrice,
    delta: stats.delta,
    total: stats.total,
    valueAreaLevels: stats.valueAreaPrices.length,
    windowDelta: askVolume - bidVolume,
    windowTotal: bidVolume + askVolume,
    priceMin: Number.isFinite(priceMin) ? priceMin : 0,
    priceMax: Number.isFinite(priceMax) ? priceMax : 0,
  };
}

/**
 * One throttled summary and table snapshot. The element rebuilds this at most
 * once every 250 ms during a stream, while the SVG keeps painting.
 */
export function buildFootprintSnapshot(
  bars: readonly FootprintBar[] | undefined,
  options: FootprintBuildOptions,
): FootprintSnapshot {
  const visible = visibleBars(bars, options.maxBars);
  const summary = summarize(visible, options.valueArea);
  if (!summary) return { summary: null, rows: [], rowTotal: 0 };

  const rows = footprintTableRows(visible, {
    maxBars: clampMaxBars(options.maxBars),
    maxRows: FOOTPRINT_TABLE_ROWS,
  });
  return { summary, rows, rowTotal: summary.levels };
}

export function footprintCellAnnouncement(options: FootprintAnnouncementOptions): string {
  const parts = [
    options.label,
    options.time,
    `Price ${options.price}`,
    `Bid ${options.bid}`,
    `Ask ${options.ask}`,
    `Total ${options.total}`,
    `Delta ${options.delta}`,
  ];
  if (options.poc) parts.push("Point of control");
  parts.push(
    `Bar ${options.bar} of ${options.bars}`,
    `Level ${options.level} of ${options.levels}`,
  );
  const text = parts
    .map((part) => part.trim().replace(/\.+$/, ""))
    .filter((part) => part.length > 0)
    .join(". ");
  return `${text}.`;
}

export function footprintCellSelection(
  cell: FootprintCellGeometry,
  poc: boolean,
): FootprintCellSelection {
  return {
    time: cell.time,
    price: cell.price,
    bid: cell.bid,
    ask: cell.ask,
    total: cell.total,
    delta: cell.delta,
    poc,
  };
}

export function footprintInstructions(rtl: boolean): string {
  const next = rtl ? "Left" : "Right";
  const previous = rtl ? "Right" : "Left";
  return (
    `Use ${next} and ${previous} arrows to move between bars. ` +
    "Use Up and Down arrows to move between prices. " +
    "Home and End jump to the first and last cell. " +
    "Press Enter to read the active cell. Press Escape to clear it."
  );
}
