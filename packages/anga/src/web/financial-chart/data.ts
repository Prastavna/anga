/**
 * Mapping from ANGA data to the chart library's data shape.
 *
 * All indicator maths comes from `chart/core/financial.ts`. This module only
 * aligns time values, drops gaps into whitespace points and chooses colours.
 */

import {
  closes,
  ema,
  macd,
  normalizeCandles,
  percentChange,
  rangeWindow,
  rsi,
  sma,
} from "../chart/core/financial.ts";
import type {
  Candle,
  ChartRange,
  ComparisonSpec,
  OverlaySpec,
  PaneSpec,
  TimeValue,
} from "../chart/core/types.ts";
import { safeColor } from "./theme.ts";
import type { FinancialTheme } from "./theme.ts";

export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface VolumePoint {
  time: number;
  value: number;
  color: string;
}

export interface LinePoint {
  time: number;
  /** Absent means a whitespace point, which breaks the line at a real gap. */
  value?: number;
}

export interface IndicatorColors {
  accent: string;
  up: string;
  down: string;
  muted: string;
  series: readonly string[];
}

export interface BuiltOverlay {
  id: string;
  name: string;
  color: string;
  width: 1 | 2 | 3 | 4;
  data: LinePoint[];
}

export interface BuiltComparison {
  id: string;
  name: string;
  color: string;
  data: LinePoint[];
}

export type PaneSeriesKind = "line" | "histogram";

/** Line or histogram point. An absent value is a whitespace gap. */
export interface PanePoint {
  time: number;
  value?: number;
  color?: string;
}

export interface PaneSeriesSpec {
  kind: PaneSeriesKind;
  data: PanePoint[];
  options: Record<string, unknown>;
  id: string;
  /** Column label used by the hidden data table. */
  name: string;
}

export interface PaneGuide {
  price: number;
  color: string;
  title: string;
}

export interface BuiltPane {
  id: string;
  height?: number;
  period?: number;
  series: PaneSeriesSpec[];
  guides: PaneGuide[];
}

export function mapCandles(candles: readonly Candle[] | undefined): CandlePoint[] {
  return normalizeCandles(candles).map(({ time, open, high, low, close }) => ({
    time,
    open,
    high,
    low,
    close,
  }));
}

export function mapCandle(candle: Candle): CandlePoint {
  return {
    time: candle.time,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
  };
}

export function mapVolume(
  candles: readonly Candle[] | undefined,
  colors: Pick<IndicatorColors, "up" | "down">,
): VolumePoint[] {
  return normalizeCandles(candles)
    .filter((candle) => Number.isFinite(candle.volume ?? NaN))
    .map((candle) => ({
      time: candle.time,
      value: candle.volume as number,
      color: candle.close >= candle.open ? colors.up : colors.down,
    }));
}

/** Latest volume point, for streaming updates. */
export function lastVolumePoint(
  candle: Candle | undefined,
  colors: Pick<IndicatorColors, "up" | "down">,
): VolumePoint | null {
  if (!candle || !Number.isFinite(candle.volume ?? NaN)) return null;
  return {
    time: candle.time,
    value: candle.volume as number,
    color: candle.close >= candle.open ? colors.up : colors.down,
  };
}

function toLineData(values: readonly (number | null)[], times: readonly number[]): LinePoint[] {
  return values.map((value, index) => {
    const time = times[index];
    return Number.isFinite(value) && time !== undefined
      ? { time, value: value as number }
      : { time: time as number };
  });
}

/** Normalise arbitrary time/value points: finite values only, sorted, last wins. */
export function normalizeTimeValues(data: readonly TimeValue[] | undefined): TimeValue[] {
  const map = new Map<number, TimeValue>();
  for (const point of data ?? []) {
    if (!Number.isFinite(point.time) || !Number.isFinite(point.value)) continue;
    map.set(point.time, { time: point.time, value: point.value });
  }
  return [...map.values()].sort((a, b) => a.time - b.time);
}

export function buildOverlay(
  overlay: OverlaySpec,
  candles: readonly Candle[] | undefined,
  defaults: { color: string; width?: 1 | 2 | 3 | 4 },
): BuiltOverlay {
  const bars = normalizeCandles(candles);
  const times = bars.map((bar) => bar.time);
  const closesValue = closes(bars);
  const period = Math.max(1, Math.floor(overlay.period ?? 20));
  let values: (number | null)[];
  let name: string;

  if (overlay.kind === "sma") {
    values = sma(closesValue, period);
    name = `SMA ${period}`;
  } else if (overlay.kind === "ema") {
    values = ema(closesValue, period);
    name = `EMA ${period}`;
  } else {
    const provided = normalizeTimeValues(overlay.data);
    const byTime = new Map(provided.map((point) => [point.time, point.value]));
    values = times.map((time) => (byTime.has(time) ? (byTime.get(time) as number) : null));
    name = overlay.name ?? "Line";
  }

  return {
    id: overlay.id ?? `${overlay.kind}-${period}`,
    name: overlay.name ?? name,
    color: overlay.color ? safeColor(overlay.color, defaults.color) : defaults.color,
    width: overlay.width ?? defaults.width ?? 2,
    data: toLineData(values, times),
  };
}

