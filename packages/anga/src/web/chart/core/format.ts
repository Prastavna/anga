/**
 * Locale-aware chart formatting.
 *
 * Formatters are cached because a chart calls them for every tick, tooltip and
 * table cell. All calls pass explicit locale and options, so Node and the
 * browser agree.
 */

export type ChartFormat = "number" | "percent" | "compact" | "currency";

export interface FormatOptions {
  locale?: string;
  format?: ChartFormat;
  currency?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

const cache = new Map<string, Intl.NumberFormat>();

function formatterFor(options: FormatOptions): Intl.NumberFormat {
  const kind = options.format ?? "number";
  const locale = options.locale || undefined;
  const key = [
    locale ?? "",
    kind,
    options.currency ?? "",
    options.minimumFractionDigits ?? "",
    options.maximumFractionDigits ?? "",
  ].join("|");
  const cached = cache.get(key);
  if (cached) return cached;

  const digits: Intl.NumberFormatOptions = {};
  if (options.minimumFractionDigits !== undefined) {
    digits.minimumFractionDigits = options.minimumFractionDigits;
  }
  if (options.maximumFractionDigits !== undefined) {
    digits.maximumFractionDigits = options.maximumFractionDigits;
  }

  let format: Intl.NumberFormat;
  if (kind === "percent") {
    format = new Intl.NumberFormat(locale, { style: "percent", ...digits });
  } else if (kind === "currency") {
    format = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: options.currency || "USD",
      ...digits,
    });
  } else if (kind === "compact") {
    format = new Intl.NumberFormat(locale, { notation: "compact", ...digits });
  } else {
    format = new Intl.NumberFormat(locale, digits);
  }
  cache.set(key, format);
  return format;
}

/** Format a chart value. Null and non-finite values read as the empty string. */
export function formatValue(value: number | null | undefined, options: FormatOptions = {}): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "";
  return formatterFor(options).format(value);
}

/** Format an axis tick to a fixed number of decimals. */
export function formatTick(value: number, locale = "", decimals = 0, minimum?: number): string {
  if (!Number.isFinite(value)) return "";
  const maximumFractionDigits = Number.isFinite(decimals)
    ? Math.max(0, Math.min(20, Math.trunc(decimals)))
    : 0;
  const minimumFractionDigits =
    minimum !== undefined && Number.isFinite(minimum)
      ? Math.max(0, Math.min(maximumFractionDigits, Math.trunc(minimum)))
      : maximumFractionDigits;
  return new Intl.NumberFormat(locale || undefined, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(value);
}

/** Format a date label. `timeZone` is explicit so server and client agree. */
export function formatDate(
  value: Date | number,
  locale = "",
  options: Intl.DateTimeFormatOptions = {},
): string {
  return new Intl.DateTimeFormat(locale || undefined, options).format(value);
}

/** Clear the formatter cache. Tests use it when they change the global locale. */
export function resetFormatCache(): void {
  cache.clear();
}
