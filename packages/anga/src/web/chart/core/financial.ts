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

/**
 * A small rolling-window visitor.
 *
 * The ring buffer keeps the cost linear and avoids spread arguments, so a very
 * long series cannot overflow the call stack. A null value resets the window.
 */
function forEachRollingWindow(
  values: readonly (number | null)[],
  size: number,
  visit: (index: number, count: number, sum: number, sumSquares: number) => void,
): void {
  const ring: number[] = Array.from({ length: size }, () => 0);
  let start = 0;
  let count = 0;
  let sum = 0;
  let sumSquares = 0;

  for (let index = 0; index < values.length; index += 1) {
    const value = finiteOrNull(values[index]);
    if (value === null) {
      start = 0;
      count = 0;
      sum = 0;
      sumSquares = 0;
      visit(index, 0, 0, 0);
      continue;
    }
    if (count < size) {
      ring[(start + count) % size] = value;
      count += 1;
      sum += value;
      sumSquares += value * value;
    } else {
      const drop = ring[start];
      ring[start] = value;
      start = (start + 1) % size;
      sum += value - drop;
      sumSquares += value * value - drop * drop;
    }
    visit(index, count, sum, sumSquares);
  }
}

/** Rolling high and low over one window, with a null gap resetting the window. */
function rollingHighLow(
  highs: readonly (number | null)[],
  lows: readonly (number | null)[],
  size: number,
): { high: (number | null)[]; low: (number | null)[] } {
  const high: (number | null)[] = Array.from({ length: highs.length }, () => null);
  const low: (number | null)[] = Array.from({ length: highs.length }, () => null);
  const highQueue: number[] = [];
  const lowQueue: number[] = [];
  let highHead = 0;
  let lowHead = 0;

  for (let index = 0; index < highs.length; index += 1) {
    const highValue = finiteOrNull(highs[index]);
    const lowValue = finiteOrNull(lows[index]);
    if (highValue === null || lowValue === null) {
      highQueue.length = 0;
      lowQueue.length = 0;
      highHead = 0;
      lowHead = 0;
      continue;
    }

    while (highQueue.length > highHead) {
      const tail = highQueue[highQueue.length - 1];
      if ((finiteOrNull(highs[tail]) ?? Number.NEGATIVE_INFINITY) <= highValue) {
        highQueue.pop();
      } else {
        break;
      }
    }
    highQueue.push(index);
    while (highHead < highQueue.length && highQueue[highHead] <= index - size) {
      highHead += 1;
    }

    while (lowQueue.length > lowHead) {
      const tail = lowQueue[lowQueue.length - 1];
      if ((finiteOrNull(lows[tail]) ?? Number.POSITIVE_INFINITY) >= lowValue) {
        lowQueue.pop();
      } else {
        break;
      }
    }
    lowQueue.push(index);
    while (lowHead < lowQueue.length && lowQueue[lowHead] <= index - size) {
      lowHead += 1;
    }

    if (index >= size - 1) {
      high[index] = finiteOrNull(highs[highQueue[highHead]]);
      low[index] = finiteOrNull(lows[lowQueue[lowHead]]);
    }

    if (highHead > 1024) {
      highQueue.splice(0, highHead);
      highHead = 0;
    }
    if (lowHead > 1024) {
      lowQueue.splice(0, lowHead);
      lowHead = 0;
    }
  }

  return { high, low };
}

function windowSize(value: number | undefined, fallback: number): number {
  return Math.max(1, Math.floor(Number.isFinite(value) ? (value as number) : fallback));
}

function safeMultiplier(value: number | undefined, fallback = 2): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : fallback;
}

export interface BollingerResult {
  middle: (number | null)[];
  upper: (number | null)[];
  lower: (number | null)[];
}

/**
 * Bollinger bands over a series. The middle band is the SMA and the deviation
 * is the population standard deviation of the same window. A null resets the
 * window. `period` is clamped to at least one and `multiplier` to at least zero.
 */
export function bollinger(
  values: readonly (number | null)[],
  period = 20,
  multiplier = 2,
): BollingerResult {
  const size = windowSize(period, 20);
  const factor = safeMultiplier(multiplier);
  const middle: (number | null)[] = Array.from({ length: values.length }, () => null);
  const upper: (number | null)[] = Array.from({ length: values.length }, () => null);
  const lower: (number | null)[] = Array.from({ length: values.length }, () => null);

  forEachRollingWindow(values, size, (index, count, sum, sumSquares) => {
    if (count !== size) return;
    const mean = sum / size;
    const variance = Math.max(0, sumSquares / size - mean * mean);
    const deviation = Math.sqrt(variance) * factor;
    middle[index] = mean;
    upper[index] = mean + deviation;
    lower[index] = mean - deviation;
  });

  return { middle, upper, lower };
}

export interface VwapOptions {
  /**
   * Reset the cumulative sums each UTC day (the default), or never.
   * `session` is an alias for `day` in this API.
   */
  reset?: "day" | "session" | "none";
}

