import type { DocsPage } from "../content.ts";

export const tourPage: DocsPage = {
  slug: "tour",
  title: "Tour",
  lede: "A non-modal guided tour that anchors each step to an element on the page.",
  intro: [
    "`anga-tour` follows `steps` as a sequence of `{ target, title, description?, placement? }` objects. Each `target` is a CSS selector; the panel is positioned against the first match with the shared floating helper.",
    "The panel is a non-modal dialog in the top layer. It does not trap focus or lock scroll. Focus moves into the panel when it opens and returns to the previous element when it closes. `Escape` closes, `ArrowRight` and `ArrowLeft` move between steps while focus is inside, and the final button emits `complete`.",
  ],
  manifests: ["anga-tour"],
  demo: `<div class="docs-demo__grid">
  <button id="demo-tour-target" type="button">Start the tour</button>
  <anga-tour id="demo-tour" label="Tour"></anga-tour>
  <output id="demo-tour-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
  setup: (root) => {
    const tour = root.querySelector<
      HTMLElement & { steps: unknown[]; open: boolean; index: number }
    >("#demo-tour");
    const start = root.querySelector<HTMLButtonElement>("#demo-tour-target");
    const output = root.querySelector<HTMLOutputElement>("#demo-tour-status");
    if (!tour || !start) return;

    tour.steps = [
      {
        target: "#demo-tour-target",
        title: "Start here",
        description: "The tour anchors to the element that opened it.",
        placement: "bottom-start",
      },
      {
        target: "#demo-tour-target",
        title: "Move forward",
        description: "Use Next, the arrow keys, or Escape to leave.",
      },
    ];

    start.addEventListener("click", () => {
      tour.index = 0;
      tour.open = true;
    });

    tour.addEventListener("close", (event) => {
      const { reason } = (event as CustomEvent<{ reason: string }>).detail;
      if (output) output.textContent = `Closed: ${reason}.`;
    });
    tour.addEventListener("complete", () => {
      if (output) output.textContent = "Tour complete.";
    });
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<button id="start-tour" type="button">Start the tour</button>
<anga-tour id="tour" label="Tour"></anga-tour>

<script type="module">
  const tour = document.querySelector("#tour");
  tour.steps = [
    { target: "#start-tour", title: "Start here", placement: "bottom-start" },
    { target: "#start-tour", title: "Move forward" },
  ];

  document.querySelector("#start-tour").addEventListener("click", () => {
    tour.index = 0;
    tour.open = true;
  });

  tour.addEventListener("complete", () => console.log("Tour complete"));
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useRef, useState } from "react";
import { Tour } from "@prastavna/anga/react/tour";

const steps = [
  { target: "#start-tour", title: "Start here", placement: "bottom-start" },
  { target: "#start-tour", title: "Move forward" },
];

export function Onboarding() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const anchor = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button id="start-tour" ref={anchor} type="button" onClick={() => setOpen(true)}>
        Start the tour
      </button>
      <Tour
        label="Tour"
        steps={steps}
        open={open}
        index={index}
        onChange={(event) => setIndex(event.detail.index)}
        onClose={() => setOpen(false)}
        onComplete={() => setOpen(false)}
      />
    </>
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { Tour } from "@prastavna/anga/vue/tour";

const open = ref(false);
const index = ref(0);
const steps = [
  { target: "#start-tour", title: "Start here", placement: "bottom-start" },
  { target: "#start-tour", title: "Move forward" },
];
</script>

<template>
  <button id="start-tour" type="button" @click="open = true">Start the tour</button>
  <Tour
    label="Tour"
    :steps="steps"
    :open="open"
    :index="index"
    @change="index = $event.detail.index"
    @close="open = false"
    @complete="open = false"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Steps are data",
      body: "`steps` is a property of `{ target, title, description?, placement? }` objects. A target is a CSS selector, so keep it unique on the page.",
    },
    {
      title: "Non-modal on purpose",
      body: 'The panel has `role="dialog"` and `aria-modal="false"`. The page stays usable, and focus is not trapped. Use a dialog when the task must block everything else.',
    },
    {
      title: "Missing target",
      body: "When a selector matches nothing, the panel centres itself and the arrow is hidden. The element does not throw when the Popover API is unavailable.",
    },
  ],
};
