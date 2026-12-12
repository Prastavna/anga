import { defineManifest } from "../../core/manifest.ts";

export const financialChartManifest = defineManifest({
  tag: "anga-financial-chart",
  name: "FinancialChart",
  summary:
    "Candlestick chart with volume, indicator overlays, comparison series, RSI, MACD, ATR and stochastic panes, drawings and a capped accessible table.",
  status: "experimental",
  props: [
    {
      name: "bars",
      type: "array",
      attribute: false,
      description: "OHLC bars. Time is UTC epoch seconds.",
    },
    {
      name: "overlays",
      type: "array",
      attribute: false,
      description:
        "Line overlays. `sma` and `ema` compute from closes; `line` uses provided data. `bollinger` draws middle, upper and lower bands from closes, with `period` default 20 and `multiplier` default 2. `vwap` draws candle VWAP, reset each UTC day by default (`reset`: day | session | none).",
    },
    {
      name: "comparisons",
      type: "array",
      attribute: false,
      description: "Comparison series, normalised to percent change unless `normalize` is false.",
    },
    {
      name: "panes",
      type: "array",
      attribute: false,
      description:
        "Indicator panes. Ids containing `rsi`, `macd`, `atr` or `stochastic` create those panes. `atr` uses `period` default 14. `stochastic` draws %K and %D on a fixed 0 to 100 range, with `period` default 14, `smoothK` default 3 and `smoothD` default 3.",
    },
    {
      name: "drawings",
      type: "array",
      attribute: false,
      description:
        "Drawing types: trendline, horizontal, fib, ray, channel, rectangle, ellipse, text and measure. Horizontal levels render as price lines; every other type uses the candle series primitive. Horizontal and text take one point, trendline, fib, ray, rectangle, ellipse and measure take two, channel takes three. Invalid points and duplicate ids are normalised. The runtime creates and previews the original trendline, fib and horizontal tools. The element creates the newer tools, so the runtime has no draft preview for them.",
    },
    {
      name: "markers",
      type: "array",
      attribute: false,
      description: "Markers on the price series.",
    },
    {
      name: "range",
      type: "string",
      reflect: true,
      default: "all",
      description: "Visible range preset: 1D | 1W | 1M | 3M | 1Y | all.",
    },
    {
      name: "syncGroup",
      type: "string",
      attribute: "sync-group",
      default: "",
      description:
        "Name of a chart sync group. Charts with the same non-empty name share one visible time window and, by default, one crosshair time.",
    },
    {
      name: "syncCrosshair",
      type: "boolean",
      attribute: "sync-crosshair",
      reflect: true,
      default: true,
      description:
        "Share the crosshair time with the other charts in the sync group. Set false to keep the crosshair local. Has no effect without a sync group.",
    },
    {
      name: "label",
      type: "string",
      default: "Financial chart",
      description: "Accessible name and table caption.",
    },
    {
      name: "height",
      type: "number",
      default: 320,
      description: "Chart height in pixels.",
    },
    {
      name: "locale",
      type: "string",
      description: "Intl locale for axis labels, the summary and the table.",
    },
    {
      name: "timeZone",
      type: "string",
      attribute: "time-zone",
      description: "IANA time zone for axis labels, the summary and the table.",
    },
    {
      name: "priceFormat",
      type: "object",
      attribute: false,
      description: "Price axis format: type, precision, minMove and currency.",
    },
    {
      name: "scale",
      type: "string",
      reflect: true,
      default: "normal",
      description: "Price scale mode: normal | log | percentage.",
    },
    {
      name: "volume",
      type: "object",
      attribute: false,
      description:
        "Volume options. The default is an overlay on the price pane; set `pane` for a separate pane.",
    },
    {
      name: "crosshair",
      type: "object",
      attribute: false,
      description: "Crosshair mode and line visibility options.",
    },
    {
      name: "loading",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Marks the chart busy and shows the loading fallback.",
    },
    {
      name: "live",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Announces streamed updates through the live region.",
    },
    {
      name: "editable",
      type: "boolean",
      reflect: true,
      default: false,
      description:
        "Arms pointer and keyboard creation and moving of drawings. Use setDrawingTool to choose the tool. With a tool armed, the plot is focusable for arrow-key drawing.",
    },
  ],
  events: [
    {
      name: "ready",
      react: "onReady",
      description: "The engine mounted and the first data set is painted.",
      detail: "{ chart: unknown }",
    },
    {
      name: "engine-error",
      react: "onEngineError",
      description: "The chart library failed to load. The table alternative stays available.",
      detail: "{ message: string }",
    },
    {
      name: "crosshair-move",
      react: "onCrosshairMove",
      description: "The crosshair moved over a data point.",
      detail:
        "{ time: number | null; point: { x: number; y: number } | null; series: Array<{ id: string; name: string; value: number | null }> }",
    },
    {
      name: "point-click",
      react: "onPointClick",
      description: "A data point was clicked.",
      detail:
        "{ time: number | null; point: { x: number; y: number } | null; series: Array<{ id: string; name: string; value: number | null }> }",
    },
    {
      name: "visible-range-change",
      react: "onVisibleRangeChange",
      description: "The visible time window changed through pan or zoom.",
      detail: "{ from: number; to: number }",
    },
    {
      name: "range-change",
      react: "onRangeChange",
      description: "A range preset was applied.",
      detail: '{ range: "1D" | "1W" | "1M" | "3M" | "1Y" | "all"; from: number; to: number }',
    },
    {
      name: "drawing-change",
      react: "onDrawingChange",
      description: "A drawing was created, updated or removed.",
      detail:
        '{ action: "create" | "update" | "delete" | "select"; drawing: Record<string, unknown> }',
    },
  ],
  slots: [],
  parts: [
    { name: "root", description: "The chart container." },
    { name: "legend", description: "Visible series legend." },
    { name: "canvas", description: "The library-owned chart canvas host. Kept empty by ANGA." },
    { name: "fallback", description: "Empty or loading message." },
    { name: "error", description: "Engine failure message." },
    { name: "summary", description: "Visible data summary." },
    { name: "instructions", description: "Keyboard instructions for screen readers." },
    { name: "drawing-list", description: "Hidden descriptive list of drawings." },
    {
      name: "drawing-cursor",
      description: "Visible keyboard drawing cursor, positioned through the chart mappers.",
    },
    { name: "live", description: "Polite live region mirroring chart announcements." },
    { name: "data-table", description: "Capped hidden table alternative." },
    {
      name: "attribution",
      description: "TradingView attribution link required by the library licence.",
    },
  ],
  tokens: [
    { name: "--anga-chart-height", description: "Plot height." },
    { name: "--anga-chart-bg", description: "Chart background." },
    { name: "--anga-chart-axis", description: "Axis text." },
    { name: "--anga-chart-grid", description: "Grid lines." },
    { name: "--anga-chart-border", description: "Pane and scale borders." },
    { name: "--anga-chart-up", description: "Up candle and volume colour." },
    { name: "--anga-chart-down", description: "Down candle and volume colour." },
    { name: "--anga-chart-muted", description: "Guide line and secondary series colour." },
    { name: "--anga-chart-level", description: "Drawing and horizontal level colour." },
    { name: "--anga-chart-series-1", description: "Primary overlay colour." },
    { name: "--anga-color-bg", description: "Background fallback." },
    { name: "--anga-color-border", description: "Grid and border fallback." },
    { name: "--anga-color-gain", description: "Up colour fallback." },
    { name: "--anga-color-danger", description: "Down colour fallback." },
    { name: "--anga-color-accent", description: "Accent fallback." },
    { name: "--anga-color-fg-muted", description: "Axis text fallback." },
    { name: "--anga-font-family", description: "Axis font family." },
    { name: "--anga-font-size-xs", description: "Small text size." },
    { name: "--anga-space-1", description: "Small spacing." },
    { name: "--anga-space-2", description: "Default spacing." },
    { name: "--anga-radius-sm", description: "Corner radius." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label", "aria-busy", "aria-describedby"],
    keyboard: [
      { keys: "ArrowLeft / ArrowRight", action: "Move between data points." },
      { keys: "ArrowUp / ArrowDown", action: "Change series." },
      { keys: "Home / End", action: "Jump to the first or last point." },
      { keys: "Enter / Space", action: "Read a summary of the chart." },
      { keys: "T", action: "Open the table alternative." },
      { keys: "H", action: "Read the keyboard help." },
      {
        keys: "Arrow keys",
        action:
          "With a drawing tool armed, move the drawing cursor to the nearest bar and the next price step.",
      },
      {
        keys: "Enter",
        action:
          "Add a drawing point at the cursor. The drawing completes at its required point count.",
      },
      { keys: "Delete / Backspace", action: "Delete the selected drawing." },
      {
        keys: "Escape",
        action:
          "Cancel the drawing cursor, then the draft, then the tool, then the selection, or close a panel.",
      },
    ],
    notes: [
      "The accessibility plugin supplies keyboard navigation per pane. ANGA also renders a capped hidden table and a visible summary for clients that do not run the plugin.",
      "When the chart library fails, the table remains and an engine-error event reports the reason.",
      "The hidden keyboard instructions are referenced by aria-describedby and point to the hidden drawing list.",
      "With editable set, pointer tools create and move drawings. Escape cancels; Delete or Backspace removes the selected drawing.",
      "With editable set and a tool armed, the plot is focusable. Arrow keys move a snapped cursor, Enter adds a point and Escape walks cursor, draft, tool and selection. The hidden drawing list describes every type and its point count.",
    ],
  },
});
