import type { DocsPage } from "../content.ts";

const operating = [
  { id: "revenue", label: "Revenue", value: 1200, type: "increase" as const },
  { id: "cost", label: "Cost", value: -420, type: "decrease" as const },
  { id: "marketing", label: "Marketing", value: -180, type: "decrease" as const },
  { id: "operating", label: "Operating", value: 0, type: "total" as const },
  { id: "refund", label: "Refund", value: -60, type: "decrease" as const },
];

const cash = [
  { label: "Opening", value: 480 },
  { label: "Sales", value: 260 },
  { label: "Costs", value: -190 },
  { label: "Tax", value: -70 },
  { label: "Closing", value: 0, type: "total" as const },
];

export const waterfallChartPage: DocsPage = {
  slug: "waterfall-chart",
  title: "WaterfallChart",
  lede: "Running totals with increases, decreases and totals.",
  intro: [
    "`anga-waterfall-chart` draws bars from an `items` array. The running total starts at zero. An increase adds its absolute value, a decrease subtracts it, and a total draws a full bar from zero to the running total without changing it.",
    "A missing `type` is inferred from the sign. The domain always includes zero, so a negative running total keeps the baseline inside the plot. Connectors join consecutive bars at the shared running total.",
  ],
  manifests: ["anga-waterfall-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-waterfall-chart id="demo-waterfall" label="Operating result" height="320"></anga-waterfall-chart>
  <anga-waterfall-chart id="demo-waterfall-cash" label="Cash flow" height="280"></anga-waterfall-chart>
</div>`,
  setup: (root) => {
    const first = root.querySelector<HTMLElement & { items: typeof operating }>("#demo-waterfall");
    const second = root.querySelector<HTMLElement & { items: typeof cash }>("#demo-waterfall-cash");
    if (first) first.items = operating;
    if (second) second.items = cash;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-waterfall-chart id="result" label="Operating result" height="320"></anga-waterfall-chart>

<script type="module">
  const chart = document.querySelector("#result");
  chart.items = [
    { label: "Revenue", value: 1200, type: "increase" },
    { label: "Cost", value: -420, type: "decrease" },
    { label: "Marketing", value: -180, type: "decrease" },
    { label: "Operating", value: 0, type: "total" },
    { label: "Refund", value: -60, type: "decrease" },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { WaterfallChart } from "@prastavna/anga/react/waterfall-chart";

const items = [
  { label: "Revenue", value: 1200, type: "increase" },
  { label: "Cost", value: -420, type: "decrease" },
  { label: "Marketing", value: -180, type: "decrease" },
  { label: "Operating", value: 0, type: "total" },
  { label: "Refund", value: -60, type: "decrease" },
] as const;

export function OperatingResult() {
  return (
    <WaterfallChart
      label="Operating result"
      items={[...items]}
      height={320}
      interactive
      onBarSelect={(event) => console.log(event.detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { WaterfallChart } from "@prastavna/anga/vue/waterfall-chart";

const items = [
  { label: "Revenue", value: 1200, type: "increase" },
  { label: "Cost", value: -420, type: "decrease" },
  { label: "Marketing", value: -180, type: "decrease" },
  { label: "Operating", value: 0, type: "total" },
  { label: "Refund", value: -60, type: "decrease" },
];
</script>

<template>
  <WaterfallChart
    label="Operating result"
    :items="items"
    :height="320"
    interactive
    @bar-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Running total",
      body: "The running total starts at zero. A total keeps the current value, so the bars after it continue from the same level.",
    },
    {
      title: "Signs and types",
      body: "A missing type comes from the sign. An explicit decrease always subtracts the absolute value, even when the value is written as a positive number.",
    },
    {
      title: "Negative totals",
      body: "The y domain covers every start and end value and always includes zero. A running total below zero keeps the baseline visible inside the plot.",
    },
    {
      title: "Keyboard and pointer",
      body: "Set `interactive` for one tab stop, arrow-key movement, Enter to announce and select, and Escape to clear. A click on a bar fires `bar-select` with the type, start and end totals.",
    },
  ],
};
