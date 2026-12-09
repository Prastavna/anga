import type { DocsPage } from "../content.ts";

export const multiSelectPage: DocsPage = {
  slug: "multi-select",
  title: "MultiSelect",
  lede: "A combobox that selects several values, shows them as chips and filters a data option list.",
  intro: [
    "`anga-multi-select` keeps focus in a text input while a listbox shows the options. The listbox is a top-layer popover, so a dialog or a scrolling pane cannot clip it. Options are data, which keeps the listbox and `aria-activedescendant` in one shadow tree.",
    "Selected values render as chips with remove buttons. Typing filters the options by label or value. `max` stops further selections, and disabled options are skipped. The control participates in forms through `ElementInternals` and submits one FormData entry per selected value.",
  ],
  manifests: ["anga-multi-select"],
  demo: `<anga-multi-select
  label="Topics"
  hint="Pick any number of topics."
  placeholder="Search topics"
  max="3"
></anga-multi-select>`,
  setup: (root) => {
    const field = root.querySelector("anga-multi-select");
    if (!field) return;
    Object.assign(field, {
      options: [
        { value: "email", label: "Email", description: "Product news and release notes." },
        { value: "security", label: "Security", description: "Sign-in alerts and advisories." },
        { value: "research", label: "Research", description: "Occasional user interviews." },
        { value: "events", label: "Events", description: "Meetups and webinars." },
      ],
      values: ["research"],
    });
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `import "@prastavna/anga/web/multi-select";

<anga-multi-select
  name="topics"
  label="Topics"
  hint="Pick any number of topics."
  placeholder="Search topics"
></anga-multi-select>

<script>
  const field = document.querySelector("anga-multi-select");
  field.options = [
    { value: "email", label: "Email" },
    { value: "security", label: "Security" },
    { value: "research", label: "Research" },
  ];
  field.values = ["email"];

  field.addEventListener("change", (event) => {
    console.log(event.detail.values);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { MultiSelect } from "@prastavna/anga/react/multi-select";

const options = [
  { value: "email", label: "Email" },
  { value: "security", label: "Security" },
  { value: "research", label: "Research" },
];

export function TopicField() {
  const [values, setValues] = useState<string[]>(["email"]);

  return (
    <MultiSelect
      name="topics"
      label="Topics"
      hint="Pick any number of topics."
      options={options}
      values={values}
      onChange={(event) => setValues(event.detail.values)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { MultiSelect } from "@prastavna/anga/vue/multi-select";

const options = [
  { value: "email", label: "Email" },
  { value: "security", label: "Security" },
  { value: "research", label: "Research" },
];

const values = ref<string[]>(["email"]);
</script>

<template>
  <MultiSelect
    v-model="values"
    name="topics"
    label="Topics"
    hint="Pick any number of topics."
    :options="options"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Chips show the selection",
      body: "Each selected value renders as a chip. The remove button and Backspace on an empty input both update `values` and fire `change`.",
    },
    {
      title: "Filtering is built in",
      body: "The input filters options by label or value and fires `input` with the current query. The listbox stays open while you select, so you can pick several values in one pass.",
    },
    {
      title: "Form value is repeated",
      body: "The control submits one FormData entry per selected value under `name`, as native same-named checkboxes would. `required` means at least one value must be selected.",
    },
    {
      title: "Keyboard contract",
      body: "Arrow keys open and move, Enter toggles the active option, Home and End jump, Escape closes and Tab leaves the field. Disabled options are skipped.",
    },
  ],
};
