/**
 * Drawing geometry and the series primitive.
 *
 * Every drawing stays in data space. Pixel coordinates are derived from the
 * chart's own mappers on each viewport change, never stored on the model.
 * Horizontal levels use native price lines; trendlines and Fibonacci
 * retracements share one canvas primitive on the candle series.
 */

import type { Drawing, DrawingPoint, DrawingType } from "../chart/core/types.ts";
import { safeColor } from "./theme.ts";

export const FIB_RATIOS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const DRAWING_HIT_TOLERANCE = 6;

const DRAWING_TYPES: readonly DrawingType[] = ["trendline", "horizontal", "fib"];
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
}

export interface DrawingHit {
  id: string;
  part: "start" | "end" | "body";
  distance: number;
  cursorStyle: string;
}

/**
 * One valid data point, or null. Times and prices must be finite numbers;
 * strings, `NaN` and infinities are rejected rather than coerced.
 */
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

/**
 * Convert untrusted data to a drawing the chart can render.
 *
 * A horizontal level keeps its first point only. Trendlines and Fibonacci
 * retracements need two points and keep the first two. An unknown type, an
 * empty id, a missing point or a non-finite coordinate rejects the drawing.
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
  let accepted: DrawingPoint[];
  if (type === "horizontal") {
    if (points.length < 1) return null;
    accepted = [points[0]];
  } else {
    if (points.length < 2) return null;
    accepted = [points[0], points[1]];
  }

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

/**
 * Convert one drawing to pane coordinates. Horizontal levels span the pane
 * width for hit testing; the primitive does not draw them. A level only needs
 * a price, so it still renders when its original time has left the data set.
 */
export function layoutDrawing(
  drawing: Drawing,
  mappers: DrawingMappers,
  paneWidth = 0,
  options: { selected?: boolean; draft?: boolean; color?: string } = {},
): DrawingLayout | null {
  const startPoint = drawing.points[0];
  if (!startPoint) return null;
  if (!Number.isFinite(startPoint.time) || !Number.isFinite(startPoint.price)) return null;

  if (drawing.type === "horizontal") {
    const y = mappers.priceToY(startPoint.price);
    if (y === null || !Number.isFinite(y)) return null;
    return {
      id: drawing.id,
      type: drawing.type,
      color: drawing.color || options.color || "",
      width: normalizeWidth(drawing.width) ?? MIN_DRAWING_WIDTH,
      selected: Boolean(options.selected),
      draft: Boolean(options.draft),
      start: { x: 0, y },
      end: { x: Math.max(0, paneWidth), y },
      levels: [],
    };
  }

  const endPoint = drawing.points[1];
  if (!endPoint) return null;
  if (!Number.isFinite(endPoint.time) || !Number.isFinite(endPoint.price)) return null;
  const start = projectPoint(startPoint, mappers);
  if (!start) return null;
  const end = projectPoint(endPoint, mappers);
  if (!end) return null;

  const levels: FibLevel[] = [];
  if (drawing.type === "fib") {
    for (const level of fibLevels(startPoint, endPoint)) {
      const y = mappers.priceToY(level.price);
      if (y !== null && Number.isFinite(y)) levels.push({ ...level, y });
    }
  }

  return {
    id: drawing.id,
    type: drawing.type,
    color: drawing.color || options.color || "",
    width: normalizeWidth(drawing.width) ?? MIN_DRAWING_WIDTH,
    selected: Boolean(options.selected),
    draft: Boolean(options.draft),
    start,
    end,
    levels,
  };
}

export function layoutDrawings(
  drawings: readonly Drawing[],
  mappers: DrawingMappers,
  paneWidth: number,
  options: {
    selected?: string | null;
    draft?: Drawing | null;
    color?: string;
  } = {},
): DrawingLayout[] {
  const result: DrawingLayout[] = [];
  for (const drawing of drawings) {
    const layout = layoutDrawing(drawing, mappers, paneWidth, {
      selected: options.selected === drawing.id,
      color: options.color,
    });
    if (layout) result.push(layout);
  }
  if (options.draft) {
    const draft = layoutDrawing(options.draft, mappers, paneWidth, {
      selected: true,
      draft: true,
      color: options.color,
    });
    if (draft) result.push(draft);
  }
  return result;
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

    if (end && layout.type !== "horizontal") {
      const startDistance = Math.hypot(x - start.x, y - start.y);
      if (startDistance <= tolerance) {
        return { id: layout.id, part: "start", distance: startDistance, cursorStyle: "grab" };
      }
      const endDistance = Math.hypot(x - end.x, y - end.y);
      if (endDistance <= tolerance) {
        return { id: layout.id, part: "end", distance: endDistance, cursorStyle: "grab" };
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

/**
 * One primitive for every trendline and Fibonacci drawing. It is attached to
 * the candle series and recalculates coordinates when the viewport changes.
 */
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
      if (!start || !end) continue;
      const stroke = layout.color || color;
      const hovered = this.hovered?.id === layout.id;
      const width = Math.max(1, layout.width) + (layout.selected ? 1 : 0);

      context.strokeStyle = stroke;
      context.fillStyle = stroke;
      context.lineWidth = width;
      context.setLineDash(layout.draft ? [3, 3] : layout.type === "fib" ? FIB_DASH : []);

      if (layout.type === "fib") {
        for (const level of layout.levels) {
          context.beginPath();
          context.moveTo(start.x, level.y);
          context.lineTo(end.x, level.y);
          context.stroke();
          context.setLineDash([]);
          const label = `${level.label} ${level.price.toFixed(2)}`;
          const labelX = Math.max(start.x, end.x) + 6;
          context.fillText(label, labelX, level.y);
          context.setLineDash(layout.draft ? [3, 3] : FIB_DASH);
        }
      } else {
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.stroke();
      }

      context.setLineDash([]);
      const radius = layout.selected || hovered ? 4.5 : 3;
      for (const point of [start, end]) {
        context.beginPath();
        context.arc(point.x, point.y, radius, 0, Math.PI * 2);
        context.fillStyle = stroke;
        context.fill();
        context.lineWidth = 1;
        context.strokeStyle = "#ffffff";
        context.stroke();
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
    const width = chart.paneSize?.(0)?.width ?? 0;
    const mappers: DrawingMappers = {
      timeToX: (time) => chart.timeScale().timeToCoordinate(time as never),
      priceToY: (price) => series.priceToCoordinate(price),
    };
    this.layouts = layoutDrawings(this.options.getDrawings(), mappers, width, {
      selected: this.options.getSelected(),
      draft: this.options.getDraft(),
      color: this.options.getColor(),
    });
  }
}

export const defaultDrawingPrimitiveFactory: DrawingPrimitiveFactory = (options) =>
  new DrawingOverlayPrimitive(options);
