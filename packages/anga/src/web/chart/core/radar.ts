/**
 * Radar chart maths.
 *
 * Pure functions only. The element passes explicit dimensions, so tests run
 * the same code without a browser.
 *
 * Axes run clockwise from the top. A domain starts at `min` (0 by default) and
 * ends at `max` (0 means auto). Hidden series contribute no values to the
 * domain. Values outside the domain are clamped, never dropped.
 */

import { approximateTextWidth } from "./layout.ts";
import { clamp, round2 } from "./scale.ts";
import { clean } from "./ticks.ts";
import type { ChartTone } from "./types.ts";

/** Largest axis count drawn. */
export const RADAR_MAX_AXES = 24;
/** Largest series count drawn. */
export const RADAR_MAX_SERIES = 12;
/** Default ring count. */
export const RADAR_DEFAULT_LEVELS = 4;

const SERIES_TONES: ChartTone[] = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

export interface RadarSeries {
  /** Stable key for legend toggles and events. Defaults to `series-${index}`. */
  id?: string;
  name?: string;
  /** One value per axis. Null, NaN and infinite values are gaps. */
  data: readonly (number | null | undefined)[];
  tone?: ChartTone;
  /** CSS colour. Wins over `tone`. */
  color?: string;
  hidden?: boolean;
  /** Dash variant, so series differ without relying on colour alone. */
  dashed?: boolean;
}

export interface NormalizedRadarSeries {
  id: string;
  name: string;
  data: (number | null)[];
  tone: ChartTone;
  color: string;
  hidden: boolean;
  dashed: boolean;
}

export interface RadarDomain {
  min: number;
  max: number;
}

export interface RadarModel {
  axes: string[];
  series: NormalizedRadarSeries[];
  domain: RadarDomain;
}

export interface RadarNormalizeOptions {
  /** Axis cap. Never above 24. */
  maxAxes?: number;
  /** Series cap. Never above 12. */
  maxSeries?: number;
  min?: number;
  max?: number;
  /** Explicit domain. Wins over `min` and `max`. */
  domain?: RadarDomain;
}

export interface RadarPoint {
  x: number;
  y: number;
}

export type RadarTextAnchor = "start" | "middle" | "end";

export interface RadarAxisGeometry {
  index: number;
  label: string;
  /** Radians, clockwise from the top. */
  angle: number;
  /** Axis end at the full radius. */
  point: RadarPoint;
  /** Axis label anchor just outside the full radius. */
  labelPoint: RadarPoint;
  anchor: RadarTextAnchor;
}

export interface RadarRingGeometry {
  value: number;
  points: RadarPoint[];
  path: string;
}

export interface RadarSeriesGeometry {
  id: string;
  name: string;
  index: number;
  tone: ChartTone;
  color: string;
  dashed: boolean;
  /** One entry per axis. Null is a gap. */
  points: (RadarPoint | null)[];
  /** Contiguous finite runs. */
  segments: RadarPoint[][];
  /** Closed paths for runs of three or more points. */
  path: string;
}

export interface RadarGeometry {
  width: number;
  height: number;
  center: RadarPoint;
  radius: number;
  domain: RadarDomain;
  ticks: number[];
  axes: RadarAxisGeometry[];
  rings: RadarRingGeometry[];
  series: RadarSeriesGeometry[];
}

export interface RadarGeometryOptions {
  /** View width. Defaults to 640. */
  width?: number;
  /** View height. Defaults to 280. */
  height?: number;
  min?: number;
  max?: number;
  /** Ring count. Defaults to 4. */
  levels?: number;
  /** Mirror x only. Glyphs are never mirrored. */
  rtl?: boolean;
  domain?: RadarDomain;
  /** Gap between the full radius and a label. Defaults to 12. */
  labelGap?: number;
}

export interface RadarTableModel {
  caption: string;
  columns: string[];
  rows: string[][];
}

export interface RadarTableOptions {
  caption?: string;
  /** Body row cap. Never above 24. */
  maxRows?: number;
  formatValue?: (value: number) => string;
  emptyText?: string;
}

export interface RadarSummaryOptions {
  formatValue?: (value: number) => string;
  emptyText?: string;
  /** Zero-based axis index. */
  index?: number;
  /** Axis count. */
  count?: number;
}

function finiteNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toneFor(index: number): ChartTone {
  return SERIES_TONES[index % SERIES_TONES.length] ?? "series-1";
}

