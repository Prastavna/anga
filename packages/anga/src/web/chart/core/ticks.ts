/**
 * Axis tick generation.
 *
 * The 1/2/5 × 10^k family keeps labels short and stable. Tick counts are
 * bounded so a short chart does not fill with rules.
 */

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min];
  const wanted = Math.max(2, Math.round(count));
  const raw = (max - min) / Math.max(1, wanted - 1);
  const unit = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / unit;
  const step = (fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10) * unit;
  const start = Math.ceil(min / step - 1e-9) * step;
  const out: number[] = [];
  for (let i = 0; i < 1000; i += 1) {
    const value = clean(start + i * step);
    if (value > max + step * 1e-9) break;
    out.push(value);
  }
  return out.length > 0 ? out : [min];
}

/** Remove floating-point noise such as 0.30000000000000004. */
export function clean(value: number): number {
  if (!Number.isFinite(value)) return value;
  const rounded = Math.round(value * 1e12) / 1e12;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Decimal places implied by a tick step. */
export function tickDecimals(ticks: readonly number[]): number {
  if (ticks.length < 2) return 2;
  const step = Math.abs(ticks[1] - ticks[0]);
  if (!(step > 0)) return 2;
  return Math.max(0, Math.min(8, -Math.floor(Math.log10(step))));
}

/** Power-of-ten ticks for a log axis, with 1-2-5 helpers in a narrow span. */
export function logTicks(min: number, max: number, count = 5): number[] {
  void count;
  if (!(min > 0) || !(max > min)) return [min];
  const decades = Math.log10(max) - Math.log10(min);
  const out = new Set<number>();
  const first = Math.ceil(Math.log10(min) - 1e-9);
  const last = Math.floor(Math.log10(max) + 1e-9);
  for (let exponent = first; exponent <= last; exponent += 1) {
    out.add(clean(10 ** exponent));
  }
  if (out.size < 3 && decades <= 3) {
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
  return Math.max(2, Math.min(7, Math.floor(height / 44) + 1));
}
