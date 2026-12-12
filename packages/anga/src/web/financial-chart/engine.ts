/**
 * Lazy engine loader.
 *
 * The chart library is a large third-party runtime. It is imported only when a
 * browser element actually mounts, so the server render gate never parses it.
 * The Promise is memoised, which also makes repeated element mounts pay one
 * network/parse cost.
 */

import { chartOptions, priceScaleOptions } from "./options.ts";
import type {
  AccessibilityController,
  EngineChart,
  EngineModules,
  SeriesMarkersApi,
} from "./runtime.ts";
import type { FinancialTheme } from "./theme.ts";
import type { FinancialCrosshairOptions, FinancialScaleMode } from "./types.ts";

export interface EngineCreateOptions {
  theme: FinancialTheme;
  label: string;
  locale: string;
  timeZone: string;
  height: number;
  scale: FinancialScaleMode;
  crosshair: FinancialCrosshairOptions;
  onAnnounce?: (message: string) => void;
}

export interface EngineBridge {
  chart: EngineChart;
  modules: EngineModules;
  a11y: AccessibilityController | null;
}

/** A factory seam. Tests replace it with a fake chart. */
export type EngineFactory = (
  container: HTMLElement,
  options: EngineCreateOptions,
) => Promise<EngineBridge>;

let enginePromise: Promise<EngineModules> | null = null;

/** Load the library and plugin once per document. Never called on the server. */
export function loadEngineModules(): Promise<EngineModules> {
  if (enginePromise) return enginePromise;

  enginePromise = (async () => {
    const [charts, accessibility] = await Promise.all([
      import("lightweight-charts"),
      import("@tradingview/lwc-plugin-accessibility").catch(() => null),
    ]);

    return {
      createChart: (container, options) =>
        charts.createChart(container, options) as unknown as EngineChart,
      CandlestickSeries: charts.CandlestickSeries,
      LineSeries: charts.LineSeries,
      HistogramSeries: charts.HistogramSeries,
      createSeriesMarkers: (series, markers) =>
        charts.createSeriesMarkers(
          series as never,
          markers as never,
        ) as unknown as SeriesMarkersApi,
      addAccessibilityPlugin: accessibility
        ? (chart: EngineChart, options: Record<string, unknown>) =>
            accessibility.addAccessibilityPlugin(
              chart as never,
              options as never,
            ) as unknown as AccessibilityController
        : undefined,
    } satisfies EngineModules;
  })();

  return enginePromise;
}

/**
 * The library parses every colour through a canvas. Minimal DOM shims return a
 * context that silently fails, which paints nothing and throws inside a draw
 * frame. Detect that before creating the chart so the table fallback takes over.
 */
function supportsCanvasColors(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) return false;
    context.fillStyle = "#010203";
    context.fillRect(0, 0, 1, 1);
    const data = context.getImageData(0, 0, 1, 1).data;
    return data[0] === 1 && data[1] === 2 && data[2] === 3;
  } catch {
    return false;
  }
}

/** Plugin options. Kept pure so the table/keyboard contract is testable. */
export function accessibilityOptions(options: EngineCreateOptions): Record<string, unknown> {
  return {
    chartTitle: options.label || undefined,
    showFocusIndicator: true,
    focusIndicatorColor: options.theme.accentColor,
    onAnnounce: options.onAnnounce,
    dataUpdates: { mode: "active" },
    tableMaxRows: 30,
  };
}

/** Create a real chart. The window guard keeps server bundlers honest. */
export const createFinancialEngine: EngineFactory = async (container, options) => {
  if (typeof window === "undefined") {
    throw new Error("anga-financial-chart requires a browser environment");
  }
  if (!supportsCanvasColors()) {
    throw new Error("Canvas 2D colour parsing is unavailable");
  }

  const modules = await loadEngineModules();
  const base = chartOptions(options);
  const rightPriceScale = {
    ...(base.rightPriceScale as Record<string, unknown>),
    ...priceScaleOptions(options.scale),
  };
  const chart = modules.createChart(container, { ...base, rightPriceScale });

  const a11y = modules.addAccessibilityPlugin
    ? modules.addAccessibilityPlugin(chart, accessibilityOptions(options))
    : null;

  return { chart, modules, a11y };
};