function axisLabels(axes: readonly unknown[] | undefined, cap: number): string[] {
  if (!Array.isArray(axes)) return [];
  return axes.slice(0, cap).map((value, index) => {
    const text = value === null || value === undefined ? "" : String(value).trim();
    return text.length > 0 ? text : `Axis ${index + 1}`;
  });
}

function seriesId(item: RadarSeries, index: number): string {
  const text = item?.id === null || item?.id === undefined ? "" : String(item.id).trim();
  return text.length > 0 ? text : `series-${index + 1}`;
}

function seriesName(item: RadarSeries, index: number): string {
  const text = item?.name === null || item?.name === undefined ? "" : String(item.name).trim();
  return text.length > 0 ? text : `Series ${index + 1}`;
}

function sanitizeDomain(domain: RadarDomain | undefined, fallbackMin = 0): RadarDomain {
  const safeMin = finiteNumber(domain?.min) ?? finiteNumber(fallbackMin) ?? 0;
  let safeMax = finiteNumber(domain?.max) ?? safeMin + 1;
  if (safeMax <= safeMin) safeMax = safeMin + 1;
  return { min: safeMin, max: safeMax };
}

/**
 * Largest finite value across the series. `max = 0` means auto.
 *
 * The lower side keeps the explicit `min` (0 by default). Values below the
 * minimum clamp to the centre. A single explicit side is honoured exactly.
 */
export function radarDomain(
  series: readonly RadarSeries[] | undefined,
  min = 0,
  max = 0,
): RadarDomain {
  const source = Array.isArray(series) ? series : [];
  let dataMax = Number.NEGATIVE_INFINITY;
  let found = false;

  for (const item of source) {
    const data = Array.isArray(item?.data) ? item.data : [];
    for (const raw of data) {
      const value = finiteNumber(raw);
      if (value === null) continue;
      found = true;
      if (value > dataMax) dataMax = value;
    }
  }

  const safeMin = finiteNumber(min) ?? 0;
  const safeMax = finiteNumber(max) ?? 0;
  let lo = safeMin;
  let hi = safeMax;

  if (found && safeMax === 0) {
    hi = dataMax;
  } else if (!found && safeMax === 0) {
    hi = lo + 1;
  }

  if (!Number.isFinite(lo)) lo = 0;
  if (!Number.isFinite(hi)) hi = lo + 1;
  if (hi <= lo) {
    const magnitude = Math.abs(lo);
    const delta = magnitude > 0 ? Math.max(magnitude * 0.1, Number.MIN_VALUE) : 1;
    hi = lo + delta;
  }

  return { min: lo, max: hi };
}

/**
 * Turn raw axes and series into the model the element draws.
 *
 * Series without a finite value are dropped, gaps stay null, and every finite
 * value is clamped into the domain. Axes cap at 24 and series at 12. Fewer than
 * three axes produce an empty model.
 */
export function normalizeRadar(
  axes: readonly unknown[] | undefined,
  series: readonly RadarSeries[] | undefined,
  options: RadarNormalizeOptions = {},
): RadarModel {
  const axisCap = clamp(
    Math.floor(finiteNumber(options.maxAxes) ?? RADAR_MAX_AXES),
    3,
    RADAR_MAX_AXES,
  );
  const labels = axisLabels(axes, axisCap);
  if (labels.length < 3) {
    const fallbackMin = finiteNumber(options.min) ?? 0;
    return {
      axes: [],
      series: [],
      domain: {
        min: fallbackMin,
        max: fallbackMin + 1,
      },
    };
  }

  const seriesCap = clamp(
    Math.floor(finiteNumber(options.maxSeries) ?? RADAR_MAX_SERIES),
    1,
    RADAR_MAX_SERIES,
  );
  const source = Array.isArray(series) ? series : [];
  const normalized: NormalizedRadarSeries[] = [];

  source.forEach((item, index) => {
    if (!item) return;
    const data: (number | null)[] = [];
    let hasFinite = false;
    for (let position = 0; position < labels.length; position += 1) {
      const value = finiteNumber(Array.isArray(item.data) ? item.data[position] : null);
      if (value !== null) hasFinite = true;
      data.push(value);
    }
    if (!hasFinite) return;
    normalized.push({
      id: seriesId(item, index),
      name: seriesName(item, index),
      data,
      tone: item.tone ?? toneFor(normalized.length),
      color: typeof item.color === "string" ? item.color : "",
      hidden: item.hidden === true,
      dashed: item.dashed === true,
    });
  });

  const capped = normalized.slice(0, seriesCap);
  const domain = options.domain
    ? sanitizeDomain(options.domain, options.min ?? 0)
    : radarDomain(
        capped.filter((item) => !item.hidden),
        options.min ?? 0,
        options.max ?? 0,
      );

  for (const item of capped) {
    item.data = item.data.map((value) =>
      value === null ? null : clamp(value, domain.min, domain.max),
    );
  }

  return { axes: labels, series: capped, domain };
}

