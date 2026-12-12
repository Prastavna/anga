import { defineManifest } from "../../core/manifest.ts";

export const depthChartManifest = defineManifest({
  tag: "anga-depth-chart",
  name: "DepthChart",
  summary: "An order-book depth chart with cumulative bid and ask steps.",
  status: "experimental",
  props: [
    {
      name: "bids",
      type: "array",
      attribute: false,
      description: "Bid levels as { price, size }. The chart sorts and accumulates them.",
    },
    {
      name: "asks",
      type: "array",
      attribute: false,
      description: "Ask levels as { price, size }. The chart sorts and accumulates them.",
    },
    {
      name: "midPrice",
      type: "number",
      attribute: "mid-price",
      default: 0,
      description: "Mid price override. 0 derives the mid from the best bid and the best ask.",
    },
    {
      name: "pricePrecision",
      type: "number",
      attribute: "price-precision",
      default: 2,
      description: "Fixed decimal places for prices.",
    },
    {
      name: "quantityPrecision",
      type: "number",
      attribute: "quantity-precision",
      default: 3,
      description: "Fixed decimal places for sizes and cumulative quantities.",
    },
    {
      name: "showSpread",
      type: "boolean",
      attribute: "show-spread",
      default: true,
      description: "Shows the spread band, the spread summary and the spread percentage.",
    },
    {
      name: "maxLevels",
      type: "number",
      attribute: "max-levels",
      default: 0,
      description: "Maximum levels kept per side, nearest the mid. 0 keeps all levels.",
    },
    {
      name: "summaryLevels",
      type: "number",
      attribute: "summary-levels",
      default: 5,
      description:
        "Maximum rows per side in the hidden table, nearest the mid. 0 keeps all levels.",
    },
    {
      name: "heatmap",
      type: "boolean",
      attribute: "heatmap",
      reflect: true,
      default: false,
      description:
        "Draws the order-book history as a price-and-time heatmap instead of the cumulative depth steps.",
    },
    {
      name: "historyLimit",
      type: "number",
      attribute: "history-limit",
      default: 120,
      description: "Newest heatmap snapshots kept. Values are clamped to 1..5000.",
    },
    {
      name: "heatmapMode",
      type: "string",
      attribute: "heatmap-mode",
      default: "size",
      description:
        'Heatmap value: "size" uses the raw level size, "cumulative" sums each side from the best price.',
    },
    {
      name: "label",
      type: "string",
      default: "Order book depth",
      description: "Accessible name for the chart and the table caption.",
    },
    {
      name: "height",
      type: "number",
      default: 220,
      description: "Plot height in pixels. Values below 80 are raised to 80.",
    },
    {
      name: "live",
      type: "boolean",
      default: false,
      description:
        "Announces the visible mid and spread summary in a polite live region. Nothing else is announced.",
    },
    {
      name: "loading",
      type: "boolean",
      default: false,
      description: "Shows the loading state and hides the chart.",
    },
    {
      name: "error",
      type: "string",
      default: "",
      description: "Error message. A non-empty value shows the error state and hides the chart.",
    },
    {
      name: "emptyText",
      type: "string",
      attribute: "empty-text",
      default: "No order book data",
      description: "Message shown when both sides have no levels.",
    },
  ],
  events: [
    {
      name: "cell-select",
      react: "onCellSelect",
      description: "A heatmap cell was clicked.",
      detail:
        '{ time: number; price: number; size: number; side: "bid" | "ask"; cumulative: number }',
    },
  ],
  slots: [],
  parts: [
    { name: "root", description: "The chart container." },
    { name: "svg", description: "The static chart image." },
    { name: "grid", description: "Price and cumulative guide lines." },
    { name: "bid-area", description: "The closed bid step area." },
    { name: "ask-area", description: "The closed ask step area." },
    { name: "bid-line", description: "The bid step line." },
    { name: "ask-line", description: "The ask step line." },
    { name: "midline", description: "The mid line and the optional spread band." },
    { name: "crosshair", description: "The snapped price and cumulative crosshair." },
    { name: "heatmap", description: "The heatmap layer, drawn on top of the depth plot." },
    {
      name: "heatmap-cell",
      description: "One bucketed bid or ask cell in the heatmap.",
    },
    {
      name: "heatmap-time-axis",
      description: "Time labels along the bottom of the heatmap.",
    },
    {
      name: "heatmap-mid",
      description: "One short mid-price line per time column.",
    },
    {
      name: "heatmap-legend",
      description: "Side labels and numeric size ticks for the heatmap.",
    },
    { name: "summary", description: "The visible mid and spread summary." },
    { name: "tooltip", description: "The crosshair or heatmap cell tooltip." },
    { name: "empty", description: "Message shown when there are no levels." },
    { name: "loading", description: "Message shown while the book loads." },
    { name: "error", description: "Message shown when the feed fails." },
    { name: "table", description: "The visually hidden Side, Price, Size and Cumulative table." },
  ],
  tokens: [
    { name: "--anga-space-1", description: "Gap in the summary and tooltip." },
    { name: "--anga-space-3", description: "Gap between summary items." },
    { name: "--anga-font-size-xs", description: "Axis text size." },
    { name: "--anga-radius-sm", description: "Chart corner radius." },
    { name: "--anga-chart-bg", description: "Plot background." },
    { name: "--anga-chart-axis", description: "Axis and summary text colour." },
    { name: "--anga-chart-grid", description: "Guide line colour." },
    { name: "--anga-chart-bid", description: "Bid line colour." },
    { name: "--anga-chart-ask", description: "Ask line colour." },
    { name: "--anga-chart-bid-fill", description: "Bid area fill." },
    { name: "--anga-chart-ask-fill", description: "Ask area fill." },
    { name: "--anga-chart-spread", description: "Mid line and spread band colour." },
    { name: "--anga-chart-crosshair", description: "Crosshair and tooltip anchor colour." },
    { name: "--anga-chart-up", description: "Heatmap bid cell colour." },
    { name: "--anga-chart-down", description: "Heatmap ask cell colour." },
    {
      name: "--anga-chart-error",
      description: "Error state text colour, before the danger fallback.",
    },
    { name: "--anga-chart-summary-value", description: "Summary value colour, before inheriting." },
    {
      name: "--anga-chart-depth-line-width",
      description: "Bid and ask step line width.",
    },
    {
      name: "--anga-chart-depth-axis-height",
      description: "Height reserved for the price axis.",
    },
    {
      name: "--anga-chart-depth-spread-opacity",
      description: "Opacity of the spread band.",
    },
    {
      name: "--anga-chart-depth-spread-fill",
      description: "Spread band fill, before the spread colour fallback.",
    },
    {
      name: "--anga-chart-depth-tooltip-gap",
      description: "Distance between the crosshair and the tooltip.",
    },
    {
      name: "--anga-chart-depth-summary-gap",
      description: "Gap between the mid and spread summary items.",
    },
  ],
  a11y: {
    role: "img",
    aria: ["aria-label", "aria-describedby", "aria-live", "aria-atomic"],
    keyboard: [
      {
        keys: "None",
        action:
          "Not focusable. The crosshair follows the pointer; the hidden table carries every capped level.",
      },
    ],
    notes: [
      "The SVG is one static image with an aria-label and an aria-describedby that points at the hidden table caption in the same shadow root.",
      "A visually hidden table lists Side, Price, Size and Cumulative, capped at summary-levels per side nearest the mid.",
      "When live is set, only the visible mid and spread summary is a polite live region. Streaming refreshes it at most once every 250 ms, and the table is never announced.",
      "The crosshair snaps to the nearest level price and shows side, price, size, cumulative and the cumulative share of the side total.",
      "In a right-to-left subtree the price axis is mirrored, so bids stay on the low-price side and the crosshair maps to the mirrored position.",
      "With heatmap set, time runs along x and price along y. Bids use the up colour and asks the down colour, and intensity is a share of the largest value on the same side.",
      "The heatmap summary names the strongest level and the newest mid, so the figure is not encoded by colour alone. A click emits cell-select with time, price, size, side and cumulative.",
      "The hidden table still lists the current book, and the history is capped by history-limit.",
    ],
  },
});
