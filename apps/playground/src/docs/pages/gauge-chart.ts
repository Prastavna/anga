import type { DocsPage } from "../content.ts";

export const gaugeChartPage: DocsPage = {
  slug: "gauge-chart",
  title: "GaugeChart",
  lede: "One KPI on a radial arc, with optional zones, a target marker and a value caption.",
  intro: [
    "`anga-gauge-chart` shows one value on an arc. The default arc runs from 220 to 500 degrees, clockwise from twelve o'clock, and leaves a gap at the bottom.",
    "The root is a `meter`, not an image. It exposes the clamped value, the domain and a full value sentence to assistive technology. The text stays upright in a right-to-left subtree; only the marks mirror.",
  ],
  manifests: ["anga-gauge-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-gauge-chart
    id="demo-gauge"
    label="Quarterly revenue"
    value-label="of the 120 target"
    format="currency"
    currency="USD"
    target="120"
  ></anga-gauge-chart>
  <anga-gauge-chart
    id="demo-gauge-zones"
    label="Service health"
    tick-count="7"
    start-angle="220"
    end-angle="500"
  ></anga-gauge-chart>
</div>`,
  setup: (root) => {
    const revenue = root.querySelector<HTMLElement & { value: number; zones: unknown[] }>(
      "#demo-gauge",
    );
    if (revenue) {
      revenue.value = 96;
      revenue.zones = [
        { from: 0, to: 60, tone: "danger", label: "Behind" },
        { from: 60, to: 100, tone: "pending", label: "Watch" },
        { from: 100, to: 120, tone: "gain", label: "On track" },
      ];
    }

    const health = root.querySelector<HTMLElement & { value: number }>("#demo-gauge-zones");
    if (health) health.value = 82;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-gauge-chart
  id="revenue"
  label="Quarterly revenue"
  value-label="of the 120 target"
  format="currency"
  currency="USD"
  target="120"
  tick-count="5"
></anga-gauge-chart>

<script type="module">
  const gauge = document.querySelector("#revenue");
  gauge.value = 96;
  gauge.zones = [
    { from: 0, to: 60, tone: "danger", label: "Behind" },
    { from: 60, to: 100, tone: "pending", label: "Watch" },
    { from: 100, to: 120, tone: "gain", label: "On track" },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { GaugeChart } from "@prastavna/anga/react/gauge-chart";

const zones = [
  { from: 0, to: 60, tone: "danger" as const, label: "Behind" },
  { from: 60, to: 100, tone: "pending" as const, label: "Watch" },
  { from: 100, to: 120, tone: "gain" as const, label: "On track" },
];

export function Revenue() {
  return (
    <GaugeChart
      label="Quarterly revenue"
      valueLabel="of the 120 target"
      value={96}
      max={120}
      format="currency"
      target={120}
      zones={zones}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { GaugeChart } from "@prastavna/anga/vue/gauge-chart";

const zones = [
  { from: 0, to: 60, tone: "danger", label: "Behind" },
  { from: 60, to: 100, tone: "pending", label: "Watch" },
  { from: 100, to: 120, tone: "gain", label: "On track" },
];
</script>

<template>
  <GaugeChart
    label="Quarterly revenue"
    value-label="of the 120 target"
    :value="96"
    :max="120"
    format="currency"
    :target="120"
    :zones="zones"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Domain and clamp",
      body: "A value outside `min`..`max` clamps to the nearest end. If `min` is not below `max`, the domain falls back to 0..100. A non-finite value is the empty state.",
    },
    {
      title: "Angles",
      body: "Angles are degrees, clockwise from twelve o'clock. A sweep above one turn is clamped to one turn. A reversed or tiny arc uses the default 220..500 arc, which leaves a gap at the bottom.",
    },
    {
      title: "Zones",
      body: "Zones are `{ from, to, tone?, color?, label? }`. Bounds clamp to the domain. Empty zones drop. The later zone wins an overlap, so an earlier zone can be split around it.",
    },
    {
      title: "Target",
      body: "`target` marks a second value on the arc. It clamps to the domain. Set `show-target` to false to keep the value but hide the marker.",
    },
    {
      title: "Meter semantics",
      body: "The root is a `meter` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and a full `aria-valuetext`. A visually hidden paragraph lists the zones for screen readers.",
    },
  ],
};
