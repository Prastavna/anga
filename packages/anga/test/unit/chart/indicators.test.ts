import { describe, expect, it } from "vite-plus/test";
import { closes, ema, rsi, sma } from "../../../src/web/chart/core/financial.ts";
import { buildFinancialTable, financialSummary } from "../../../src/web/financial-chart/a11y.ts";
import {
  buildComparison,
  buildIndicatorPane,
  buildOverlay,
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

  it("ignores pane ids it does not implement", () => {
    expect(buildIndicatorPane({ id: "stochastic" }, bars, colors)).toBeNull();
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
