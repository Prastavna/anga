/**
 * Public types for `anga-financial-chart`.
 *
 * The chart library is loaded lazily, so every type here is structural. Nothing
 * in this module imports the runtime or touches the DOM.
 */

import type {
  Candle,
  ChartPointDetail,
  ChartRange,
  ComparisonSpec,
  Drawing,
  DrawingChangeDetail,
  DrawingPoint,
  DrawingType,
  OverlaySpec,
  PaneSpec,
  SeriesMarkerSpec,
  TimeValue,
} from "../chart/core/types.ts";

export type {
  Candle,
  ChartPointDetail,
  ChartRange,
  ComparisonSpec,
  Drawing,
  DrawingChangeDetail,
  DrawingPoint,
  DrawingType,
  OverlaySpec,
  PaneSpec,
  SeriesMarkerSpec,
  TimeValue,
};

/** Tool armed for pointer drawing. */
export type FinancialDrawingTool = "trendline" | "fib" | "horizontal" | null;

/** Price axis presentation used for the candle series. */
export type FinancialPriceFormatType = "price" | "volume" | "percent";

export interface FinancialPriceFormat {
  type?: FinancialPriceFormatType;
  /** Fixed decimals. Derived from `minMove` when omitted. */
  precision?: number;
  /** Smallest price increment, for example `0.01`. */
  minMove?: number;
  /** ISO 4217 code used by the visible summary and hidden table. */
  currency?: string;
}

/** Price scale mode. Mirrors the library values without importing them. */
export type FinancialScaleMode = "normal" | "log" | "percentage";

export interface FinancialVolumeOptions {
  visible?: boolean;
  /** Render volume in its own pane instead of an overlay on the price pane. */
  pane?: boolean;
  /** Pane height in pixels when `pane` is true. */
  height?: number;
}

export type FinancialCrosshairMode = "normal" | "magnet" | "hidden";

export interface FinancialCrosshairOptions {
  mode?: FinancialCrosshairMode;
  vertLine?: boolean;
  horzLine?: boolean;
}

export interface FinancialCrosshairSeriesValue {
  id: string;
  name: string;
  kind: "candle" | "line" | "histogram" | "comparison";
  value: number | null;
}

export interface FinancialCrosshairMoveDetail {
  /** UTC epoch seconds, or null outside the data set. */
  time: number | null;
  logical: number | null;
  point: { x: number; y: number } | null;
  paneIndex: number;
  series: FinancialCrosshairSeriesValue[];
}

export type FinancialPointClickDetail = FinancialCrosshairMoveDetail;

export interface FinancialVisibleRangeDetail {
  /** UTC epoch seconds. */
  from: number;
  /** UTC epoch seconds. */
  to: number;
}

export interface FinancialRangeChangeDetail {
  range: ChartRange;
  /** UTC epoch seconds. */
  from: number;
  /** UTC epoch seconds. */
  to: number;
}

export interface FinancialEngineErrorDetail {
  message: string;
}

/** A point the chart reports through `point-click` and `crosshair-move`. */
export type FinancialPointDetail = ChartPointDetail;
