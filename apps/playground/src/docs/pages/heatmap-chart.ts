import type { DocsPage } from "../content.ts";

const weeks = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = ["00", "04", "08", "12", "16", "20"];
const activity: (number | null)[][] = [
  [4, 6, 12, 18, 15, 8, 3],
  [5, 8, 16, 22, 18, 9, 4],
  [3, 7, 14, 20, 17, 7, 2],
  [2, 5, 10, 15, 13, 6, 2],
  [6, 9, 18, 24, 21, 11, 5],
  [8, 12, 20, null, 19, 10, 4],
];

const regions = ["North", "South", "East", "West", "Central", "Coastal"];
const quarters = ["Q1", "Q2", "Q3", "Q4", "YTD"];
const change: (number | null)[][] = [
  [0.42, 0.18, -0.12, 0.35, 0.24],
  [0.08, -0.34, -0.21, 0.12, -0.06],
  [0.51, 0.4, 0.22, 0.47, 0.39],
  [-0.28, -0.15, 0.05, -0.31, -0.2],
  [0.12, 0.26, 0.31, 0.08, 0.19],
  [-0.05, null, 0.14, 0.02, 0.04],
];

export const heatmapChartPage: DocsPage = {
  slug: "heatmap-chart",
  title: "HeatmapChart",
  lede: "Matrix heatmaps with sequential or diverging colour and a numeric legend.",
  intro: [
    "`anga-heatmap-chart` draws a matrix from `rows`, `columns` and row-major `values`. Cells are SVG; row and column labels are HTML at a fixed size, so a narrow host never shrinks the text.",
    "Null, NaN and infinite cells draw an empty outline and read as No data. The legend shows numeric ticks, and the hidden table carries the exact values.",
  ],
  manifests: ["anga-heatmap-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-heatmap-chart
    id="demo-heatmap"
    label="Weekly activity"
    show-values
    height="280"
  ></anga-heatmap-chart>
  <anga-heatmap-chart
    id="demo-heatmap-diverging"
    label="Quarterly change by region"
    color-scale="diverging"
    min="-1"
    max="1"
    height="280"
  ></anga-heatmap-chart>
</div>`,
  setup: (root) => {
    const sequential = root.querySelector<
      HTMLElement & {
        rows: string[];
        columns: string[];
        values: (number | null)[][];
      }
    >("#demo-heatmap");
    const diverging = root.querySelector<
      HTMLElement & {
        rows: string[];
        columns: string[];
        values: (number | null)[][];
      }
    >("#demo-heatmap-diverging");

    if (sequential) {
      sequential.rows = hours;
      sequential.columns = weeks;
      sequential.values = activity;
    }
    if (diverging) {
      diverging.rows = regions;
      diverging.columns = quarters;
      diverging.values = change;
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-heatmap-chart id="activity" label="Weekly activity" show-values></anga-heatmap-chart>

<script type="module">
  const chart = document.querySelector("#activity");
  chart.rows = ["00", "04", "08", "12", "16", "20"];
  chart.columns = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  chart.values = [
    [4, 6, 12, 18, 15, 8, 3],
    [5, 8, 16, 22, 18, 9, 4],
    [3, 7, 14, 20, 17, 7, 2],
    [2, 5, 10, 15, 13, 6, 2],
    [6, 9, 18, 24, 21, 11, 5],
    [8, 12, 20, null, 19, 10, 4],
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { HeatmapChart } from "@prastavna/anga/react/heatmap-chart";

const rows = ["North", "South", "East", "West"];
const columns = ["Q1", "Q2", "Q3", "Q4"];
const values = [
  [0.42, 0.18, -0.12, 0.35],
  [0.08, -0.34, -0.21, 0.12],
  [0.51, 0.4, 0.22, 0.47],
  [-0.28, -0.15, 0.05, -0.31],
];

export function Change() {
  return (
    <HeatmapChart
      label="Quarterly change by region"
      colorScale="diverging"
      min={-1}
      max={1}
      rows={rows}
      columns={columns}
      values={values}
      onCellSelect={(event) => console.log(event.detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { HeatmapChart } from "@prastavna/anga/vue/heatmap-chart";

const rows = ["North", "South", "East", "West"];
const columns = ["Q1", "Q2", "Q3", "Q4"];
const values = [
  [0.42, 0.18, -0.12, 0.35],
  [0.08, -0.34, -0.21, 0.12],
  [0.51, 0.4, 0.22, 0.47],
  [-0.28, -0.15, 0.05, -0.31],
];
</script>

<template>
  <HeatmapChart
    label="Quarterly change by region"
    color-scale="diverging"
    :min="-1"
    :max="1"
    :rows="rows"
    :columns="columns"
    :values="values"
    @cell-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Missing values",
      body: "A null cell is an outline, not a zero. It is announced as No data and stays empty in the hidden table.",
    },
    {
      title: "Diverging midpoint",
      body: "The diverging midpoint is 0 when the domain crosses 0. Otherwise it is the domain midpoint. Set `min` and `max` to fix the domain.",
    },
    {
      title: "Dense matrices",
      body: "Above 40000 cells the chart draws an evenly sampled preview. The visible summary states how many rows and columns are shown.",
    },
    {
      title: "Labels stay readable",
      body: "Row and column labels skip in dense matrices. Values are drawn only when the cells are large enough, and never at 200 by 200.",
    },
  ],
};
