/**
 * Shared chart types.
 *
 * Pure data only. No DOM access, so the same types serve the elements, the
 * generated adapters, the unit tests and the server renderer.
 */

export type ChartTone =
  | "accent"
  | "gain"
  | "danger"
  | "muted"
  | "pending"
  | "carbon"
  | "series-1"
  | "series-2"
  | "series-3"
  | "series-4"
  | "series-5"
  | "series-6";

export type ChartAxis = "left" | "right";

export type SeriesType = "line" | "area" | "bar" | "scatter";

/** Line and area joining style. Step uses the shared horizontal-then-vertical path. */
export type ChartCurve = "linear" | "step";

export type ChartType =
  | "line"
  | "area"
  | "bar"
  | "grouped-bar"
  | "stacked-bar"
  | "stacked-area"
  | "sparkline";

export interface ChartSeries {
  /** Stable key for legend toggles and events. Defaults to `series-${index}`. */
  id?: string;
  name?: string;
  data: readonly (number | null | undefined)[];
  type?: SeriesType;
  tone?: ChartTone;
  /** CSS colour. Wins over `tone`. */
  color?: string;
  /** Series with the same non-empty key stack together. */
  stack?: string;
  /** Right axis needs a line or area series. Bars and stacks stay on the left. */
  axis?: ChartAxis;
  /** Line and area joining style. Defaults to linear. */
  curve?: ChartCurve;
  hidden?: boolean;
  /** Dash variant, so series differ without relying on colour alone. */
  dashed?: boolean;
}

export interface NormalizedSeries {
  id: string;
  name: string;
  type: SeriesType;
  tone: ChartTone;
  color: string;
  stack: string | null;
  axis: ChartAxis;
  curve: ChartCurve;
  hidden: boolean;
  dashed: boolean;
  /** Null is a gap. It is never removed, so labels and table rows stay aligned. */
  data: (number | null)[];
}

export interface DataPoint {
  x: number;
  y: number;
}

export interface PieSlice {
  id?: string;
  label: string;
  value: number;
  color?: string;
  tone?: ChartTone;
}

export interface PieSliceLayout {
  id: string;
  label: string;
  value: number;
  color: string;
  startAngle: number;
  endAngle: number;
  share: number;
}

export interface ScatterPoint {
  id?: string;
  x: number;
  y: number;
  size?: number;
  group?: string;
  label?: string;
}

export interface ScatterGroup {
  name: string;
  color?: string;
  tone?: ChartTone;
}

export interface DepthLevel {
  price: number;
  size: number;
}

export interface DepthLevelLayout extends DepthLevel {
  cumulative: number;
}

export interface DepthModel {
  bids: DepthLevelLayout[];
  asks: DepthLevelLayout[];
  mid: number;
  bestBid: number;
  bestAsk: number;
  spread: number;
  spreadPercent: number;
  crossed: boolean;
  totalBid: number;
  totalAsk: number;
  priceMin: number;
  priceMax: number;
  cumulativeMax: number;
}

export interface Candle {
  /** UTC epoch seconds. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface TimeValue {
  /** UTC epoch seconds. */
  time: number;
  value: number;
  [key: string]: unknown;
}

export type IndicatorKind = "sma" | "ema" | "line";

export interface OverlaySpec {
  id?: string;
  name?: string;
  kind: IndicatorKind;
  period?: number;
  data?: readonly TimeValue[];
  color?: string;
  width?: 1 | 2 | 3 | 4;
}

export interface ComparisonSpec {
  id?: string;
  name?: string;
  data: readonly TimeValue[];
  color?: string;
  /** Normalise to percent change from the first visible value. */
  normalize?: boolean;
}

export interface PaneSpec {
  id: string;
  height?: number;
  visible?: boolean;
  period?: number;
}

export type DrawingType =
  | "trendline"
  | "horizontal"
  | "fib"
  | "ray"
  | "channel"
  | "rectangle"
  | "ellipse"
  | "text"
  | "measure";

export interface DrawingPoint {
  /** UTC epoch seconds. */
  time: number;
  price: number;
}

/**
 * A drawing in data space.
 *
 * `horizontal` and `text` need one point. `trendline`, `fib`, `ray`,
 * `rectangle`, `ellipse` and `measure` need two. `channel` needs three: the
 * base line from the first two points and a price offset for the third.
 */
export interface Drawing {
  id: string;
  type: DrawingType;
  points: readonly DrawingPoint[];
  color?: string;
  width?: number;
  label?: string;
}

export interface SeriesMarkerSpec {
  time: number;
  position: "aboveBar" | "belowBar" | "inBar";
  shape: "circle" | "square" | "arrowUp" | "arrowDown";
  color?: string;
  text?: string;
  size?: number;
}

export type ChartRange = "1D" | "1W" | "1M" | "3M" | "1Y" | "all";

export interface ChartPointDetail {
  seriesId: string;
  seriesIndex: number;
  dataIndex: number;
  label: string;
  value: number | null;
  x: number;
  y: number;
  source: "pointer" | "keyboard";
}

export interface ChartSeriesToggleDetail {
  id: string;
  name: string;
  hidden: boolean;
}

export interface ChartRangeDetail {
  range: ChartRange;
  from: number;
  to: number;
}

export interface DrawingChangeDetail {
  action: "create" | "update" | "delete" | "select";
  drawing: Drawing;
}
