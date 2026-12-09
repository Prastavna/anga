import type { DocsPage } from "../content.ts";

const members = [
  { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
  { id: "grace", title: "Grace Hopper", description: "Admiral", meta: "Member" },
  { id: "katherine", title: "Katherine Johnson", description: "Mathematician", meta: "Member" },
];

export const listPage: DocsPage = {
  slug: "list",
  title: "List",
  lede: "A vertical list of rows with links, metadata and single or multiple selection.",
  intro: [
    "`anga-list` renders a native `<ul>`. A row with `href` becomes a link; a selectable row becomes a button. The platform supplies focus, activation and screen-reader semantics.",
    "`selectionMode` adds a native radio or checkbox per row and emits `select` with the selected ids. A disabled row stays visible but ignores activation.",
  ],
  manifests: ["anga-list"],
  demo: `<anga-list label="Members" selection-mode="multiple" bordered></anga-list>`,
  setup: (root) => {
    const element = root.querySelector("anga-list") as
      | (HTMLElement & { items: typeof members; selected: string[] })
      | null;
    if (element) {
      element.items = members;
      element.selected = ["ada"];
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `const list = document.createElement("anga-list");
list.label = "Members";
list.selectionMode = "multiple";
list.items = [
  { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
  { id: "grace", title: "Grace Hopper", description: "Admiral", meta: "Member" },
];
list.addEventListener("select", (event) => {
  list.selected = event.detail.selected;
});
document.body.append(list);`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { List } from "@prastavna/anga/react/list";

export function Members() {
  const [selected, setSelected] = useState<string[]>(["ada"]);

  return (
    <List
      label="Members"
      selectionMode="multiple"
      bordered
      selected={selected}
      onSelect={(event) => setSelected(event.detail.selected)}
      items={[
        { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
        { id: "grace", title: "Grace Hopper", description: "Admiral", meta: "Member" },
      ]}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { List } from "@prastavna/anga/vue/list";

const selected = ref<string[]>(["ada"]);
const items = [
  { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
  { id: "grace", title: "Grace Hopper", description: "Admiral", meta: "Member" },
];
</script>

<template>
  <List
    label="Members"
    selection-mode="multiple"
    bordered
    :selected="selected"
    :items="items"
    @select="selected = $event.detail.selected"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Links are links",
      body: "Give a row `href` when it navigates. The row becomes an anchor, so middle-click, copy-link and the browser history all work.",
    },
    {
      title: "Selection is data",
      body: "The element updates `selected` and emits `select`. Pass the array back when another view owns the state.",
    },
  ],
};
