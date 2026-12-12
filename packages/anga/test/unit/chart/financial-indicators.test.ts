import { afterEach, describe, expect, it } from "vite-plus/test";
import { AngaFinancialChart } from "../../../src/web/financial-chart/element.ts";
import type {
  FinancialOverlaySpec,
  FinancialPaneSpec,
} from "../../../src/web/financial-chart/types.ts";
import {
  createFakeBridge,
  financialBars,
  type FakeBridge,
  type FakeSeries,
} from "../../fixtures/financial-chart.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

interface Mounted {
  element: AngaFinancialChart;
  bridge: FakeBridge;
  headers: string[];
}

async function mount(
  overlays: FinancialOverlaySpec[] = [],
  panes: FinancialPaneSpec[] = [],
  count = 40,
): Promise<Mounted> {
  const bridge = createFakeBridge();
  const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
  element.label = "Price";
  element.locale = "en-US";
  element.timeZone = "UTC";
  element.height = 400;
  element.bars = financialBars(count);
  element.overlays = overlays;
  element.panes = panes;
  element.engineFactory = async () => bridge;

  document.body.append(element);
  await element.updateComplete;
  await element.engineReady;
  await element.updateComplete;

  const table = element.shadowRoot?.querySelector(
    '[part="data-table"] table',
  ) as HTMLTableElement | null;
  const headers = table
    ? [...table.querySelectorAll("thead th")].map((cell) => cell.textContent?.trim() ?? "")
    : [];
  return { element, bridge, headers };
}

function activeSeries(bridge: FakeBridge, paneIndex: number): FakeSeries[] {
  return bridge.chart.series.filter((series) => !series.removed && series.paneIndex === paneIndex);
}

describe("financial chart indicator overlays", () => {
  it("creates three Bollinger lines and one VWAP line", async () => {
    const { bridge } = await mount([
      { id: "bb", kind: "bollinger", period: 5, multiplier: 2, color: "#123456" },
      { id: "vwap", kind: "vwap" },
    ]);

    const lines = activeSeries(bridge, 0).filter((series) => series.kind === "line");
    expect(lines).toHaveLength(4);

    const colors = lines.map((series) => series.options[0]?.color);
    expect(colors[0]).toBe("#123456");
    expect(colors[1]).toBe("rgba(18, 52, 86, 0.5)");
    expect(colors[2]).toBe("rgba(18, 52, 86, 0.5)");
    expect(colors[3]).not.toBeUndefined();

    for (const series of lines) {
      expect(series.dataSets[0]).toHaveLength(40);
    }
    const vwapSeries = lines[3];
    expect(
      vwapSeries.dataSets[0].some((point) => (point as { value?: number }).value === undefined),
    ).toBe(false);
  });

  it("keeps SMA and EMA as single lines", async () => {
    const { bridge } = await mount([
      { id: "sma", kind: "sma", period: 5 },
      { id: "ema", kind: "ema", period: 5 },
    ]);
    const lines = activeSeries(bridge, 0).filter((series) => series.kind === "line");
    expect(lines).toHaveLength(2);
    expect(lines[0].dataSets[0]).toHaveLength(40);
    expect(lines[1].dataSets[0]).toHaveLength(40);
  });
});

describe("financial chart indicator panes", () => {
  it("creates ATR and stochastic panes and keeps RSI and MACD", async () => {
    const { bridge } = await mount(
      [],
      [
        { id: "rsi", period: 5 },
        { id: "macd" },
        { id: "atr", period: 5 },
        { id: "stochastic", period: 5, smoothK: 2, smoothD: 2 },
      ],
    );

    expect(activeSeries(bridge, 1)).toHaveLength(1);
    expect(activeSeries(bridge, 1)[0].kind).toBe("line");
    expect(activeSeries(bridge, 1)[0].priceLines.map((line) => line.price)).toEqual([70, 30]);

    expect(activeSeries(bridge, 2).filter((series) => series.kind === "line")).toHaveLength(2);
    expect(activeSeries(bridge, 2).filter((series) => series.kind === "histogram")).toHaveLength(1);

    const atrPane = activeSeries(bridge, 3);
    expect(atrPane).toHaveLength(1);
    expect(atrPane[0].kind).toBe("line");
    expect(atrPane[0].dataSets[0]).toHaveLength(40);

    const stochasticPane = activeSeries(bridge, 4);
    expect(stochasticPane).toHaveLength(2);
    expect(stochasticPane.every((series) => series.kind === "line")).toBe(true);
    for (const series of stochasticPane) {
      const provider = series.options[0].autoscaleInfoProvider as () => {
        priceRange: { minValue: number; maxValue: number };
      };
      expect(provider().priceRange).toEqual({ minValue: 0, maxValue: 100 });
    }
  });

  it("uses period and smoothing defaults for ATR and stochastic", async () => {
    const { element } = await mount([], [{ id: "atr" }, { id: "stochastic" }]);
    const headers = [
      ...(element.shadowRoot?.querySelectorAll('[part="data-table"] thead th') ?? []),
    ].map((cell) => cell.textContent?.trim() ?? "");
    expect(headers).toContain("ATR 14");
    expect(headers).toContain("Stochastic %K 14");
    expect(headers).toContain("Stochastic %D 14");
  });
});

describe("financial chart indicator table", () => {
  it("includes every built overlay and pane output in the capped table", async () => {
    const { element, headers } = await mount(
      [
        { id: "sma", kind: "sma", period: 3 },
        { id: "ema", kind: "ema", period: 3 },
        { id: "bb", kind: "bollinger", period: 3, multiplier: 2 },
        { id: "vwap", kind: "vwap" },
      ],
      [
        { id: "rsi", period: 3 },
        { id: "macd" },
        { id: "atr", period: 3 },
        { id: "stochastic", period: 3, smoothK: 2, smoothD: 2 },
      ],
    );

    expect(headers).toEqual([
      "Time",
      "Open",
      "High",
      "Low",
      "Close",
      "Volume",
      "SMA 3",
      "EMA 3",
      "Bollinger middle 3",
      "Bollinger upper 3",
      "Bollinger lower 3",
      "VWAP",
      "RSI 3",
      "MACD Histogram",
      "MACD",
      "MACD Signal",
      "ATR 3",
      "Stochastic %K 3",
      "Stochastic %D 3",
    ]);
    expect(headers.filter((header) => header === "VWAP")).toHaveLength(1);

    const rows = element.shadowRoot?.querySelectorAll('[part="data-table"] tbody tr') ?? [];
    expect(rows).toHaveLength(30);
    for (const row of rows) {
      expect(row.children).toHaveLength(headers.length);
    }
  });
});
