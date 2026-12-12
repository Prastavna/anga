import type { DocsPage } from "../content.ts";

export const pieChartPage: DocsPage = {
  slug: "pie-chart",
  title: "PieChart",
  lede: "Pie and donut charts with a legend and a data table.",
  intro: [
    "`anga-pie-chart` draws one pie or donut from a `data` array. Set `inner-radius` between 0 and 0.95 for a donut.",
    "Each legend item is a real button. The arcs are decorative for assistive technology; the hidden table carries the exact values and shares.",
  ],
  manifests: ["anga-pie-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-pie-chart
    id="demo-pie"
    label="Portfolio allocation"
    inner-radius="0.6"
    center-label="Portfolio"
  ></anga-pie-chart>
  <anga-pie-chart
    id="demo-pie-plain"
    label="Traffic sources"
    start-angle="0"
  ></anga-pie-chart>
</div>`,
  setup: (root) => {
    const donut = root.querySelector<HTMLElement & { data: unknown[] }>("#demo-pie");
    const pie = root.querySelector<HTMLElement & { data: unknown[] }>("#demo-pie-plain");
    if (donut) {
      donut.data = [
        { id: "equities", label: "Equities", value: 42, tone: "series-1" },
        { id: "bonds", label: "Bonds", value: 28, tone: "series-2" },
        { id: "cash", label: "Cash", value: 18, tone: "series-3" },
        { id: "crypto", label: "Crypto", value: 12, tone: "series-4" },
      ];
    }
    if (pie) {
      pie.data = [
        { label: "Organic", value: 54, tone: "series-1" },
        { label: "Paid", value: 26, tone: "series-2" },
        { label: "Referral", value: 12, tone: "series-3" },
        { label: "Other", value: 8, tone: "muted" },
      ];
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-pie-chart id="allocation" label="Portfolio allocation" inner-radius="0.6" center-label="Portfolio"></anga-pie-chart>

<script type="module">
  const chart = document.querySelector("#allocation");
  chart.data = [
    { label: "Equities", value: 42, tone: "series-1" },
    { label: "Bonds", value: 28, tone: "series-2" },
    { label: "Cash", value: 18, tone: "series-3" },
    { label: "Crypto", value: 12, tone: "series-4" },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { PieChart } from "@prastavna/anga/react/pie-chart";

const data = [
  { label: "Equities", value: 42, tone: "series-1" as const },
  { label: "Bonds", value: 28, tone: "series-2" as const },
  { label: "Cash", value: 18, tone: "series-3" as const },
  { label: "Crypto", value: 12, tone: "series-4" as const },
];

export function Allocation() {
  return (
    <PieChart
      label="Portfolio allocation"
      data={data}
      innerRadius={0.6}
      centerLabel="Portfolio"
      onSliceToggle={(event) => console.log(event.detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { PieChart } from "@prastavna/anga/vue/pie-chart";

const data = [
  { label: "Equities", value: 42, tone: "series-1" },
  { label: "Bonds", value: 28, tone: "series-2" },
  { label: "Cash", value: 18, tone: "series-3" },
  { label: "Crypto", value: 12, tone: "series-4" },
];
</script>

<template>
  <PieChart
    label="Portfolio allocation"
    :data="data"
    :inner-radius="0.6"
    center-label="Portfolio"
    @slice-toggle="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Positives only",
      body: "A pie cannot encode a negative value. Negative and zero values stay in the legend and table but have no arc.",
    },
    {
      title: "Too many slices",
      body: "Set `max-slices` to keep the largest slices and merge the tail into an Other slice.",
    },
    {
      title: "Legend is the control",
      body: "Legend buttons toggle a slice. The arc is decorative; the table is the exact-value path.",
    },
  ],
};
