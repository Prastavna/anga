/**
 * Drawing geometry and the series primitive.
 *
 * Every drawing stays in data space. Pixel coordinates are derived from the
 * chart's own mappers on each viewport change, never stored on the model.
 * Horizontal levels use native price lines; every other type shares one canvas
 * primitive on the candle series.
 */

import { formatDate, formatValue } from "../chart/core/format.ts";
import type { Drawing, DrawingPoint, DrawingType } from "../chart/core/types.ts";
import { safeColor } from "./theme.ts";

export const FIB_RATIOS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const DRAWING_HIT_TOLERANCE = 6;
export const MAX_TEXT_LABEL = 120;

const DRAWING_TYPES: readonly DrawingType[] = [
  "trendline",
  "horizontal",
  "fib",
  "ray",
  "channel",
  "rectangle",
  "ellipse",
  "text",
  "measure",
];

/** Types added after the first release. They require an exact point count. */
const EXACT_POINT_TYPES: ReadonlySet<DrawingType> = new Set([
  "ray",
  "channel",
  "rectangle",
  "ellipse",
  "text",
  "measure",
]);

const MAX_DRAWING_WIDTH = 4;
const MIN_DRAWING_WIDTH = 1;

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

export interface Point2D {
  x: number;
  y: number;
}

export interface Bounds2D {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface DrawingMappers {
  timeToX(time: number): number | null;
  priceToY(price: number): number | null;
}

export interface FibPriceLevel {
  ratio: number;
  label: string;
  price: number;
}

export interface FibLevel extends FibPriceLevel {
  y: number;
}

export interface DrawingLayout {
  id: string;
  type: Drawing["type"];
  color: string;
  width: number;
  selected: boolean;
  draft: boolean;
  start: Point2D | null;
  end: Point2D | null;
  levels: FibLevel[];
  /** Ray extension to the pane edge, in the direction of travel. */
  extend: Point2D | null;
  /** Channel offset handle, at the second time and the offset price. */
  offset: Point2D | null;
  /** Channel parallel line, offset from the base line by the third price. */
  parallel: { start: Point2D; end: Point2D } | null;
  /** Rectangle and ellipse bounding box. */
  bounds: Bounds2D | null;
  /** Text or measure label. Author text is truncated at MAX_TEXT_LABEL. */
  label: string;
  /** Where the label is painted. */
  labelAnchor: Point2D | null;
  /** Absolute time-index difference for a measure, when the data can supply it. */
  bars: number | null;
}

export interface DrawingHit {
  id: string;
  /**
   * Kept to the drag contract the runtime already understands. The third
   * channel handle reports `handle: "offset"` instead.
   */
  part: "start" | "end" | "body";
  handle?: "offset";
  distance: number;
  cursorStyle: string;
}

export interface DrawingTextOptions {
  locale?: string;
  timeZone?: string;
  priceFormat?: {
    type?: string;
    precision?: number;
    currency?: string;
  };
}

/** One valid data point, or null. Times and prices must be finite numbers. */
export function normalizeDrawingPoint(value: unknown): DrawingPoint | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { time?: unknown; price?: unknown };
  if (typeof candidate.time !== "number" || !Number.isFinite(candidate.time)) return null;
  if (typeof candidate.price !== "number" || !Number.isFinite(candidate.price)) return null;
  return { time: candidate.time, price: candidate.price };
}

function normalizeWidth(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(MAX_DRAWING_WIDTH, Math.max(MIN_DRAWING_WIDTH, Math.round(value)));
}

/** Required point count for a drawing type. Unknown types need two points. */
export function drawingPointCount(type: DrawingType): number {
  if (type === "horizontal" || type === "text") return 1;
  if (type === "channel") return 3;
  return 2;
}

/**
 * Convert untrusted data to a drawing the chart can render.
 *
 * A horizontal level keeps its first point only. Trendlines and Fibonacci
 * retracements need two points and keep the first two, as they always have.
 * The newer types need an exact count: text has one point, a channel has three
 * and the rest have two. An unknown type, an empty id, a missing point or a
 * non-finite coordinate rejects the drawing.
 */
