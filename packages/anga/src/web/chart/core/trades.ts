/**
 * Trade to OHLCV aggregation.
 *
 * The application owns the transport. This module supplies one tested path from
 * a raw trade stream to chart bars, with no DOM access and no library import.
 * Times are UTC epoch seconds, like every other financial core type.
 */

import type { Candle } from "./types.ts";

export interface Trade {
  /** UTC epoch seconds. */
  time: number;
  price: number;
  /** Absent means the trade carries no size. It is never treated as 1. */
  size?: number;
}

export interface TradeBarOptions {
  /** Bucket width in seconds. Defaults to 60. */
  interval?: number;
}

export interface TradeAggregate {
  /** The bar that holds the latest trade. */
  bar: Candle;
  /** The bar that just ended on a bucket rollover, or null. */
  closed: Candle | null;
}

/** Default bucket width in seconds. */
const DEFAULT_INTERVAL = 60;

/** Upper bound for a gap fill, so a huge gap cannot exhaust memory. */
const MAX_GAP_BARS = 100_000;

function bucketInterval(value: number | undefined): number {
  if (value === undefined) return DEFAULT_INTERVAL;
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_INTERVAL;
  return value;
}

/**
 * Floor a UTC epoch second value to its bucket start.
 *
 * `Math.floor` makes negative times land on the earlier boundary, for example
 * -1 with a 60 second interval returns -60. A non-finite time or an invalid
 * interval returns the time unchanged, so a caller never gets a surprise 0.
 */
export function bucketStart(time: number, interval: number): number {
  if (!Number.isFinite(time) || !Number.isFinite(interval) || interval <= 0) return time;
  return Math.floor(time / interval) * interval;
}

function cleanTrade(trade: Trade): Trade | null {
  if (!trade || typeof trade !== "object") return null;
  if (!Number.isFinite(trade.time) || !Number.isFinite(trade.price) || trade.price <= 0) {
    return null;
  }
  const size = trade.size;
  if (size !== undefined && (!Number.isFinite(size) || size < 0)) return null;
  return size === undefined
    ? { time: trade.time, price: trade.price }
    : { time: trade.time, price: trade.price, size };
}

/**
 * Drop invalid trades and sort by time.
 *
 * A missing size stays absent; it is never replaced with 1. Identical times are
 * kept in their original order, so open and close stay truthful.
 */
export function normalizeTrades(trades: readonly Trade[] | undefined): Trade[] {
  const clean: Trade[] = [];
  for (const trade of trades ?? []) {
    const entry = cleanTrade(trade);
    if (entry) clean.push(entry);
  }
  // An explicit index tie-break keeps the order stable on every engine.
  return clean
    .map((trade, index) => ({ trade, index }))
    .sort((a, b) => a.trade.time - b.trade.time || a.index - b.index)
    .map((entry) => entry.trade);
}

function newBar(time: number, price: number, size: number | undefined): Candle {
  const bar: Candle = { time, open: price, high: price, low: price, close: price };
  if (size !== undefined) bar.volume = size;
  return bar;
}

function addVolume(current: number | undefined, size: number | undefined): number | undefined {
  const base = Number.isFinite(current as number) ? (current as number) : undefined;
  if (size === undefined || !Number.isFinite(size)) return base;
  return (base ?? 0) + size;
}

/**
 * Group trades into OHLCV bars.
 *
 * The output is sorted, because the input is sorted first. Volume is the sum of
 * finite sizes, or undefined when no trade in the bucket carries a size. Values
 * are not rounded; formatting belongs to the caller. A single pass keeps 150k
 * trades linear and never uses a spread call.
 */
export function aggregateTrades(
  trades: readonly Trade[] | undefined,
  options: TradeBarOptions = {},
): Candle[] {
  const interval = bucketInterval(options.interval);
  const list = normalizeTrades(trades);
  const bars: Candle[] = [];
  let index = 0;

  while (index < list.length) {
    const bucket = bucketStart(list[index].time, interval);
    const open = list[index].price;
    let high = open;
    let low = open;
    let close = open;
    let volume: number | undefined;

    while (index < list.length && bucketStart(list[index].time, interval) === bucket) {
      const trade = list[index];
      close = trade.price;
      if (trade.price > high) high = trade.price;
      if (trade.price < low) low = trade.price;
      if (trade.size !== undefined) volume = (volume ?? 0) + trade.size;
      index += 1;
    }

    const bar: Candle = { time: bucket, open, high, low, close };
    if (volume !== undefined) bar.volume = volume;
    bars.push(bar);
  }

  return bars;
}

