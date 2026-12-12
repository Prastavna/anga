import type { DocsPage } from "../content.ts";

export const footprintChartPage: DocsPage = {
  slug: "footprint-chart",
  title: "FootprintChart",
  lede: "Bid and ask volume clusters at every price, with POC, value area and a profile.",
  intro: [
    "`anga-footprint-chart` draws one column per bar and one cell per price. In `bid-ask` mode each cell shows bid volume on the left and ask volume on the right. `delta` and `total` modes summarise the cell instead.",
    "The point of control is outlined, the value area is shaded from the POC outward, and the total volume profile sits in a side gutter. Pass `bars` as time and level data; the element merges duplicate times and prices and drops empty levels.",
    "Set `interactive` for a crosshair, a tooltip and keyboard navigation. The hidden table always carries the same numbers for assistive technology.",
  ],
  manifests: ["anga-footprint-chart"],
  demo: `<anga-footprint-chart
  id="demo-footprint"
  label="BTC-USD footprint"
  price-precision="2"
  mode="bid-ask"
  value-area="0.7"
  show-poc
  show-value-area
  show-profile
  interactive
></anga-footprint-chart>`,
  setup: (root) => {
    const chart = root.querySelector<HTMLElement & { bars: unknown[] }>("#demo-footprint");
    if (!chart) return;
    const start = Date.UTC(2026, 0, 5, 9, 30) / 1000;
    const bars = Array.from({ length: 32 }, (_, bar) => {
      const bias = Math.sin(bar / 4);
      const levels = Array.from({ length: 11 }, (_, level) => {
        if ((bar * 3 + level * 2) % 13 === 0) return null;
        const base = 2 + ((bar * 7 + level * 3) % 9) * 0.8;
        const skew = Math.round(bias * 3);
        return {
          price: 100 + (level - 5) * 0.25,
          bid: Math.max(0, Math.round((base + 2 - skew) * 10) / 10),
          ask: Math.max(0, Math.round((base + 2 + skew) * 10) / 10),
        };
      }).filter((level) => level !== null);
      return { time: start + bar * 60, levels };
    });
    chart.bars = bars;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-footprint-chart
  id="footprint"
  label="BTC-USD footprint"
  price-precision="2"
  mode="bid-ask"
  interactive
></anga-footprint-chart>

<script type="module">
  const chart = document.querySelector("#footprint");
  chart.bars = [
    {
      time: 1767605400,
      levels: [
        { price: 100.25, bid: 4.2, ask: 1.8 },
        { price: 100.0, bid: 2.6, ask: 5.1 },
        { price: 99.75, bid: 1.4, ask: 3.7 },
      ],
    },
    {
      time: 1767605460,
      levels: [
        { price: 100.25, bid: 1.1, ask: 3.9 },
        { price: 100.0, bid: 5.4, ask: 2.2 },
        { price: 99.75, bid: 2.8, ask: 2.8 },
      ],
    },
  ];

  chart.addEventListener("cell-select", (event) => {
    console.log(event.detail);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { FootprintChart } from "@prastavna/anga/react/footprint-chart";

const bars = [
  {
    time: 1767605400,
    levels: [
      { price: 100.25, bid: 4.2, ask: 1.8 },
      { price: 100.0, bid: 2.6, ask: 5.1 },
      { price: 99.75, bid: 1.4, ask: 3.7 },
    ],
  },
];

export function Cluster() {
  return (
    <FootprintChart
      label="BTC-USD footprint"
      bars={bars}
      pricePrecision={2}
      mode="bid-ask"
      valueArea={0.7}
      showPoc
      showValueArea
      showProfile
      interactive
      onCellSelect={(detail) => console.log(detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { FootprintChart } from "@prastavna/anga/vue/footprint-chart";

const bars = [
  {
    time: 1767605400,
    levels: [
      { price: 100.25, bid: 4.2, ask: 1.8 },
      { price: 100.0, bid: 2.6, ask: 5.1 },
      { price: 99.75, bid: 1.4, ask: 3.7 },
    ],
  },
];
</script>

<template>
  <FootprintChart
    label="BTC-USD footprint"
    :bars="bars"
    :price-precision="2"
    mode="bid-ask"
    :value-area="0.7"
    show-poc
    show-value-area
    show-profile
    interactive
    @cell-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Data shape",
      body: "A bar is `{ time, levels }` and a level is `{ price, bid?, ask? }`. Duplicate times merge their levels, duplicate prices merge their volume, and levels without positive volume are dropped.",
    },
    {
      title: "Point of control and value area",
      body: "The POC is the price with the highest total volume. On a tie the price nearest the bar mid wins. The value area grows from the POC toward the neighbour with the larger volume until `value-area` of the volume is covered.",
    },
    {
      title: "Modes",
      body: "`bid-ask` prints both sides. `delta` prints ask minus bid in gain or danger colours. `total` prints the summed volume. Every mode keeps a text label, so colour is never the only signal.",
    },
    {
      title: "Streaming",
      body: "Call `setBars(bars)`, `appendBar(bar)` or `updateBar(bar)` for a live feed. The SVG repaints on every update; the summary and the hidden table refresh at most every 250 ms.",
    },
    {
      title: "Direction",
      body: "In a right-to-left subtree every x is mirrored, so the price axis moves to the right and the profile to the left. The price rows keep their y order.",
    },
  ],
};