/**
 * Evenly spaced ring values above the centre. The outer value is the domain
 * maximum. A constant domain returns one finite tick.
 */
export function radarTicks(domain: RadarDomain, levels = RADAR_DEFAULT_LEVELS): number[] {
  const lo = finiteNumber(domain?.min) ?? 0;
  let hi = finiteNumber(domain?.max) ?? lo + 1;
  if (hi <= lo) return [clean(lo)];

  const count = clamp(Math.floor(finiteNumber(levels) ?? RADAR_DEFAULT_LEVELS), 1, 12);
  const out: number[] = [];
  for (let index = 1; index <= count; index += 1) {
    const value = index === count ? hi : lo + ((hi - lo) * index) / count;
    const tick = clean(value);
    const previous = out[out.length - 1];
    if (previous === undefined || tick !== previous) out.push(tick);
  }
  return out;
}

function polygonPath(points: readonly RadarPoint[]): string {
  if (points.length < 3) return "";
  const [first, ...rest] = points;
  if (!first) return "";
  return (
    `M${round2(first.x)},${round2(first.y)}` +
    rest.map((point) => `L${round2(point.x)},${round2(point.y)}`).join("") +
    "Z"
  );
}

function segmentsPath(segments: readonly RadarPoint[][]): string {
  return segments
    .map((points) => {
      if (points.length >= 3) return polygonPath(points);
      if (points.length === 2) {
        const [first, second] = points;
        return `M${round2(first.x)},${round2(first.y)}L${round2(second.x)},${round2(second.y)}`;
      }
      return "";
    })
    .join("");
}

function contiguous(points: readonly (RadarPoint | null)[]): RadarPoint[][] {
  const out: RadarPoint[][] = [];
  let run: RadarPoint[] = [];
  for (const point of points) {
    if (point === null) {
      if (run.length > 0) out.push(run);
      run = [];
      continue;
    }
    run.push(point);
  }
  if (run.length > 0) out.push(run);
  return out;
}

/**
 * Fixed geometry for one radar frame.
 *
 * The radius is inset so the widest label fits on the horizontal sides. Every
 * emitted coordinate is finite and inside the view box. RTL mirrors x only, so
 * y stays top to bottom and glyphs are never reversed.
 */
