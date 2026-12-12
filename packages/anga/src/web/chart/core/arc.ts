/**
 * Polar geometry for pie and donut charts.
 *
 * Angles are radians. Zero points at twelve o'clock and positive angles move
 * clockwise, which matches the way readers scan a pie.
 */

import { round2 } from "./scale.ts";
import type { DataPoint } from "./types.ts";

export const TAU = Math.PI * 2;

export interface SliceAngle {
  index: number;
  /** Padded start angle used for drawing. */
  start: number;
  /** Padded end angle used for drawing. */
  end: number;
  /** Unpadded mid angle used for labels. */
  mid: number;
  share: number;
  /** Pad gap in radians, after clamping. */
  pad: number;
}

export function pointAt(cx: number, cy: number, radius: number, angle: number): DataPoint {
  return {
    x: cx + radius * Math.sin(angle),
    y: cy - radius * Math.cos(angle),
  };
}

/**
 * Turn values into padded arcs.
 *
 * Zero and negative values get a zero sweep. They stay in the legend and table
 * but do not consume an arc.
 */
export function sliceAngles(values: readonly number[], startAngle = 0, padAngle = 0): SliceAngle[] {
  const positive = values.filter((value) => Number.isFinite(value) && value > 0);
  const total = positive.reduce((sum, value) => sum + value, 0);
  const pad = Math.max(0, Number.isFinite(padAngle) ? padAngle : 0);
  const out: SliceAngle[] = [];
  let cursor = Number.isFinite(startAngle) ? startAngle : 0;

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    const share = total > 0 && Number.isFinite(value) && value > 0 ? value / total : 0;
    const sweep = share * TAU;
    const half = Math.min(pad / 2, sweep / 2);
    out.push({
      index,
      start: cursor + half,
      end: cursor + sweep - half,
      mid: cursor + sweep / 2,
      share,
      pad: half * 2,
    });
    cursor += sweep;
  }

  return out;
}

function fullCirclePath(cx: number, cy: number, outerRadius: number, innerRadius: number): string {
  const outer = Math.max(0, outerRadius);
  const inner = Math.max(0, Math.min(innerRadius, outer));
  const outerRing =
    `M${round2(cx - outer)},${round2(cy)}` +
    `a${round2(outer)},${round2(outer)} 0 1 0 ${round2(outer * 2)},0` +
    `a${round2(outer)},${round2(outer)} 0 1 0 ${round2(-outer * 2)},0`;
  if (inner <= 0) return `${outerRing}Z`;
  const innerRing =
    `M${round2(cx - inner)},${round2(cy)}` +
    `a${round2(inner)},${round2(inner)} 0 1 1 ${round2(inner * 2)},0` +
    `a${round2(inner)},${round2(inner)} 0 1 1 ${round2(-inner * 2)},0`;
  return `${outerRing}${innerRing}Z`;
}

/** A pie or donut slice. A near-full sweep is rendered as an annulus. */
export function arcPath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  if (
    !Number.isFinite(cx) ||
    !Number.isFinite(cy) ||
    !Number.isFinite(outerRadius) ||
    !Number.isFinite(innerRadius) ||
    !Number.isFinite(startAngle) ||
    !Number.isFinite(endAngle)
  ) {
    return "";
  }
  const outer = Math.max(0, outerRadius);
  const inner = Math.max(0, Math.min(innerRadius, outer));
  const sweep = endAngle - startAngle;
  if (sweep <= 1e-6) return "";
  if (sweep >= TAU - 1e-6) return fullCirclePath(cx, cy, outer, inner);

  const large = sweep > Math.PI ? 1 : 0;
  const outerStart = pointAt(cx, cy, outer, startAngle);
  const outerEnd = pointAt(cx, cy, outer, endAngle);

  if (inner <= 0) {
    return [
      `M${round2(cx)},${round2(cy)}`,
      `L${round2(outerStart.x)},${round2(outerStart.y)}`,
      `A${round2(outer)},${round2(outer)} 0 ${large} 1 ${round2(outerEnd.x)},${round2(outerEnd.y)}`,
      "Z",
    ].join("");
  }

  const innerStart = pointAt(cx, cy, inner, startAngle);
  const innerEnd = pointAt(cx, cy, inner, endAngle);
  return [
    `M${round2(outerStart.x)},${round2(outerStart.y)}`,
    `A${round2(outer)},${round2(outer)} 0 ${large} 1 ${round2(outerEnd.x)},${round2(outerEnd.y)}`,
    `L${round2(innerEnd.x)},${round2(innerEnd.y)}`,
    `A${round2(inner)},${round2(inner)} 0 ${large} 0 ${round2(innerStart.x)},${round2(innerStart.y)}`,
    "Z",
  ].join("");
}

/** Merge the smallest slices into one tail slice. */
export function limitSlices<T extends { value: number }>(
  slices: readonly T[],
  maxSlices: number,
  makeOther: (value: number, count: number) => T,
): T[] {
  if (!Number.isFinite(maxSlices)) return [...slices];
  const limit = Math.floor(maxSlices);
  if (limit <= 0 || slices.length <= limit) return [...slices];
  const valueOf = (slice: T): number => (Number.isFinite(slice.value) ? slice.value : 0);
  const indexed = slices.map((slice, index) => ({ slice, index }));
  indexed.sort((a, b) => valueOf(b.slice) - valueOf(a.slice) || a.index - b.index);
  const keep = new Set(indexed.slice(0, Math.max(0, limit - 1)).map((entry) => entry.index));
  const kept: T[] = [];
  let otherValue = 0;
  let otherCount = 0;
  slices.forEach((slice, index) => {
    if (keep.has(index)) {
      kept.push(slice);
    } else {
      otherValue += Math.max(0, valueOf(slice));
      otherCount += 1;
    }
  });
  if (otherCount > 0) kept.push(makeOther(otherValue, otherCount));
  return kept;
}
