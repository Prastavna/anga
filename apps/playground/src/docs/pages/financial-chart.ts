import type { DocsPage } from "../content.ts";

function demoBars(count = 140): Array<Record<string, number>> {
  const out: Array<Record<string, number>> = [];
  let close = 182;
  for (let index = 0; index < count; index += 1) {
    const open = close;
    const change = Math.sin(index / 7) * 1.6 + Math.cos(index / 3) * 0.8;
    close = Math.max(1, open + change);
    out.push({
      time: Date.UTC(2026, 0, 5, 9, 30) / 1000 + index * 300,
      open: Math.round(open * 100) / 100,
      high: Math.round((Math.max(open, close) + 0.7) * 100) / 100,
      low: Math.round((Math.min(open, close) - 0.7) * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume: Math.round(800 + Math.abs(change) * 600),
    });
  }
  return out;
}

const bars = demoBars();

export const financialChartPage: DocsPage = {
  slug: "financial-chart",
  title: "FinancialChart",
  lede: "Candlesticks, volume, panes and live updates for trading.",
  intro: [
    "`anga-financial-chart` wraps TradingView Lightweight Charts in a custom element. It loads the engine only on the client, so the server renders a shell, a summary and a data table.",
    "Pass OHLC `bars` in UTC seconds. Add `overlays` for SMA, EMA, Bollinger bands or VWAP, `panes` for RSI, MACD, ATR or stochastic, `comparisons` for a normalised second symbol, and `drawings` for levels, trendlines, Fibonacci, rays, channels, rectangles, ellipses, text and measures.",
  ],
  manifests: ["anga-financial-chart"],
  demo: `<anga-financial-chart
  id="demo-financial"
  label="AAPL"
  height="480"
  range="1M"
  live
  editable
></anga-financial-chart>`,
  setup: (root) => {
    const chart = root.querySelector<
      HTMLElement & {
        bars: unknown[];
        overlays: unknown[];
        panes: unknown[];
        volume: unknown;
        editable: boolean;
        range: string;
        scale: string;
      }
    >("#demo-financial");
    if (!chart) return;
    chart.bars = bars;
    chart.volume = { visible: true, pane: false };
    chart.editable = true;
    chart.overlays = [
      { id: "sma20", name: "SMA 20", kind: "sma", period: 20, color: "var(--anga-color-pending)" },
      { id: "bb", kind: "bollinger", period: 20, multiplier: 2 },
      { id: "vwap", kind: "vwap", reset: "day" },
    ];
    chart.panes = [
      { id: "rsi", period: 14, height: 80 },
      { id: "atr", period: 14, height: 80 },
      { id: "stochastic", period: 14, smoothK: 3, smoothD: 3, height: 90 },
    ];
    chart.range = "1M";
    chart.scale = "normal";
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-financial-chart id="aapl" label="AAPL" height="360" live editable></anga-financial-chart>

<script type="module">
  const chart = document.querySelector("#aapl");
  chart.bars = await fetch("/api/aapl/bars").then((response) => response.json());
  chart.volume = { visible: true, pane: false };
  chart.overlays = [{ name: "SMA 20", kind: "sma", period: 20 }];
  chart.panes = [{ id: "rsi", period: 14 }];
  chart.setRange("1M");
  chart.setDrawingTool("trendline");

  chart.addEventListener("drawing-change", (event) => {
    if (event.detail.action !== "select") saveDrawings(chart.getDrawings());
  });

  const socket = new WebSocket("/ws/aapl");
  socket.addEventListener("message", (event) => {
    chart.appendBar(JSON.parse(event.data));
  });
</script>`,
    },
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-financial-chart id="indicators" label="AAPL" height="480"></anga-financial-chart>

<script type="module">
  const chart = document.querySelector("#indicators");
  chart.bars = await fetch("/api/aapl/bars").then((response) => response.json());
  chart.overlays = [
    { id: "bb", kind: "bollinger", period: 20, multiplier: 2 },
    { id: "vwap", kind: "vwap", reset: "day" },
    { name: "SMA 50", kind: "sma", period: 50 },
  ];
  chart.panes = [
    { id: "atr", period: 14, height: 90 },
    { id: "stochastic", period: 14, smoothK: 3, smoothD: 3, height: 90 },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useEffect, useState } from "react";
import { FinancialChart } from "@prastavna/anga/react/financial-chart";

export function Aapl() {
  const [bars, setBars] = useState([]);

  useEffect(() => {
    const socket = new WebSocket("/ws/aapl");
    socket.addEventListener("message", (event) => {
      const bar = JSON.parse(event.data);
      setBars((current) => [...current.slice(-500), bar]);
    });
    return () => socket.close();
  }, []);

  return (
    <FinancialChart
      label="AAPL"
      height={360}
      bars={bars}
      overlays={[{ name: "SMA 20", kind: "sma", period: 20 }]}
      panes={[{ id: "rsi", period: 14 }]}
      range="1M"
      live
      editable
      onCrosshairMove={(event) => console.log(event.detail)}
      onDrawingChange={(event) => {
        if (event.detail.action !== "select") saveDrawings(event.detail.drawing);
      }}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { FinancialChart } from "@prastavna/anga/vue/financial-chart";

const bars = ref([]);
const socket = new WebSocket("/ws/aapl");
socket.addEventListener("message", (event) => {
  bars.value = [...bars.value.slice(-500), JSON.parse(event.data)];
});
onBeforeUnmount(() => socket.close());
</script>

<template>
  <FinancialChart
    label="AAPL"
    :height="360"
    :bars="bars"
    :overlays="[{ name: 'SMA 20', kind: 'sma', period: 20 }]"
    :panes="[{ id: 'rsi', period: 14 }]"
    range="1M"
    live
    editable
    @crosshair-move="(detail) => console.log(detail)"
    @drawing-change="(detail) => detail.action !== 'select' && saveDrawings(detail.drawing)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Client-only engine",
      body: "The page renders a table and summary on the server. The chart engine loads after hydration. If it fails, the table stays and `engine-error` fires.",
    },
    {
      title: "Streaming",
      body: "`appendBar` and `updateBar` coalesce into one animation frame. The engine requires non-decreasing time; older corrections use `updateBar`.",
    },
    {
      title: "Apache 2.0",
      body: "The TradingView attribution logo stays visible. The package ships the required notice.",
    },
    {
      title: "Indicator defaults",
      body: "`bollinger` uses `period` 20 and `multiplier` 2. `vwap` resets each UTC day by default; `reset` accepts `day`, `session` (an alias for `day`) or `none`. A pane id containing `atr` uses `period` 14. A pane id containing `stochastic` uses `period` 14, `smoothK` 3 and `smoothD` 3, and its K and D lines stay on a 0 to 100 range.",
    },
    {
      title: "Drawing data",
      body: "A drawing is `{ id, type, points, color?, width?, label? }`. `horizontal` and `text` need one point; `trendline`, `fib`, `ray`, `rectangle`, `ellipse` and `measure` need two; `channel` needs three, where the third price sets the parallel offset. Invalid points and duplicate ids are ignored or replaced predictably.",
    },
    {
      title: "Drawing interaction",
      body: "Set `editable`, then call `setDrawingTool` with any type or `null`. One click creates a level or text; two clicks create a two-point drawing; three clicks create a channel. Channel start, end and offset handles drag independently. Escape cancels the draft, then the tool, then the selection. Delete removes the selection only outside form controls.",
    },
    {
      title: "Keyboard drawing",
      body: "With a tool armed, the plot is focusable. Arrow keys move a cursor snapped to the nearest bar and to 1/40 of the visible price span. Enter adds a point and completes at the required count. Escape cancels the cursor, then the draft, then the tool, then the selection. `getKeyboardCursor()` returns the cursor for tests.",
    },
    {
      title: "Drawing accessibility",
      body: 'Each drawing has one line in `part="drawing-list"`. The instructions point at it. Create, update and delete announcements are coalesced into the polite live region. The list is not a live region.',
    },
    {
      title: "Drawing theme",
      body: "Drawing colour comes from `--anga-chart-level`, falling back to `--anga-chart-series-1` and then the accent palette token.",
    },
    {
      title: "Time-axis sync",
      body: 'Give several charts the same `sync-group` value. Pan or zoom on one chart and the others follow, clamped to their own bars. A hovered crosshair time is shared too; set `sync-crosshair="false"` to keep it local. A peer time outside the local bars clears the local crosshair. The source chart does not echo the range or the crosshair back. `getVisibleRange()` and `setVisibleRange()` give direct control.',
    },
    {
      title: "Measure labels",
      body: "A measure label shows the price change and percent. It also shows the bar count when the drawing primitive can map both times to bars. The mapper uses an exact time match or the nearest bar index.",
    },
    {
      title: "Trade aggregation",
      body: "The element consumes bars, not trades. Use `aggregateTrades(trades, { interval })` for a batch, or `TradeAggregator` for a stream. Both apply the same rules: UTC buckets, first open, last close, summed size and no invented volume. `fillGaps` adds flat bars for empty buckets.",
    },
  ],
};
