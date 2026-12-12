/**
 * Downsampling for large series.
 *
 * LTTB keeps the shape of a line. Min/max bucketing keeps spikes. Both preserve
 * the first and last point. Null gaps are kept, so the line still breaks.
 */

import type { DataPoint } from "./types.ts";

export function lttb(points: readonly DataPoint[], threshold: number): DataPoint[] {
  const count = points.length;
  const limit = Number.isFinite(threshold) ? Math.floor(threshold) : count;
  if (limit >= count || limit <= 2) return [...points];

  const sampled: DataPoint[] = [points[0]];
  const bucketSize = (count - 2) / (limit - 2);
  let a = 0;

  for (let i = 0; i < limit - 2; i += 1) {
    const rangeStart = Math.floor((i + 1) * bucketSize) + 1;
    const rangeEnd = Math.min(Math.floor((i + 2) * bucketSize) + 1, count);
    let avgX = 0;
    let avgY = 0;
    for (let j = rangeStart; j < rangeEnd; j += 1) {
      avgX += points[j].x;
      avgY += points[j].y;
    }
    const avgCount = Math.max(1, rangeEnd - rangeStart);
    avgX /= avgCount;
    avgY /= avgCount;

    const from = Math.floor(i * bucketSize) + 1;
    const to = Math.min(Math.floor((i + 1) * bucketSize) + 1, count);
    let maxArea = -1;
    let chosen = from;

    for (let j = from; j < to; j += 1) {
      const area = Math.abs(
        (points[a].x - avgX) * (points[j].y - points[a].y) -
          (points[a].x - points[j].x) * (avgY - points[a].y),
      );
      if (area > maxArea) {
        maxArea = area;
        chosen = j;
      }
    }

    sampled.push(points[chosen]);
    a = chosen;
  }

  sampled.push(points[count - 1]);
  return sampled;
}

export interface DecimatedValue {
  index: number;
  value: number | null;
}

/**
 * Reduce a value series while keeping index alignment for labels and tables.
 *
 * Nulls are preserved as gap markers. Each finite run is sampled on its own so
 * a gap does not distort the bucket boundaries of the next run.
 */
export function decimateValues(
  values: readonly (number | null)[],
  threshold: number,
): DecimatedValue[] {
  const limit = Number.isFinite(threshold) ? Math.floor(threshold) : values.length;
  if (values.length <= limit || limit < 3) {
    return values.map((value, index) => ({ index, value }));
  }

  const out: DecimatedValue[] = [];
  let runStart = 0;

  const flushRun = (end: number): void => {
    const length = end - runStart;
    if (length <= 0) return;
    const budget = Math.max(3, Math.floor((limit * length) / values.length));
    if (length <= budget) {
      for (let index = runStart; index < end; index += 1) {
        out.push({ index, value: values[index] });
      }
      return;
    }
    const points: DataPoint[] = [];
    for (let index = runStart; index < end; index += 1) {
      points.push({ x: index, y: values[index] as number });
    }
    for (const point of lttb(points, budget)) {
      out.push({ index: point.x, value: point.y });
    }
  };

  for (let index = 0; index < values.length; index += 1) {
    if (values[index] === null) {
      flushRun(index);
      out.push({ index, value: null });
      runStart = index + 1;
    }
  }
  flushRun(values.length);

  return out;
}
