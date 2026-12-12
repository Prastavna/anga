import { describe, expect, it } from "vite-plus/test";
import {
  TAU,
  approximateTextWidth,
  arcPath,
  areaPath,
  bandScale,
  baseSeriesType,
  chartInstructions,
  chartStyles,
  chartTable,
  circlePath,
  clamp,
  clamp01,
  clampTooltip,
  clean,
  containsZero,
  cumulativeAt,
  decimateValues,
  depthSummary,
  domainForSeries,
  ema,
  extent,
  fallbackWidth,
  formatTick,
  formatValue,
  labelStride,
  limitSlices,
  linePath,
  linearScale,
  logScale,
  logTicks,
  lttb,
  macd,
  mirrorX,
  niceTicks,
  normalizeCandles,
  normalizeDepth,
  normalizeSeries,
  percentChange,
  plotBox,
  pointAnnouncement,
  rangeWindow,
  rectPath,
  resetFormatCache,
  resolveDomain,
  round2,
  rsi,
  seriesLength,
  sliceAngles,
  sma,
  stackSeries,
  stepPath,
  tickAnchor,
  tickCountForHeight,
  tickDecimals,
  toFiniteOrNull,
  visibleLabelIndex,
  visibleSeries,
} from "../../../src/web/chart/core/index.ts";
import type { Candle } from "../../../src/web/chart/core/types.ts";
import { candles, lineValues } from "../../fixtures/chart-data.ts";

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

describe("chart scale edge cases", () => {
  it("maps a zero-span domain to the middle of the range", () => {
    const scale = linearScale([5, 5], [0, 100]);
    expect(scale.map(0)).toBe(50);
    expect(scale.map(5)).toBe(50);
    expect(scale.map(1000)).toBe(50);
    expect(scale.invert(25)).toBe(5);
  });

  it("keeps linear maps finite for opposite-sign extremes", () => {
    const scale = linearScale([-1e308, 1e308], [0, 100]);
    expect(scale.map(0)).toBe(50);
    expect(scale.map(-1e308)).toBe(0);
    expect(scale.map(1e308)).toBe(100);
    expect(scale.invert(50)).toBeCloseTo(0, 10);
  });

  it("returns NaN for non-finite linear input instead of a bogus pixel", () => {
    const scale = linearScale([0, 10], [0, 100]);
    expect(Number.isNaN(scale.map(Number.NaN))).toBe(true);
    expect(Number.isNaN(scale.map(Number.POSITIVE_INFINITY))).toBe(true);
    expect(Number.isNaN(scale.invert(Number.NaN))).toBe(true);
  });

  it("rejects bad log domains and handles a reversed range", () => {
    expect(logScale([0, 10], [0, 100])).toBeNull();
    expect(logScale([-1, 10], [0, 100])).toBeNull();
    expect(logScale([10, 10], [0, 100])).toBeNull();
    expect(logScale([1, Number.POSITIVE_INFINITY], [0, 100])).toBeNull();
    const reversed = logScale([1, 100], [100, 0])!;
    expect(reversed.map(1)).toBe(100);
    expect(reversed.map(10)).toBe(50);
    expect(reversed.map(100)).toBe(0);
  });

  it("maps one decade and a sub-decade log span", () => {
    const decade = logScale([1, 10], [0, 100])!;
    expect(decade.map(1)).toBe(0);
    expect(decade.map(10)).toBe(100);
    const narrow = logScale([10, 11], [0, 100])!;
    expect(narrow.map(10)).toBe(0);
    expect(narrow.map(11)).toBe(100);
    expect(narrow.invert(50)).toBeCloseTo(Math.sqrt(110), 10);
  });

  it("anchors invalid log values and clamps infinity to the domain edge", () => {
    const scale = logScale([1, 100], [0, 100])!;
    expect(scale.map(0)).toBe(0);
    expect(scale.map(-5)).toBe(0);
    expect(scale.map(Number.POSITIVE_INFINITY)).toBe(100);
    expect(scale.invert(0)).toBeCloseTo(1, 10);
    expect(scale.invert(50)).toBeCloseTo(10, 10);
    expect(scale.invert(100)).toBeCloseTo(100, 10);
  });

  it("keeps a band scale finite for a bad count", () => {
    const band = bandScale(Number.NaN, [0, 100]);
    expect(band.count).toBe(1);
    expect(Number.isFinite(band.step)).toBe(true);
    expect(Number.isFinite(band.center(0))).toBe(true);
  });

  it("extends and pads a domain without overflowing", () => {
    const [lo, hi] = resolveDomain([-1e308, 1e308], 0, 0, { pad: 0.06 });
    expect(Number.isFinite(lo)).toBe(true);
    expect(Number.isFinite(hi)).toBe(true);
    expect(lo).toBeLessThan(0);
    expect(hi).toBeGreaterThan(0);

    const [tinyLo, tinyHi] = resolveDomain([Number.MIN_VALUE, Number.MIN_VALUE]);
    expect(tinyHi).toBeGreaterThan(tinyLo);

    const [maxLo, maxHi] = resolveDomain([Number.MAX_VALUE, Number.MAX_VALUE]);
    expect(maxHi).toBeGreaterThan(maxLo);
  });

  it("clamps and reports zero containment", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp01(2)).toBe(1);
    expect(clamp01(-2)).toBe(0);
    expect(containsZero([-1, 1])).toBe(true);
    expect(containsZero([1, 2])).toBe(false);
    expect(round2(1e308)).toBe(1e308);
  });
});

