import { describe, expect, it } from "vite-plus/test";
import {
  TradeAggregator,
  aggregateTrades,
  bucketStart,
  fillGaps,
  mergeTradeIntoBar,
  normalizeTrades,
} from "../../../src/web/chart/core/trades.ts";
import type { Candle } from "../../../src/web/chart/core/types.ts";
import type { Trade } from "../../../src/web/chart/core/trades.ts";

describe("bucketStart", () => {
  it("floors positive and negative times to the interval", () => {
    expect(bucketStart(0, 60)).toBe(0);
    expect(bucketStart(59, 60)).toBe(0);
    expect(bucketStart(60, 60)).toBe(60);
    expect(bucketStart(61, 60)).toBe(60);
    expect(bucketStart(-1, 60)).toBe(-60);
    expect(bucketStart(-60, 60)).toBe(-60);
    expect(bucketStart(-61, 60)).toBe(-120);
  });

  it("returns a non-finite time or invalid interval unchanged", () => {
    expect(bucketStart(Number.NaN, 60)).toBeNaN();
    expect(bucketStart(Number.POSITIVE_INFINITY, 60)).toBe(Number.POSITIVE_INFINITY);
    expect(bucketStart(61, 0)).toBe(61);
    expect(bucketStart(61, -60)).toBe(61);
    expect(bucketStart(61, Number.NaN)).toBe(61);
  });
});

describe("normalizeTrades", () => {
  it("drops invalid rows and keeps valid sizes", () => {
    const input: Trade[] = [
      { time: 1, price: 100, size: 2 },
      { time: Number.NaN, price: 100 },
      { time: 2, price: Number.NaN },
      { time: 3, price: 0 },
      { time: 4, price: -1 },
      { time: 5, price: 100, size: -1 },
      { time: 6, price: 100, size: Number.POSITIVE_INFINITY },
      { time: 7, price: 100 },
      { time: 8, price: 100, size: 0 },
    ];
    expect(normalizeTrades(input)).toEqual([
      { time: 1, price: 100, size: 2 },
      { time: 7, price: 100 },
      { time: 8, price: 100, size: 0 },
    ]);
  });

  it("sorts by time, keeps duplicate times and preserves their order", () => {
    const input: Trade[] = [
      { time: 2, price: 102, size: 2 },
      { time: 1, price: 101, size: 1 },
      { time: 2, price: 103, size: 3 },
      { time: 1, price: 100, size: 4 },
    ];
    expect(normalizeTrades(input)).toEqual([
      { time: 1, price: 101, size: 1 },
      { time: 1, price: 100, size: 4 },
      { time: 2, price: 102, size: 2 },
      { time: 2, price: 103, size: 3 },
    ]);
  });

  it("accepts undefined and does not mutate the input", () => {
    expect(normalizeTrades(undefined)).toEqual([]);
    const input: Trade[] = [
      { time: 2, price: 102 },
      { time: 1, price: 101 },
    ];
    const copy = input.map((trade) => ({ ...trade }));
    normalizeTrades(input);
    expect(input).toEqual(copy);
  });
});

