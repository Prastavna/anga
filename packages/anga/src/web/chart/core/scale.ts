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
  if (!Number.isFinite(value) || value === 0) return value;
  // Multiplying a huge value by 100 overflows. Keep it as it is; SVG accepts
  // exponent notation and the value is already beyond useful pixel precision.
  if (Math.abs(value) >= 1e12) return value;
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Normalised position of `value` between `from` and `to`, overflow-safe. */
function unitInterval(value: number, from: number, to: number): number {
  if (to === from) return 0.5;
  const span = to - from;
  if (Number.isFinite(span)) {
    const ratio = (value - from) / span;
    if (Number.isFinite(ratio)) return ratio;
  }
  // Opposite-sign extremes make `to - from` infinite, and a value far outside
  // the domain can overflow the subtraction. Halving first keeps the
  // arithmetic finite.
  return (value / 2 - from / 2) / (to / 2 - from / 2);
}

/** Linear interpolation that stays finite for opposite-sign extremes. */
function interpolate(from: number, to: number, t: number): number {
  if (t === 0) return from;
  if (t === 1) return to;
  return from * (1 - t) + to * t;
}

export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  return {
    domain,
    range,
    map: (value) =>
      Number.isFinite(value) ? interpolate(r0, r1, unitInterval(value, d0, d1)) : Number.NaN,
    invert: (pixel) => {
      if (!Number.isFinite(pixel)) return Number.NaN;
      if (r1 === r0) return d0;
      return interpolate(d0, d1, unitInterval(pixel, r0, r1));
    },
  };
}

/** A log scale returns null when the domain is not a finite positive span. */
export function logScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale | null {
  const [d0, d1] = domain;
  if (!Number.isFinite(d0) || !Number.isFinite(d1)) return null;
  if (!(d0 > 0) || !(d1 > 0) || d1 === d0) return null;
  const [r0, r1] = range;
  const logMin = Math.log(d0);
  const logSpan = Math.log(d1) - logMin;
  if (!Number.isFinite(logSpan) || logSpan === 0) return null;
  return {
    domain,
    range,
    map: (value) => {
      if (value === Number.POSITIVE_INFINITY) return r1;
      // Zero, negatives and NaN cannot be logged. Anchor them at the low end.
      if (!Number.isFinite(value) || !(value > 0)) return r0;
      return interpolate(r0, r1, (Math.log(value) - logMin) / logSpan);
    },
    invert: (pixel) => {
      if (!Number.isFinite(pixel)) return Number.NaN;
      if (r1 === r0) return d0;
      return Math.exp(logMin + unitInterval(pixel, r0, r1) * logSpan);
    },
  };
}

export function bandScale(
  count: number,
  range: readonly [number, number],
  paddingInner = 0.28,
  paddingOuter = 0.14,
): BandScale {
  const [r0, r1] = range;
  const safeCount = Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1;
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
    // `hi - lo` can overflow when the data spans opposite-sign extremes.
    const span = hi - lo;
    const pad = Number.isFinite(span)
      ? span * options.pad
      : Math.max(Math.abs(lo), Math.abs(hi)) * options.pad;
    if (Number.isFinite(pad) && pad > 0) {
      lo -= pad;
      hi += pad;
    }
  }

  if (!Number.isFinite(lo)) lo = 0;
  if (!Number.isFinite(hi)) hi = lo + 1;
  if (hi <= lo) {
    const magnitude = Math.abs(lo);
    const delta = magnitude > 0 ? Math.max(magnitude * 0.1, Number.MIN_VALUE) : 1;
    const next = lo + delta;
    if (Number.isFinite(next) && next > lo) {
      hi = next;
    } else {
      // At Number.MAX_VALUE there is no finite value above. Widen downward.
      const lower = lo - delta;
      if (Number.isFinite(lower) && lower < lo) lo = lower;
    }
  }

  return [lo, hi];
}

/** True when zero is inside the domain. */
export function containsZero(domain: readonly [number, number]): boolean {
  return domain[0] <= 0 && domain[1] >= 0;
}