export function radarGeometry(
  axes: readonly unknown[] | undefined,
  series: readonly RadarSeries[] | undefined,
  options: RadarGeometryOptions = {},
): RadarGeometry {
  const width = Math.max(80, finiteNumber(options.width) ?? 640);
  const height = Math.max(100, finiteNumber(options.height) ?? 280);
  const model = normalizeRadar(axes, series, {
    min: options.min,
    max: options.max,
    domain: options.domain,
  });
  const ticks = radarTicks(model.domain, options.levels ?? RADAR_DEFAULT_LEVELS);
  const center: RadarPoint = { x: round2(width / 2), y: round2(height / 2) };

  if (model.axes.length < 3) {
    return {
      width,
      height,
      center,
      radius: 0,
      domain: model.domain,
      ticks: [],
      axes: [],
      rings: [],
      series: [],
    };
  }

  const rtl = options.rtl === true;
  const labelGap = Math.max(0, finiteNumber(options.labelGap) ?? 12);
  let widest = 0;
  for (const label of model.axes) {
    widest = Math.max(widest, approximateTextWidth(label, 11));
  }
  const horizontalInset = Math.min(width / 2 - 6, widest + labelGap + 10);
  const verticalInset = Math.min(height / 2 - 6, 22 + labelGap);
  const radius = Math.max(1, Math.min(width / 2 - horizontalInset, height / 2 - verticalInset));
  const span = model.domain.max - model.domain.min;

  const angleFor = (index: number): number =>
    -Math.PI / 2 + (2 * Math.PI * index) / model.axes.length;

  const pointAt = (index: number, distance: number): RadarPoint => {
    const angle = angleFor(index);
    let x = width / 2 + Math.cos(angle) * distance;
    const y = height / 2 + Math.sin(angle) * distance;
    if (rtl) x = width - x;
    return {
      x: round2(clamp(x, 0, width)),
      y: round2(clamp(y, 0, height)),
    };
  };

  const anchorFor = (angle: number): RadarTextAnchor => {
    let anchor: RadarTextAnchor =
      Math.cos(angle) > 0.25 ? "start" : Math.cos(angle) < -0.25 ? "end" : "middle";
    if (rtl && anchor !== "middle") anchor = anchor === "start" ? "end" : "start";
    return anchor;
  };

  const axisList: RadarAxisGeometry[] = model.axes.map((label, index) => {
    const angle = angleFor(index);
    return {
      index,
      label,
      angle: round2(angle),
      point: pointAt(index, radius),
      labelPoint: pointAt(index, radius + labelGap),
      anchor: anchorFor(angle),
    };
  });

  const radiusFor = (value: number | null): number => {
    if (value === null || !(span > 0)) return 0;
    return radius * clamp((value - model.domain.min) / span, 0, 1);
  };

  const rings: RadarRingGeometry[] = ticks.map((value) => {
    const points = model.axes.map((_, index) => pointAt(index, radiusFor(value)));
    return { value, points, path: polygonPath(points) };
  });

  const seriesList: RadarSeriesGeometry[] = [];
  model.series.forEach((item, index) => {
    if (item.hidden) return;
    const points = item.data.map((value, axisIndex) =>
      value === null ? null : pointAt(axisIndex, radiusFor(value)),
    );
    const segments = contiguous(points);
    seriesList.push({
      id: item.id,
      name: item.name,
      index,
      tone: item.tone,
      color: item.color,
      dashed: item.dashed,
      points,
      segments,
      path: segmentsPath(segments),
    });
  });

  return {
    width,
    height,
    center,
    radius: round2(radius),
    domain: model.domain,
    ticks,
    axes: axisList,
    rings,
    series: seriesList,
  };
}

/**
 * Hidden data table. Axis rows, series columns, at most 24 rows and 12 columns.
 * A caption states the cap.
 */
export function radarTable(
  axes: readonly unknown[] | undefined,
  series: readonly RadarSeries[] | undefined,
  options: RadarTableOptions = {},
): RadarTableModel {
  const labels = axisLabels(axes, Number.MAX_SAFE_INTEGER);
  const source = Array.isArray(series) ? series.slice(0, RADAR_MAX_SERIES) : [];
  const limit = clamp(
    Math.floor(finiteNumber(options.maxRows) ?? RADAR_MAX_AXES),
    1,
    RADAR_MAX_AXES,
  );
  const rows = labels.slice(0, limit);
  const emptyText = options.emptyText ?? "No data";
  const columns = ["Axis", ...source.map((item, index) => seriesName(item, index))];
  const body = rows.map((label, row) => {
    const cells = [label];
    for (const item of source) {
      const value = finiteNumber(Array.isArray(item.data) ? item.data[row] : null);
      cells.push(
        value === null
          ? emptyText
          : options.formatValue
            ? String(options.formatValue(value))
            : String(value),
      );
    }
    return cells;
  });
  const title = (options.caption ?? "").trim() || "Radar chart";

  return {
    caption:
      labels.length > limit
        ? `${title}. Showing the first ${limit} of ${labels.length} axes.`
        : title,
    columns,
    rows: body,
  };
}

/** One spoken point summary for an axis and a series. */
export function radarPointSummary(
  axis: string,
  seriesNameValue: string,
  value: number | null,
  options: RadarSummaryOptions = {},
): string {
  const text =
    value === null || !Number.isFinite(value)
      ? (options.emptyText ?? "No data")
      : options.formatValue
        ? String(options.formatValue(value))
        : String(value);
  const parts = [axis, seriesNameValue, text]
    .map((part) => String(part ?? "").trim())
    .filter((part) => part.length > 0);

  const count = options.count;
  if (typeof options.index === "number" && typeof count === "number" && count > 0) {
    const position = clamp(Math.floor(options.index), 0, count - 1) + 1;
    parts.push(`Axis ${position} of ${count}.`);
  }

  const summary = parts.join(". ");
  return summary.endsWith(".") ? summary : `${summary}.`;
}