/** Volume-weighted average price from typical price and volume. */
export function vwap(candles: readonly Candle[], options: VwapOptions = {}): (number | null)[] {
  const reset = options.reset === "none" ? "none" : "day";
  let day: number | null = null;
  let priceVolume = 0;
  let volume = 0;

  return candles.map((candle) => {
    const time = finiteOrNull(candle.time);
    const candleDay = time === null ? null : Math.floor(time / 86_400);
    if (reset === "day" && candleDay !== null && day !== null && candleDay !== day) {
      priceVolume = 0;
      volume = 0;
    }
    if (candleDay !== null) day = candleDay;

    const high = finiteOrNull(candle.high);
    const low = finiteOrNull(candle.low);
    const close = finiteOrNull(candle.close);
    const barVolume = finiteOrNull(candle.volume);

    if (high !== null && low !== null && close !== null && barVolume !== null && barVolume > 0) {
      const typical = (high + low + close) / 3;
      priceVolume += typical * barVolume;
      volume += barVolume;
    }

    return volume > 0 ? priceVolume / volume : null;
  });
}

/** Average true range with Wilder smoothing after the seed window. */
export function atr(candles: readonly Candle[], period = 14): (number | null)[] {
  const size = windowSize(period, 14);
  const out: (number | null)[] = Array.from({ length: candles.length }, () => null);
  let previousClose: number | null = null;
  let previousAtr: number | null = null;
  let seedSum = 0;
  let seedCount = 0;

  for (let index = 0; index < candles.length; index += 1) {
    const candle = candles[index];
    const high = finiteOrNull(candle.high);
    const low = finiteOrNull(candle.low);
    let trueRange: number | null = null;

    if (high !== null && low !== null) {
      trueRange = high - low;
      if (previousClose !== null) {
        trueRange = Math.max(
          trueRange,
          Math.abs(high - previousClose),
          Math.abs(low - previousClose),
        );
      }
    }
    previousClose = finiteOrNull(candle.close);

    if (trueRange === null || !Number.isFinite(trueRange)) {
      previousAtr = null;
      seedSum = 0;
      seedCount = 0;
      continue;
    }

    if (previousAtr === null) {
      seedSum += trueRange;
      seedCount += 1;
      if (seedCount === size) {
        previousAtr = seedSum / size;
        out[index] = previousAtr;
      }
      continue;
    }

    previousAtr = (previousAtr * (size - 1) + trueRange) / size;
    out[index] = previousAtr;
  }

  return out;
}

export interface StochasticOptions {
  period?: number;
  smoothK?: number;
  smoothD?: number;
}

export interface StochasticResult {
  k: (number | null)[];
  d: (number | null)[];
}

/**
 * Stochastic oscillator. Raw %K uses the period high and low, %K is its SMA and
 * %D is the SMA of %K. A flat range yields null, not fifty.
 */
export function stochastic(
  candles: readonly Candle[],
  options: StochasticOptions = {},
): StochasticResult {
  const period = windowSize(options.period, 14);
  const smoothK = windowSize(options.smoothK, 3);
  const smoothD = windowSize(options.smoothD, 3);
  const highs = candles.map((candle) => finiteOrNull(candle.high));
  const lows = candles.map((candle) => finiteOrNull(candle.low));
  const range = rollingHighLow(highs, lows, period);
  const raw: (number | null)[] = candles.map((candle, index) => {
    const close = finiteOrNull(candle.close);
    const high = range.high[index];
    const low = range.low[index];
    if (close === null || high === null || low === null) return null;
    const span = high - low;
    return span > 0 ? ((close - low) / span) * 100 : null;
  });
  const k = sma(raw, smoothK);
  const d = sma(k, smoothD);
  return { k, d };
}

export interface IchimokuOptions {
  conversion?: number;
  base?: number;
  spanB?: number;
  displacement?: number;
}

export interface IchimokuResult {
  conversion: (number | null)[];
  base: (number | null)[];
  spanA: (number | null)[];
  spanB: (number | null)[];
}

function midpoints(
  highs: readonly (number | null)[],
  lows: readonly (number | null)[],
  size: number,
): (number | null)[] {
  const range = rollingHighLow(highs, lows, size);
  return range.high.map((high, index) => {
    const low = range.low[index];
    return high === null || low === null ? null : (high + low) / 2;
  });
}

function displaced(values: readonly (number | null)[], amount: number): (number | null)[] {
  return values.map((_, index) => {
    const source = index - amount;
    return source >= 0 ? values[source] : null;
  });
}

/** Ichimoku lines. The spans are shifted forward by `displacement`. */
export function ichimoku(
  candles: readonly Candle[],
  options: IchimokuOptions = {},
): IchimokuResult {
  const conversionPeriod = windowSize(options.conversion, 9);
  const basePeriod = windowSize(options.base, 26);
  const spanBPeriod = windowSize(options.spanB, 52);
  const displacement = Math.max(
    0,
    Math.floor(Number.isFinite(options.displacement) ? (options.displacement as number) : 26),
  );
  const highs = candles.map((candle) => finiteOrNull(candle.high));
  const lows = candles.map((candle) => finiteOrNull(candle.low));
  const conversion = midpoints(highs, lows, conversionPeriod);
  const base = midpoints(highs, lows, basePeriod);
  const spanBRaw = midpoints(highs, lows, spanBPeriod);
  const spanARaw = conversion.map((value, index) => {
    const other = base[index];
    return value === null || other === null ? null : (value + other) / 2;
  });

  return {
    conversion,
    base,
    spanA: displaced(spanARaw, displacement),
    spanB: displaced(spanBRaw, displacement),
  };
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
