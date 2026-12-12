import type { DocsPage } from "../content.ts";

const budget = [
  {
    id: "product",
    label: "Product",
    children: [
      { id: "design", label: "Design", value: 24 },
      { id: "engineering", label: "Engineering", value: 48 },
      { id: "research", label: "Research", value: 10 },
    ],
  },
  {
    id: "sales",
    label: "Sales",
    children: [
      { id: "field", label: "Field", value: 30 },
      { id: "partners", label: "Partners", value: 18 },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    children: [
      { id: "support", label: "Support", value: 16 },
      { id: "cloud", label: "Cloud", value: 22 },
      { id: "office", label: "Office", value: 8 },
    ],
  },
];

export const treemapChartPage: DocsPage = {
  slug: "treemap-chart",
  title: "TreemapChart",
  lede: "Nested proportional tiles with parent headers and inline labels.",
  intro: [
    "`anga-treemap-chart` turns a `data` tree into nested rectangles. A node takes its own positive value, or the sum of its children. The area of every tile is proportional to that value.",
    "Set `depth` to control how many levels are visible. A parent with visible children draws a header band; its children fill the space below. The hidden table lists the visible leaves with their full path, value and share.",
  ],
  manifests: ["anga-treemap-chart"],
  demo: `<div class="docs-demo__grid">
  <anga-treemap-chart
    id="demo-treemap"
    label="Budget by team"
    interactive
    show-values
    height="320"
  ></anga-treemap-chart>
  <anga-treemap-chart
    id="demo-treemap-flat"
    label="Budget by department"
    depth="1"
    format="currency"
    show-values
    height="320"
  ></anga-treemap-chart>
</div>`,
  setup: (root) => {
    const nested = root.querySelector<HTMLElement & { data: unknown[] }>("#demo-treemap");
    const flat = root.querySelector<HTMLElement & { data: unknown[] }>("#demo-treemap-flat");
    if (nested) nested.data = budget;
    if (flat) flat.data = budget;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-treemap-chart id="budget" label="Budget by team" interactive show-values></anga-treemap-chart>

<script type="module">
  const chart = document.querySelector("#budget");
  chart.data = [
    {
      label: "Product",
      children: [
        { label: "Design", value: 24 },
        { label: "Engineering", value: 48 },
        { label: "Research", value: 10 },
      ],
    },
    {
      label: "Sales",
      children: [
        { label: "Field", value: 30 },
        { label: "Partners", value: 18 },
      ],
    },
  ];
  chart.addEventListener("node-select", (event) => {
    console.log(event.detail.path, event.detail.share);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { TreemapChart } from "@prastavna/anga/react/treemap-chart";
import type { TreemapNode } from "@prastavna/anga/web/treemap-chart";

const data: TreemapNode[] = [
  {
    label: "Product",
    children: [
      { label: "Design", value: 24 },
      { label: "Engineering", value: 48 },
      { label: "Research", value: 10 },
    ],
  },
  {
    label: "Sales",
    children: [
      { label: "Field", value: 30 },
      { label: "Partners", value: 18 },
    ],
  },
];

export function Budget() {
  return (
    <TreemapChart
      label="Budget by team"
      data={data}
      interactive
      showValues
      onNodeSelect={(event) => console.log(event.detail)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { TreemapChart } from "@prastavna/anga/vue/treemap-chart";
import type { TreemapNode } from "@prastavna/anga/web/treemap-chart";

const data: TreemapNode[] = [
  {
    label: "Product",
    children: [
      { label: "Design", value: 24 },
      { label: "Engineering", value: 48 },
      { label: "Research", value: 10 },
    ],
  },
  {
    label: "Sales",
    children: [
      { label: "Field", value: 30 },
      { label: "Partners", value: 18 },
    ],
  },
];
</script>

<template>
  <TreemapChart
    label="Budget by team"
    :data="data"
    interactive
    show-values
    @node-select="(detail) => console.log(detail)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Values",
      body: "A leaf uses its positive finite value. A parent uses its own value when set, otherwise the sum of its children. Zero, negative and non-finite leaves are dropped.",
    },
    {
      title: "Depth and padding",
      body: "`depth` accepts 1 to 4. Depth 1 shows the top-level nodes only. `padding` is the inner gap in pixels per level; a parent header reserves its own band above the children.",
    },
    {
      title: "Labels and colour",
      body: "A label is drawn only when it fits the tile, so text never overflows the host. A node with `color` wins, then `tone`, then the six series colours. Children inherit their parent colour.",
    },
    {
      title: "Table and keyboard",
      body: "The hidden table lists the first 200 visible leaves. In interactive mode one tab stop holds the chart; the arrow keys walk the leaves, Home and End jump, and Enter emits `node-select`.",
    },
  ],
};