/**
 * Fold one trade into a bar.
 *
 * The input bar is never mutated. A trade in the same bucket updates open,
 * high, low, close and volume in a new object. A trade in a newer bucket starts
 * a new bar. An older bucket is ignored, and a copy of the input bar is
 * returned, because rewriting history would break the sorted bar list.
 */
export function mergeTradeIntoBar(
  bar: Candle | undefined,
  trade: Trade,
  interval?: number,
): Candle {
  const width = bucketInterval(interval);
  const entry = cleanTrade(trade);

  if (!entry) {
    if (bar) return { ...bar };
    return newBar(0, 0, undefined);
  }

  const bucket = bucketStart(entry.time, width);
  if (!bar) return newBar(bucket, entry.price, entry.size);

  const barBucket = bucketStart(bar.time, width);
  if (bucket < barBucket) return { ...bar };

  if (bucket > barBucket) return newBar(bucket, entry.price, entry.size);

  return {
    time: bar.time,
    open: bar.open,
    high: Math.max(bar.high, entry.price),
    low: Math.min(bar.low, entry.price),
    close: entry.price,
    volume: addVolume(bar.volume, entry.size),
  };
}

/**
 * Insert flat bars for empty buckets between the first and last bar.
 *
 * A flat bar opens, trades and closes at the previous close, with zero volume.
 * If the bucket span would exceed 100000 bars, the original list is returned
 * unchanged, so a tiny interval cannot create a memory bomb.
 */
export function fillGaps(bars: readonly Candle[], interval: number): Candle[] {
  if (!Number.isFinite(interval) || interval <= 0 || bars.length === 0) return [...bars];

  for (const bar of bars) {
    if (!Number.isFinite(bar.time)) return [...bars];
  }

  const sorted = [...bars].sort((a, b) => a.time - b.time);
  const first = bucketStart(sorted[0].time, interval);
  const last = bucketStart(sorted[sorted.length - 1].time, interval);
  const span = Math.floor((last - first) / interval) + 1;
  if (!Number.isFinite(span) || span > MAX_GAP_BARS) return [...bars];

  const out: Candle[] = [];
  for (const bar of sorted) {
    const bucket = bucketStart(bar.time, interval);
    if (out.length > 0) {
      const previous = out[out.length - 1].close;
      let cursor = bucketStart(out[out.length - 1].time, interval) + interval;
      while (cursor < bucket) {
        out.push({
          time: cursor,
          open: previous,
          high: previous,
          low: previous,
          close: previous,
          volume: 0,
        });
        cursor += interval;
      }
    }
    out.push({ ...bar });
  }

  return out;
}

/**
 * Stateful trade aggregator for a live stream.
 *
 * The instance keeps exactly the bars it produced. Invalid trades are dropped.
 * A bar closes only when a trade moves into a later bucket; an older trade is
 * ignored and leaves the current bar in place.
 */
export class TradeAggregator {
  private readonly interval: number;
  private barsHeld: Candle[] = [];

  constructor(options: TradeBarOptions = {}) {
    this.interval = bucketInterval(options.interval);
  }

  push(trade: Trade): TradeAggregate {
    const entry = cleanTrade(trade);
    if (!entry) {
      const current = this.current();
      return {
        bar: current ?? newBar(0, 0, undefined),
        closed: null,
      };
    }

    const bucket = bucketStart(entry.time, this.interval);
    const current = this.current();

    if (current && bucket < bucketStart(current.time, this.interval)) {
      return { bar: { ...current }, closed: null };
    }

    if (current && bucket > bucketStart(current.time, this.interval)) {
      const closed = { ...current };
      const next = newBar(bucket, entry.price, entry.size);
      this.barsHeld.push(next);
      return { bar: { ...next }, closed };
    }

    // Replace the open bar in place. Rebuilding the array on every trade is
    // quadratic, which matters at 100k+ bars.
    const bar = mergeTradeIntoBar(current ?? undefined, entry, this.interval);
    if (current) {
      this.barsHeld[this.barsHeld.length - 1] = bar;
    } else {
      this.barsHeld.push(bar);
    }
    return { bar: { ...bar }, closed: null };
  }

  /** Push a batch and return a copy of every bar the aggregator holds afterwards. */
  pushMany(trades: readonly Trade[]): Candle[] {
    for (const trade of trades) this.push(trade);
    return [...this.barsHeld];
  }

  current(): Candle | null {
    return this.barsHeld.length > 0 ? this.barsHeld[this.barsHeld.length - 1] : null;
  }

  bars(): readonly Candle[] {
    return this.barsHeld;
  }

  reset(): void {
    this.barsHeld = [];
  }
}
