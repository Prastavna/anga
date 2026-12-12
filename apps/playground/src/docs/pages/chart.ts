import type { DocsPage } from "../content.ts";

export const chartPage: DocsPage = {
  slug: "chart",
  title: "Chart",
  lede: "Line, area, bar, stacked and sparkline charts for dashboards.",
  intro: [
    "`anga-chart` is a native SVG chart with no runtime dependency. It draws one series from `values` or many from `series`.",
    'Null values are gaps, not missing rows, so labels and the hidden data table stay aligned. Static charts expose `role="img"` and a table. Set `interactive` for a crosshair, tooltip and keyboard cursor.',
    'Set `series[].axis` to `"right"` for a second value scale. Right series must be line or area. Bars and stacks stay on the left scale. Use `rightMin` and `rightMax` to bound the right axis.',
  ],
  manifests: ["anga-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-chart
    id="demo-chart-line"
    label="Revenue and cost"
    show-grid
    interactive
    locale="en-GB"
    format="compact"
  ></anga-chart>
  <anga-chart
    id="demo-chart-bar"
    label="Tickets by priority"
    type="stacked-bar"
  ></anga-chart>
  <anga-chart
    id="demo-chart-axes"
    label="Revenue and conversion"
    show-grid
  ></anga-chart>
  <anga-chart
    id="demo-chart-stacked-area"
    label="Traffic by source"
    type="stacked-area"
    show-grid
  ></anga-chart>
</div>`,
  setup: (root) => {
    const line = root.querySelector<HTMLElement & { series: unknown[]; labels: string[] }>(
      "#demo-chart-line",
    );
    const bar = root.querySelector<HTMLElement & { series: unknown[]; labels: string[] }>(
      "#demo-chart-bar",
    );
    const axes = root.querySelector<HTMLElement & { series: unknown[]; labels: string[] }>(
      "#demo-chart-axes",
    );
    const stackedArea = root.querySelector<HTMLElement & { series: unknown[]; labels: string[] }>(
      "#demo-chart-stacked-area",
    );
    if (line) {
      line.labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
      line.series = [
        { id: "revenue", name: "Revenue", data: [42, 58, 51, 74, 69, 88], tone: "gain" },
        { id: "cost", name: "Cost", data: [28, 34, 31, 41, 38, 46], tone: "danger", dashed: true },
        { id: "forecast", name: "Forecast", data: [45, 55, 60, null, 72, 92], type: "line" },
      ];
    }
    if (bar) {
      bar.labels = ["High", "Normal", "Low"];
      bar.series = [
        { id: "open", name: "Open", data: [12, 34, 8], tone: "gain" },
        { id: "closed", name: "Closed", data: [18, 22, 14], tone: "series-2" },
        { id: "blocked", name: "Blocked", data: [4, 6, 2], tone: "danger" },
      ];
    }
    if (axes) {
      axes.labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
      axes.series = [
        { id: "orders", name: "Orders", data: [120, 156, 148, 182, 176, 204], tone: "series-1" },
        {
          id: "conversion",
          name: "Conversion",
          data: [2.1, 2.4, 2.2, 2.8, 3.1, 3.4],
          type: "line",
          axis: "right",
          tone: "series-2",
          curve: "step",
        },
      ];
    }
    if (stackedArea) {
      stackedArea.labels = ["Q1", "Q2", "Q3", "Q4"];
      stackedArea.series = [
        { id: "direct", name: "Direct", data: [30, 34, 32, 38], tone: "series-1" },
        { id: "search", name: "Search", data: [18, 22, 24, 27], tone: "series-2" },
        { id: "social", name: "Social", data: [8, 10, 12, 14], tone: "series-3" },
      ];
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-chart id="revenue" label="Revenue and cost" show-grid interactive></anga-chart>

<script type="module">
  const chart = document.querySelector("#revenue");
  chart.labels = ["Jan", "Feb", "Mar", "Apr"];
  chart.series = [
    { name: "Revenue", data: [42, 58, 51, 74], tone: "gain" },
    { name: "Cost", data: [28, 34, 31, 41], tone: "danger", dashed: true },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { Chart } from "@prastavna/anga/react/chart";

const labels = ["Jan", "Feb", "Mar", "Apr"];
const series = [
  { name: "Revenue", data: [42, 58, 51, 74], tone: "gain" as const },
  { name: "Cost", data: [28, 34, 31, 41], tone: "danger" as const, dashed: true },
];

export function Revenue() {
  return (
    <Chart
      label="Revenue and cost"
      labels={labels}
      series={series}
      showGrid
      interactive
      onPointSelect={(event) => console.log(event.detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { Chart } from "@prastavna/anga/vue/chart";

const labels = ["Jan", "Feb", "Mar", "Apr"];
const series = [
  { name: "Revenue", data: [42, 58, 51, 74], tone: "gain" },
  { name: "Cost", data: [28, 34, 31, 41], tone: "danger", dashed: true },
];
</script>

<template>
  <Chart
    label="Revenue and cost"
    :labels="labels"
    :series="series"
    show-grid
    interactive
    @point-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Gaps are data",
      body: "A null value breaks a line. It is not removed, so the label, tooltip and table stay aligned.",
    },
    {
      title: "Right axis",
      body: 'A series with `axis: "right"` uses a second value scale and a right gutter. Only line and area series can use it. A right bar is drawn on the left scale. `rightMin` and `rightMax` bound the right range; zero means auto. In RTL the right gutter moves to the visual left.',
    },
    {
      title: "Stacked area and step curves",
      body: '`type="stacked-area"` stacks area bands in series order. Each band keeps its tone and fill opacity. Set `series[].curve` to `"step"` for a horizontal-then-vertical line or area. The right example in the demo uses a right axis and a step curve.',
    },
    {
      title: "Series options",
      body: "| Field | Values |\n| --- | --- |\n| type | line, area, bar |\n| axis | left, right (line and area only) |\n| curve | linear, step |\n| stack | shared key for stacked bars and areas |",
    },
    {
      title: "Summary, not a trading terminal",
      body: "Use `anga-financial-chart` for candles, volume, panes and streaming. `anga-chart` is for dashboards.",
    },
    {
      title: "Keyboard",
      body: "With `interactive`, the plot is focusable. Arrow keys move between points, Up and Down change series, Home and End jump, and Escape clears.",
    },
  ],
};
