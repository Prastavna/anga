---
"@prastavna/anga": minor
---

Add a chart family for dashboards and trading terminals.

`anga-chart` is now a production SVG chart with line, area, stacked area, bar,
grouped bar, stacked bar and sparkline types. It keeps the existing `values`
and `labels` API and adds multi-series `series`, a right value axis, step
curves, real axis ticks, a measured plot, a legend, a crosshair, tooltips,
keyboard navigation, formatter callbacks, loading and error states, and
decimation for large series. Null values are gaps, so labels and the hidden
data table stay aligned.

New elements:

- `anga-pie-chart` draws pie and donut charts with a legend, outside labels,
  centre text and a hidden table with shares.
- `anga-scatter-chart` plots quantitative x and y values with groups, area-
  proportional size encoding and three render tiers.
- `anga-heatmap-chart` draws a matrix with sequential or diverging colour, a
  numeric legend, optional value labels and a hidden table.
- `anga-radar-chart` draws clockwise axes, ring levels, toggleable series and
  full keyboard navigation.
- `anga-treemap-chart` uses a squarified layout with nested parents, inline
  labels, a legend and keyboard leaf navigation.
- `anga-funnel-chart` draws vertical or horizontal stage funnels with
  conversion rates.
- `anga-waterfall-chart` draws increases, decreases and running totals with
  connectors.
- `anga-gauge-chart` draws a radial KPI with zones, a target and a meter role.
- `anga-depth-chart` draws cumulative bid and ask depth on one shared quantity
  axis, with a crosshair, mid and spread summary, a streaming `setBook` fast
  path and an optional order-book heatmap over retained snapshots.
- `anga-footprint-chart` draws bid and ask clusters per price and bar, with a
  point of control, value area, volume profile and streaming updates.
- `anga-financial-chart` wraps TradingView Lightweight Charts for candles,
  volume, indicator overlays, panes, comparisons, range presets, markers,
  streaming and drawings. Overlays cover SMA, EMA, Bollinger bands, VWAP and
  explicit lines. Panes cover RSI, MACD, ATR and stochastic. Drawings cover
  horizontal levels, trendlines, Fibonacci retracements, rays, channels,
  rectangles, ellipses, text labels and measures, with pointer and keyboard
  creation. `sync-group` shares a visible time window across charts. The engine
  is externalised in the build and loaded with a dynamic import, so the server
  renders a shell, summary and table.

All chart elements share a pure core for scales, ticks, paths, formatting,
decimation, depth, footprint, treemap, radar, funnel, waterfall, gauge and
indicator maths. `aggregateTrades` and `TradeAggregator` turn trades into
OHLCV bars for streaming charts. Static charts expose `role="img"` and a hidden
data table. Interactive SVG charts use `role="application"` on the plot with
instructions, a live region and a keyboard cursor. Canvas charts keep a DOM
mirror, so canvas is never the only accessible path.

The financial chart adds `lightweight-charts` and
`@tradingview/lwc-plugin-accessibility` as runtime dependencies. Both are
externalised and loaded only when the element mounts.

The suite covers pure unit maths, component and manifest conformance, React and
Vue adapters, Playwright interaction in Chromium, Firefox and WebKit, axe
checks, a client-only hydration gate, and Chromium screenshot baselines for
each chart type.