export function normalizeDrawing(value: unknown): Drawing | null {
  if (!value || typeof value !== "object") return null;
  const source = value as {
    id?: unknown;
    type?: unknown;
    points?: unknown;
    color?: unknown;
    width?: unknown;
    label?: unknown;
  };
  if (typeof source.id !== "string" || source.id.trim() === "") return null;
  if (!DRAWING_TYPES.includes(source.type as DrawingType)) return null;
  if (!Array.isArray(source.points)) return null;

  const points: DrawingPoint[] = [];
  for (const entry of source.points) {
    const point = normalizeDrawingPoint(entry);
    if (!point) return null;
    points.push(point);
  }

  const type = source.type as DrawingType;
  const required = drawingPointCount(type);
  if (points.length < required) return null;
  if (EXACT_POINT_TYPES.has(type) && points.length !== required) return null;
  const accepted = points.slice(0, required);

  const drawing: Drawing = { id: source.id, type, points: accepted };
  if (typeof source.color === "string" && source.color.trim() !== "") {
    drawing.color = source.color.trim();
  }
  const width = normalizeWidth(source.width);
  if (width !== undefined) drawing.width = width;
  if (typeof source.label === "string") drawing.label = source.label;
  return drawing;
}

/**
 * Normalise a host-supplied list. Invalid entries are dropped and a repeated
 * id keeps its last definition, so an update in place cannot create a second
 * price line.
 */
export function normalizeDrawingList(value: unknown): Drawing[] {
  if (!Array.isArray(value)) return [];
  const byId = new Map<string, Drawing>();
  for (const entry of value) {
    const drawing = normalizeDrawing(entry);
    if (drawing) byId.set(drawing.id, drawing);
  }
  return [...byId.values()];
}

export function sameDrawing(a: Drawing, b: Drawing): boolean {
  if (a.id !== b.id || a.type !== b.type) return false;
  if ((a.color ?? "") !== (b.color ?? "")) return false;
  if ((a.width ?? 1) !== (b.width ?? 1)) return false;
  if ((a.label ?? "") !== (b.label ?? "")) return false;
  if (a.points.length !== b.points.length) return false;
  return a.points.every(
    (point, index) => point.time === b.points[index].time && point.price === b.points[index].price,
  );
}

/**
 * Bar index for a time, by binary search.
 *
 * An exact time match wins. Otherwise the nearest index is returned, so a
 * measure between two bars still reports a whole number of bars. A non-finite
 * time or an empty list is null.
 */
export function barTimeIndex(bars: readonly { time: number }[], time: number): number | null {
  if (bars.length === 0 || !Number.isFinite(time)) return null;
  const first = bars[0].time;
  const last = bars[bars.length - 1].time;
  if (time <= first) return 0;
  if (time >= last) return bars.length - 1;

  let low = 0;
  let high = bars.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const value = bars[middle].time;
    if (value === time) return middle;
    if (value < time) low = middle + 1;
    else high = middle - 1;
  }
  const before = bars[low - 1];
  const after = bars[low];
  return time - before.time <= after.time - time ? low - 1 : low;
}

export function fibRateLabel(ratio: number): string {
  return `${Math.round(ratio * 1000) / 10}%`;
}

/** Fibonacci prices between two anchors, including both endpoints. */
export function fibLevels(from: DrawingPoint, to: DrawingPoint): FibPriceLevel[] {
  return FIB_RATIOS.map((ratio) => ({
    ratio,
    label: fibRateLabel(ratio),
    price: from.price + (to.price - from.price) * ratio,
  }));
}

