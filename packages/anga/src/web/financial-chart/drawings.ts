/**
 * Drawing support.
 *
 * Horizontal levels are real price lines. Trendlines and Fibonacci retracements
 * need a series primitive and are Phase 5; the factory seam below is the only
 * extension point, and it returns `null` until that phase lands. Nothing is
 * faked.
 */

import type { Drawing, DrawingPoint } from "../chart/core/types.ts";
import type { EngineSeries } from "./runtime.ts";
import { safeColor } from "./theme.ts";

export const DRAWING_LINE_STYLE = {
  solid: 0,
  dotted: 1,
  dashed: 2,
  largeDashed: 3,
  sparseDotted: 4,
} as const;

export interface PriceLineSpec {
  price: number;
  color: string;
  lineWidth: 1 | 2 | 3 | 4;
  lineStyle: number;
  axisLabelVisible: boolean;
  title: string;
}

export interface DrawingPrimitiveContext {
  series: EngineSeries;
  /** Price at a drawing point, once a coordinate model exists. */
  point: DrawingPoint;
}

/**
 * Factory for series primitives that draw non-horizontal shapes.
 *
 * Phase 5 supplies a trendline / Fibonacci primitive here. The default returns
 * `null`, which is why non-horizontal drawings render nothing today.
 */
export type DrawingPrimitiveFactory = (
  drawing: Drawing,
  context: DrawingPrimitiveContext,
) => unknown;

export const defaultDrawingPrimitiveFactory: DrawingPrimitiveFactory = () => null;

/** Build a horizontal price line, or null when the drawing is not horizontal. */
export function horizontalPriceLine(drawing: Drawing, fallbackColor: string): PriceLineSpec | null {
  if (drawing.type !== "horizontal") return null;
  const point = drawing.points[0];
  if (!point || !Number.isFinite(point.price)) return null;
  const width = Math.min(4, Math.max(1, Math.round(drawing.width ?? 1))) as 1 | 2 | 3 | 4;
  return {
    price: point.price,
    color: drawing.color ? safeColor(drawing.color, fallbackColor) : fallbackColor,
    lineWidth: width,
    lineStyle: width > 1 ? DRAWING_LINE_STYLE.dashed : DRAWING_LINE_STYLE.solid,
    axisLabelVisible: true,
    title: drawing.label ?? "",
  };
}

/** True when the drawing needs the Phase 5 primitive renderer. */
export function needsPrimitive(drawing: Drawing): boolean {
  return drawing.type === "trendline" || drawing.type === "fib";
}
