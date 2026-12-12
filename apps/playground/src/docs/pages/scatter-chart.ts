import type { DocsPage } from "../content.ts";

export const scatterChartPage: DocsPage = {
  slug: "scatter-chart",
  title: "ScatterChart",
  lede: "Two-variable points with groups and size encoding.",
  intro: [
    "`anga-scatter-chart` plots `points` on quantitative x and y axes. `size` encodes a third value by area, not radius.",
    "The chart changes its rendering tier with point count: circles, then one path per group, then a density grid. Set `interactive` for a keyboard cursor and tooltip.",
  ],
  manifests: ["anga-scatter-chart"],
  demo: `<anga-scatter-chart
  id="demo-scatter"
  label="Spend and revenue"
  x-label="Spend"
  y-label="Revenue"
  show-grid
  interactive
></anga-scatter-chart>`,
  setup: (root) => {
    const chart = root.querySelector<HTMLElement & { points: unknown[]; groups: unknown[] }>(
      "#demo-scatter",
    );
    if (!chart) return;
    chart.points = [
      { id: "p1", label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
      { id: "p2", label: "Borealis", x: 28, y: 52, size: 60, group: "Stable" },
      { id: "p3", label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
      { id: "p4", label: "Delta", x: 64, y: 71, size: 90, group: "Watch" },
      { id: "p5", label: "Ember", x: 83, y: 44, size: 10, group: "Watch" },
      { id: "p6", label: "Fjord", x: 55, y: 30, size: 48, group: "Stable" },
      { id: "p7", label: "Glacier", x: 71, y: 62, size: 72, group: "Watch" },
      { id: "p8", label: "Harbor", x: 22, y: 77, size: 25, group: "Stable" },
    ];
    chart.groups = [
      { name: "Stable", tone: "series-1" },
      { name: "Watch", tone: "series-3" },
    ];
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-scatter-chart id="spend" label="Spend and revenue" x-label="Spend" y-label="Revenue" interactive></anga-scatter-chart>

<script type="module">
  const chart = document.querySelector("#spend");
  chart.points = [
    { label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
    { label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
  ];
  chart.groups = [
    { name: "Stable", tone: "series-1" },
    { name: "Watch", tone: "series-3" },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { ScatterChart } from "@prastavna/anga/react/scatter-chart";

const points = [
  { label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
  { label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
];
const groups = [
  { name: "Stable", tone: "series-1" as const },
  { name: "Watch", tone: "series-3" as const },
];

export function Spend() {
  return (
    <ScatterChart
      label="Spend and revenue"
      xLabel="Spend"
      yLabel="Revenue"
      points={points}
      groups={groups}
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
import { ScatterChart } from "@prastavna/anga/vue/scatter-chart";

const points = [
  { label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
  { label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
];
const groups = [
  { name: "Stable", tone: "series-1" },
  { name: "Watch", tone: "series-3" },
];
</script>

<template>
  <ScatterChart
    label="Spend and revenue"
    x-label="Spend"
    y-label="Revenue"
    :points="points"
    :groups="groups"
    interactive
    @point-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Size uses area",
      body: "A radius that doubles would imply four times the area. The element encodes size by area, so the visual ratio is honest.",
    },
    {
      title: "Dense data",
      body: "Above `max-points`, the chart bins points into a grid. Hover and keyboard navigation work on the visible tier.",
    },
    {
      title: "Groups",
      body: "Declare groups for colour and legend order. Point groups that are not declared are added automatically.",
    },
  ],
};
