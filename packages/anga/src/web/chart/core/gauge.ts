/**
 * Polar geometry for the gauge chart.
 *
 * This module is pure. It reads no layout and touches no DOM.
 *
 * Angles are degrees, clockwise from twelve o'clock. This matches the shared
 * arc helper: zero points up, and positive angles move clockwise. The default
 * arc runs from 220 to 500 degrees, so it leaves a gap of 80 degrees at the
 * bottom. A caller that passes a reversed or tiny arc gets the default arc.
 */

import { arcPath } from "./arc.ts";
import { formatValue, type ChartFormat } from "./format.ts";
import { clamp, round2 } from "./scale.ts";
import { clean } from "./ticks.ts";
import type { ChartTone, DataPoint } from "./types.ts";

/** Default start angle in degrees. */
export const GAUGE_DEFAULT_START = 220;
/** Default end angle in degrees. */
export const GAUGE_DEFAULT_END = 500;
/** Smallest arc, in degrees, before the default arc replaces it. */
export const GAUGE_MIN_SWEEP = 1;
/** Smallest view box side, in pixels. */
export const GAUGE_MIN_HEIGHT = 120;
/** Largest view box side, in pixels. */
export const GAUGE_MAX_HEIGHT = 1000;
/** A sweep is clamped to one full turn. */
export const GAUGE_FULL_TURN = 360;

export interface GaugeDomain {
  min: number;
  max: number;
}

export interface GaugeAngleRange {
  startAngle: number;
  endAngle: number;
}

export interface GaugeZone {
  from: number;
  to: number;
  /** Tone token used when `color` is empty. */
  tone?: ChartTone;
  /** CSS colour. Wins over `tone`. */
  color?: string;
  label?: string;
}

export interface GaugeNormalizedZone extends GaugeZone {
  from: number;
  to: number;
  startAngle: number;
  endAngle: number;
}

