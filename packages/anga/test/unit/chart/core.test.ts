import { describe, expect, it } from "vite-plus/test";
import {
  arcPath,
  areaPath,
  bandScale,
  chartTable,
  circlePath,
  decimateValues,
  domainForSeries,
  ema,
  extent,
  formatValue,
  linePath,
  linearScale,
  logScale,
  logTicks,
  macd,
  niceTicks,
  normalizeCandles,
  normalizeDepth,
  normalizeSeries,
  rangeWindow,
  rectPath,
  resolveDomain,
  rsi,
  sliceAngles,
  sma,
  stackSeries,
  stepPath,
  tickDecimals,
} from "../../../src/web/chart/core/index.ts";
import type { Candle } from "../../../src/web/chart/core/types.ts";
import { candles, depthLevels, lineValues } from "../../fixtures/chart-data.ts";

describe("chart scales", () => {
  it("maps and inverts a linear scale", () => {
    const scale = linearScale([0, 10], [100, 0]);
    expect(scale.map(0)).toBe(100);
    expect(scale.map(5)).toBe(50);
    expect(scale.map(10)).toBe(0);
    expect(scale.invert(50)).toBeCloseTo(5);
  });

  it("maps a log scale and rejects a non-positive domain", () => {
    const scale = logScale([1, 100], [0, 100]);
    expect(scale).not.toBeNull();
    expect(scale!.map(1)).toBeCloseTo(0);
    expect(scale!.map(10)).toBeCloseTo(50);
    expect(scale!.map(100)).toBeCloseTo(100);
    expect(logScale([0, 10], [0, 100])).toBeNull();
  });

  it("places bands with inner and outer padding", () => {
    const band = bandScale(4, [0, 100], 0.28, 0.14);
    expect(band.step).toBeGreaterThan(0);
    expect(band.bandwidth).toBeGreaterThan(0);
    expect(band.center(0)).toBeLessThan(band.center(1));
  });

  it("finds an extent without spread on 100k values", () => {
    const values = Array.from({ length: 100_000 }, (_, index) => index);
    expect(extent(values)).toEqual([0, 99_999]);
    expect(resolveDomain(values)).toEqual([0, 99_999]);
  });

  it("resolves auto, explicit and zero-inclusive domains", () => {
    expect(resolveDomain([1, 4, 2])).toEqual([1, 4]);
    expect(resolveDomain([1, 4, 2], 0, 0, { includeZero: true })).toEqual([0, 4]);
    expect(resolveDomain([-1, -4, -2], 0, 0, { includeZero: true })).toEqual([-4, 0]);
    expect(resolveDomain([1, 4], 0, 10)).toEqual([1, 10]);
    expect(resolveDomain([1, 4], -5, 0)).toEqual([-5, 4]);
  });

  it("expands a zero span", () => {
    const [min, max] = resolveDomain([5, 5, 5]);
    expect(max).toBeGreaterThan(min);
  });
});