describe("aggregateTrades", () => {
  it("produces exact OHLCV for a small stream", () => {
    const trades: Trade[] = [
      { time: 65, price: 100, size: 2 },
      { time: 70, price: 102, size: 1 },
      { time: 118, price: 99 },
      { time: 119, price: 101, size: 3 },
      { time: 120, price: 104, size: 5 },
      { time: 179, price: 98, size: 0 },
    ];
    expect(aggregateTrades(trades, { interval: 60 })).toEqual([
      { time: 60, open: 100, high: 102, low: 99, close: 101, volume: 6 },
      { time: 120, open: 104, high: 104, low: 98, close: 98, volume: 5 },
    ]);
  });

  it("handles out-of-order trades by sorting first", () => {
    const trades: Trade[] = [
      { time: 130, price: 103, size: 1 },
      { time: 10, price: 100, size: 2 },
      { time: 70, price: 102, size: 3 },
    ];
    const bars = aggregateTrades(trades, { interval: 60 });
    expect(bars.map((bar) => bar.time)).toEqual([0, 60, 120]);
    expect(bars[0]).toMatchObject({ open: 100, close: 100, volume: 2 });
    expect(bars[1]).toMatchObject({ open: 102, close: 102, volume: 3 });
    expect(bars[2]).toMatchObject({ open: 103, close: 103, volume: 1 });
  });

  it("leaves volume undefined when no trade has a size and keeps zero", () => {
    const noSize = aggregateTrades(
      [
        { time: 1, price: 100 },
        { time: 2, price: 101 },
      ],
      { interval: 60 },
    );
    expect(noSize[0].volume).toBeUndefined();

    const zero = aggregateTrades([{ time: 1, price: 100, size: 0 }], { interval: 60 });
    expect(zero[0].volume).toBe(0);
  });

  it("uses the default interval and ignores invalid options", () => {
    const trades: Trade[] = [
      { time: 10, price: 100 },
      { time: 70, price: 101 },
    ];
    expect(aggregateTrades(trades).map((bar) => bar.time)).toEqual([0, 60]);
    expect(aggregateTrades(trades, { interval: 0 }).map((bar) => bar.time)).toEqual([0, 60]);
    expect(aggregateTrades(trades, { interval: Number.NaN }).map((bar) => bar.time)).toEqual([
      0, 60,
    ]);
  });

  it("uses one linear pass for 150k trades without a spread overflow", () => {
    const count = 150_000;
    const trades: Trade[] = Array.from({ length: count }, (_, index) => ({
      time: index,
      price: 100 + (index % 10),
      size: 1,
    }));
    const bars = aggregateTrades(trades, { interval: 60 });
    expect(bars).toHaveLength(Math.ceil(count / 60));
    expect(bars[0]).toMatchObject({ time: 0, open: 100 });
    expect(bars[bars.length - 1].time).toBe(Math.floor((count - 1) / 60) * 60);
    expect(bars[bars.length - 1].close).toBe(109);
    let volume = 0;
    for (const bar of bars) volume += bar.volume ?? 0;
    expect(volume).toBe(count);
  });
});

describe("mergeTradeIntoBar", () => {
  it("updates the current bucket without mutating the input", () => {
    const original: Candle = { time: 60, open: 100, high: 102, low: 99, close: 101, volume: 2 };
    const next = mergeTradeIntoBar(original, { time: 110, price: 103, size: 3 }, 60);
    expect(next).not.toBe(original);
    expect(original).toEqual({
      time: 60,
      open: 100,
      high: 102,
      low: 99,
      close: 101,
      volume: 2,
    });
    expect(next).toEqual({ time: 60, open: 100, high: 103, low: 99, close: 103, volume: 5 });

    const lower = mergeTradeIntoBar(original, { time: 61, price: 98, size: 1 }, 60);
    expect(lower).toEqual({ time: 60, open: 100, high: 102, low: 98, close: 98, volume: 3 });
    expect(original.close).toBe(101);
  });

  it("starts a new bar in a later bucket", () => {
    const original: Candle = { time: 60, open: 100, high: 102, low: 99, close: 101 };
    expect(mergeTradeIntoBar(original, { time: 121, price: 110, size: 4 }, 60)).toEqual({
      time: 120,
      open: 110,
      high: 110,
      low: 110,
      close: 110,
      volume: 4,
    });
  });

  it("ignores an older bucket and returns a copy", () => {
    const original: Candle = { time: 120, open: 100, high: 102, low: 99, close: 101, volume: 2 };
    const next = mergeTradeIntoBar(original, { time: 10, price: 50, size: 9 }, 60);
    expect(next).toEqual(original);
    expect(next).not.toBe(original);
  });

  it("creates the first bar and drops a missing size", () => {
    expect(mergeTradeIntoBar(undefined, { time: 10, price: 100 }, 60)).toEqual({
      time: 0,
      open: 100,
      high: 100,
      low: 100,
      close: 100,
    });
    expect(mergeTradeIntoBar(undefined, { time: 70, price: 100, size: 0 }, 60)).toEqual({
      time: 60,
      open: 100,
      high: 100,
      low: 100,
      close: 100,
      volume: 0,
    });
  });
});