/** Comparisons are normalised to percent change, so different price scales compare. */
export function buildComparison(
  comparison: ComparisonSpec,
  defaults: { color: string },
): BuiltComparison {
  const source = normalizeTimeValues(comparison.data);
  const data = comparison.normalize === false ? source : percentChange(source);
  return {
    id: comparison.id ?? comparison.name ?? "comparison",
    name: comparison.name ?? "Comparison",
    color: comparison.color ? safeColor(comparison.color, defaults.color) : defaults.color,
    data: data
      .filter((point) => Number.isFinite(point.time))
      .map((point) =>
        Number.isFinite(point.value)
          ? { time: point.time, value: point.value }
          : { time: point.time },
      ),
  };
}

function paneKind(id: string): "rsi" | "macd" | null {
  const value = id.toLowerCase();
  if (value.includes("rsi")) return "rsi";
  if (value.includes("macd")) return "macd";
  return null;
}

/** Build the series for an RSI or MACD pane. Other pane ids are ignored. */
export function buildIndicatorPane(
  pane: PaneSpec,
  candles: readonly Candle[] | undefined,
  colors: IndicatorColors,
): BuiltPane | null {
  const kind = paneKind(pane.id);
  if (!kind) return null;
  const bars = normalizeCandles(candles);
  const times = bars.map((bar) => bar.time);
  const values = closes(bars);
  const period = Math.max(1, Math.floor(pane.period ?? 14));

  if (kind === "rsi") {
    return {
      id: pane.id,
      height: pane.height,
      period,
      series: [
        {
          id: `${pane.id}-line`,
          name: `RSI ${period}`,
          kind: "line",
          data: toLineData(rsi(values, period), times),
          options: {
            color: colors.accent,
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
            priceFormat: { type: "price", precision: 2, minMove: 0.01 },
          },
        },
      ],
      guides: [
        { price: 70, color: colors.down, title: "70" },
        { price: 30, color: colors.up, title: "30" },
      ],
    };
  }

  const result = macd(values);
  return {
    id: pane.id,
    height: pane.height,
    period,
    series: [
      {
        id: `${pane.id}-histogram`,
        name: "MACD Histogram",
        kind: "histogram",
        data: result.histogram.map((value, index) =>
          Number.isFinite(value)
            ? {
                time: times[index],
                value: value as number,
                color: (value as number) >= 0 ? colors.up : colors.down,
              }
            : { time: times[index] },
        ),
        options: { priceLineVisible: false, lastValueVisible: false, base: 0 },
      },
      {
        id: `${pane.id}-macd`,
        name: "MACD",
        kind: "line",
        data: toLineData(result.macd, times),
        options: {
          color: colors.accent,
          lineWidth: 2,
          priceLineVisible: false,
          lastValueVisible: false,
        },
      },
      {
        id: `${pane.id}-signal`,
        name: "MACD Signal",
        kind: "line",
        data: toLineData(result.signal, times),
        options: {
          color: colors.muted,
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        },
      },
    ],
    guides: [{ price: 0, color: colors.muted, title: "0" }],
  };
}

export interface RangeWindow {
  from: number;
  to: number;
}

/** Visible window for a preset, from the shared core maths. */
export function rangeFor(
  range: ChartRange,
  candles: readonly Candle[] | undefined,
): RangeWindow | null {
  return rangeWindow(range, normalizeCandles(candles));
}

/** Convert a library time value to UTC seconds without touching a library type. */
export function timeToSeconds(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : Math.floor(parsed / 1000);
  }
  if (value && typeof value === "object") {
    const record = value as { year?: number; month?: number; day?: number };
    if (
      Number.isFinite(record.year) &&
      Number.isFinite(record.month) &&
      Number.isFinite(record.day)
    ) {
      return Math.floor(
        Date.UTC(record.year as number, (record.month as number) - 1, record.day as number) / 1000,
      );
    }
  }
  return null;
}

export function themeColors(theme: FinancialTheme): IndicatorColors {
  return {
    accent: theme.accentColor,
    up: theme.upColor,
    down: theme.downColor,
    muted: theme.mutedColor,
    series: theme.series,
  };
}

/** Pick a stable palette colour for an index. */
export function seriesColor(colors: IndicatorColors, index: number): string {
  return colors.series[index % colors.series.length] ?? colors.accent;
}
