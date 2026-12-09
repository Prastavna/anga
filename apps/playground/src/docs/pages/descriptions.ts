import type { DocsPage } from "../content.ts";

const items = [
  { label: "Name", value: "Ada Lovelace" },
  { label: "Role", value: "Engineer" },
  { label: "Location", value: "London" },
  { label: "Notes", value: "Wrote the first algorithm intended for a machine.", span: 2 },
];

export const descriptionsPage: DocsPage = {
  slug: "descriptions",
  title: "Descriptions",
  lede: "A description list in a fixed grid, with optional borders and column spans.",
  intro: [
    "`anga-descriptions` renders a native `<dl>` with one `<dt>` and `<dd>` pair per item. The list uses a CSS grid, so every pair lines up and a long value can span several columns.",
    "Set `columns` for the grid width and `span` on an item to make it wider. `bordered` turns each pair into a framed cell, which suits detail panels and summary strips.",
  ],
  manifests: ["anga-descriptions"],
  demo: `<anga-descriptions columns="2" bordered></anga-descriptions>`,
  setup: (root) => {
    const element = root.querySelector("anga-descriptions") as
      | (HTMLElement & { items: typeof items })
      | null;
    if (element) element.items = items;
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `const details = document.createElement("anga-descriptions");
details.label = "Details";
details.columns = 2;
details.bordered = true;
details.items = [
  { label: "Name", value: "Ada Lovelace" },
  { label: "Role", value: "Engineer" },
  { label: "Notes", value: "Long note", span: 2 },
];`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { Descriptions } from "@prastavna/anga/react/descriptions";

export function Details() {
  return (
    <Descriptions
      label="Details"
      columns={2}
      bordered
      items={[
        { label: "Name", value: "Ada Lovelace" },
        { label: "Role", value: "Engineer" },
        { label: "Notes", value: "Long note", span: 2 },
      ]}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { Descriptions } from "@prastavna/anga/vue/descriptions";

const items = [
  { label: "Name", value: "Ada Lovelace" },
  { label: "Role", value: "Engineer" },
  { label: "Notes", value: "Long note", span: 2 },
];
</script>

<template>
  <Descriptions label="Details" :columns="2" bordered :items="items" />
</template>`,
    },
  ],
  notes: [
    {
      title: "Terms stay visible",
      body: "The list always shows the term. A label on the list names the group; it does not replace the term.",
    },
    {
      title: "Span is clamped",
      body: "An item span cannot exceed `columns`. This keeps the grid valid when a consumer passes a large value.",
    },
  ],
};
