/**
 * Series normalisation, stacking and domain collection.
 *
 * Null means a gap. It is kept in place so labels, tooltips and table rows stay
 * aligned. This replaces the old filter that silently shifted every label.
 */

import { resolveDomain } from "./scale.ts";
import type { ChartSeries, ChartTone, NormalizedSeries, SeriesType } from "./types.ts";

export function toFiniteOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

export function baseSeriesType(type: string): SeriesType {
  if (type === "area" || type === "stacked-area") return "area";
  if (type === "bar" || type === "grouped-bar" || type === "stacked-bar") return "bar";
  return "line";
}

export interface NormalizeOptions {
  type?: string;
  defaultTone?: ChartTone;
}

function asSeriesType(value: unknown, fallback: SeriesType): SeriesType {
  return value === "line" || value === "area" || value === "bar" || value === "scatter"
    ? value
    : fallback;
}

function asTone(value: unknown, fallback: ChartTone): ChartTone {
  return typeof value === "string" && value.length > 0 ? (value as ChartTone) : fallback;
}

/**
 * Build the effective series list.
 *
 * `series` wins when present. Otherwise one implicit series is built from
 * `values`, keeping the original `anga-chart` API valid.
 */
export function normalizeSeries(
  series: readonly ChartSeries[] | undefined,
  values: readonly (number | null | undefined)[] | undefined,
  labels: readonly string[] | undefined,
  options: NormalizeOptions = {},
): NormalizedSeries[] {
  const type = options.type ?? "line";
  const base = baseSeriesType(type);
  const defaultTone = options.defaultTone ?? "accent";
  const source: ChartSeries[] =
    series && series.length > 0
      ? [...series]
      : [{ data: values ?? [], type: base, tone: defaultTone }];

  const length = source.reduce(
    (max, item) => Math.max(max, Array.isArray(item.data) ? item.data.length : 0),
    labels?.length ?? 0,
  );

  const forceStack = type === "stacked-bar" || type === "stacked-area";

  return source.map((item, index) => {
    const data = Array.from({ length }, (_, position) => toFiniteOrNull(item.data?.[position]));
    const stackKey = forceStack
      ? item.stack && item.stack.length > 0
        ? item.stack
        : "default"
      : item.stack && item.stack.length > 0
        ? item.stack
        : null;
    return {
      id: item.id && item.id.length > 0 ? item.id : `series-${index}`,
      name: item.name ?? "",
      type: asSeriesType(item.type, base),
      tone: asTone(
        item.tone,
        index === 0 ? defaultTone : (`series-${(index % 6) + 1}` as ChartTone),
      ),
      color: item.color ?? "",
      stack: stackKey,
      axis: item.axis === "right" ? "right" : "left",
      curve: item.curve === "step" ? "step" : "linear",
      hidden: Boolean(item.hidden),
      dashed: Boolean(item.dashed),
      data,
    };
  });
}

export function visibleSeries(series: readonly NormalizedSeries[]): NormalizedSeries[] {
  return series.filter((item) => !item.hidden);
}

export interface StackedSeries {
  series: NormalizedSeries;
  /** Bottom of the bar or fill at each index. */
  base: (number | null)[];
  /** Top of the bar or fill at each index. */
  top: (number | null)[];
}

/**
 * Stack positive and negative values separately, in series order.
 *
 * A null adds zero and produces no rect. The running total does not move, so
 * later series keep their position.
 */
export function stackSeries(series: readonly NormalizedSeries[]): StackedSeries[] {
  const result: StackedSeries[] = [];
  const groups = new Map<string, { positive: number[]; negative: number[] }>();
  const length = series.reduce((max, item) => Math.max(max, item.data.length), 0);

  for (const item of series) {
    const base: (number | null)[] = Array.from({ length }, () => null);
    const top: (number | null)[] = Array.from({ length }, () => null);

    if (!item.stack) {
      for (let index = 0; index < length; index += 1) {
        const value = item.data[index];
        if (value === null || value === undefined || !Number.isFinite(value)) continue;
        base[index] = 0;
        top[index] = value;
      }
      result.push({ series: item, base, top });
      continue;
    }

    let group = groups.get(item.stack);
    if (!group) {
      group = {
        positive: Array.from({ length }, () => 0),
        negative: Array.from({ length }, () => 0),
      };
      groups.set(item.stack, group);
    }

    for (let index = 0; index < length; index += 1) {
      const value = item.data[index];
      if (value === null || value === undefined || !Number.isFinite(value)) continue;
      const positive = value >= 0;
      const bucket = positive ? group.positive : group.negative;
      const start = bucket[index];
      base[index] = start;
      top[index] = start + value;
      bucket[index] = start + value;
    }

    result.push({ series: item, base, top });
  }

  return result;
}

export interface SeriesDomainOptions {
  /** Include zero, for bars and areas. */
  includeZero?: boolean;
  /** Padding fraction for line and scatter. */
  pad?: number;
  log?: boolean;
}

/** Collect a domain from visible series, after stacking. */
export function domainForSeries(
  series: readonly NormalizedSeries[],
  min = 0,
  max = 0,
  options: SeriesDomainOptions = {},
): [number, number] {
  const shown = series.filter((item) => !item.hidden);
  if (shown.length === 0) {
    return resolveDomain([], min, max, {
      includeZero: options.includeZero,
      pad: options.pad,
      log: options.log,
    });
  }

  const stacked = shown.some((item) => item.stack !== null);
  const values: (number | null)[] = [];

  if (stacked) {
    const stacks = stackSeries(shown);
    for (const entry of stacks) {
      for (const value of entry.base) values.push(value);
      for (const value of entry.top) values.push(value);
    }
  } else {
    // A spread would overflow the argument limit on a very large series.
    for (const item of shown) {
      for (const value of item.data) values.push(value);
    }
  }

  return resolveDomain(values, min, max, {
    includeZero: options.includeZero,
    pad: options.pad,
    log: options.log,
  });
}

/** Longest label and data length, used for table rows and scales. */
export function seriesLength(
  series: readonly NormalizedSeries[],
  labels: readonly string[] | undefined,
): number {
  let length = labels?.length ?? 0;
  for (const item of series) length = Math.max(length, item.data.length);
  return length;
}
