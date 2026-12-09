import type { DocsPage } from "../content.ts";

export const splitButtonPage: DocsPage = {
  slug: "split-button",
  title: "SplitButton",
  lede: "A primary action with an attached menu of related actions.",
  intro: [
    "`anga-split-button` pairs a primary native button with a trigger that opens a menu of alternatives. The primary button emits a normal click; the menu emits `select` with the chosen value.",
    "The menu is a manual popover in the top layer, so it escapes scrolling panes and dialogs. The keyboard contract matches a menu button: ArrowDown opens, arrows move, Enter selects and Escape closes.",
  ],
  manifests: ["anga-split-button"],
  demo: `<anga-split-button label="Save" menu-label="More save options"></anga-split-button>`,
  setup: (root) => {
    const el = root.querySelector("anga-split-button") as
      | (HTMLElement & { items: Array<{ value: string; label: string; disabled?: boolean }> })
      | null;
    if (el) {
      el.items = [
        { value: "draft", label: "Save draft" },
        { value: "publish", label: "Publish" },
        { value: "archive", label: "Archive", disabled: true },
      ];
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `const button = document.querySelector("anga-split-button");
button.items = [
  { value: "draft", label: "Save draft" },
  { value: "publish", label: "Publish" },
];
button.addEventListener("select", (event) => {
  console.log(event.detail.value);
});`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { SplitButton } from "@prastavna/anga/react/split-button";

const items = [
  { value: "draft", label: "Save draft" },
  { value: "publish", label: "Publish" },
];

export function SaveMenu() {
  return (
    <SplitButton
      label="Save"
      menuLabel="More save options"
      items={items}
      onClick={() => save()}
      onSelect={(event) => run(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { SplitButton } from "@prastavna/anga/vue/split-button";

const items = [
  { value: "draft", label: "Save draft" },
  { value: "publish", label: "Publish" },
];
</script>

<template>
  <SplitButton
    label="Save"
    menu-label="More save options"
    :items="items"
    @click="save"
    @select="run($event.detail.value)"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "The primary action is a real click",
      body: "The primary button does not wrap the click in a custom event. Listen for the normal `click` so the component stays usable in arbitrary forms and toolbars.",
    },
    {
      title: "Loading blocks both halves",
      body: "`loading` sets `aria-busy` and disables the primary action and the menu trigger, so a pending save cannot be fired twice.",
    },
    {
      title: "Menu items are data",
      body: "Pass `items` as an array. Disabled items stay visible but are removed from the keyboard order and cannot be selected.",
    },
  ],
};