describe("fillGaps", () => {
  it("inserts flat bars between sparse bars", () => {
    const bars: Candle[] = [
      { time: 0, open: 100, high: 101, low: 99, close: 100, volume: 2 },
      { time: 180, open: 102, high: 103, low: 101, close: 102, volume: 4 },
    ];
    expect(fillGaps(bars, 60)).toEqual([
      { time: 0, open: 100, high: 101, low: 99, close: 100, volume: 2 },
      { time: 60, open: 100, high: 100, low: 100, close: 100, volume: 0 },
      { time: 120, open: 100, high: 100, low: 100, close: 100, volume: 0 },
      { time: 180, open: 102, high: 103, low: 101, close: 102, volume: 4 },
    ]);
  });

  it("caps a huge gap and returns the original bars", () => {
    const bars: Candle[] = [
      { time: 0, open: 100, high: 100, low: 100, close: 100 },
      { time: 100_001 * 60, open: 101, high: 101, low: 101, close: 101 },
    ];
    expect(fillGaps(bars, 60)).toEqual(bars);
  });

  it("allows a gap at the cap and rejects invalid intervals", () => {
    const bars: Candle[] = [
      { time: 0, open: 100, high: 100, low: 100, close: 100 },
      { time: 99_999 * 60, open: 101, high: 101, low: 101, close: 101 },
    ];
    expect(fillGaps(bars, 60)).toHaveLength(100_000);
    expect(fillGaps(bars, 0)).toEqual(bars);
    expect(fillGaps(bars, Number.NaN)).toEqual(bars);
  });

  it("keeps contiguous bars and an empty list unchanged", () => {
    const bars: Candle[] = [
      { time: 0, open: 100, high: 100, low: 100, close: 100 },
      { time: 60, open: 100, high: 100, low: 100, close: 100 },
    ];
    expect(fillGaps(bars, 60)).toEqual(bars);
    expect(fillGaps([], 60)).toEqual([]);
  });
});

describe("TradeAggregator", () => {
  it("rolls over into a new bucket and reports the closed bar", () => {
    const aggregator = new TradeAggregator({ interval: 60 });
    const first = aggregator.push({ time: 10, price: 100, size: 2 });
    expect(first.closed).toBeNull();
    expect(first.bar).toEqual({ time: 0, open: 100, high: 100, low: 100, close: 100, volume: 2 });

    const second = aggregator.push({ time: 20, price: 105, size: 1 });
    expect(second.closed).toBeNull();
    expect(second.bar).toEqual({ time: 0, open: 100, high: 105, low: 100, close: 105, volume: 3 });

    const third = aggregator.push({ time: 65, price: 110, size: 4 });
    expect(third.closed).toEqual({
      time: 0,
      open: 100,
      high: 105,
      low: 100,
      close: 105,
      volume: 3,
    });
    expect(third.bar).toEqual({ time: 60, open: 110, high: 110, low: 110, close: 110, volume: 4 });
    expect(aggregator.bars()).toHaveLength(2);
    expect(aggregator.current()).toEqual(third.bar);
  });

  it("ignores an older trade and drops invalid trades", () => {
    const aggregator = new TradeAggregator({ interval: 60 });
    aggregator.push({ time: 70, price: 100, size: 1 });
    const older = aggregator.push({ time: 10, price: 50, size: 9 });
    expect(older.closed).toBeNull();
    expect(older.bar).toEqual({ time: 60, open: 100, high: 100, low: 100, close: 100, volume: 1 });
    expect(aggregator.bars()).toHaveLength(1);

    aggregator.push({ time: Number.NaN, price: 1 });
    aggregator.push({ time: 71, price: -1 });
    expect(aggregator.bars()).toHaveLength(1);
    expect(aggregator.current()?.close).toBe(100);
  });

  it("pushes a batch, keeps bars sorted and resets", () => {
    const aggregator = new TradeAggregator({ interval: 60 });
    const bars = aggregator.pushMany([
      { time: 10, price: 100, size: 2 },
      { time: 70, price: 102, size: 3 },
      { time: 130, price: 103, size: 1 },
    ]);
    expect(bars.map((bar) => bar.time)).toEqual([0, 60, 120]);
    expect(aggregator.bars()).toHaveLength(3);

    aggregator.reset();
    expect(aggregator.bars()).toEqual([]);
    expect(aggregator.current()).toBeNull();
    expect(aggregator.push({ time: 1, price: 100 }).bar.time).toBe(0);
  });
});
