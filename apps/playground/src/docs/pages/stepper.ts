import type { DocsPage } from "../content.ts";

export const stepperPage: DocsPage = {
  slug: "stepper",
  title: "Stepper",
  lede: "An ordered progress sequence for multi-step tasks, with a panel for the active step.",
  intro: [
    '`anga-stepper` renders an ordered list of steps. The active step is the `value` id, or the first enabled step when the value names nothing. It marks that step with `aria-current="step"`.',
    "Set `clickable` to turn each step into a native button. `linear` prevents jumping past the first incomplete step, so the reader can go back but not skip ahead. Put the content for the active step in the default slot.",
  ],
  manifests: ["anga-stepper"],
  demo: `<div class="docs-demo__grid">
  <anga-stepper id="demo-stepper" label="Checkout" value="two">
    <p>Where should we deliver the order?</p>
  </anga-stepper>
  <output id="demo-stepper-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
  setup: (root) => {
    const stepper = root.querySelector<HTMLElement & { steps: unknown[]; value: string }>(
      "#demo-stepper",
    );
    if (!stepper) return;
    stepper.steps = [
      { id: "one", label: "Cart", description: "Review" },
      { id: "two", label: "Address", description: "Where" },
      { id: "three", label: "Pay", description: "Card" },
    ];
    const output = root.querySelector<HTMLOutputElement>("#demo-stepper-status");
    stepper.addEventListener("change", (event) => {
      const { value } = (event as CustomEvent<{ value: string }>).detail;
      stepper.value = value;
      if (output) output.textContent = `Active step: ${value}.`;
    });
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-stepper id="checkout" label="Checkout" value="two">
  <p>Where should we deliver the order?</p>
</anga-stepper>

<script type="module">
  const stepper = document.querySelector("#checkout");
  stepper.steps = [
    { id: "one", label: "Cart", description: "Review" },
    { id: "two", label: "Address", description: "Where" },
    { id: "three", label: "Pay", description: "Card" },
  ];
  stepper.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { Stepper } from "@prastavna/anga/react/stepper";

const steps = [
  { id: "one", label: "Cart", description: "Review" },
  { id: "two", label: "Address", description: "Where" },
  { id: "three", label: "Pay", description: "Card" },
];

export function Checkout() {
  const [value, setValue] = useState("two");

  return (
    <Stepper
      label="Checkout"
      steps={steps}
      value={value}
      onChange={(event) => setValue(event.detail.value)}
    >
      <p>Where should we deliver the order?</p>
    </Stepper>
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { Stepper } from "@prastavna/anga/vue/stepper";

const steps = [
  { id: "one", label: "Cart", description: "Review" },
  { id: "two", label: "Address", description: "Where" },
  { id: "three", label: "Pay", description: "Card" },
];
const value = ref("two");
</script>

<template>
  <Stepper v-model="value" label="Checkout" :steps="steps">
    <p>Where should we deliver the order?</p>
  </Stepper>
</template>`,
    },
  ],
  notes: [
    {
      title: "Steps are data",
      body: "`steps` is a property of `{ id, label, description?, disabled? }` objects. It has no attribute form, so assign it from script or pass it as a prop in React or Vue.",
    },
    {
      title: "Linear order",
      body: "With `linear`, the steps after the first incomplete one are disabled. The first incomplete step is the next enabled step after the active one.",
    },
    {
      title: "Vertical layout",
      body: '`orientation="vertical"` stacks the list and puts the panel beside it. The same list remains an ordered list for assistive technology.',
    },
  ],
};
