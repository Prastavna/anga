/**
 * Financial series maths.
 *
 * Candles use UTC epoch seconds. Indicators are pure functions over close
 * prices, so the same code runs in tests, the element and a worker.
 */

import type { Candle, ChartRange, TimeValue } from "./types.ts";

function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function normalizeCandles(candles: readonly Candle[] | undefined): Candle[] {
  const map = new Map<number, Candle>();
  for (const candle of candles ?? []) {
    if (
      !Number.isFinite(candle.time) ||
      !Number.isFinite(candle.open) ||
      !Number.isFinite(candle.high) ||
      !Number.isFinite(candle.low) ||
      !Number.isFinite(candle.close)
    ) {
      continue;
    }
    map.set(candle.time, {
      time: candle.time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
      volume: Number.isFinite(candle.volume ?? NaN) ? candle.volume : undefined,
    });
  }
  return [...map.values()].sort((a, b) => a.time - b.time);
}

export function closes(candles: readonly Candle[]): (number | null)[] {
  return candles.map((candle) => (Number.isFinite(candle.close) ? candle.close : null));
}

export function sma(values: readonly (number | null)[], period: number): (number | null)[] {
  const size = Math.max(1, Math.floor(period));
  const out: (number | null)[] = Array.from({ length: values.length }, () => null);
  let sum = 0;
  let count = 0;

  for (let index = 0; index < values.length; index += 1) {
    const value = finiteOrNull(values[index]);
    if (value === null) {
      sum = 0;
      count = 0;
      continue;
    }
    sum += value;
    count += 1;
    if (count > size) {
      const drop = finiteOrNull(values[index - size]);
      if (drop !== null) sum -= drop;
      count = size;
    }
    if (count === size) out[index] = sum / size;
  }

  return out;
}

export function ema(values: readonly (number | null)[], period: number): (number | null)[] {
  const size = Math.max(1, Math.floor(period));
  const out: (number | null)[] = Array.from({ length: values.length }, () => null);
  const k = 2 / (size + 1);
  let previous: number | null = null;
  let seedSum = 0;
  let seedCount = 0;

  for (let index = 0; index < values.length; index += 1) {
    const value = finiteOrNull(values[index]);
    if (value === null) {
      previous = null;
      seedSum = 0;
      seedCount = 0;
      continue;
    }
    if (previous === null) {
      seedSum += value;
      seedCount += 1;
      if (seedCount === size) {
        previous = seedSum / size;
        out[index] = previous;
      }
      continue;
    }
    previous = value * k + previous * (1 - k);
    out[index] = previous;
  }

  return out;
}

export function rsi(values: readonly (number | null)[], period = 14): (number | null)[] {
  const size = Math.max(1, Math.floor(period));
  const out: (number | null)[] = Array.from({ length: values.length }, () => null);
  let avgGain = 0;
  let avgLoss = 0;
  let gains = 0;
  let losses = 0;
  let seeded = 0;
  let previous: number | null = null;

  for (let index = 0; index < values.length; index += 1) {
    const value = finiteOrNull(values[index]);
    if (value === null) {
      previous = null;
      seeded = 0;
      gains = 0;
      losses = 0;
      avgGain = 0;
      avgLoss = 0;
      continue;
    }
    if (previous === null) {
      previous = value;
      continue;
    }
    const change = value - previous;
    previous = value;

    if (seeded < size) {
      gains += Math.max(0, change);
      losses += Math.max(0, -change);
      seeded += 1;
      if (seeded === size) {
        avgGain = gains / size;
        avgLoss = losses / size;
        out[index] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
      }
      continue;
    }

    avgGain = (avgGain * (size - 1) + Math.max(0, change)) / size;
    avgLoss = (avgLoss * (size - 1) + Math.max(0, -change)) / size;
    out[index] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }

  return out;
}

export interface MacdResult {
  macd: (number | null)[];
  signal: (number | null)[];
  histogram: (number | null)[];
}

export function macd(
  values: readonly (number | null)[],
  fast = 12,
  slow = 26,
  signalPeriod = 9,
): MacdResult {
  const fastEma = ema(values, fast);
  const slowEma = ema(values, slow);
  const line = values.map((_, index) => {
    const f = fastEma[index];
    const s = slowEma[index];
    return f === null || s === null ? null : f - s;
  });
  const signal = ema(line, signalPeriod);
  const histogram = line.map((value, index) => {
    const s = signal[index];
    return value === null || s === null ? null : value - s;
  });
  return { macd: line, signal, histogram };
}

/** Normalise a series to percent change from its first finite value. */
export function percentChange(data: readonly TimeValue[]): TimeValue[] {
  const base = data.find((point) => Number.isFinite(point.value) && point.value !== 0)?.value;
  if (base === undefined) return [];
  return data.map((point) => ({
    ...point,
    value: ((point.value - base) / base) * 100,
  }));
}

const RANGE_SECONDS: Record<Exclude<ChartRange, "all">, number> = {
  "1D": 86_400,
  "1W": 604_800,
  "1M": 2_592_000,
  "3M": 7_776_000,
  "1Y": 31_536_000,
};

/**
 * Visible window for a range preset.
 *
 * Returns null when the window would hold fewer than two bars; the caller then
 * falls back to the full data set.
 */
export function rangeWindow(
  range: ChartRange,
  candles: readonly Candle[],
): { from: number; to: number } | null {
  if (candles.length < 2) return null;
  const first = candles[0].time;
  const last = candles[candles.length - 1].time;
  if (range === "all") return { from: first, to: last };
  const duration = RANGE_SECONDS[range];
  const from = Math.max(first, last - duration);
  let count = 0;
  for (let index = candles.length - 1; index >= 0; index -= 1) {
    if (candles[index].time < from) break;
    count += 1;
  }
  if (count < 2) return null;
  return { from, to: last };
}
