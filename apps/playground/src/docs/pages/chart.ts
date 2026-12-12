import type { DocsPage } from "../content.ts";

export const chartPage: DocsPage = {
  slug: "chart",
  title: "Chart",
  lede: "Line, area, bar and sparkline charts for dashboards.",
  intro: [
    "`anga-chart` is a native SVG chart with no runtime dependency. It draws one series from `values` or many from `series`.",
    'Null values are gaps, not missing rows, so labels and the hidden data table stay aligned. Static charts expose `role="img"` and a table. Set `interactive` for a crosshair, tooltip and keyboard cursor.',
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
</div>`,
  setup: (root) => {
    const line = root.querySelector<HTMLElement & { series: unknown[]; labels: string[] }>(
      "#demo-chart-line",
    );
    const bar = root.querySelector<HTMLElement & { series: unknown[]; labels: string[] }>(
      "#demo-chart-bar",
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
      title: "Summary, not a trading terminal",
      body: "Use `anga-financial-chart` for candles, volume, panes and streaming. `anga-chart` is for dashboards.",
    },
    {
      title: "Keyboard",
      body: "With `interactive`, the plot is focusable. Arrow keys move between points, Up and Down change series, Home and End jump, and Escape clears.",
    },
  ],
};
