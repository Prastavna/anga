import { describe, expect, it } from "vite-plus/test";
import {
  atr,
  bollinger,
  closes,
  ema,
  ichimoku,
  rsi,
  sma,
  stochastic,
  vwap,
} from "../../../src/web/chart/core/financial.ts";
import { buildFinancialTable, financialSummary } from "../../../src/web/financial-chart/a11y.ts";
import {
  buildComparison,
  buildIndicatorPane,
  buildOverlay,
  expandOverlaySpecs,
  mapCandle,
  mapCandles,
  mapVolume,
  normalizeTimeValues,
  rangeFor,
  seriesColor,
  themeColors,
} from "../../../src/web/financial-chart/data.ts";
import { mapThemeTokens, safeColor } from "../../../src/web/financial-chart/theme.ts";
import { candles } from "../../fixtures/chart-data.ts";
import { financialBars } from "../../fixtures/financial-chart.ts";

const bars = financialBars(24);

const colors = {
  accent: "#111111",
  up: "#00aa00",
  down: "#aa0000",
  muted: "#666666",
  series: ["#111111", "#222222", "#333333"],
};

describe("financial data mapping", () => {
  it("maps and sorts candles without dropping gaps", () => {
    const shuffled = [bars[2], bars[0], bars[1]];
    const mapped = mapCandles(shuffled);
    expect(mapped.map((bar) => bar.time)).toEqual([bars[0].time, bars[1].time, bars[2].time]);
    expect(mapCandle(bars[0])).toEqual({
      time: bars[0].time,
      open: bars[0].open,
      high: bars[0].high,
      low: bars[0].low,
      close: bars[0].close,
    });
    expect(mapCandles(undefined)).toEqual([]);
  });

  it("colours volume by candle direction", () => {
    const points = mapVolume(bars.slice(0, 4), colors);
    expect(points).toHaveLength(4);
    for (let index = 0; index < points.length; index += 1) {
      const bar = bars[index];
      expect(points[index].color).toBe(bar.close >= bar.open ? colors.up : colors.down);
    }
  });

  it("keeps the last duplicate time and rejects non-finite values", () => {
    const points = normalizeTimeValues([
      { time: 2, value: 10 },
      { time: 1, value: 4 },
      { time: 2, value: 12 },
      { time: 3, value: Number.NaN },
    ]);
    expect(points).toEqual([
      { time: 1, value: 4 },
      { time: 2, value: 12 },
    ]);
  });

  it("builds SMA and EMA overlays from the shared indicator maths", () => {
    const values = closes(bars);
    const smaOverlay = buildOverlay({ kind: "sma", period: 3 }, bars, { color: colors.accent });
    expect(smaOverlay.name).toBe("SMA 3");
    expect(smaOverlay.color).toBe(colors.accent);
    expect(smaOverlay.data[0].value).toBeUndefined();
    expect(smaOverlay.data[3].value).toBeCloseTo(sma(values, 3)[3] as number);

    const emaOverlay = buildOverlay({ kind: "ema", period: 4 }, bars, { color: colors.muted });
    expect(emaOverlay.data[4].value).toBeCloseTo(ema(values, 4)[4] as number);
  });

  it("builds a line overlay from provided time values and leaves real gaps", () => {
    const overlay = buildOverlay(
      {
        id: "custom",
        kind: "line",
        name: "Custom",
        color: "#123456",
        data: [
          { time: bars[0].time, value: 1 },
          { time: bars[2].time, value: 3 },
        ],
      },
      bars,
      { color: colors.accent },
    );
    expect(overlay.id).toBe("custom");
    expect(overlay.data[0]).toEqual({ time: bars[0].time, value: 1 });
    expect(overlay.data[1]).toEqual({ time: bars[1].time });
    expect(overlay.data[2]).toEqual({ time: bars[2].time, value: 3 });
  });

  it("expands Bollinger into three lines and builds a VWAP overlay", () => {
    const specs = expandOverlaySpecs([
      { id: "bb", kind: "bollinger", period: 3, multiplier: 2, color: "#123456" },
      { id: "vwap", kind: "vwap" },
    ]);
    expect(specs.map((spec) => spec.id)).toEqual(["bb-middle", "bb-upper", "bb-lower", "vwap"]);
    expect(specs.map((spec) => spec.name)).toEqual([
      "Bollinger middle 3",
      "Bollinger upper 3",
      "Bollinger lower 3",
      "VWAP",
    ]);

    const middle = buildOverlay(specs[0], bars, { color: colors.accent });
    const upper = buildOverlay(specs[1], bars, { color: colors.accent });
    const lower = buildOverlay(specs[2], bars, { color: colors.accent });
    const values = closes(bars);
    expect(middle.color).toBe("#123456");
    expect(upper.color).not.toBe(middle.color);
    expect(lower.color).not.toBe(middle.color);
    expect(middle.data[2].value).toBeCloseTo(bollinger(values, 3, 2).middle[2] as number);
    expect(upper.data[2].value).toBeCloseTo(bollinger(values, 3, 2).upper[2] as number);
    expect(lower.data[2].value).toBeCloseTo(bollinger(values, 3, 2).lower[2] as number);

    const survey = buildOverlay(specs[3], bars, { color: colors.accent });
    expect(survey.name).toBe("VWAP");
    expect(survey.data).toHaveLength(bars.length);
    expect(survey.data[0].value).toBeCloseTo(vwap(bars)[0] as number);
  });

  it("normalises comparisons to percent change", () => {
    const comparison = buildComparison(
      {
        id: "bench",
        name: "Benchmark",
        data: [
          { time: 1, value: 100 },
          { time: 2, value: 110 },
          { time: 3, value: 120 },
        ],
      },
      { color: colors.accent },
    );
    expect(comparison.data.map((point) => point.value)).toEqual([0, 10, 20]);
  });

  it("skips percent normalisation when asked", () => {
    const comparison = buildComparison(
      {
        data: [
          { time: 1, value: 100 },
          { time: 2, value: 110 },
        ],
        normalize: false,
      },
      { color: colors.accent },
    );
    expect(comparison.data.map((point) => point.value)).toEqual([100, 110]);
  });

  it("accepts an empty comparison without inventing points", () => {
    const comparison = buildComparison(
      { id: "empty", name: "Empty", data: [] },
      { color: colors.accent },
    );
    expect(comparison.data).toEqual([]);
    expect(comparison.name).toBe("Empty");
  });

  it("replaces a modern prop colour with an sRGB fallback when canvas is unavailable", () => {
    const comparison = buildComparison(
      {
        id: "modern",
        name: "Modern",
        color: "oklch(0.5 0.1 20)",
        data: [{ time: 1, value: 100 }],
      },
      { color: colors.accent },
    );
    expect(comparison.color).toBe(colors.accent);
    expect(safeColor("oklch(0.5 0.1 20)", "#123456")).toBe("#123456");
    expect(safeColor("var(--anga-color-pending)", "#123456")).toBe("#123456");
    expect(safeColor("currentColor", "#123456")).toBe("#123456");
    expect(safeColor("rgb(1, 2, 3)", "#123456")).toBe("rgb(1, 2, 3)");
  });
});

