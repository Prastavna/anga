/**
 * Fixed data for the visual fixtures.
 *
 * Every sequence is literal or derived by a pure formula. There is no clock,
 * no random source and no network. Changing a value here changes a baseline,
 * which is the point: review the PNG, then update it.
 */

export const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

export const quarterlyLabels = ["Q1", "Q2", "Q3", "Q4"];

export const revenueSeries = [
  { id: "revenue", name: "Revenue", data: [42, 58, 51, 74, 69, 88], tone: "gain" },
  {
    id: "cost",
    name: "Cost",
    data: [28, 34, 31, 41, 38, 46],
    tone: "danger",
    dashed: true,
  },
  { id: "forecast", name: "Forecast", data: [45, 55, 60, null, 72, 92], type: "line" },
];

export const areaSeries = [
  { id: "storage", name: "Storage", data: [18, 24, 22, 31, 38, 47], tone: "series-1" },
  { id: "egress", name: "Egress", data: [9, 13, 15, 14, 21, 26], tone: "series-3" },
];

export const stackedAreaSeries = [
  {
    id: "storage",
    name: "Storage",
    data: [18, 24, 22, 31, 38, 47],
    tone: "series-1",
    stack: "cloud",
  },
  { id: "egress", name: "Egress", data: [9, 13, 15, 14, 21, 26], tone: "series-3", stack: "cloud" },
];

export const rightAxisSeries = [
  { id: "revenue", name: "Revenue", data: [42, 58, 51, 74, 69, 88], tone: "series-1", type: "bar" },
  {
    id: "margin",
    name: "Margin",
    data: [0.18, 0.22, 0.2, 0.28, 0.31, 0.34],
    tone: "gain",
    type: "line",
    axis: "right",
  },
];

export const groupedBarSeries = [
  { id: "open", name: "Open", data: [12, 34, 8, 17], tone: "series-1" },
  { id: "closed", name: "Closed", data: [18, 22, 14, 11], tone: "series-3" },
];

export const stackedBarSeries = [
  { id: "high", name: "High", data: [12, 18, 9, 14], tone: "danger", stack: "priority" },
  { id: "normal", name: "Normal", data: [34, 28, 31, 22], tone: "series-1", stack: "priority" },
  { id: "low", name: "Low", data: [8, 12, 10, 16], tone: "series-4", stack: "priority" },
];

export const sparklineValues = [12, 15, 14, 19, 18, 24, 22, 27, 31, 29, 34, 38];

export const pieSlices = [
  { id: "organic", label: "Organic", value: 54, tone: "series-1" },
  { id: "paid", label: "Paid", value: 26, tone: "series-2" },
  { id: "referral", label: "Referral", value: 12, tone: "series-3" },
  { id: "other", label: "Other", value: 8, tone: "muted" },
];

export const donutSlices = [
  { id: "equities", label: "Equities", value: 42, tone: "series-1" },
  { id: "bonds", label: "Bonds", value: 28, tone: "series-2" },
  { id: "cash", label: "Cash", value: 18, tone: "series-3" },
  { id: "crypto", label: "Crypto", value: 12, tone: "series-4" },
];

