/**
 * Chart construction options.
 *
 * Pure translation from ANGA props and theme tokens to the library's option
 * object. No library import, so tests can inspect the result.
 */

import { formatDate } from "../chart/core/format.ts";
import type {
  FinancialCrosshairOptions,
  FinancialPriceFormat,
  FinancialScaleMode,
} from "./types.ts";
import type { FinancialTheme } from "./theme.ts";

export interface ChartOptionsInput {
  theme: FinancialTheme;
  locale: string;
  timeZone: string;
  height: number;
  crosshair: FinancialCrosshairOptions;
}

/** Library enum values, kept local so no runtime enum is imported. */
const PRICE_SCALE_MODE: Record<FinancialScaleMode, number> = {
  normal: 0,
  log: 1,
  percentage: 2,
};

const CROSSHAIR_MODE = {
  normal: 0,
  magnet: 1,
  hidden: 2,
} as const;

/** Tick mark kinds the library passes to `tickMarkFormatter`. */
const YEAR = 0;
const MONTH = 1;
const DAY = 2;
const TIME = 3;

function dateOptionsForTick(tick: number): Intl.DateTimeFormatOptions {
  if (tick === YEAR) return { year: "numeric" };
  if (tick === MONTH) return { month: "short" };
  if (tick === DAY) return { day: "numeric", month: "short" };
  if (tick === TIME) return { hour: "2-digit", minute: "2-digit" };
  return { hour: "2-digit", minute: "2-digit", second: "2-digit" };
}

function safeLocale(locale: string): string {
  return locale || "";
}

/**
 * Seconds to a formatted label. The library passes UTC epoch seconds, so the
 * explicit time zone is what makes server and client labels agree.
 */
export function formatChartTime(
  seconds: number,
  locale: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return formatDate(seconds * 1000, safeLocale(locale), {
    ...options,
    timeZone: timeZone || undefined,
  });
}

export function chartOptions(input: ChartOptionsInput): Record<string, unknown> {
  const { theme, locale, timeZone, height, crosshair } = input;
  const mode = crosshair.mode ?? "normal";

  return {
    autoSize: true,
    height,
    layout: {
      background: { type: 0, color: theme.background },
      textColor: theme.textColor,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSize,
      // Apache-2.0 attribution. Never turn this off.
      attributionLogo: true,
      panes: {
        separatorColor: theme.borderColor,
        separatorHoverColor: theme.gridColor,
      },
    },
    grid: {
      vertLines: { color: theme.gridColor },
      horzLines: { color: theme.gridColor },
    },
    rightPriceScale: {
      borderColor: theme.borderColor,
      scaleMargins: { top: 0.08, bottom: 0.08 },
    },
    leftPriceScale: {
      visible: false,
      borderColor: theme.borderColor,
    },
    timeScale: {
      borderColor: theme.borderColor,
      timeVisible: true,
      secondsVisible: false,
      tickMarkFormatter: (seconds: number, tick: number) =>
        formatChartTime(seconds, locale, timeZone, dateOptionsForTick(tick)),
    },
    localization: {
      locale: locale || undefined,
      timeFormatter: (seconds: number) =>
        formatChartTime(seconds, locale, timeZone, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
    },
    crosshair: {
      mode: CROSSHAIR_MODE[mode],
      vertLine: { visible: crosshair.vertLine !== false, labelVisible: true },
      horzLine: { visible: crosshair.horzLine !== false, labelVisible: true },
    },
    handleScroll: true,
    handleScale: true,
  };
}

/** Price scale options derived from the `scale` prop. */
export function priceScaleOptions(scale: FinancialScaleMode): Record<string, unknown> {
  return { mode: PRICE_SCALE_MODE[scale] ?? 0 };
}

/** Series price format. The library rejects unknown types, so keep the union narrow. */
export function priceFormatOptions(
  format: FinancialPriceFormat | undefined,
): Record<string, unknown> {
  const type = format?.type === "volume" || format?.type === "percent" ? format.type : "price";
  const options: Record<string, unknown> = { type };
  if (format?.precision !== undefined) options.precision = format.precision;
  if (format?.minMove !== undefined) options.minMove = format.minMove;
  return options;
}