export interface GaugeTickMark {
  value: number;
  angle: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GaugeZoneArc extends GaugeNormalizedZone {
  path: string;
}

export interface GaugeGeometryOptions {
  value?: number;
  min?: number;
  max?: number;
  startAngle?: number;
  endAngle?: number;
  target?: number | null;
  height?: number;
  tickCount?: number;
  zones?: readonly GaugeZone[];
}

export interface GaugeGeometry {
  /** Square view box side. */
  size: number;
  width: number;
  height: number;
  center: DataPoint;
  radius: number;
  thickness: number;
  startAngle: number;
  endAngle: number;
  valueAngle: number;
  valuePoint: DataPoint;
  /** The filled value arc. It is empty when the value equals the minimum. */
  arcPath: string;
  /** The full track arc. */
  trackPath: string;
  zoneArcs: GaugeZoneArc[];
  tickMarks: GaugeTickMark[];
  targetAngle: number | null;
}

export interface GaugeFormatOptions {
  format?: string;
  currency?: string;
  locale?: string;
}

export interface GaugeSummaryOptions extends GaugeFormatOptions {
  target?: number | null;
  emptyText?: string;
  /** Text formatter override. The element passes its locale-aware formatter. */
  valueText?: (value: number) => string;
}

function finite(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/** A finite domain. A reversed, equal or non-finite domain becomes 0 to 100. */
export function gaugeDomain(min: number, max: number): GaugeDomain {
  const lo = Number(min);
  const hi = Number(max);
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo >= hi) {
    return { min: 0, max: 100 };
  }
  return { min: lo, max: hi };
}

/** Clamp a value into the domain. Non-finite values read as the minimum. */
export function gaugeValue(value: number, domain: GaugeDomain): number {
  const safe = gaugeDomain(domain.min, domain.max);
  const number = Number(value);
  if (!Number.isFinite(number)) return safe.min;
  return clamp(number, safe.min, safe.max);
}

/**
 * Resolve the visible arc.
 *
 * A reversed arc, a tiny arc or a non-finite angle falls back to the default
 * arc. A sweep above one turn is clamped to one turn.
 */
export function gaugeAngles(startAngle?: number, endAngle?: number): GaugeAngleRange {
  const fallback: GaugeAngleRange = {
    startAngle: GAUGE_DEFAULT_START,
    endAngle: GAUGE_DEFAULT_END,
  };
  const start = Number(startAngle);
  const end = Number(endAngle);
  const safeStart = Number.isFinite(start) ? start : fallback.startAngle;
  const safeEnd = Number.isFinite(end) ? end : fallback.endAngle;
  const sweep = safeEnd - safeStart;
  if (!Number.isFinite(sweep) || sweep < GAUGE_MIN_SWEEP) return fallback;
  return {
    startAngle: safeStart,
    endAngle: safeStart + Math.min(sweep, GAUGE_FULL_TURN),
  };
}

/** The angle, in degrees, for a value inside the domain. */
export function gaugeAngle(
  value: number,
  domain: GaugeDomain,
  startAngle = GAUGE_DEFAULT_START,
  endAngle = GAUGE_DEFAULT_END,
): number {
  const safe = gaugeDomain(domain.min, domain.max);
  const range = gaugeAngles(startAngle, endAngle);
  const ratio = (gaugeValue(value, safe) - safe.min) / (safe.max - safe.min);
  return range.startAngle + ratio * (range.endAngle - range.startAngle);
}

/**
 * Normalise the zones.
 *
 * Invalid bounds are dropped, valid bounds clamp to the domain, and empty
 * zones are dropped. The result is sorted by `from` and does not overlap. When
 * zones overlap, the later zone in the sorted order wins. An earlier zone can
 * be split into two pieces around a later zone.
 */
export function gaugeZones(
  zones: readonly GaugeZone[] | undefined,
  domain: GaugeDomain,
  startAngle = GAUGE_DEFAULT_START,
  endAngle = GAUGE_DEFAULT_END,
): GaugeNormalizedZone[] {
  const safe = gaugeDomain(domain.min, domain.max);
  const range = gaugeAngles(startAngle, endAngle);
  const sweep = range.endAngle - range.startAngle;
  const source = Array.isArray(zones) ? zones : [];
  const entries: Array<{ zone: GaugeZone; index: number }> = [];

  for (let index = 0; index < source.length; index += 1) {
    const item = source[index];
    if (typeof item !== "object" || item === null) continue;
    const from = Number(item.from);
    const to = Number(item.to);
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    const lo = clamp(from, safe.min, safe.max);
    const hi = clamp(to, safe.min, safe.max);
    if (!(hi > lo)) continue;
    entries.push({ zone: { ...item, from: lo, to: hi }, index });
  }

  entries.sort((a, b) => a.zone.from - b.zone.from || a.index - b.index);

  const events: Array<{ at: number; start: boolean; entry: (typeof entries)[number] }> = [];
  for (const entry of entries) {
    events.push({ at: entry.zone.from, start: true, entry });
    events.push({ at: entry.zone.to, start: false, entry });
  }
  // A start sorts before an end at the same position, and starts sort by input
  // order so the later zone ends up on top of the stack.
  events.sort(
    (a, b) => a.at - b.at || Number(b.start) - Number(a.start) || a.entry.index - b.entry.index,
  );

  const active: Array<(typeof entries)[number]> = [];
  const pieces: Array<{ entry: (typeof entries)[number]; from: number; to: number }> = [];
  let cursor = events[0]?.at ?? safe.min;
  let owner: (typeof entries)[number] | null = null;
  let index = 0;

  while (index < events.length) {
    const at = events[index]?.at ?? cursor;
    if (at > cursor && owner) {
      const previous = pieces[pieces.length - 1];
      if (previous && previous.entry === owner && previous.to === cursor) {
        previous.to = at;
      } else {
        pieces.push({ entry: owner, from: cursor, to: at });
      }
    }

    cursor = at;
    // A stack keeps the highest-priority active zone on top. A zone that ends
    // while it is buried stays until it reaches the top, then drops.
    while (active.length > 0 && (active[active.length - 1]?.zone.to ?? 0) <= at) {
      active.pop();
    }
    while (index < events.length && events[index]?.at === at) {
      const event = events[index];
      if (event?.start) active.push(event.entry);
      index += 1;
    }
    owner = active[active.length - 1] ?? null;
  }

  const out: GaugeNormalizedZone[] = [];
  for (const piece of pieces) {
    const ratioFrom = (piece.from - safe.min) / (safe.max - safe.min);
    const ratioTo = (piece.to - safe.min) / (safe.max - safe.min);
    out.push({
      ...piece.entry.zone,
      from: piece.from,
      to: piece.to,
      startAngle: range.startAngle + ratioFrom * sweep,
      endAngle: range.startAngle + ratioTo * sweep,
    });
  }
  return out;
}

/**
 * Evenly spaced ticks, inclusive of both domain ends.
 *
 * A non-finite count reads as five. A count of zero returns no ticks and a
 * count of one returns the domain minimum. The count is capped at 50.
 */
export function gaugeTicks(domain: GaugeDomain, count = 5): number[] {
  const safe = gaugeDomain(domain.min, domain.max);
  const number = Number(count);
  if (Number.isFinite(number) && number <= 0) return [];
  const wanted = Number.isFinite(number) ? Math.max(1, Math.min(50, Math.round(number))) : 5;
  if (wanted === 1) return [safe.min];
  const step = (safe.max - safe.min) / (wanted - 1);
  const out: number[] = [];
  for (let index = 0; index < wanted; index += 1) {
    out.push(clean(safe.min + index * step));
  }
  out[0] = safe.min;
  out[out.length - 1] = safe.max;
  return out;
}

/** Format one gauge value. Invalid locale, currency or format falls back. */
export function gaugeValueText(value: number, options: GaugeFormatOptions = {}): string {
  try {
    return formatValue(value, {
      locale: options.locale || undefined,
      format: gaugeFormat(options.format),
      currency: options.currency || undefined,
      maximumFractionDigits: 2,
    });
  } catch {
    return String(value);
  }
}

/** Reduce the public format prop to a supported formatter. */
export function gaugeFormat(value: unknown): ChartFormat {
  return value === "percent" || value === "compact" || value === "currency" ? value : "number";
}

/**
 * The spoken and visible value sentence.
 *
 * The shape is "72 of 100, 72 percent, target 80". A non-finite value reads as
 * the empty text.
 */
export function gaugeSummary(
  value: number,
  domain: GaugeDomain,
  options: GaugeSummaryOptions = {},
): string {
  const safe = gaugeDomain(domain.min, domain.max);
  const emptyText = options.emptyText ?? "No data";
  const number = Number(value);
  if (!Number.isFinite(number)) return emptyText;

  const clamped = gaugeValue(number, safe);
  const text = options.valueText ?? ((item: number) => gaugeValueText(item, options));
  const share = (clamped - safe.min) / (safe.max - safe.min);
  const percent = gaugePercentText(share, options.locale);
  const parts = [`${text(clamped)} of ${text(safe.max)}`, `${percent} percent`];

  if (options.target !== null && options.target !== undefined) {
    const target = Number(options.target);
    if (Number.isFinite(target)) {
      parts.push(`target ${text(gaugeValue(target, safe))}`);
    }
  }
  return parts.join(", ");
}

function gaugePercentText(share: number, locale: string | undefined): string {
  try {
    return formatValue(share * 100, {
      locale: locale || undefined,
      maximumFractionDigits: 0,
    });
  } catch {
    return String(Math.round(share * 100));
  }
}

/** The centreline point for a radius and an angle in degrees. */
function polar(center: DataPoint, radius: number, angle: number): DataPoint {
  const radians = (angle * Math.PI) / 180;
  return {
    x: round2(center.x + radius * Math.sin(radians)),
    y: round2(center.y - radius * Math.cos(radians)),
  };
}

/**
 * Fixed gauge geometry for one value.
 *
 * The view box is square. The radius leaves room for the ring, the ticks and
 * the default bottom gap. Every returned number is finite.
 */
export function gaugeGeometry(options: GaugeGeometryOptions = {}): GaugeGeometry {
  const domain = gaugeDomain(options.min ?? 0, options.max ?? 100);
  const range = gaugeAngles(options.startAngle, options.endAngle);
  const value = gaugeValue(options.value ?? domain.min, domain);
  const size = Math.round(clamp(finite(options.height, 220), GAUGE_MIN_HEIGHT, GAUGE_MAX_HEIGHT));
  const pad = 6;
  const usable = Math.max(1, size - pad * 2);
  // The centre sits at the middle of the square. Above it the ring uses one
  // radius; below it the ring ends cos(40deg) radius from the centre. The
  // vertical fit is therefore usable / (1 + cos(40deg)).
  const fit = Math.min(usable / 2, usable / 1.766);
  const radius = Math.max(1, fit * 0.82);
  const thickness = clamp(radius * 0.12, 6, 28);
  const outer = radius + thickness / 2;
  const inner = Math.max(0, radius - thickness / 2);
  const center: DataPoint = { x: size / 2, y: size / 2 };
  const startRadians = (range.startAngle * Math.PI) / 180;
  const endRadians = (range.endAngle * Math.PI) / 180;
  const valueAngle = gaugeAngle(value, domain, range.startAngle, range.endAngle);
  const valueRadians = (valueAngle * Math.PI) / 180;
  const sweep = range.endAngle - range.startAngle;
  const angleFor = (item: number): number =>
    range.startAngle + ((item - domain.min) / (domain.max - domain.min)) * sweep;

  const zoneArcs = gaugeZones(options.zones, domain, range.startAngle, range.endAngle).map(
    (zone) => ({
      ...zone,
      path: arcPath(
        center.x,
        center.y,
        outer,
        inner,
        (zone.startAngle * Math.PI) / 180,
        (zone.endAngle * Math.PI) / 180,
      ),
    }),
  );

  const tickStart = outer + 4;
  const tickEnd = tickStart + 6;
  const tickMarks = gaugeTicks(domain, options.tickCount ?? 5).map((tick) => {
    const angle = angleFor(tick);
    const start = polar(center, tickStart, angle);
    const end = polar(center, tickEnd, angle);
    return {
      value: tick,
      angle,
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
    };
  });

  const targetNumber =
    options.target === null || options.target === undefined ? null : Number(options.target);
  const targetAngle =
    targetNumber !== null && Number.isFinite(targetNumber)
      ? angleFor(gaugeValue(targetNumber, domain))
      : null;

  return {
    size,
    width: size,
    height: size,
    center,
    radius,
    thickness,
    startAngle: range.startAngle,
    endAngle: range.endAngle,
    valueAngle,
    valuePoint: polar(center, radius, valueAngle),
    arcPath: arcPath(center.x, center.y, outer, inner, startRadians, valueRadians),
    trackPath: arcPath(center.x, center.y, outer, inner, startRadians, endRadians),
    zoneArcs,
    tickMarks,
    targetAngle,
  };
}
