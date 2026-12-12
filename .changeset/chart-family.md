---
"@prastavna/anga": minor
---

Add a chart family for dashboards and trading terminals.

`anga-chart` is now a production SVG chart with line, area, bar, grouped bar,
stacked bar and sparkline types. It keeps the existing `values` and `labels`
API and adds multi-series `series`, real axis ticks, a measured plot, a legend,
a crosshair, tooltips, keyboard navigation, formatter callbacks, loading and
error states, and decimation for large series. Null values are gaps, so labels
and the hidden data table stay aligned.

New elements:

- `anga-pie-chart` draws pie and donut charts with a legend, outside labels,
  centre text and a hidden table with shares.
- `anga-scatter-chart` plots quantitative x and y values with groups, area-
  proportional size encoding and three render tiers.
- `anga-depth-chart` draws cumulative bid and ask depth on one shared quantity
  axis, with a crosshair, mid and spread summary, and a streaming `setBook`
  fast path.
- `anga-financial-chart` wraps TradingView Lightweight Charts for candles,
  volume, SMA/EMA overlays, RSI/MACD panes, comparisons, range presets,
  markers and streaming. The engine is externalised in the build and loaded
  with a dynamic import, so the server renders a shell, summary and table.
  Horizontal levels, trendlines and Fibonacci use native price lines and a
  series primitive.

All chart elements share a pure core for scales, ticks, paths, formatting,
decimation, depth and indicators. Static charts expose `role="img"` and a
hidden data table. Interactive SVG charts use `role="application"` on the plot
with instructions, a live region and a keyboard cursor. Canvas charts keep a
DOM mirror, so canvas is never the only accessible path.

The financial chart adds `lightweight-charts` and
`@tradingview/lwc-plugin-accessibility` as runtime dependencies. Both are
externalised and loaded only when the element mounts.

The suite covers pure unit maths, component and manifest conformance, React and
Vue adapters, Playwright interaction in Chromium, Firefox and WebKit, axe
checks, a client-only hydration gate, and Chromium screenshot baselines for
each chart type.