describe("financial indicators", () => {
  it("computes Bollinger middle and population bands, and resets on a null gap", () => {
    const result = bollinger([1, 2, 3, 4, 5], 3, 2);
    expect(result.middle.slice(0, 2)).toEqual([null, null]);
    expect(result.middle[2]).toBeCloseTo(2);
    expect(result.upper[2]).toBeCloseTo(2 + 2 * Math.sqrt(2 / 3));
    expect(result.lower[2]).toBeCloseTo(2 - 2 * Math.sqrt(2 / 3));
    expect(result.middle[4]).toBeCloseTo(4);
    expect(result.upper[4]).toBeCloseTo(4 + 2 * Math.sqrt(2 / 3));

    const gap = bollinger([1, 2, null, 4, 5, 6], 3, 1);
    expect(gap.middle[2]).toBeNull();
    expect(gap.middle[4]).toBeNull();
    expect(gap.middle[5]).toBeCloseTo(5);
    expect(gap.upper[5]).toBeCloseTo(5 + Math.sqrt(2 / 3));
    expect(gap.lower[5]).toBeCloseTo(5 - Math.sqrt(2 / 3));
  });

  it("clamps Bollinger period and multiplier to safe values", () => {
    const single = bollinger([1, 2], 0, 2);
    expect(single.middle).toEqual([1, 2]);
    expect(single.upper).toEqual([1, 2]);
    expect(single.lower).toEqual([1, 2]);

    const negative = bollinger([1, 2], 2, -5);
    expect(negative.upper[1]).toBeCloseTo(1.5);
    expect(negative.lower[1]).toBeCloseTo(1.5);

    const fallback = bollinger([1, 2], 2, Number.NaN);
    expect(fallback.upper[1]).toBeCloseTo(2.5);
    expect(fallback.lower[1]).toBeCloseTo(0.5);
  });

  it("resets VWAP at the UTC day boundary and ignores zero volume", () => {
    const firstDay = Date.UTC(2026, 0, 5, 23, 58) / 1000;
    const secondDay = Date.UTC(2026, 0, 6, 0, 0) / 1000;
    const series = [
      { time: firstDay, open: 11, high: 12, low: 10, close: 11, volume: 100 },
      { time: firstDay + 60, open: 13, high: 14, low: 12, close: 13, volume: 100 },
      { time: secondDay, open: 7, high: 8, low: 6, close: 7, volume: 50 },
      { time: secondDay + 60, open: 7, high: 9, low: 7, close: 8, volume: 0 },
    ];
    expect(vwap(series)).toEqual([11, 12, 7, 7]);
    expect(vwap(series, { reset: "session" })).toEqual([11, 12, 7, 7]);
    expect(vwap(series, { reset: "none" })[2]).toBeCloseTo(11);
    expect(vwap([{ time: firstDay, open: 1, high: 2, low: 1, close: 1, volume: 0 }])[0]).toBeNull();
    expect(
      vwap([{ time: firstDay, open: 1, high: 2, low: 1, close: 1, volume: Number.NaN }])[0],
    ).toBeNull();
  });

  it("computes ATR with Wilder smoothing and the previous close", () => {
    const series = [
      { time: 0, open: 9, high: 10, low: 8, close: 9 },
      { time: 60, open: 9, high: 11, low: 9, close: 10 },
      { time: 120, open: 10, high: 12, low: 10, close: 11 },
      { time: 180, open: 11, high: 15, low: 11, close: 14 },
      { time: 240, open: 14, high: 16, low: 14, close: 15 },
    ];
    const values = atr(series, 3);
    expect(values.slice(0, 2)).toEqual([null, null]);
    expect(values[2]).toBeCloseTo(2);
    expect(values[3]).toBeCloseTo(8 / 3);
    expect(values[4]).toBeCloseTo(22 / 9);
    expect(atr(series, 1)[0]).toBeCloseTo(2);
    expect(atr(series, 0)[0]).toBeCloseTo(2);
  });

  it("returns null for a flat stochastic range and exact K and D otherwise", () => {
    const flat = [
      { time: 0, open: 10, high: 10, low: 10, close: 10 },
      { time: 60, open: 10, high: 10, low: 10, close: 10 },
      { time: 120, open: 10, high: 10, low: 10, close: 10 },
    ];
    const flatResult = stochastic(flat, { period: 3, smoothK: 1, smoothD: 1 });
    expect(flatResult.k).toEqual([null, null, null]);
    expect(flatResult.d).toEqual([null, null, null]);

    const series = [
      { time: 0, open: 9, high: 10, low: 8, close: 9 },
      { time: 60, open: 9, high: 11, low: 9, close: 9.5 },
      { time: 120, open: 9.5, high: 12, low: 10, close: 10 },
      { time: 180, open: 10, high: 13, low: 11, close: 12.5 },
      { time: 240, open: 12.5, high: 14, low: 12, close: 12.8 },
    ];
    const result = stochastic(series, { period: 3, smoothK: 1, smoothD: 1 });
    expect(result.k.slice(0, 2)).toEqual([null, null]);
    expect(result.k[2]).toBeCloseTo(50);
    expect(result.k[3]).toBeCloseTo(87.5);
    expect(result.k[4]).toBeCloseTo(70);
    expect(result.d).toEqual(result.k);

    const smoothed = stochastic(series, { period: 3, smoothK: 2, smoothD: 2 });
    expect(smoothed.k[2]).toBeNull();
    expect(smoothed.k[3]).toBeCloseTo(68.75);
    expect(smoothed.k[4]).toBeCloseTo(78.75);
    expect(smoothed.d[3]).toBeNull();
    expect(smoothed.d[4]).toBeCloseTo(73.75);
  });

  it("shifts Ichimoku spans forward by the displacement", () => {
    const series = [
      { time: 0, open: 9, high: 10, low: 8, close: 9 },
      { time: 60, open: 9, high: 12, low: 9, close: 11 },
      { time: 120, open: 11, high: 11, low: 7, close: 9 },
      { time: 180, open: 9, high: 13, low: 10, close: 12 },
      { time: 240, open: 12, high: 14, low: 12, close: 13 },
      { time: 300, open: 13, high: 15, low: 13, close: 14 },
    ];
    const result = ichimoku(series, {
      conversion: 2,
      base: 3,
      spanB: 4,
      displacement: 2,
    });
    expect(result.conversion.slice(0, 1)).toEqual([null]);
    expect(result.conversion[1]).toBeCloseTo(10);
    expect(result.conversion[2]).toBeCloseTo(9.5);
    expect(result.base[2]).toBeCloseTo(9.5);
    expect(result.base[3]).toBeCloseTo(10);
    expect(result.spanA.slice(0, 4)).toEqual([null, null, null, null]);
    expect(result.spanA[4]).toBeCloseTo(9.5);
    expect(result.spanA[5]).toBeCloseTo(10);
    expect(result.spanB.slice(0, 5)).toEqual([null, null, null, null, null]);
    expect(result.spanB[5]).toBeCloseTo(10);
  });

  it("survives non-finite inputs without inventing values", () => {
    const bands = bollinger([1, Number.NaN, 3, 4, Number.POSITIVE_INFINITY, 6], 2, 2);
    expect(bands.middle[1]).toBeNull();
    expect(bands.middle[2]).toBeNull();
    expect(bands.middle[3]).toBeCloseTo(3.5);
    expect(bands.middle[4]).toBeNull();
    expect(bands.middle[5]).toBeNull();

    const broken = [
      { time: 0, open: 1, high: Number.NaN, low: 8, close: 9, volume: 10 },
      { time: 60, open: 9, high: 11, low: 9, close: 10, volume: 10 },
      { time: 120, open: 10, high: 12, low: 10, close: 11, volume: Number.POSITIVE_INFINITY },
    ];
    expect(vwap(broken)).toEqual([null, 10, 10]);
    expect(atr(broken, 2)[0]).toBeNull();
    expect(() => stochastic(broken, { period: 2 })).not.toThrow();
    expect(() => ichimoku(broken)).not.toThrow();
  });

  it("handles 150k bars without spread arguments or a stack overflow", () => {
    const series = Array.from({ length: 150_000 }, (_, index) => ({
      time: index * 60,
      open: 100,
      high: 101 + (index % 5) * 0.1,
      low: 99,
      close: 100.5,
      volume: 1000,
    }));
    const values = series.map((bar) => bar.close);

    expect(bollinger(values, 20).middle.at(-1)).not.toBeNull();
    expect(vwap(series).at(-1)).not.toBeNull();
    expect(atr(series, 14).at(-1)).not.toBeNull();
    expect(stochastic(series).k.at(-1)).not.toBeNull();
    expect(ichimoku(series).spanB).toHaveLength(150_000);
    expect(ichimoku(series).spanB.at(-1)).not.toBeNull();
  });
});

