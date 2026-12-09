import type { DocsPage } from "../content.ts";

const items = `[
  {
    id: "src",
    label: "src",
    children: [
      { id: "app", label: "app.ts" },
      { id: "styles", label: "styles.css" },
    ],
  },
  { id: "readme", label: "README.md" },
  { id: "license", label: "LICENSE", disabled: true },
]`;

export const treePage: DocsPage = {
  slug: "tree",
  title: "Tree",
  lede: "A hierarchical list with expandable branches, roving focus and single or multiple selection.",
  intro: [
    "`anga-tree` renders the whole hierarchy from the `items` array inside one shadow root. That keeps focus, ids and the ARIA relationship between a parent and its children in one tree, so keyboard navigation needs no cross-root references.",
    "Pass `expanded` and `selected` to control the initial state. The element updates both arrays and reports `expand` and `select`, so a framework wrapper can keep them in sync. `selectionMode` accepts `single`, `multiple` and `none`.",
  ],
  manifests: ["anga-tree"],
  demo: `<anga-tree label="Files" selection-mode="multiple" show-lines></anga-tree>`,
  setup: (root) => {
    const tree = root.querySelector("anga-tree") as
      | (HTMLElement & {
          label: string;
          items: unknown;
          expanded: string[];
          selected: string[];
        })
      | null;
    if (!tree) return;
    tree.items = [
      {
        id: "src",
        label: "src",
        children: [
          { id: "app", label: "app.ts" },
          { id: "styles", label: "styles.css" },
        ],
      },
      { id: "readme", label: "README.md" },
      { id: "license", label: "LICENSE", disabled: true },
    ];
    tree.expanded = ["src"];
    tree.selected = ["app"];
    tree.addEventListener("select", (event) => {
      const detail = (event as CustomEvent<{ selected: string[] }>).detail;
      tree.label = `Files, ${detail.selected.length} selected`;
    });
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `import "@prastavna/anga/web/tree";

const tree = document.querySelector("anga-tree");
tree.items = ${items};
tree.selectionMode = "multiple";
tree.expanded = ["src"];
tree.selected = ["app"];

tree.addEventListener("select", (event) => {
  console.log(event.detail.selected);
});
tree.addEventListener("expand", (event) => {
  console.log(event.detail.id, event.detail.expanded);
});`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { Tree } from "@prastavna/anga/react/tree";

export function FileTree() {
  const [expanded, setExpanded] = useState(["src"]);
  const [selected, setSelected] = useState(["app"]);

  return (
    <Tree
      label="Files"
      selectionMode="multiple"
      items={${items}}
      expanded={expanded}
      selected={selected}
      onExpand={(event) => setExpanded(event.detail.expanded
        ? [...expanded, event.detail.id]
        : expanded.filter((id) => id !== event.detail.id))}
      onSelect={(event) => setSelected(event.detail.selected)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { Tree } from "@prastavna/anga/vue/tree";

const expanded = ref(["src"]);
const selected = ref(["app"]);
const items = ref(${items});
</script>

<template>
  <Tree
    label="Files"
    selection-mode="multiple"
    :items="items"
    :expanded="expanded"
    :selected="selected"
    @expand="(event) => (expanded = event.detail.expanded
      ? [...expanded, event.detail.id]
      : expanded.filter((id) => id !== event.detail.id))"
    @select="(event) => (selected = event.detail.selected)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "One tab stop, many items",
      body: "The tree uses a roving tabindex. Tab enters on the focused item; the arrow keys then move between visible items, so a long tree never floods the page tab order.",
    },
    {
      title: "Branches are data",
      body: "Children render as nested `group` elements with `aria-level`, `aria-setsize` and `aria-posinset`. Disabled items keep their place in the set but are skipped by navigation.",
    },
    {
      title: "Expanders are decorative",
      body: "The expander span is hidden from assistive technology. `aria-expanded` lives on the treeitem, and Right/Left on the focused item do the same job as a click.",
    },
  ],
};