export const scatterPoints = [
  { id: "p1", label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
  { id: "p2", label: "Borealis", x: 28, y: 52, size: 60, group: "Stable" },
  { id: "p3", label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
  { id: "p4", label: "Delta", x: 64, y: 71, size: 90, group: "Watch" },
  { id: "p5", label: "Ember", x: 83, y: 44, size: 10, group: "Watch" },
  { id: "p6", label: "Fjord", x: 55, y: 30, size: 48, group: "Stable" },
  { id: "p7", label: "Glacier", x: 71, y: 62, size: 72, group: "Watch" },
  { id: "p8", label: "Harbor", x: 22, y: 77, size: 25, group: "Stable" },
];

export const scatterGroups = [
  { name: "Stable", tone: "series-1" },
  { name: "Watch", tone: "series-3" },
];

/** Deterministic footprint bars: 20 bars, 11 price levels, no random source. */
export function footprintBars() {
  const start = Date.UTC(2026, 0, 5, 9, 30) / 1000;
  const bars: Array<{ time: number; levels: Array<{ price: number; bid: number; ask: number }> }> =
    [];
  for (let index = 0; index < 20; index += 1) {
    const mid = 100 + Math.sin(index / 3) * 2;
    const levels = Array.from({ length: 11 }, (_, level) => {
      const offset = level - 5;
      const bid = Math.round((10 + ((index * 7 + level * 11) % 23)) * 10) / 10;
      const ask = Math.round((10 + ((index * 5 + level * 13) % 19)) * 10) / 10;
      return { price: Math.round((mid + offset * 0.5) * 100) / 100, bid, ask };
    });
    bars.push({ time: start + index * 300, levels });
  }
  return bars;
}

export const radarAxes = ["Speed", "Power", "Range", "Comfort", "Safety"];
export const radarSeries = [
  { id: "model-a", name: "Model A", data: [72, 88, 64, 90, 76], tone: "series-1" },
  { id: "model-b", name: "Model B", data: [90, 62, 82, 58, 68], tone: "series-3" },
];

export const funnelStages = [
  { id: "visit", label: "Visitors", value: 12_000, tone: "series-1" },
  { id: "signup", label: "Sign-ups", value: 4_200, tone: "series-2" },
  { id: "active", label: "Activated", value: 2_600, tone: "series-3" },
  { id: "paid", label: "Paid", value: 900, tone: "series-4" },
  { id: "renew", label: "Renewed", value: 520, tone: "gain" },
];

export const waterfallItems = [
  { id: "start", label: "Revenue", value: 4_200, type: "increase" },
  { id: "cost", label: "Cost", value: -1_800, type: "decrease" },
  { id: "tax", label: "Tax", value: -600, type: "decrease" },
  { id: "net", label: "Net", type: "total" },
];

export const treemapData = [
  {
    label: "Retail",
    children: [
      { label: "North", value: 420 },
      { label: "South", value: 280 },
      { label: "East", value: 210 },
    ],
  },
  {
    label: "Wholesale",
    children: [
      { label: "Partners", value: 310 },
      { label: "Direct", value: 160 },
    ],
  },
  {
    label: "Services",
    children: [
      { label: "Support", value: 120 },
      { label: "Training", value: 80 },
    ],
  },
];

/** Deterministic order-book history for the depth heatmap. */
export function depthHistory() {
  const start = Date.UTC(2026, 0, 5, 9, 30) / 1000;
  return Array.from({ length: 24 }, (_, index) => ({
    time: start + index * 60,
    bids: Array.from({ length: 12 }, (_, level) => ({
      price: depthMidPrice - 0.5 - level * 0.5,
      size: Math.round((1 + ((index * 7 + level * 5) % 17) * 0.4) * 1000) / 1000,
    })),
    asks: Array.from({ length: 12 }, (_, level) => ({
      price: depthMidPrice + 0.5 + level * 0.5,
      size: Math.round((1 + ((index * 11 + level * 3) % 19) * 0.35) * 1000) / 1000,
    })),
  }));
}

export const heatmapRows = ["North", "South", "East", "West", "Central", "Coastal"];
export const heatmapColumns = ["Q1", "Q2", "Q3", "Q4", "YTD"];
export const heatmapValues = [
  [0.42, 0.18, -0.12, 0.35, 0.24],
  [0.08, -0.34, -0.21, 0.12, -0.06],
  [0.51, 0.4, 0.22, 0.47, 0.39],
  [-0.28, -0.15, 0.05, -0.31, -0.2],
  [0.12, 0.26, 0.31, 0.08, 0.19],
  [-0.05, null, 0.14, 0.02, 0.04],
];

export const depthMidPrice = 42_150.5;

/** Deterministic level sizes with no randomness; the modulus keeps them varied. */
export function depthBids() {
  return Array.from({ length: 24 }, (_, index) => ({
    price: depthMidPrice - 0.5 - index * 0.5,
    size: Math.round((1 + ((index * 37) % 13) * 0.6) * 1000) / 1000,
  }));
}

export function depthAsks() {
  return Array.from({ length: 24 }, (_, index) => ({
    price: depthMidPrice + 0.5 + index * 0.5,
    size: Math.round((1 + ((index * 53) % 11) * 0.7) * 1000) / 1000,
  }));
}

/** Deterministic OHLC bars. The formula replaces a random walk. */
export function financialBars() {
  const start = Date.UTC(2026, 0, 5, 9, 30) / 1000;
  const out: Array<Record<string, number>> = [];
  let close = 182;
  for (let index = 0; index < 90; index += 1) {
    const open = close;
    const change = Math.sin(index / 6) * 1.4 + Math.cos(index / 2.5) * 0.7;
    close = Math.max(1, open + change);
    out.push({
      time: start + index * 300,
      open: Math.round(open * 100) / 100,
      high: Math.round((Math.max(open, close) + 0.6) * 100) / 100,
      low: Math.round((Math.min(open, close) - 0.6) * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume: Math.round(700 + Math.abs(change) * 500),
    });
  }
  return out;
}