/** Distance from a point to a finite segment. Non-finite input is never a hit. */
export function distanceToSegment(px: number, py: number, start: Point2D, end: Point2D): number {
  if (
    !Number.isFinite(px) ||
    !Number.isFinite(py) ||
    !Number.isFinite(start.x) ||
    !Number.isFinite(start.y) ||
    !Number.isFinite(end.x) ||
    !Number.isFinite(end.y)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(px - start.x, py - start.y);
  const t = Math.max(0, Math.min(1, ((px - start.x) * dx + (py - start.y) * dy) / lengthSquared));
  return Math.hypot(px - (start.x + t * dx), py - (start.y + t * dy));
}

export function projectPoint(point: DrawingPoint, mappers: DrawingMappers): Point2D | null {
  const x = mappers.timeToX(point.time);
  const y = mappers.priceToY(point.price);
  if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

function clampLabel(value: string | undefined): string {
  const text = (value ?? "").slice(0, MAX_TEXT_LABEL);
  return text.trim() === "" ? "Text" : text;
}

function measureLabel(startPrice: number, endPrice: number, bars: number | null): string {
  const delta = endPrice - startPrice;
  const percent = startPrice === 0 ? null : (delta / startPrice) * 100;
  const change =
    percent === null ? delta.toFixed(2) : `${delta.toFixed(2)} (${percent.toFixed(1)}%)`;
  if (bars === null) return change;
  return `${change} · ${bars} ${bars === 1 ? "bar" : "bars"}`;
}

function measureBars(
  from: DrawingPoint,
  to: DrawingPoint,
  timeIndex: ((time: number) => number | null) | undefined,
): number | null {
  if (!timeIndex) return null;
  try {
    const first = timeIndex(from.time);
    const last = timeIndex(to.time);
    if (first === null || last === null) return null;
    if (!Number.isFinite(first) || !Number.isFinite(last)) return null;
    return Math.abs(last - first);
  } catch {
    return null;
  }
}

function boundsBetween(start: Point2D, end: Point2D): Bounds2D | null {
  if (
    !Number.isFinite(start.x) ||
    !Number.isFinite(start.y) ||
    !Number.isFinite(end.x) ||
    !Number.isFinite(end.y)
  ) {
    return null;
  }
  return {
    left: Math.min(start.x, end.x),
    top: Math.min(start.y, end.y),
    right: Math.max(start.x, end.x),
    bottom: Math.max(start.y, end.y),
  };
}

/** Extend a ray from `start` through `end` to the pane rectangle. */
export function extendRay(
  start: Point2D,
  end: Point2D,
  paneWidth: number,
  paneHeight: number,
): Point2D | null {
  if (
    !Number.isFinite(start.x) ||
    !Number.isFinite(start.y) ||
    !Number.isFinite(end.x) ||
    !Number.isFinite(end.y)
  ) {
    return null;
  }
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return { x: end.x, y: end.y };
  let t = Number.POSITIVE_INFINITY;
  if (dx > 0 && paneWidth > 0) t = Math.min(t, (paneWidth - start.x) / dx);
  if (dx < 0) t = Math.min(t, (0 - start.x) / dx);
  if (paneHeight > 0) {
    if (dy > 0) t = Math.min(t, (paneHeight - start.y) / dy);
    if (dy < 0) t = Math.min(t, (0 - start.y) / dy);
  }
  if (!Number.isFinite(t) || t <= 1) return { x: end.x, y: end.y };
  return { x: start.x + dx * t, y: start.y + dy * t };
}

/**
 * Convert one drawing to pane coordinates. Horizontal levels span the pane
 * width for hit testing; the primitive does not draw them. A level only needs
 * a price, so it still renders when its original time has left the data set.
 */
export function layoutDrawing(
  drawing: Drawing,
  mappers: DrawingMappers,
  paneWidth = 0,
  options: {
    selected?: boolean;
    draft?: boolean;
    color?: string;
    paneHeight?: number;
    timeIndex?: (time: number) => number | null;
  } = {},
): DrawingLayout | null {
  const startPoint = drawing.points[0];
  if (!startPoint) return null;
  if (!Number.isFinite(startPoint.time) || !Number.isFinite(startPoint.price)) return null;

  const base = {
    id: drawing.id,
    type: drawing.type,
    color: drawing.color || options.color || "",
    width: normalizeWidth(drawing.width) ?? MIN_DRAWING_WIDTH,
    selected: Boolean(options.selected),
    draft: Boolean(options.draft),
    start: null as Point2D | null,
    end: null as Point2D | null,
    levels: [] as FibLevel[],
    extend: null as Point2D | null,
    offset: null as Point2D | null,
    parallel: null as { start: Point2D; end: Point2D } | null,
    bounds: null as Bounds2D | null,
    label: "",
    labelAnchor: null as Point2D | null,
    bars: null as number | null,
  };

  if (drawing.type === "horizontal") {
    const y = mappers.priceToY(startPoint.price);
    if (y === null || !Number.isFinite(y)) return null;
    return {
      ...base,
      start: { x: 0, y },
      end: { x: Math.max(0, paneWidth), y },
    };
  }

  const start = projectPoint(startPoint, mappers);
  if (!start) return null;

  if (drawing.type === "text") {
    return {
      ...base,
      start,
      label: clampLabel(drawing.label),
      labelAnchor: { x: start.x + 10, y: start.y - 14 },
    };
  }

  const endPoint = drawing.points[1];
  if (!endPoint) return null;
  if (!Number.isFinite(endPoint.time) || !Number.isFinite(endPoint.price)) return null;
  const end = projectPoint(endPoint, mappers);
  if (!end) return null;

  const layout: DrawingLayout = { ...base, start, end };

  if (drawing.type === "fib") {
    for (const level of fibLevels(startPoint, endPoint)) {
      const y = mappers.priceToY(level.price);
      if (y !== null && Number.isFinite(y)) {
        layout.levels.push({ ...level, y });
      }
    }
    return layout;
  }

  if (drawing.type === "ray") {
    layout.extend = extendRay(
      start,
      end,
      Math.max(0, paneWidth),
      Math.max(0, options.paneHeight ?? 0),
    );
    return layout;
  }

  if (drawing.type === "channel") {
    const third = drawing.points[2];
    if (!third || !Number.isFinite(third.price)) return null;
    const offsetPrice = third.price - endPoint.price;
    const parallelStartY = mappers.priceToY(startPoint.price + offsetPrice);
    const parallelEndY = mappers.priceToY(endPoint.price + offsetPrice);
    if (parallelStartY !== null && parallelEndY !== null) {
      if (Number.isFinite(parallelStartY) && Number.isFinite(parallelEndY)) {
        layout.parallel = {
          start: { x: start.x, y: parallelStartY },
          end: { x: end.x, y: parallelEndY },
        };
        layout.offset = { x: end.x, y: parallelEndY };
      }
    }
    return layout;
  }

  if (drawing.type === "rectangle" || drawing.type === "ellipse") {
    layout.bounds = boundsBetween(start, end);
    return layout;
  }

  if (drawing.type === "measure") {
    layout.bars = measureBars(startPoint, endPoint, options.timeIndex);
    layout.label = measureLabel(startPoint.price, endPoint.price, layout.bars);
    layout.labelAnchor = {
      x: (start.x + end.x) / 2 + 8,
      y: (start.y + end.y) / 2 - 10,
    };
    return layout;
  }

  return layout;
}

export function layoutDrawings(
  drawings: readonly Drawing[],
  mappers: DrawingMappers,
  paneWidth: number,
  options: {
    selected?: string | null;
    draft?: Drawing | null;
    color?: string;
    paneHeight?: number;
    timeIndex?: (time: number) => number | null;
  } = {},
): DrawingLayout[] {
  const result: DrawingLayout[] = [];
  for (const drawing of drawings) {
    const layout = layoutDrawing(drawing, mappers, paneWidth, {
      selected: options.selected === drawing.id,
      color: options.color,
      paneHeight: options.paneHeight,
      timeIndex: options.timeIndex,
    });
    if (layout) result.push(layout);
  }
  if (options.draft) {
    const draft = layoutDrawing(options.draft, mappers, paneWidth, {
      selected: true,
      draft: true,
      color: options.color,
      paneHeight: options.paneHeight,
      timeIndex: options.timeIndex,
    });
    if (draft) result.push(draft);
  }
  return result;
}

function insideBounds(bounds: Bounds2D, x: number, y: number, grow = 0): boolean {
  return (
    x >= bounds.left - grow &&
    x <= bounds.right + grow &&
    y >= bounds.top - grow &&
    y <= bounds.bottom + grow
  );
}

function nearEllipse(bounds: Bounds2D, x: number, y: number, tolerance: number): boolean {
  const rx = (bounds.right - bounds.left) / 2;
  const ry = (bounds.bottom - bounds.top) / 2;
  if (rx <= 0 || ry <= 0) return false;
  const dx = (x - (bounds.left + bounds.right) / 2) / rx;
  const dy = (y - (bounds.top + bounds.bottom) / 2) / ry;
  if (dx * dx + dy * dy <= 1) return true;
  const edge = Math.max(rx, ry);
  return (Math.sqrt(dx * dx + dy * dy) - 1) * edge <= tolerance;
}

function textBox(layout: DrawingLayout): Bounds2D | null {
  if (!layout.labelAnchor) return null;
  const width = Math.max(16, layout.label.length * 6.2 + 4);
  return {
    left: layout.labelAnchor.x - 2,
    top: layout.labelAnchor.y - 9,
    right: layout.labelAnchor.x - 2 + width,
    bottom: layout.labelAnchor.y + 9,
  };
}

/** Hit test with endpoint priority over the body. Topmost drawing wins. */
export function hitTestLayouts(
  layouts: readonly DrawingLayout[],
  x: number,
  y: number,
  tolerance = DRAWING_HIT_TOLERANCE,
): DrawingHit | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  for (let index = layouts.length - 1; index >= 0; index -= 1) {
    const layout = layouts[index];
    const { start, end } = layout;
    if (!start) continue;

    const endpoints = end && layout.type !== "horizontal" && layout.type !== "text";
    if (endpoints && end) {
      const startDistance = Math.hypot(x - start.x, y - start.y);
      if (startDistance <= tolerance) {
        return { id: layout.id, part: "start", distance: startDistance, cursorStyle: "grab" };
      }
      const endDistance = Math.hypot(x - end.x, y - end.y);
      if (endDistance <= tolerance) {
        return { id: layout.id, part: "end", distance: endDistance, cursorStyle: "grab" };
      }
    }

    if (layout.type === "channel" && layout.offset) {
      const distance = Math.hypot(x - layout.offset.x, y - layout.offset.y);
      if (distance <= tolerance) {
        return {
          id: layout.id,
          part: "body",
          handle: "offset",
          distance,
          cursorStyle: "ns-resize",
        };
      }
    }

    if (layout.type === "fib" && end) {
      for (const level of layout.levels) {
        const distance = distanceToSegment(
          x,
          y,
          { x: start.x, y: level.y },
          { x: end.x, y: level.y },
        );
        if (distance <= tolerance) {
          return { id: layout.id, part: "body", distance, cursorStyle: "move" };
        }
      }
      continue;
    }

    if (layout.type === "ray") {
      const distance = distanceToSegment(x, y, start, layout.extend ?? end ?? start);
      if (distance <= tolerance) {
        return { id: layout.id, part: "body", distance, cursorStyle: "move" };
      }
      continue;
    }

    if (layout.type === "channel" && end) {
      let distance = Number.POSITIVE_INFINITY;
      distance = Math.min(distance, distanceToSegment(x, y, start, end));
      if (layout.parallel) {
        distance = Math.min(
          distance,
          distanceToSegment(x, y, layout.parallel.start, layout.parallel.end),
        );
        distance = Math.min(distance, distanceToSegment(x, y, start, layout.parallel.start));
        distance = Math.min(distance, distanceToSegment(x, y, end, layout.parallel.end));
      }
      if (distance <= tolerance) {
        return { id: layout.id, part: "body", distance, cursorStyle: "move" };
      }
      continue;
    }

    if (layout.type === "rectangle" && layout.bounds) {
      if (insideBounds(layout.bounds, x, y, tolerance)) {
        return { id: layout.id, part: "body", distance: 0, cursorStyle: "move" };
      }
      continue;
    }

    if (layout.type === "ellipse" && layout.bounds) {
      if (nearEllipse(layout.bounds, x, y, tolerance)) {
        return { id: layout.id, part: "body", distance: 0, cursorStyle: "move" };
      }
      continue;
    }

    if (layout.type === "text") {
      const box = textBox(layout);
      const dot = Math.hypot(x - start.x, y - start.y);
      if (dot <= tolerance || (box && insideBounds(box, x, y, 0))) {
        return { id: layout.id, part: "body", distance: dot, cursorStyle: "move" };
      }
      continue;
    }

    if (layout.type === "measure" && end) {
      const box = textBox(layout);
      const distance = distanceToSegment(x, y, start, end);
      if (distance <= tolerance || (box && insideBounds(box, x, y, 0))) {
        return { id: layout.id, part: "body", distance, cursorStyle: "move" };
      }
      continue;
    }

    if (end) {
      const distance = distanceToSegment(x, y, start, end);
      if (distance <= tolerance) {
        return { id: layout.id, part: "body", distance, cursorStyle: "move" };
      }
    } else {
      const distance = Math.abs(y - start.y);
      if (distance <= tolerance) {
        return { id: layout.id, part: "body", distance, cursorStyle: "move" };
      }
    }
  }
  return null;
}

/** Build a horizontal price line, or null when the drawing is not horizontal. */
export function horizontalPriceLine(drawing: Drawing, fallbackColor: string): PriceLineSpec | null {
  if (drawing.type !== "horizontal") return null;
  const point = drawing.points[0];
  if (!point || !Number.isFinite(point.price)) return null;
  const width = (normalizeWidth(drawing.width) ?? MIN_DRAWING_WIDTH) as 1 | 2 | 3 | 4;
  return {
    price: point.price,
    color: drawing.color ? safeColor(drawing.color, fallbackColor) : fallbackColor,
    lineWidth: width,
    lineStyle: width > 1 ? DRAWING_LINE_STYLE.dashed : DRAWING_LINE_STYLE.solid,
    axisLabelVisible: true,
    title: drawing.label ?? "",
  };
}

/** Short name for the hidden drawing list. */
export function drawingTypeLabel(type: DrawingType): string {
  switch (type) {
    case "trendline":
      return "Trend line";
    case "fib":
      return "Fibonacci retracement";
    case "horizontal":
      return "Horizontal level";
    case "ray":
      return "Ray";
    case "channel":
      return "Parallel channel";
    case "rectangle":
      return "Rectangle";
    case "ellipse":
      return "Ellipse";
    case "text":
      return "Text label";
    case "measure":
      return "Measure";
  }
}

function textPriceOptions(options: DrawingTextOptions) {
  const format = options.priceFormat;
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
    locale: options.locale ?? "",
    format: kind,
    currency: format?.currency,
    ...digits,
  };
}