describe("chart tick edge cases", () => {
  it("cleans floating noise without erasing tiny or huge values", () => {
    expect(clean(0.30000000000000004)).toBe(0.3);
    expect(clean(1e-13)).toBe(1e-13);
    expect(clean(2e-13)).toBe(2e-13);
    expect(clean(1e15)).toBe(1e15);
    expect(clean(Number.NaN)).toBeNaN();
  });

  it("produces distinct ticks for tiny spans", () => {
    const ticks = niceTicks(0, 1e-12, 5);
    expect(ticks).toEqual([0, 2e-13, 4e-13, 6e-13, 8e-13, 1e-12]);
    expect(new Set(ticks).size).toBe(ticks.length);
  });

  it("bounds the tick count and keeps the endpoints", () => {
    const ticks = niceTicks(0, 1e6, 100_000);
    expect(ticks.length).toBeLessThanOrEqual(102);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBe(1e6);
    expect(new Set(ticks).size).toBe(ticks.length);
  });

  it("handles non-finite, negative and exact-tick ranges", () => {
    expect(niceTicks(Number.NaN, 10)).toEqual([]);
    expect(niceTicks(0, Number.POSITIVE_INFINITY)).toEqual([]);
    expect(niceTicks(-5, -1, 4)).toEqual([-5, -4, -3, -2, -1]);
    expect(niceTicks(0, 1, 6)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it("derives decimals from the cleaned step", () => {
    expect(tickDecimals([0, 0.1, 0.2])).toBe(1);
    expect(tickDecimals([0, 0.000000000001, 0.000000000002])).toBe(12);
    expect(tickDecimals([0, 1e-16])).toBe(15);
    expect(tickDecimals([0])).toBe(2);
  });

  it("bounds log ticks and keeps decade endpoints", () => {
    expect(logTicks(1, 1000)).toEqual([1, 10, 100, 1000]);
    expect(logTicks(0.001, 0.01)).toEqual([0.001, 0.002, 0.005, 0.01]);
    expect(logTicks(1, 1e12)).toEqual([1, 1000, 1_000_000, 1_000_000_000, 1_000_000_000_000]);
    expect(logTicks(1, 1000, 2)).toEqual([1, 1000]);
    expect(logTicks(0, 10)).toEqual([0]);
    expect(logTicks(Number.NaN, 10)).toEqual([]);
  });

  it("fits tick counts to a plot height", () => {
    expect(tickCountForHeight(0)).toBe(2);
    expect(tickCountForHeight(44)).toBe(2);
    expect(tickCountForHeight(176)).toBe(5);
    expect(tickCountForHeight(10_000)).toBe(7);
    expect(tickCountForHeight(Number.NaN)).toBe(2);
  });
});

describe("chart formatting edge cases", () => {
  it("formats explicit locales, currency, fraction digits and negatives", () => {
    expect(formatValue(-12.5, { locale: "en-US", format: "currency" })).toBe("-$12.50");
    expect(formatValue(1234.5, { locale: "de-DE", maximumFractionDigits: 1 })).toBe("1.234,5");
    expect(
      formatValue(1.2, {
        locale: "en-US",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    ).toBe("1.20");
    expect(formatValue(-0.05, { locale: "en-US", format: "percent" })).toBe("-5%");
    expect(formatValue(1, { locale: "en-US", format: "percent" })).toBe("100%");
  });

  it("returns an empty string for null and non-finite values", () => {
    expect(formatValue(null)).toBe("");
    expect(formatValue(undefined)).toBe("");
    expect(formatValue(Number.NaN)).toBe("");
    expect(formatValue(Number.POSITIVE_INFINITY)).toBe("");
  });

  it("keeps the cache correct after a reset", () => {
    resetFormatCache();
    const first = formatValue(0.5, { locale: "en-US", format: "percent" });
    resetFormatCache();
    expect(formatValue(0.5, { locale: "en-US", format: "percent" })).toBe(first);
    expect(first).toBe("50%");
  });

  it("formats ticks and clamps an impossible minimum", () => {
    expect(formatTick(1234.5, "en-US", 2)).toBe("1,234.50");
    expect(formatTick(1.234, "en-US", 1, 3)).toBe("1.2");
    expect(formatTick(Number.NaN)).toBe("");
  });
});

describe("chart path edge cases", () => {
  it("breaks at non-finite points and never emits NaN", () => {
    const path = linePath([
      { x: 0, y: 0 },
      { x: Number.NaN, y: 1 },
      { x: 2, y: 3 },
      { x: 4, y: Number.POSITIVE_INFINITY },
    ]);
    expect(path).toBe("M0,0M2,3");
    expect(path).not.toContain("NaN");
  });

  it("keeps very large coordinates finite", () => {
    const path = linePath([
      { x: 1e308, y: 1e308 },
      { x: 1e307, y: 1e307 },
    ]);
    expect(path).toBe("M1e+308,1e+308L1e+307,1e+307");
    expect(path).not.toContain("NaN");
    expect(path).not.toContain("Infinity");
  });

  it("closes areas to a negative baseline and breaks at gaps", () => {
    expect(
      areaPath(
        [
          { x: 0, y: -5 },
          { x: 10, y: -2 },
        ],
        4,
      ),
    ).toBe("M0,-5L10,-2L10,4L0,4Z");
    expect(areaPath([{ x: 0, y: 1 }, null, { x: 2, y: 3 }], 0)).toBe("M0,1L0,0L0,0ZM2,3L2,0L2,0Z");
  });

  it("builds vertical-then-horizontal steps and single points", () => {
    expect(
      stepPath(
        [
          { x: 0, y: 10 },
          { x: 10, y: 0 },
        ],
        "vh",
      ),
    ).toBe("M0,10V0H10");
    expect(linePath([{ x: 1, y: 2 }])).toBe("M1,2");
    expect(linePath([])).toBe("");
    expect(areaPath([], 0)).toBe("");
    expect(stepPath([])).toBe("");
  });

  it("clamps rect radii and rejects non-finite geometry", () => {
    expect(rectPath({ x: 0, y: 0, width: 10, height: 4 }, 100)).toBe(
      "M2,0H8A2,2 0 0 1 10,2V2A2,2 0 0 1 8,4H2A2,2 0 0 1 0,2V2A2,2 0 0 1 2,0Z",
    );
    expect(rectPath({ x: 1, y: 2, width: 0, height: 0 }, 5)).toBe("M1,2H1V2H1Z");
    expect(rectPath({ x: Number.NaN, y: 0, width: 1, height: 1 })).toBe("");
  });

  it("draws circles as subpaths and drops invalid ones", () => {
    expect(circlePath(10, 10, 5)).toBe("M5,10a5,5 0 1 0 10,0a5,5 0 1 0 -10,0");
    expect(circlePath(Number.NaN, 10, 5)).toBe("");
    expect(circlePath(1, 2, 0)).toContain("a0,0");
  });
});

describe("chart arc edge cases", () => {
  it("gives zero and negative values a zero sweep and keeps order", () => {
    const angles = sliceAngles([1, -1, 0, 2], 0, 0);
    expect(angles.map((angle) => angle.share)).toEqual([1 / 3, 0, 0, 2 / 3]);
    expect(angles[0].mid).toBeCloseTo(Math.PI / 3);
    expect(angles[1].start).toBeCloseTo(angles[1].end);
    expect(angles[2].start).toBeCloseTo(angles[2].end);
    expect(angles[3].end).toBeCloseTo(TAU);
  });

  it("clamps padding and applies the start angle", () => {
    const angles = sliceAngles([1, 1], 1, 0.2);
    expect(angles[0].start).toBeCloseTo(1.1);
    expect(angles[0].mid).toBeCloseTo(1 + Math.PI / 2);
    expect(angles[0].end).toBeCloseTo(1 + Math.PI - 0.1);
    expect(angles[1].end).toBeCloseTo(1 + TAU - 0.1);

    const erased = sliceAngles([1], 0, 100);
    expect(erased[0].start).toBe(erased[0].end);
    expect(sliceAngles([1], 0, -1)[0].pad).toBe(0);
  });

  it("draws full, near-full and donut arcs", () => {
    const full = arcPath(50, 50, 40, 20, 0, TAU);
    expect(full.match(/a/g)).toHaveLength(4);
    expect(full.endsWith("Z")).toBe(true);

    const nearFull = arcPath(50, 50, 40, 0, 0, TAU - 1e-3);
    expect(nearFull).toContain("A40,40 0 1 1");

    expect(arcPath(50, 50, 40, 0, 0, Math.PI / 2)).toContain("M50,50L50,10");
    expect(arcPath(50, 50, 40, 38, 0, Math.PI / 2)).toContain("M50,10");
    expect(arcPath(50, 50, 40, 0, 0, 0)).toBe("");
    expect(arcPath(Number.NaN, 50, 40, 0, 0, 1)).toBe("");
  });

  it("merges the tail into Other without losing original order", () => {
    type Slice = { id: string; value: number; count?: number };
    const merged = limitSlices<Slice>(
      [
        { id: "a", value: 10 },
        { id: "b", value: 30 },
        { id: "c", value: 20 },
        { id: "d", value: 40 },
      ],
      3,
      (value, count) => ({ id: "other", value, count }),
    );
    expect(merged.map((slice) => slice.id)).toEqual(["b", "d", "other"]);
    expect(merged[2].value).toBe(30);

    const one = limitSlices<Slice>(
      [
        { id: "a", value: 10 },
        { id: "b", value: 30 },
      ],
      1,
      (value, count) => ({ id: "other", value, count }),
    );
    expect(one).toEqual([{ id: "other", value: 40, count: 2 }]);

    const all = limitSlices<Slice>([{ id: "a", value: 1 }], 0, (value) => ({
      id: "other",
      value,
    }));
    expect(all).toHaveLength(1);
  });
});

describe("chart data edge cases", () => {
  it("coerces numeric strings and treats blank strings as gaps", () => {
    expect(toFiniteOrNull("12.5")).toBe(12.5);
    expect(toFiniteOrNull(" ")).toBeNull();
    expect(toFiniteOrNull("")).toBeNull();
    expect(toFiniteOrNull(Number.POSITIVE_INFINITY)).toBeNull();
    expect(toFiniteOrNull(Number.NaN)).toBeNull();
  });

  it("maps base chart types and visible series", () => {
    expect(baseSeriesType("area")).toBe("area");
    expect(baseSeriesType("grouped-bar")).toBe("bar");
    expect(baseSeriesType("stacked-bar")).toBe("bar");
    expect(baseSeriesType("scatter")).toBe("line");
    const series = normalizeSeries(
      [
        { id: "a", data: [1] },
        { id: "b", data: [2], hidden: true },
      ],
      [],
      [],
    );
    expect(visibleSeries(series).map((item) => item.id)).toEqual(["a"]);
  });

  it("uses the default stack key for stacked bars with an empty key", () => {
    const series = normalizeSeries([{ id: "a", data: [1, 2], stack: "" }], [], [], {
      type: "stacked-bar",
    });
    expect(series[0].stack).toBe("default");
    const stacked = stackSeries(series);
    expect(stacked[0].base).toEqual([0, 0]);
    expect(stacked[0].top).toEqual([1, 2]);
  });

  it("aligns numeric strings and gaps to the longest series", () => {
    const series = normalizeSeries(
      [
        { id: "a", data: ["1" as unknown as number, null, 3] },
        { id: "b", data: [4] },
      ],
      [],
      ["x", "y", "z"],
    );
    expect(series[0].data).toEqual([1, null, 3]);
    expect(series[1].data).toEqual([4, null, null]);
    expect(seriesLength(series, ["x", "y", "z"])).toBe(3);
  });

  it("keeps all-null data on a usable domain", () => {
    const series = normalizeSeries(undefined, [null, null, null], ["a", "b", "c"]);
    expect(domainForSeries(series)).toEqual([0, 1]);
  });

  it("collects a 150k domain without a spread overflow", () => {
    const values = Array.from({ length: 150_000 }, (_, index) => index);
    const series = normalizeSeries(undefined, values, undefined);
    expect(domainForSeries(series)).toEqual([0, 149_999]);

    const stacked = normalizeSeries([{ id: "s", data: values, stack: "s" }], [], [], {
      type: "stacked-bar",
    });
    expect(domainForSeries(stacked)).toEqual([0, 149_999]);
  });
});

describe("decimation edge cases", () => {
  it("preserves first and last, stays monotonic and bounds output", () => {
    const values = lineValues(150_000, 13);
    const result = decimateValues(values, 2000);
    expect(result.length).toBe(2000);
    expect(result[0].index).toBe(0);
    expect(result.at(-1)!.index).toBe(149_999);
    for (let index = 1; index < result.length; index += 1) {
      expect(result[index].index).toBeGreaterThan(result[index - 1].index);
    }
  });

  it("returns the original points for a low or invalid threshold", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ];
    expect(lttb(points, 2)).toEqual(points);
    expect(lttb(points, 2.9)).toEqual(points);
    expect(decimateValues([1, 2, 3], 2.9)).toEqual([
      { index: 0, value: 1 },
      { index: 1, value: 2 },
      { index: 2, value: 3 },
    ]);
    expect(decimateValues([1, 2, 3], Number.NaN)).toHaveLength(3);
  });

  it("keeps gap markers ahead of the next run", () => {
    const values = Array.from({ length: 500 }, (_, index) => (index % 100 === 99 ? null : index));
    const result = decimateValues(values, 50);
    const gaps = result.filter((entry) => entry.value === null);
    expect(gaps.map((entry) => entry.index)).toEqual([99, 199, 299, 399, 499]);
  });
});

describe("depth edge cases", () => {
  it("keeps duplicate prices and accumulates in book order", () => {
    const model = normalizeDepth(
      [
        { price: 100, size: 1 },
        { price: 100, size: 2 },
      ],
      [],
    );
    expect(model.bids.map((level) => level.cumulative)).toEqual([1, 3]);
    expect(model.totalBid).toBe(3);
  });

  it("handles one side, crossed books and level caps", () => {
    const oneSided = normalizeDepth([{ price: 100, size: 2 }], []);
    expect(oneSided.mid).toBe(100);
    expect(oneSided.spread).toBe(0);
    expect(oneSided.totalAsk).toBe(0);

    const crossed = normalizeDepth(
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
    expect(crossed.crossed).toBe(true);
    expect(crossed.spread).toBeLessThan(0);
    expect(crossed.bids).toHaveLength(1);
    expect(crossed.asks).toHaveLength(1);
  });

  it("clamps zero and negative size and drops non-finite levels", () => {
    const model = normalizeDepth(
      [
        { price: 100, size: 0 },
        { price: 99, size: -5 },
        { price: Number.NaN, size: 3 },
      ],
      [{ price: Number.POSITIVE_INFINITY, size: 1 }],
    );
    expect(model.bids.map((level) => level.size)).toEqual([0, 0]);
    expect(model.totalBid).toBe(0);
    expect(model.asks).toHaveLength(0);
  });

  it("reports cumulative quantity at a price boundary", () => {
    const model = normalizeDepth(
      [
        { price: 101, size: 2 },
        { price: 100, size: 1 },
      ],
      [
        { price: 102, size: 4 },
        { price: 103, size: 1 },
      ],
    );
    expect(cumulativeAt(model.bids, 100.5, "bid")).toBe(2);
    expect(cumulativeAt(model.bids, 100, "bid")).toBe(3);
    expect(cumulativeAt(model.asks, 102.5, "ask")).toBe(4);
    expect(cumulativeAt(model.asks, 103, "ask")).toBe(5);
  });

  it("describes a crossed book without a negative percentage", () => {
    const model = normalizeDepth([{ price: 106, size: 1 }], [{ price: 104, size: 2 }]);
    const text = depthSummary(model, String, String);
    expect(text).toContain("Spread 0, 0.0000 percent");
    expect(text).toContain("crossed");
  });
});

describe("financial edge cases", () => {
  it("treats non-finite indicator inputs as gaps", () => {
    expect(sma([1, Number.NaN, 3, 4], 2)).toEqual([null, null, null, 3.5]);
    expect(ema([1, Number.NaN, 3, 4], 2)).toEqual([null, null, null, 3.5]);
    expect(rsi([1, Number.NaN, 3, 4, 5], 2).at(-1)).toBe(100);
  });

  it("resets the RSI Wilder state after a gap", () => {
    expect(rsi([1, 2, 3, null, 5, 6, 7], 2)).toEqual([null, null, 100, null, null, null, 100]);
  });

  it("computes RSI with Wilder smoothing", () => {
    const mixed = rsi([1, 2, 1, 3], 2);
    expect(mixed[2]).toBeCloseTo(50);
    expect(mixed[3]).toBeCloseTo(83.33333333333333, 10);
    expect(rsi([5, 4, 3, 2, 1], 2).at(-1)).toBe(0);
  });

  it("aligns the MACD signal and histogram", () => {
    const result = macd([1, 2, 3, 4, 5, 6, 7, 8], 2, 4, 2);
    expect(result.macd.slice(0, 3)).toEqual([null, null, null]);
    expect(result.macd[3]).toBeCloseTo(1);
    expect(result.signal.slice(0, 4)).toEqual([null, null, null, null]);
    expect(result.signal[4]).toBeCloseTo(1);
    expect(result.histogram[4]).toBeCloseTo(0);
    for (let index = 0; index < result.macd.length; index += 1) {
      const line = result.macd[index];
      const signal = result.signal[index];
      const histogram = result.histogram[index];
      if (line === null || signal === null) expect(histogram).toBeNull();
      else expect(histogram).toBeCloseTo(line - signal, 10);
    }
  });

  it("selects the first finite non-zero percent base", () => {
    expect(
      percentChange([
        { time: 1, value: 0 },
        { time: 2, value: 10 },
        { time: 3, value: 20 },
      ]),
    ).toEqual([
      { time: 1, value: -100 },
      { time: 2, value: 0 },
      { time: 3, value: 100 },
    ]);
    expect(
      percentChange([
        { time: 1, value: 0 },
        { time: 2, value: 0 },
      ]),
    ).toEqual([]);
  });

  it("uses real time boundaries and rejects a one-bar window", () => {
    expect(rangeWindow("1D", candles(1))).toBeNull();
    const day = 86_400;
    const exact = [
      { time: 0, open: 1, high: 1, low: 1, close: 1 },
      { time: day, open: 1, high: 1, low: 1, close: 1 },
    ];
    expect(rangeWindow("1D", exact)).toEqual({ from: 0, to: day });

    const sparse = [
      { time: 0, open: 1, high: 1, low: 1, close: 1 },
      { time: day * 3, open: 1, high: 1, low: 1, close: 1 },
    ];
    expect(rangeWindow("1D", sparse)).toBeNull();
    expect(rangeWindow("all", [])).toBeNull();
    expect(rangeWindow("all", candles(2))).not.toBeNull();
  });

  it("drops invalid candles and volumes", () => {
    const clean = normalizeCandles([
      { time: 0, open: 1, high: 1, low: 1, close: 1, volume: Number.POSITIVE_INFINITY },
      { time: Number.NaN, open: 1, high: 1, low: 1, close: 1 },
      { time: 1, open: Number.NaN, high: 1, low: 1, close: 1 },
    ]);
    expect(clean).toHaveLength(1);
    expect(clean[0].volume).toBeUndefined();
  });
});

describe("accessible text edge cases", () => {
  it("uses the supplied empty cell text", () => {
    const series = normalizeSeries(undefined, [1, null, 3], ["a", "b", "c"]);
    const table = chartTable("Revenue", series, String, {
      labels: ["a", "b", "c"],
      emptyText: "No value",
    });
    expect(table.rows[1][1]).toBe("No value");
    expect(table.caption).toBe("Revenue");
    expect(chartTable("Empty", [], String).rows).toEqual([]);
  });

  it("announces a point and skips an empty formatted value", () => {
    expect(pointAnnouncement("Mon", "Revenue", "", 2, 5)).toBe("Mon. Revenue. Point 3 of 5.");
    expect(pointAnnouncement("", "", "10", 0, 1)).toBe("10. Point 1 of 1.");
  });

  it("reverses the instruction arrows in RTL", () => {
    expect(chartInstructions(true)).toContain("Use Left and Right arrows");
    expect(chartInstructions(false)).toContain("Use Right and Left arrows");
  });
});

describe("layout edge cases", () => {
  it("falls back to a safe width", () => {
    expect(fallbackWidth(100, 2)).toBe(200);
    expect(fallbackWidth(100, 0)).toBe(640);
    expect(fallbackWidth(Number.NaN, 2)).toBe(640);
    expect(fallbackWidth(-5, 2)).toBe(0);
  });

  it("subtracts insets and never produces a negative plot", () => {
    expect(plotBox(100, 50, { top: 10, right: 20, bottom: 5, left: 15 })).toEqual({
      x: 15,
      y: 10,
      width: 65,
      height: 35,
    });
    expect(plotBox(10, 10, { top: 20, right: 20, bottom: 20, left: 20 })).toEqual({
      x: 20,
      y: 20,
      width: 0,
      height: 0,
    });
  });

  it("computes a label stride and keeps the endpoints", () => {
    expect(labelStride([], 100)).toBe(1);
    expect(labelStride(["label"], 0)).toBe(1);
    expect(labelStride(["label"], Number.NaN)).toBe(1);
    expect(labelStride(["A very long label"], 10)).toBeGreaterThan(1);
    expect(visibleLabelIndex(0, 5, 2)).toBe(true);
    expect(visibleLabelIndex(4, 5, 2)).toBe(true);
    expect(visibleLabelIndex(1, 5, 2)).toBe(false);
    expect(visibleLabelIndex(2, 5, 2)).toBe(true);
  });

  it("measures text and mirrors x", () => {
    expect(approximateTextWidth("abcd", 10)).toBeCloseTo(22, 10);
    expect(approximateTextWidth("漢", 10)).toBeCloseTo(11, 10);
    expect(mirrorX(10, 100, true)).toBe(90);
    expect(mirrorX(10, 100, false)).toBe(10);
  });

  it("clamps a tooltip inside the plot", () => {
    const bounds = { x: 0, y: 0, width: 100, height: 100 };
    expect(clampTooltip(50, 80, { x: 0, y: 0, width: 40, height: 20 }, bounds)).toEqual({
      x: 30,
      y: 48,
    });
    expect(clampTooltip(5, 5, { x: 0, y: 0, width: 40, height: 20 }, bounds)).toEqual({
      x: 0,
      y: 17,
    });
    expect(clampTooltip(98, 95, { x: 0, y: 0, width: 40, height: 20 }, bounds)).toEqual({
      x: 60,
      y: 63,
    });
  });

  it("anchors the first and last tick for both directions", () => {
    expect(tickAnchor(0, 3, false)).toBe("start");
    expect(tickAnchor(1, 3, false)).toBe("middle");
    expect(tickAnchor(2, 3, false)).toBe("end");
    expect(tickAnchor(0, 3, true)).toBe("end");
    expect(tickAnchor(2, 3, true)).toBe("start");
    expect(tickAnchor(0, 1, true)).toBe("middle");
  });
});

describe("chart style tokens", () => {
  const css = chartStyles.cssText;

  it("resolves shared chart tokens to palette fallbacks", () => {
    expect(css).toContain("var(--anga-chart-series-1, var(--anga-color-accent))");
    expect(css).toContain("var(--anga-chart-grid, var(--anga-color-border,");
    expect(css).toContain("var(--anga-chart-axis, var(--anga-color-fg-muted,");
    expect(css).toContain("var(--anga-chart-bid, var(--anga-color-gain))");
    expect(css).toContain("var(--anga-chart-ask, var(--anga-color-danger))");
    expect(css).toContain("var(--anga-chart-tooltip-bg, var(--anga-color-fg))");
    expect(css).toContain("var(--anga-chart-tooltip-fg, var(--anga-color-bg))");
  });

  it("does not pin colour tokens on the document root", () => {
    expect(css).not.toContain(":root");
    expect(css).toContain(":host");
  });
});