describe("financial indicator panes", () => {
  it("creates one RSI line with guide levels", () => {
    const pane = buildIndicatorPane({ id: "rsi", period: 5, height: 96 }, bars, colors);
    expect(pane).not.toBeNull();
    expect(pane!.series).toHaveLength(1);
    expect(pane!.series[0].kind).toBe("line");
    expect(pane!.series[0].name).toBe("RSI 5");
    const expected = rsi(closes(bars), 5);
    expect(pane!.series[0].data[5]).toEqual({ time: bars[5].time, value: expected[5] });
    expect(pane!.guides.map((guide) => guide.price)).toEqual([70, 30]);
  });

  it("creates MACD histogram, line and signal series", () => {
    const pane = buildIndicatorPane({ id: "macd" }, bars, colors);
    expect(pane).not.toBeNull();
    expect(pane!.series.map((series) => series.kind)).toEqual(["histogram", "line", "line"]);
    expect(pane!.series.map((series) => series.name)).toEqual([
      "MACD Histogram",
      "MACD",
      "MACD Signal",
    ]);
    const histogram = pane!.series[0].data as Array<{ color?: string; value?: number }>;
    const valued = histogram.filter((point) => point.value !== undefined);
    expect(valued.every((point) => Number.isFinite(point.value))).toBe(true);
    expect(valued.every((point) => point.color === colors.up || point.color === colors.down)).toBe(
      true,
    );
    expect(histogram.some((point) => point.value === undefined)).toBe(true);
    expect(pane!.guides[0].price).toBe(0);
  });

  it("creates an ATR line pane with the requested period", () => {
    const pane = buildIndicatorPane({ id: "atr", period: 5, height: 80 }, bars, colors);
    expect(pane).not.toBeNull();
    expect(pane!.series).toHaveLength(1);
    expect(pane!.series[0].name).toBe("ATR 5");
    expect(pane!.series[0].kind).toBe("line");
    expect(pane!.guides).toEqual([]);
  });

  it("creates a stochastic pane with K and D on a fixed range", () => {
    const pane = buildIndicatorPane(
      { id: "stochastic", period: 5, smoothK: 2, smoothD: 2 },
      bars,
      colors,
    );
    expect(pane).not.toBeNull();
    expect(pane!.series.map((series) => series.name)).toEqual([
      "Stochastic %K 5",
      "Stochastic %D 5",
    ]);
    expect(pane!.series.map((series) => series.kind)).toEqual(["line", "line"]);
    for (const series of pane!.series) {
      const provider = series.options.autoscaleInfoProvider as () => {
        priceRange: { minValue: number; maxValue: number };
      };
      expect(provider().priceRange).toEqual({ minValue: 0, maxValue: 100 });
    }
  });

  it("ignores pane ids it does not implement", () => {
    expect(buildIndicatorPane({ id: "unknown" }, bars, colors)).toBeNull();
  });

  it("uses the palette in order", () => {
    expect(seriesColor(colors, 0)).toBe(colors.series[0]);
    expect(seriesColor(colors, 2)).toBe(colors.series[2]);
    expect(seriesColor(colors, 3)).toBe(colors.series[0]);
  });
});

