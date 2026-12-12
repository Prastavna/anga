/**
 * SVG path builders.
 *
 * Every builder returns a string and never touches the DOM. Straight segments
 * are deliberate: smooth curves hide gaps and overshoot the data.
 */

import { round2 } from "./scale.ts";
import type { DataPoint } from "./types.ts";

function format(point: DataPoint): string {
  return `${round2(point.x)},${round2(point.y)}`;
}

function runs(points: readonly (DataPoint | null)[], connectNulls: boolean): DataPoint[][] {
  const out: DataPoint[][] = [];
  let current: DataPoint[] = [];
  for (const point of points) {
    if (point === null || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      if (!connectNulls && current.length > 0) {
        out.push(current);
        current = [];
      }
      continue;
    }
    current.push(point);
  }
  if (current.length > 0) out.push(current);
  return out;
}

export function linePath(points: readonly (DataPoint | null)[], connectNulls = false): string {
  return runs(points, connectNulls)
    .map((run) => run.map((point, index) => `${index === 0 ? "M" : "L"}${format(point)}`).join(""))
    .join("");
}

/** Area fills close each contiguous run to the baseline. */
export function areaPath(
  points: readonly (DataPoint | null)[],
  baseline: number,
  connectNulls = false,
): string {
  return runs(points, connectNulls)
    .map((run) => {
      const top = run.map((point, index) => `${index === 0 ? "M" : "L"}${format(point)}`).join("");
      const first = run[0];
      const last = run[run.length - 1];
      return `${top}L${round2(last.x)},${round2(baseline)}L${round2(first.x)},${round2(baseline)}Z`;
    })
    .join("");
}

/** Horizontal-then-vertical step line, the usual depth-chart shape. */
export function stepPath(
  points: readonly (DataPoint | null)[],
  direction: "hv" | "vh" = "hv",
  connectNulls = false,
): string {
  return runs(points, connectNulls)
    .map((run) =>
      run
        .map((point, index) => {
          if (index === 0) return `M${format(point)}`;
          if (direction === "hv") {
            return `H${round2(point.x)}V${round2(point.y)}`;
          }
          return `V${round2(point.y)}H${round2(point.x)}`;
        })
        .join(""),
    )
    .join("");
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function rectPath(rect: Rect, radius = 0): string {
  const { x, y, width, height } = rect;
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return "";
  }
  const safeRadius = Number.isFinite(radius) ? radius : 0;
  const r = Math.max(0, Math.min(safeRadius, Math.abs(width) / 2, Math.abs(height) / 2));
  if (r === 0) {
    return `M${round2(x)},${round2(y)}H${round2(x + width)}V${round2(y + height)}H${round2(x)}Z`;
  }
  return [
    `M${round2(x + r)},${round2(y)}`,
    `H${round2(x + width - r)}`,
    `A${round2(r)},${round2(r)} 0 0 1 ${round2(x + width)},${round2(y + r)}`,
    `V${round2(y + height - r)}`,
    `A${round2(r)},${round2(r)} 0 0 1 ${round2(x + width - r)},${round2(y + height)}`,
    `H${round2(x + r)}`,
    `A${round2(r)},${round2(r)} 0 0 1 ${round2(x)},${round2(y + height - r)}`,
    `V${round2(y + r)}`,
    `A${round2(r)},${round2(r)} 0 0 1 ${round2(x + r)},${round2(y)}`,
    "Z",
  ].join("");
}

/** A circle as a subpath, so a whole scatter group stays one node. */
export function circlePath(cx: number, cy: number, radius: number): string {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(radius)) return "";
  const r = Math.max(0, radius);
  return (
    `M${round2(cx - r)},${round2(cy)}` +
    `a${round2(r)},${round2(r)} 0 1 0 ${round2(2 * r)},0` +
    `a${round2(r)},${round2(r)} 0 1 0 ${round2(-2 * r)},0`
  );
}

export function pointsPath(points: readonly (DataPoint & { radius?: number })[]): string {
  return points.map((point) => circlePath(point.x, point.y, point.radius ?? 3)).join("");
}
