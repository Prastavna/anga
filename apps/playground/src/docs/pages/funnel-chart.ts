import type { DocsPage } from "../content.ts";

const acquisition = [
  { id: "visit", label: "Visit", value: 12000, tone: "series-1" as const },
  { id: "signup", label: "Sign up", value: 4200, tone: "series-2" as const },
  { id: "activate", label: "Activate", value: 2600, tone: "series-3" as const },
  { id: "purchase", label: "Purchase", value: 1200, tone: "series-4" as const },
  { id: "repeat", label: "Repeat", value: 480, tone: "series-5" as const },
];

const checkout = [
  { label: "Cart", value: 800 },
  { label: "Address", value: 640 },
  { label: "Payment", value: 512 },
  { label: "Review", value: 410 },
  { label: "Order", value: 328 },
];

export const funnelChartPage: DocsPage = {
  slug: "funnel-chart",
  title: "FunnelChart",
  lede: "Proportional funnel stages with visible conversion rates.",
  intro: [
    "`anga-funnel-chart` draws stages from a `stages` array. The first stage sets the width reference, and every stage keeps author order. Each stage is a trapezoid that tapers into the next stage.",
    "Only positive finite values set a width. A zero value keeps a minimum visible size, so a stage never disappears from the shape. The share of the first stage and the conversion from the previous stage appear on the chart, in the tooltip and in the hidden table.",
  ],
  manifests: ["anga-funnel-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-funnel-chart id="demo-funnel" label="Acquisition funnel" height="340"></anga-funnel-chart>
  <anga-funnel-chart
    id="demo-funnel-horizontal"
    label="Checkout funnel"
    orientation="horizontal"
    height="240"
  ></anga-funnel-chart>
</div>`,
  setup: (root) => {
    const vertical = root.querySelector<HTMLElement & { stages: typeof acquisition }>(
      "#demo-funnel",
    );
    const horizontal = root.querySelector<HTMLElement & { stages: typeof checkout }>(
      "#demo-funnel-horizontal",
    );
    if (vertical) vertical.stages = acquisition;
    if (horizontal) horizontal.stages = checkout;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-funnel-chart id="acquisition" label="Acquisition funnel" height="340"></anga-funnel-chart>

<script type="module">
  const chart = document.querySelector("#acquisition");
  chart.stages = [
    { label: "Visit", value: 12000 },
    { label: "Sign up", value: 4200 },
    { label: "Activate", value: 2600 },
    { label: "Purchase", value: 1200 },
    { label: "Repeat", value: 480 },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { FunnelChart } from "@prastavna/anga/react/funnel-chart";

const stages = [
  { label: "Visit", value: 12000 },
  { label: "Sign up", value: 4200 },
  { label: "Activate", value: 2600 },
  { label: "Purchase", value: 1200 },
  { label: "Repeat", value: 480 },
];

export function Acquisition() {
  return (
    <FunnelChart
      label="Acquisition funnel"
      stages={stages}
      height={340}
      interactive
      onStageSelect={(event) => console.log(event.detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { FunnelChart } from "@prastavna/anga/vue/funnel-chart";

const stages = [
  { label: "Visit", value: 12000 },
  { label: "Sign up", value: 4200 },
  { label: "Activate", value: 2600 },
  { label: "Purchase", value: 1200 },
  { label: "Repeat", value: 480 },
];
</script>

<template>
  <FunnelChart
    label="Acquisition funnel"
    :stages="stages"
    :height="340"
    interactive
    @stage-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Author order",
      body: "Stages keep the order you pass. The first stage sets the width reference; later stages are compared with it and with the stage before them.",
    },
    {
      title: "Two conversions",
      body: "Each stage shows its share of the first stage and its conversion from the previous stage. The first stage reads as 100 percent on both.",
    },
    {
      title: "Narrow stages",
      body: "A stage width has a minimum, so a zero or very small value stays visible. `show-values` and `show-conversion` remove the text when a dense funnel needs less detail; the tooltip and table keep the numbers.",
    },
    {
      title: "Keyboard and pointer",
      body: "Set `interactive` for one tab stop, arrow-key movement, Enter to announce and select, and Escape to clear. A click on a stage fires `stage-select` with the share and conversion.",
    },
  ],
};
