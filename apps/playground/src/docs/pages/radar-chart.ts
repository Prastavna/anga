import type { DocsPage } from "../content.ts";

export const radarChartPage: DocsPage = {
  slug: "radar-chart",
  title: "RadarChart",
  lede: "Multi-axis profiles with one polygon per series.",
  intro: [
    "`anga-radar-chart` plots `series` on three or more `axes`, clockwise from the top. Each value sits on its own spoke and the ring levels show the value domain.",
    "Set `interactive` for a keyboard cursor. The arrow keys move between axes and Up and Down change the active series. A hidden table gives every exact value.",
  ],
  manifests: ["anga-radar-chart"],
  demo: `<anga-radar-chart
  id="demo-radar"
  label="Team profile"
  interactive
></anga-radar-chart>`,
  setup: (root) => {
    const chart = root.querySelector<HTMLElement & { axes: string[]; series: unknown[] }>(
      "#demo-radar",
    );
    if (!chart) return;
    chart.axes = ["Speed", "Quality", "Cost", "Reach", "Support", "Focus"];
    chart.series = [
      {
        id: "current",
        name: "Current",
        data: [80, 70, 60, 90, 75, 85],
        tone: "series-1",
      },
      {
        id: "target",
        name: "Target",
        data: [90, 85, 75, 95, 85, 90],
        tone: "series-2",
        dashed: true,
      },
    ];
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-radar-chart id="profile" label="Team profile" interactive></anga-radar-chart>

<script type="module">
  const chart = document.querySelector("#profile");
  chart.axes = ["Speed", "Quality", "Cost", "Reach", "Support", "Focus"];
  chart.series = [
    { name: "Current", data: [80, 70, 60, 90, 75, 85] },
    { name: "Target", data: [90, 85, 75, 95, 85, 90], dashed: true },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { RadarChart } from "@prastavna/anga/react/radar-chart";

const axes = ["Speed", "Quality", "Cost", "Reach", "Support", "Focus"];
const series = [
  { id: "current", name: "Current", data: [80, 70, 60, 90, 75, 85] },
  { id: "target", name: "Target", data: [90, 85, 75, 95, 85, 90], dashed: true },
];

export function Profile() {
  return (
    <RadarChart
      label="Team profile"
      axes={axes}
      series={series}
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
import { RadarChart } from "@prastavna/anga/vue/radar-chart";

const axes = ["Speed", "Quality", "Cost", "Reach", "Support", "Focus"];
const series = [
  { id: "current", name: "Current", data: [80, 70, 60, 90, 75, 85] },
  { id: "target", name: "Target", data: [90, 85, 75, 95, 85, 90], dashed: true },
];
</script>

<template>
  <RadarChart
    label="Team profile"
    :axes="axes"
    :series="series"
    interactive
    @point-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Axis order",
      body: "Axes run clockwise from the top. Keep the order stable across data updates so a profile stays comparable.",
    },
    {
      title: "Hidden series",
      body: "A legend toggle hides a series and removes it from the domain. Show it again to restore its values.",
    },
    {
      title: "Gaps and limits",
      body: "Null values stay as gaps. The chart draws at most 24 axes and 12 series, and fewer than three axes show the empty state.",
    },
  ],
};
