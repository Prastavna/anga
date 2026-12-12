/**
 * Axis tick generation.
 *
 * The 1/2/5 × 10^k family keeps labels short and stable. Tick counts are
 * bounded so a short chart does not fill with rules.
 */

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (max <= min) return [min];
  const roundedCount = Number.isFinite(count) ? Math.round(count) : 5;
  const wanted = Math.max(2, Math.min(100, roundedCount));
  const span = max - min;
  const raw = span / Math.max(1, wanted - 1);
  if (!(raw > 0) || !Number.isFinite(raw)) return [min, max];
  const unit = 10 ** Math.floor(Math.log10(raw));
  if (!(unit > 0) || !Number.isFinite(unit)) return [min, max];
  const fraction = raw / unit;
  const step = (fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10) * unit;
  if (!(step > 0) || !Number.isFinite(step)) return [min, max];
  const start = Math.ceil(min / step - 1e-9) * step;
  const out: number[] = [];
  for (let i = 0; i < wanted + 2; i += 1) {
    const value = clean(start + i * step);
    if (value > max + step * 1e-9) break;
    const previous = out[out.length - 1];
    if (previous === undefined || value !== previous) out.push(value);
  }
  return out.length > 0 ? out : [min];
}

/** Remove floating-point noise such as 0.30000000000000004. */
export function clean(value: number): number {
  if (!Number.isFinite(value)) return value;
  if (value === 0) return 0;
  const magnitude = Math.abs(value);
  // Fixed decimal rounding keeps the familiar 1/2/5 ticks exact. Very small or
  // very large values use significant-digit rounding so a tick is never erased.
  const rounded =
    magnitude >= 1e-9 && magnitude < 1e3
      ? Math.round(value * 1e12) / 1e12
      : Number.parseFloat(value.toPrecision(15));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Decimal places implied by a tick step. */
export function tickDecimals(ticks: readonly number[]): number {
  if (ticks.length < 2) return 2;
  const step = clean(Math.abs(ticks[1] - ticks[0]));
  if (!(step > 0)) return 2;
  return Math.max(0, Math.min(15, -Math.floor(Math.log10(step))));
}

/** Power-of-ten ticks for a log axis, with 1-2-5 helpers in a narrow span. */
export function logTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (!(min > 0) || !(max > min)) return [min];
  const roundedCount = Number.isFinite(count) ? Math.round(count) : 5;
  const maxTicks = Math.max(2, Math.min(100, roundedCount));
  const decades = Math.log10(max) - Math.log10(min);
  const first = Math.ceil(Math.log10(min) - 1e-9);
  const last = Math.floor(Math.log10(max) + 1e-9);
  const out = new Set<number>();
  if (first <= last) {
    const stride = Math.max(1, Math.ceil((last - first) / Math.max(1, maxTicks - 1)));
    for (let exponent = first; exponent <= last; exponent += stride) {
      out.add(clean(10 ** exponent));
    }
    // Keep the outermost powers even when the stride does not land on them.
    out.add(clean(10 ** first));
    out.add(clean(10 ** last));
  }
  if (out.size < 3 && decades <= 3 && maxTicks > out.size) {
    for (
      let exponent = Math.floor(Math.log10(min));
      exponent <= Math.ceil(Math.log10(max));
      exponent += 1
    ) {
      for (const multiplier of [2, 5]) {
        const value = clean(multiplier * 10 ** exponent);
        if (value > min && value < max) out.add(value);
      }
    }
  }
  const ticks = [...out].sort((a, b) => a - b);
  return ticks.length > 0 ? ticks : [min];
}

/** A tick count that fits a plot height (roughly one label every 44 px). */
export function tickCountForHeight(height: number): number {
  if (!Number.isFinite(height)) return 2;
  return Math.max(2, Math.min(7, Math.floor(height / 44) + 1));
}