function textTimeLabel(time: number, options: DrawingTextOptions): string {
  return formatDate(time * 1000, options.locale ?? "", {
    timeZone: options.timeZone || undefined,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * One line for the hidden drawing list and announcements. It mirrors the
 * format of the original three types and adds the newer ones.
 */
export function describeDrawingText(drawing: Drawing, options: DrawingTextOptions = {}): string {
  const kind = drawingTypeLabel(drawing.type);
  const first = drawing.points[0];
  if (!first) return kind;
  const price = textPriceOptions(options);
  const start = `${textTimeLabel(first.time, options)} ${formatValue(first.price, price)}`;
  if (drawing.type === "text") {
    return `${kind}, ${clampLabel(drawing.label)}, ${start}`;
  }
  if (drawing.type === "horizontal") {
    return `${kind}, ${start}`;
  }
  const last = drawing.points[1];
  if (!last) return `${kind}, ${start}`;
  const end = `${textTimeLabel(last.time, options)} ${formatValue(last.price, price)}`;
  if (drawing.type === "channel") {
    const third = drawing.points[2];
    const offset = third ? `, offset ${formatValue(third.price, price)}` : "";
    return `${kind}, ${start} to ${end}${offset}`;
  }
  if (drawing.type === "measure") {
    return `${kind}, ${start} to ${end}`;
  }
  return `${kind}, ${start} to ${end}`;
}

/* -------------------------------------------------------------------------- */
/* Series primitive                                                           */
/* -------------------------------------------------------------------------- */

interface PrimitiveTimeScale {
  timeToCoordinate(time: number): number | null;
}

interface PrimitiveChart {
  timeScale(): PrimitiveTimeScale;
  paneSize?(paneIndex?: number): { width: number; height: number };
}

interface PrimitiveSeries {
  priceToCoordinate(price: number): number | null;
}

interface PrimitiveTarget {
  useMediaCoordinateSpace(callback: (scope: { context: CanvasRenderingContext2D }) => void): void;
}

interface PrimitiveAttached {
  chart: PrimitiveChart;
  series: PrimitiveSeries;
  requestUpdate?: () => void;
}

export interface DrawingOverlayOptions {
  getDrawings: () => readonly Drawing[];
  getSelected: () => string | null;
  getDraft: () => Drawing | null;
  getColor: () => string;
  /** Bar index for a time. A measure label uses it to report an exact count. */
  timeIndex?: (time: number) => number | null;
}

export interface DrawingPrimitiveLike {
  attached?(param: PrimitiveAttached): void;
  detached?(): void;
  updateAllViews?(): void;
  paneViews?(): readonly unknown[];
  hitTest?(x: number, y: number): unknown;
  refresh?(): void;
  setHovered?(hit: DrawingHit | null): void;
}

export type DrawingPrimitiveFactory = (options: DrawingOverlayOptions) => DrawingPrimitiveLike;

const FIB_DASH = [4, 3];
const FILL_ALPHA = 0.12;

class DrawingRenderer {
  private readonly primitive: DrawingOverlayPrimitive;

  constructor(primitive: DrawingOverlayPrimitive) {
    this.primitive = primitive;
  }

  draw(target: PrimitiveTarget): void {
    target.useMediaCoordinateSpace(({ context }) => {
      this.primitive.render(context);
    });
  }
}

class DrawingPaneView {
  private readonly primitive: DrawingOverlayPrimitive;

  constructor(primitive: DrawingOverlayPrimitive) {
    this.primitive = primitive;
  }

  zOrder(): "top" {
    return "top";
  }

  renderer(): DrawingRenderer | null {
    return this.primitive.hasLayouts() ? new DrawingRenderer(this.primitive) : null;
  }
}

function drawHandle(
  context: CanvasRenderingContext2D,
  point: Point2D,
  radius: number,
  color: string,
): void {
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
  context.lineWidth = 1;
  context.strokeStyle = "#ffffff";
  context.stroke();
}

/** One primitive for every non-horizontal drawing. */
export class DrawingOverlayPrimitive implements DrawingPrimitiveLike {
  private chart: PrimitiveChart | null = null;
  private series: PrimitiveSeries | null = null;
  private requestUpdate: (() => void) | null = null;
  private layouts: DrawingLayout[] = [];
  private hovered: DrawingHit | null = null;
  private readonly view = new DrawingPaneView(this);
  private readonly views = [this.view];

  private readonly options: DrawingOverlayOptions;

  constructor(options: DrawingOverlayOptions) {
    this.options = options;
  }

  attached(param: PrimitiveAttached): void {
    this.chart = param.chart;
    this.series = param.series;
    this.requestUpdate = param.requestUpdate ?? null;
    this.refresh();
  }

  detached(): void {
    this.chart = null;
    this.series = null;
    this.requestUpdate = null;
    this.layouts = [];
    this.hovered = null;
  }

  /** Re-resolve every coordinate and ask the chart to repaint. */
  refresh(): void {
    this.recompute();
    this.requestUpdate?.();
  }

  updateAllViews(): void {
    this.recompute();
  }

  paneViews(): readonly unknown[] {
    return this.views;
  }

  hitTest(x: number, y: number): unknown {
    const hit = hitTestLayouts(this.layouts, x, y);
    this.setHovered(hit);
    if (!hit) return null;
    return {
      externalId: hit.id,
      zOrder: "top",
      cursorStyle: hit.cursorStyle,
      distance: hit.distance,
      hitTestPriority: hit.part === "body" ? 1 : 2,
      itemType: "primitive",
    };
  }

  setHovered(hit: DrawingHit | null): void {
    const before = this.hovered;
    if (before?.id === hit?.id && before?.part === hit?.part) return;
    this.hovered = hit;
    this.requestUpdate?.();
  }

  hasLayouts(): boolean {
    return this.layouts.length > 0;
  }

  render(context: CanvasRenderingContext2D): void {
    if (!this.chart || !this.series || this.layouts.length === 0) return;
    const color = this.options.getColor() || "#25304a";
    context.save();
    context.lineJoin = "round";
    context.lineCap = "round";
    context.textBaseline = "middle";
    context.font = "11px system-ui, sans-serif";

    for (const layout of this.layouts) {
      if (layout.type === "horizontal") continue;
      const { start, end } = layout;
      if (!start) continue;
      const stroke = layout.color || color;
      const hovered = this.hovered?.id === layout.id;
      const width = Math.max(1, layout.width) + (layout.selected ? 1 : 0);

      context.strokeStyle = stroke;
      context.fillStyle = stroke;
      context.lineWidth = width;
      const dash = layout.draft ? [3, 3] : layout.type === "fib" ? FIB_DASH : [];
      context.setLineDash(dash);

      if (layout.type === "fib" && end) {
        for (const level of layout.levels) {
          context.beginPath();
          context.moveTo(start.x, level.y);
          context.lineTo(end.x, level.y);
          context.stroke();
          context.setLineDash([]);
          const label = `${level.label} ${level.price.toFixed(2)}`;
          const labelX = Math.max(start.x, end.x) + 6;
          context.fillText(label, labelX, level.y);
          context.setLineDash(dash);
        }
      } else if (layout.type === "ray") {
        const tip = layout.extend ?? end ?? start;
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(tip.x, tip.y);
        context.stroke();
      } else if (layout.type === "channel" && end) {
        const parallel = layout.parallel;
        if (parallel) {
          context.beginPath();
          context.moveTo(start.x, start.y);
          context.lineTo(end.x, end.y);
          context.moveTo(parallel.start.x, parallel.start.y);
          context.lineTo(parallel.end.x, parallel.end.y);
          context.stroke();
          context.beginPath();
          context.moveTo(start.x, start.y);
          context.lineTo(end.x, end.y);
          context.lineTo(parallel.end.x, parallel.end.y);
          context.lineTo(parallel.start.x, parallel.start.y);
          context.closePath();
          context.globalAlpha = FILL_ALPHA;
          context.fill();
          context.globalAlpha = 1;
          context.beginPath();
          context.moveTo(start.x, start.y);
          context.lineTo(parallel.start.x, parallel.start.y);
          context.moveTo(end.x, end.y);
          context.lineTo(parallel.end.x, parallel.end.y);
          context.stroke();
        } else {
          context.beginPath();
          context.moveTo(start.x, start.y);
          context.lineTo(end.x, end.y);
          context.stroke();
        }
      } else if (layout.type === "rectangle" && layout.bounds) {
        const { left, top, right, bottom } = layout.bounds;
        context.beginPath();
        context.rect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
        context.globalAlpha = FILL_ALPHA;
        context.fill();
        context.globalAlpha = 1;
        context.stroke();
      } else if (layout.type === "ellipse" && layout.bounds) {
        const { left, top, right, bottom } = layout.bounds;
        const rx = Math.max(0, (right - left) / 2);
        const ry = Math.max(0, (bottom - top) / 2);
        const cx = (left + right) / 2;
        const cy = (top + bottom) / 2;
        if (rx > 0 && ry > 0) {
          context.beginPath();
          context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          context.globalAlpha = FILL_ALPHA;
          context.fill();
          context.globalAlpha = 1;
          context.stroke();
        }
      } else if (layout.type === "text") {
        context.setLineDash([]);
        context.beginPath();
        context.arc(start.x, start.y, 3, 0, Math.PI * 2);
        context.fill();
        if (layout.labelAnchor) {
          context.fillText(layout.label, layout.labelAnchor.x, layout.labelAnchor.y);
        }
      } else if (layout.type === "measure" && end) {
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.stroke();
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);
        if (length > 0) {
          const nx = (-dy / length) * 5;
          const ny = (dx / length) * 5;
          context.beginPath();
          context.moveTo(start.x - nx, start.y - ny);
          context.lineTo(start.x + nx, start.y + ny);
          context.moveTo(end.x - nx, end.y - ny);
          context.lineTo(end.x + nx, end.y + ny);
          context.stroke();
        }
        if (layout.labelAnchor) {
          context.fillText(layout.label, layout.labelAnchor.x, layout.labelAnchor.y);
        }
      } else if (end) {
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.stroke();
      }

      context.setLineDash([]);
      const radius = layout.selected || hovered ? 4.5 : 3;
      drawHandle(context, start, radius, stroke);
      if (layout.type !== "text" && end) drawHandle(context, end, radius, stroke);
      if (layout.type === "channel" && layout.offset) {
        drawHandle(context, layout.offset, radius, stroke);
      }
    }
    context.restore();
  }

  private recompute(): void {
    if (!this.chart || !this.series) {
      this.layouts = [];
      return;
    }
    const chart = this.chart;
    const series = this.series;
    const size = chart.paneSize?.(0);
    const width = size?.width ?? 0;
    const mappers: DrawingMappers = {
      timeToX: (time) => chart.timeScale().timeToCoordinate(time as never),
      priceToY: (price) => series.priceToCoordinate(price),
    };
    this.layouts = layoutDrawings(this.options.getDrawings(), mappers, width, {
      selected: this.options.getSelected(),
      draft: this.options.getDraft(),
      color: this.options.getColor(),
      paneHeight: size?.height ?? 0,
      timeIndex: this.options.timeIndex,
    });
  }
}

export const defaultDrawingPrimitiveFactory: DrawingPrimitiveFactory = (options) =>
  new DrawingOverlayPrimitive(options);