describe("financial range maths", () => {
  const multiDay = candles(400, Date.UTC(2026, 0, 1) / 1000, 9, 86_400);

  it("uses the core window for every preset", () => {
    for (const range of ["1D", "1W", "1M", "3M", "1Y"] as const) {
      const window = rangeFor(range, multiDay);
      expect(window, range).not.toBeNull();
      expect(window!.to, range).toBe(multiDay[multiDay.length - 1].time);
      expect(window!.from, range).toBeGreaterThanOrEqual(multiDay[0].time);
      expect(window!.from, range).toBeLessThan(window!.to);
    }
    expect(rangeFor("all", multiDay)).toEqual({
      from: multiDay[0].time,
      to: multiDay[multiDay.length - 1].time,
    });
  });

  it("uses real bar times when the input has gaps", () => {
    const gapped = [multiDay[0], multiDay[10], multiDay[100], multiDay[399]];
    const window = rangeFor("1Y", gapped);
    expect(window).not.toBeNull();
    expect(window!.to).toBe(gapped[3].time);
    expect(window!.from).toBe(gapped[3].time - 31_536_000);
  });

  it("returns null when fewer than two bars would be visible", () => {
    expect(rangeFor("1D", bars.slice(0, 1))).toBeNull();
    expect(rangeFor("1D", [])).toBeNull();
  });
});