describe("chart ticks", () => {
  it("produces readable 1/2/5 ticks", () => {
    expect(niceTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it("derives decimals from the step", () => {
    expect(tickDecimals([0, 20, 40])).toBe(0);
    expect(tickDecimals([0, 0.2, 0.4])).toBe(1);
    expect(tickDecimals([0, 0.02, 0.04])).toBe(2);
  });

  it("produces decade ticks on a log axis", () => {
    expect(logTicks(1, 1000)).toEqual([1, 10, 100, 1000]);
  });
});

describe("chart paths", () => {
  it("draws a line and breaks it at a gap", () => {
    expect(
      linePath([
        { x: 0, y: 100 },
        { x: 50, y: 0 },
        { x: 100, y: 50 },
      ]),
    ).toBe("M0,100L50,0L100,50");
    expect(linePath([{ x: 0, y: 1 }, null, { x: 2, y: 3 }])).toBe("M0,1M2,3");
    expect(linePath([{ x: 0, y: 1 }, null, { x: 2, y: 3 }], true)).toBe("M0,1L2,3");
  });

  it("closes an area to the baseline", () => {
    expect(
      areaPath(
        [
          { x: 0, y: 10 },
          { x: 10, y: 0 },
        ],
        20,
      ),
    ).toBe("M0,10L10,0L10,20L0,20Z");
  });

  it("builds a step path and a bar path", () => {
    expect(
      stepPath(
        [
          { x: 0, y: 10 },
          { x: 10, y: 0 },
        ],
        "hv",
      ),
    ).toBe("M0,10H10V0");
    expect(rectPath({ x: 0, y: 0, width: 10, height: 5 })).toBe("M0,0H10V5H0Z");
    expect(circlePath(10, 10, 5)).toBe("M5,10a5,5 0 1 0 10,0a5,5 0 1 0 -10,0");
  });
});

describe("pie arcs", () => {
  it("covers the full turn and keeps zero values in place", () => {
    const angles = sliceAngles([1, 1, 0, 2], 0, 0.02);
    expect(angles).toHaveLength(4);
    expect(angles[3].end).toBeCloseTo(Math.PI * 2 - 0.01, 5);
    expect(angles[2].share).toBe(0);
    expect(angles[2].start).toBeCloseTo(angles[2].end, 5);
  });

  it("draws an annulus for a full circle", () => {
    const path = arcPath(50, 50, 40, 20, 0, Math.PI * 2);
    expect(path.match(/a/g)?.length).toBe(4);
    expect(path.endsWith("Z")).toBe(true);
  });

  it("returns an empty path for a zero sweep", () => {
    expect(arcPath(50, 50, 40, 0, 0, 0)).toBe("");
  });
});

describe("chart data", () => {
  it("keeps null gaps and aligns labels", () => {
    const series = normalizeSeries(undefined, [1, Number.NaN, 3], ["a", "b", "c"]);
    expect(series).toHaveLength(1);
    expect(series[0].data).toEqual([1, null, 3]);
  });

  it("prefers series over values", () => {
    const series = normalizeSeries(
      [{ id: "cost", data: [4, 5], name: "Cost" }],
      [1, 2],
      ["a", "b"],
      { type: "bar" },
    );
    expect(series[0].id).toBe("cost");
    expect(series[0].type).toBe("bar");
    expect(series[0].data).toEqual([4, 5]);
  });

  it("stacks positive and negative values separately", () => {
    const series = normalizeSeries(
      [
        { id: "a", data: [1, 2, null], stack: "s" },
        { id: "b", data: [3, 4, 5], stack: "s" },
        { id: "c", data: [-1, -2, -3], stack: "s" },
      ],
      [],
      [],
    );
    const stacked = stackSeries(series);
    expect(stacked[0].top).toEqual([1, 2, null]);
    expect(stacked[1].base).toEqual([1, 2, 0]);
    expect(stacked[1].top).toEqual([4, 6, 5]);
    expect(stacked[2].top).toEqual([-1, -2, -3]);
  });

  it("collects a domain from visible series", () => {
    const series = normalizeSeries(
      [
        { id: "a", data: [1, 2, 3] },
        { id: "b", data: [10, 20, 30], hidden: true },
      ],
      [],
      [],
      { type: "bar" },
    );
    expect(domainForSeries(series, 0, 0, { includeZero: true })).toEqual([0, 3]);
  });

  it("builds a capped table with a caption", () => {
    const series = normalizeSeries(undefined, [1, 2, 3, 4], ["a", "b", "c", "d"]);
    const table = chartTable("Revenue", series, String, {
      maxRows: 2,
      labels: ["a", "b", "c", "d"],
    });
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0][0]).toBe("c");
    expect(table.caption).toContain("last 2 of 4");
  });
});

describe("depth model", () => {
  it("sorts, accumulates and derives mid and spread", () => {
    const model = normalizeDepth(
      [
        { price: 100, size: 1 },
        { price: 101, size: 2 },
      ],
      [
        { price: 103, size: 4 },
        { price: 102, size: 1 },
      ],
    );
    expect(model.bids.map((level) => level.price)).toEqual([101, 100]);
    expect(model.bids.map((level) => level.cumulative)).toEqual([2, 3]);
    expect(model.asks.map((level) => level.price)).toEqual([102, 103]);
    expect(model.asks.map((level) => level.cumulative)).toEqual([1, 5]);
    expect(model.mid).toBe(101.5);
    expect(model.spread).toBe(1);
    expect(model.crossed).toBe(false);
  });

  it("flags a crossed book and caps levels", () => {
    const model = normalizeDepth(
      [
        { price: 106, size: 1 },
        { price: 105, size: 1 },
      ],
      [
        { price: 104, size: 1 },
        { price: 103, size: 1 },
      ],
      { maxLevels: 1 },
    );
    expect(model.crossed).toBe(true);
    expect(model.spread).toBeLessThan(0);
    expect(model.bids).toHaveLength(1);
    expect(model.asks).toHaveLength(1);
  });

  it("handles an empty side", () => {
    const model = normalizeDepth([{ price: 100, size: 2 }], []);
    expect(model.mid).toBe(100);
    expect(model.spread).toBe(0);
    expect(model.totalAsk).toBe(0);
  });
});

describe("financial maths", () => {
  it("sorts and dedupes candles, last wins", () => {
    const input: Candle[] = [
      { time: 2, open: 1, high: 2, low: 1, close: 2 },
      { time: 1, open: 1, high: 2, low: 1, close: 1 },
      { time: 2, open: 1, high: 3, low: 1, close: 3 },
    ];
    expect(normalizeCandles(input).map((candle) => [candle.time, candle.close])).toEqual([
      [1, 1],
      [2, 3],
    ]);
  });

  it("computes SMA and EMA", () => {
    expect(sma([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]);
    expect(ema([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]);
  });

  it("computes RSI and MACD", () => {
    expect(rsi([1, 2, 3, 4, 5], 2).at(-1)).toBe(100);
    const result = macd([1, 2, 3, 4, 5, 6, 7, 8], 2, 4, 2);
    expect(result.macd).toHaveLength(8);
    expect(result.signal).toHaveLength(8);
    expect(result.histogram).toHaveLength(8);
  });

  it("uses fewer than two candles as a full-range fallback", () => {
    expect(rangeWindow("1D", candles(1))).toBeNull();
    const window = rangeWindow("1D", candles(48));
    expect(window).not.toBeNull();
    expect(window!.to).toBeGreaterThan(window!.from);
  });
});

describe("decimation and formatting", () => {
  it("preserves the first and last point", () => {
    const values = lineValues(1000, 9);
    const result = decimateValues(values, 100);
    expect(result.length).toBeLessThan(1000);
    expect(result[0].index).toBe(0);
    expect(result.at(-1)!.index).toBe(999);
  });

  it("keeps null gap markers", () => {
    const values = [1, 2, null, 4, 5];
    expect(decimateValues(values, 100)).toEqual([
      { index: 0, value: 1 },
      { index: 1, value: 2 },
      { index: 2, value: null },
      { index: 3, value: 4 },
      { index: 4, value: 5 },
    ]);
  });

  it("formats percent, compact and missing values", () => {
    expect(formatValue(0.25, { locale: "en-US", format: "percent" })).toBe("25%");
    expect(formatValue(1200, { locale: "en-US", format: "compact" })).toBe("1.2K");
    expect(formatValue(null)).toBe("");
  });
});
