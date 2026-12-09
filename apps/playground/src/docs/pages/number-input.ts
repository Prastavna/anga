import type { DocsPage } from "../content.ts";

export const numberInputPage: DocsPage = {
  slug: "number-input",
  title: "Number input",
  lede: "A numeric field with locale formatting, bounds and optional stepper buttons.",
  intro: [
    '`anga-number-input` is a text field with `inputmode="decimal"` and `role="spinbutton"`. It lets the value be edited freely, then formats and clamps it when the change is committed.',
    "Use `min`, `max`, `step` and `precision` to define the numeric contract. `format` selects `decimal`, `integer` or `percent`; set `locale` and `currency` to control `Intl.NumberFormat`.",
  ],
  manifests: ["anga-number-input"],
  demo: `<div class="docs-demo__grid">
  <anga-number-input
    name="demo-quantity"
    label="Quantity"
    hint="Between 1 and 100."
    value="12"
    min="1"
    max="100"
    step="1"
    precision="0"
  ></anga-number-input>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-number-input
  name="quantity"
  label="Quantity"
  hint="Between 1 and 100."
  value="12"
  min="1"
  max="100"
  step="1"
></anga-number-input>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { NumberInput } from "@prastavna/anga/react/number-input";

export function QuantityField() {
  const [quantity, setQuantity] = useState(12);

  return (
    <NumberInput
      name="quantity"
      label="Quantity"
      hint="Between 1 and 100."
      min={1}
      max={100}
      step={1}
      value={quantity}
      onChange={(event) => setQuantity(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { NumberInput } from "@prastavna/anga/vue/number-input";

const quantity = ref(12);
</script>

<template>
  <NumberInput
    v-model="quantity"
    name="quantity"
    label="Quantity"
    hint="Between 1 and 100."
    :min="1"
    :max="100"
    :step="1"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Format on blur, not on every key",
      body: "While the field has focus the text is left alone so editing stays predictable. `Intl.NumberFormat` runs on blur and when the value is committed from a stepper or key press.",
    },
    {
      title: "Keyboard stepping",
      body: "Arrow keys step by `step`, Page keys by ten times `step`, and Home and End jump to `min` and `max`. The mouse wheel changes the value only when `allowWheel` is set.",
    },
    {
      title: "The form value is a string",
      body: "The element submits the numeric value as a string, matching a native number input. Empty input is allowed while editing; blur restores the clamped value.",
    },
  ],
};
