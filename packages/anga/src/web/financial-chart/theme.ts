/**
 * Theme tokens for the financial chart.
 *
 * The chart library understands sRGB colours, not `oklch()` or `color-mix()`.
 * Every colour therefore passes through a 1x1 canvas before the library sees
 * it. The canvas is the browser's own colour parser, so the conversion matches
 * what the rest of the page paints.
 */

export interface FinancialTheme {
  background: string;
  textColor: string;
  gridColor: string;
  borderColor: string;
  upColor: string;
  downColor: string;
  accentColor: string;
  mutedColor: string;
  /** Colour for drawings and horizontal levels. */
  levelColor: string;
  fontFamily: string;
  fontSize: number;
  /** Series palette used for overlays and comparisons, in order. */
  series: readonly string[];
}

export type ThemeTokenReader = (token: string, fallback: string) => string;

interface ThemeTokenSpec {
  readonly key: keyof Omit<FinancialTheme, "series" | "fontSize">;
  readonly token: string;
  readonly fallbackToken?: string;
  readonly fallback: string;
}

const FALLBACK = {
  background: "oklch(1 0 0)",
  text: "oklch(0.475 0.048 265.2)",
  grid: "oklch(0.891 0.016 266.3)",
  border: "oklch(0.891 0.016 266.3)",
  accent: "oklch(0.289 0.062 263.9)",
  gain: "oklch(0.515 0.112 156.4)",
  danger: "oklch(0.53 0.207 22.3)",
  muted: "oklch(0.475 0.048 265.2)",
} as const;

/**
 * sRGB stand-ins used when a colour cannot be parsed. The chart library only
 * understands sRGB, and a canvas is unavailable in some DOM shims.
 */
const SAFE = {
  background: "#ffffff",
  text: "#6b7280",
  grid: "#e5e7eb",
  border: "#e5e7eb",
  accent: "#25304a",
  gain: "#1d8a4a",
  danger: "#c23333",
  muted: "#6b7280",
  level: "#25304a",
} as const;

