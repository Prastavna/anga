/**
 * Scale maths for the native SVG charts.
 *
 * Every function is pure. Dimensions are passed in; no module reads layout.
 */

export interface Scale {
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  map(value: number): number;
  invert(pixel: number): number;
}

export interface BandScale {
  readonly count: number;
  readonly step: number;
  readonly bandwidth: number;
  start(index: number): number;
  center(index: number): number;
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return {
    domain,
    range,
    map: (value) => r0 + ((value - d0) / span) * (r1 - r0),
    invert: (pixel) => d0 + ((pixel - r0) / (r1 - r0 || 1)) * span,
  };
}

/** A log scale returns null when the domain is not strictly positive. */
export function logScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale | null {
  const [d0, d1] = domain;
  if (!(d0 > 0) || !(d1 > 0) || d1 === d0) return null;
  const [r0, r1] = range;
  const logMin = Math.log(d0);
  const logSpan = Math.log(d1) - logMin;
  return {
    domain,
    range,
    map: (value) => {
      if (!(value > 0)) return r0;
      return r0 + ((Math.log(value) - logMin) / logSpan) * (r1 - r0);
    },
    invert: (pixel) => d0 * Math.exp(((pixel - r0) / (r1 - r0 || 1)) * logSpan),
  };
}

export function bandScale(
  count: number,
  range: readonly [number, number],
  paddingInner = 0.28,
  paddingOuter = 0.14,
): BandScale {
  const [r0, r1] = range;
  const safeCount = Math.max(1, count);
  const width = r1 - r0;
  const step = width / Math.max(1, safeCount - paddingInner + paddingOuter * 2);
  const bandwidth = step * (1 - paddingInner);
  return {
    count: safeCount,
    step,
    bandwidth,
    start: (index) => r0 + step * (paddingOuter + index),
    center: (index) => r0 + step * (paddingOuter + index) + bandwidth / 2,
  };
}

/** Finite extent. Returns null when no value is finite. */
export function extent(values: readonly (number | null | undefined)[]): [number, number] | null {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let found = false;
  for (const value of values) {
    if (value === null || value === undefined) continue;
    if (!Number.isFinite(value)) continue;
    found = true;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return found ? [min, max] : null;
}

export interface ResolveDomainOptions {
  /** Include zero so bars and areas have a real baseline. */
  includeZero?: boolean;
  /** Padding as a fraction of the span, applied only to auto sides. */
  pad?: number;
  /** Minimum positive value for a log scale. */
  log?: boolean;
}

/**
 * Resolve a domain from data and explicit bounds.
 *
 * `min = 0` and `max = 0` means auto for both sides, matching the existing
 * `anga-chart` contract. A single explicit side is honoured exactly.
 */
export function resolveDomain(
  values: readonly (number | null | undefined)[],
  min = 0,
  max = 0,
  options: ResolveDomainOptions = {},
): [number, number] {
  const autoBoth = min === 0 && max === 0;
  const data = extent(values);

  let lo = autoBoth ? (data?.[0] ?? 0) : min;
  let hi = autoBoth ? (data?.[1] ?? 1) : max;

  if (min === 0 && max !== 0) lo = data ? Math.min(data[0], max) : 0;
  if (max === 0 && min !== 0) hi = data ? Math.max(data[1], min) : min + 1;

  if (options.includeZero && !options.log) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }

  if (options.log) {
    let smallest = Number.POSITIVE_INFINITY;
    for (const value of values) {
      if (value !== null && value !== undefined && value > 0 && value < smallest) {
        smallest = value;
      }
    }
    if (!Number.isFinite(smallest)) smallest = 1;
    if (!(lo > 0)) lo = smallest;
    if (!(hi > 0)) hi = lo * 10;
  }

  if (autoBoth && options.pad && hi > lo) {
    const pad = (hi - lo) * options.pad;
    lo -= pad;
    hi += pad;
  }

  if (!Number.isFinite(lo)) lo = 0;
  if (!Number.isFinite(hi)) hi = lo + 1;
  if (hi <= lo) {
    const magnitude = Math.abs(lo);
    const delta = magnitude > 0 ? magnitude * 0.1 : 1;
    hi = lo + delta;
  }

  return [lo, hi];
}

/** True when zero is inside the domain. */
export function containsZero(domain: readonly [number, number]): boolean {
  return domain[0] <= 0 && domain[1] >= 0;
}
