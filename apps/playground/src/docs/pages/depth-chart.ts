import type { DocsPage } from "../content.ts";

export const depthChartPage: DocsPage = {
  slug: "depth-chart",
  title: "DepthChart",
  lede: "Cumulative bid and ask depth for an order book.",
  intro: [
    "`anga-depth-chart` draws cumulative bids on the left and asks on the right. Both sides share one quantity axis, so the shape is comparable.",
    "Pass `bids` and `asks` as price and size levels. The element sorts, accumulates and derives the mid and spread. `setBook` streams a new book without a full render.",
    "Set `heatmap` to chart the book history over time instead. Use `setBookHistory` or `appendBook` to add snapshots.",
  ],
  manifests: ["anga-depth-chart"],
  demo: `<anga-depth-chart
  id="demo-depth"
  label="BTC-USD order book"
  price-precision="2"
  quantity-precision="3"
  show-spread
></anga-depth-chart>`,
  setup: (root) => {
    const chart = root.querySelector<HTMLElement & { bids: unknown[]; asks: unknown[] }>(
      "#demo-depth",
    );
    if (!chart) return;
    const mid = 42_150.5;
    const bids = Array.from({ length: 40 }, (_, index) => ({
      price: mid - 0.5 - index * 0.5,
      size: Math.round((1 + ((index * 37) % 13) * 0.6) * 1000) / 1000,
    }));
    const asks = Array.from({ length: 40 }, (_, index) => ({
      price: mid + 0.5 + index * 0.5,
      size: Math.round((1 + ((index * 53) % 11) * 0.7) * 1000) / 1000,
    }));
    chart.bids = bids;
    chart.asks = asks;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-depth-chart id="book" label="BTC-USD order book" price-precision="2" quantity-precision="3"></anga-depth-chart>

<script type="module">
  const chart = document.querySelector("#book");
  chart.bids = [
    { price: 42150.0, size: 1.24 },
    { price: 42149.5, size: 2.10 },
  ];
  chart.asks = [
    { price: 42151.0, size: 0.86 },
    { price: 42151.5, size: 1.42 },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { DepthChart } from "@prastavna/anga/react/depth-chart";

const bids = [
  { price: 42150.0, size: 1.24 },
  { price: 42149.5, size: 2.10 },
];
const asks = [
  { price: 42151.0, size: 0.86 },
  { price: 42151.5, size: 1.42 },
];

export function Book() {
  return (
    <DepthChart
      label="BTC-USD order book"
      bids={bids}
      asks={asks}
      pricePrecision={2}
      quantityPrecision={3}
      showSpread
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { DepthChart } from "@prastavna/anga/vue/depth-chart";

const bids = [
  { price: 42150.0, size: 1.24 },
  { price: 42149.5, size: 2.10 },
];
const asks = [
  { price: 42151.0, size: 0.86 },
  { price: 42151.5, size: 1.42 },
];
</script>

<template>
  <DepthChart
    label="BTC-USD order book"
    :bids="bids"
    :asks="asks"
    :price-precision="2"
    :quantity-precision="3"
    show-spread
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "One cumulative axis",
      body: "Two independent quantity axes would make the shallower side look deep. Both sides share one axis.",
    },
    {
      title: "Streaming",
      body: "Call `setBook(bids, asks)` for a live feed. Paths paint once per animation frame; the summary and table refresh at most every 250 ms.",
    },
    {
      title: "Crossed book",
      body: "If the best bid is at or above the best ask, the book is crossed. The spread display clamps to zero and the summary flags the condition.",
    },
    {
      title: "Book heatmap",
      body: 'Set `heatmap` and push snapshots with `setBookHistory([...])` or `appendBook({ bids, asks })`. `heatmap-mode="size"` uses the raw level size; `"cumulative"` sums each side from the best price. `history-limit` caps the retained snapshots.',
    },
    {
      title: "Heatmap reading",
      body: "Time runs along the bottom and price along the side. Bids use the up colour and asks the down colour. The legend gives numeric size ticks, and the summary names the strongest level and the newest mid, so colour is not the only cue.",
    },
  ],
};