const UNSUPPORTED =
  /^(?:oklch|oklab|lab|lch|color|color-mix|light-dark)\(|^(?:var|env)\(|^(?:currentcolor|inherit|initial|unset|revert)$/i;

const TOKENS: readonly ThemeTokenSpec[] = [
  {
    key: "background",
    token: "--anga-chart-bg",
    fallbackToken: "--anga-color-bg",
    fallback: FALLBACK.background,
  },
  {
    key: "textColor",
    token: "--anga-chart-axis",
    fallbackToken: "--anga-color-fg-muted",
    fallback: FALLBACK.text,
  },
  {
    key: "gridColor",
    token: "--anga-chart-grid",
    fallbackToken: "--anga-color-border",
    fallback: FALLBACK.grid,
  },
  {
    key: "borderColor",
    token: "--anga-chart-border",
    fallbackToken: "--anga-color-border",
    fallback: FALLBACK.border,
  },
  {
    key: "upColor",
    token: "--anga-chart-up",
    fallbackToken: "--anga-color-gain",
    fallback: FALLBACK.gain,
  },
  {
    key: "downColor",
    token: "--anga-chart-down",
    fallbackToken: "--anga-color-danger",
    fallback: FALLBACK.danger,
  },
  {
    key: "accentColor",
    token: "--anga-chart-series-1",
    fallbackToken: "--anga-color-accent",
    fallback: FALLBACK.accent,
  },
  {
    key: "mutedColor",
    token: "--anga-chart-muted",
    fallbackToken: "--anga-color-fg-muted",
    fallback: FALLBACK.muted,
  },
  {
    key: "levelColor",
    token: "--anga-chart-level",
    fallbackToken: "--anga-chart-series-1",
    fallback: FALLBACK.accent,
  },
];

const SERIES_TOKENS = [
  "--anga-chart-series-1",
  "--anga-chart-series-2",
  "--anga-chart-series-3",
  "--anga-chart-series-4",
  "--anga-chart-series-5",
  "--anga-chart-series-6",
] as const;

/** Map raw token values to a theme. Pure, so the mapping is testable. */
export function mapThemeTokens(read: ThemeTokenReader): FinancialTheme {
  const values = {} as Record<string, string>;
  for (const spec of TOKENS) {
    const tokenValue = read(spec.token, "");
    const fallbackValue = spec.fallbackToken ? read(spec.fallbackToken, "") : "";
    values[spec.key] = tokenValue || fallbackValue || spec.fallback;
  }

  const series = SERIES_TOKENS.map((token, index) => {
    const value = read(token, "");
    if (value) return value;
    if (index === 0) return values.accentColor;
    if (index === 1) return values.upColor;
    if (index === 2) return values.downColor;
    return values.mutedColor;
  });

  const rawSize = read("--anga-font-size-sm", read("--anga-font-size-xs", ""));
  const size = Number.parseFloat(rawSize);
  return {
    background: values.background,
    textColor: values.textColor,
    gridColor: values.gridColor,
    borderColor: values.borderColor,
    upColor: values.upColor,
    downColor: values.downColor,
    accentColor: values.accentColor,
    mutedColor: values.mutedColor,
    levelColor: values.levelColor,
    fontFamily: read("--anga-font-family", "system-ui, sans-serif") || "system-ui, sans-serif",
    fontSize: Number.isFinite(size) && size > 0 ? size : 12,
    series,
  };
}

const colourCache = new Map<string, string>();

/**
 * Normalise any CSS colour to `rgb()` / `rgba()` through a 1x1 canvas.
 *
 * Returns the input unchanged when a canvas is unavailable, so the server
 * render path and minimal DOM shims still work.
 */
export function normalizeColor(value: string, doc?: Document | null): string {
  const input = typeof value === "string" ? value.trim() : "";
  if (!input) return "";
  const cached = colourCache.get(input);
  if (cached) return cached;

  const target = doc ?? (typeof document !== "undefined" ? document : null);
  if (!target) return input;

  try {
    const canvas = target.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) return input;

    // A sentinel detects a rejected colour: an unsupported value leaves the
    // previous fillStyle in place.
    context.fillStyle = "#010203";
    context.fillStyle = input;
    if (context.fillStyle === "#010203" && input.toLowerCase() !== "#010203") {
      return input;
    }

    context.clearRect(0, 0, 1, 1);
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    const result =
      alpha === 255
        ? `rgb(${red}, ${green}, ${blue})`
        : `rgba(${red}, ${green}, ${blue}, ${Math.round((alpha / 255) * 1000) / 1000})`;
    colourCache.set(input, result);
    return result;
  } catch {
    return input;
  }
}

/**
 * A colour the library can parse. Falls back to an sRGB stand-in when the
 * canvas is missing and the token is a modern colour space.
 */
export function safeColor(value: string, fallback: string): string {
  const normalised = normalizeColor(value);
  return UNSUPPORTED.test(normalised.trim()) ? fallback : normalised;
}

/** Read the ANGA tokens from an element and normalise every colour. */
export function readTheme(
  element: Element,
  normalize: (value: string) => string = normalizeColor,
): FinancialTheme {
  let raw: CSSStyleDeclaration | null = null;
  try {
    raw = typeof getComputedStyle === "function" ? getComputedStyle(element) : null;
  } catch {
    raw = null;
  }
  const theme = mapThemeTokens((token, fallback) => {
    const value = raw?.getPropertyValue(token).trim() ?? "";
    return value || fallback;
  });
  const safe = (value: string, fallback: string): string => {
    try {
      const normalised = normalize(value);
      return UNSUPPORTED.test(normalised.trim()) ? fallback : normalised;
    } catch {
      return fallback;
    }
  };

  return {
    ...theme,
    background: safe(theme.background, SAFE.background),
    textColor: safe(theme.textColor, SAFE.text),
    gridColor: safe(theme.gridColor, SAFE.grid),
    borderColor: safe(theme.borderColor, SAFE.border),
    upColor: safe(theme.upColor, SAFE.gain),
    downColor: safe(theme.downColor, SAFE.danger),
    accentColor: safe(theme.accentColor, SAFE.accent),
    mutedColor: safe(theme.mutedColor, SAFE.muted),
    levelColor: safe(theme.levelColor, SAFE.level),
    series: theme.series.map((colour, index) => safe(colour, safeSeries(index))),
  };
}

function safeSeries(index: number): string {
  if (index === 0) return SAFE.accent;
  if (index === 1) return SAFE.gain;
  if (index === 2) return SAFE.danger;
  return SAFE.muted;
}

/** Clear the colour cache. Tests use it after installing a fake canvas. */
export function resetColorCache(): void {
  colourCache.clear();
}
