import type { DocsPage } from "../content.ts";

const presets = ["#3366ff", "#ff3366", "#22c55e", "#f59e0b"];

export const colorPickerPage: DocsPage = {
  slug: "color-picker",
  title: "ColorPicker",
  lede: "A colour field with a native picker, preset swatches and a formatted text value.",
  intro: [
    '`anga-color-picker` pairs a swatch with a text input. The swatch opens a top-layer panel that contains a native `<input type="color">` and the preset list, so every platform keeps its own picker.',
    "The value submits as a string through `ElementInternals`. `format` changes how the text input shows the value, while a typed hex colour is always accepted.",
  ],
  manifests: ["anga-color-picker"],
  demo: `<div class="docs-demo__grid">
  <anga-color-picker
    label="Brand"
    value="#3366ff"
    hint="Used for links and primary actions."
  ></anga-color-picker>
  <anga-color-picker
    label="Accent"
    value="#ff3366"
    format="rgb"
    error="This colour is not approved."
    invalid
  ></anga-color-picker>
</div>`,
  setup: (root) => {
    for (const element of root.querySelectorAll("anga-color-picker")) {
      (element as HTMLElement & { presets: string[] }).presets = presets;
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-color-picker
  name="brand"
  label="Brand"
  value="#3366ff"
  hint="Used for links and primary actions."
></anga-color-picker>

<script>
  const picker = document.querySelector("anga-color-picker");
  picker.presets = ["#3366ff", "#ff3366", "#22c55e"];
  picker.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { ColorPicker } from "@prastavna/anga/react/color-picker";

export function BrandColor() {
  const [color, setColor] = useState("#3366ff");

  return (
    <ColorPicker
      name="brand"
      label="Brand"
      value={color}
      presets={["#3366ff", "#ff3366", "#22c55e"]}
      hint="Used for links and primary actions."
      onChange={(event) => setColor(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { ColorPicker } from "@prastavna/anga/vue/color-picker";

const color = ref("#3366ff");
const presets = ["#3366ff", "#ff3366", "#22c55e"];
</script>

<template>
  <ColorPicker
    v-model="color"
    name="brand"
    label="Brand"
    :presets="presets"
    hint="Used for links and primary actions."
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Hex is the value",
      body: "The element stores a hex string. `format` affects only the text input, so the same value works in every format.",
    },
    {
      title: "Top layer panel",
      body: "The panel uses the Popover API. It escapes scroll containers and dialogs, and Escape returns focus to the swatch.",
    },
  ],
};