describe("financial text alternative", () => {
  const pane = buildIndicatorPane({ id: "rsi", period: 5 }, bars, colors)!;
  const comparison = buildComparison(
    {
      id: "bench",
      name: "Benchmark",
      data: bars.map((bar) => ({ time: bar.time, value: bar.close })),
    },
    { color: colors.accent },
  );

  it("includes overlays, comparisons and indicator panes", () => {
    const overlay = buildOverlay({ kind: "sma", period: 3 }, bars, { color: colors.accent });
    const table = buildFinancialTable("Price", bars, {
      locale: "en-US",
      timeZone: "UTC",
      maxRows: 5,
      overlays: [overlay],
      comparisons: [comparison],
      panes: [pane],
    });
    expect(table.columns).toEqual([
      "Time",
      "Open",
      "High",
      "Low",
      "Close",
      "Volume",
      "SMA 3",
      "Benchmark",
      "RSI 5",
    ]);
    expect(table.rows).toHaveLength(5);
    expect(table.rows[0]).toHaveLength(table.columns.length);

    const summary = financialSummary("Price", bars, {
      overlays: [overlay],
      comparisons: [comparison],
      panes: [pane],
    });
    expect(summary).toContain("Overlays: SMA 3");
    expect(summary).toContain("Comparisons: Benchmark");
    expect(summary).toContain("Panes: RSI 5");
  });

  it("formats currency when requested", () => {
    const table = buildFinancialTable("Price", bars.slice(0, 1), {
      locale: "en-US",
      timeZone: "UTC",
      priceFormat: { type: "price", precision: 2, currency: "USD" },
    });
    expect(table.rows[0][4]).toContain("$");
    const summary = financialSummary("Price", bars, {
      locale: "en-US",
      priceFormat: { type: "price", precision: 2, currency: "USD" },
    });
    expect(summary).toContain("$");
  });
});

describe("financial theme tokens", () => {
  it("maps chart overrides and falls back to palette tokens", () => {
    const values: Record<string, string> = {
      "--anga-chart-up": "oklch(0.6 0.1 150)",
      "--anga-color-danger": "oklch(0.5 0.2 20)",
      "--anga-chart-series-1": "color-mix(in oklch, red, blue)",
      "--anga-color-accent": "oklch(0.3 0.1 260)",
      "--anga-font-size-xs": "11px",
    };
    const theme = mapThemeTokens((token, fallback) => values[token] ?? fallback);
    expect(theme.upColor).toBe("oklch(0.6 0.1 150)");
    expect(theme.downColor).toBe("oklch(0.5 0.2 20)");
    expect(theme.accentColor).toBe("color-mix(in oklch, red, blue)");
    expect(theme.fontSize).toBe(11);
    expect(theme.series[0]).toBe("color-mix(in oklch, red, blue)");
    expect(themeColors(theme).up).toBe(theme.upColor);
  });
});
