import type { DocsPage } from "../content.ts";

export const timeInputPage: DocsPage = {
  slug: "time-input",
  title: "TimeInput",
  lede: "A native time field with the house chrome, a clear button and real form submission.",
  intro: [
    '`anga-time-input` keeps a native `<input type="time">` inside its shadow root. The browser owns the picker, the HH:MM value, the keyboard model and the step behaviour, while the element supplies the label, hint and error contract shared by every form control.',
    "Use `min`, `max` and `step` exactly as on the native input: `step` is in seconds, so the default of 60 allows whole minutes. The element is form-associated, so the value reaches FormData and native validation even though the input sits in a shadow tree.",
  ],
  manifests: ["anga-time-input"],
  demo: `<div class="docs-demo__grid">
  <anga-time-input
    name="demo-start"
    label="Start time"
    hint="Office hours are 08:00 to 18:00."
    value="09:30"
    min="08:00"
    max="18:00"
    step="60"
    clearable
  ></anga-time-input>
  <anga-time-input
    name="demo-end"
    label="End time"
    hint="Rounded to the minute."
    value="17:00"
    min="08:00"
    max="18:00"
    required
  ></anga-time-input>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-time-input
  name="start"
  label="Start time"
  hint="Office hours are 08:00 to 18:00."
  value="09:30"
  min="08:00"
  max="18:00"
  step="60"
></anga-time-input>

<script type="module">
  const field = document.querySelector("anga-time-input");
  field.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { TimeInput } from "@prastavna/anga/react/time-input";

export function StartTimeField() {
  const [time, setTime] = useState("09:30");

  return (
    <TimeInput
      name="start"
      label="Start time"
      hint="Office hours are 08:00 to 18:00."
      value={time}
      min="08:00"
      max="18:00"
      step={60}
      onChange={(event) => setTime(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { TimeInput } from "@prastavna/anga/vue/time-input";

const time = ref("09:30");
</script>

<template>
  <TimeInput
    v-model="time"
    name="start"
    label="Start time"
    hint="Office hours are 08:00 to 18:00."
    min="08:00"
    max="18:00"
    :step="60"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Native time input",
      body: "The picker, the value format and the keyboard interaction belong to the platform. The element never reformats the string, so `value` is exactly what the native input holds.",
    },
    {
      title: "Step is seconds",
      body: "`step` follows the native meaning. Leave it at 60 for whole minutes; a larger value restricts the picker to that interval and makes native validation report a step mismatch.",
    },
    {
      title: "Clear and reset",
      body: "`clearable` adds a button that empties the field and fires `input` and `change` with an empty value. `formResetCallback` restores the value captured from the markup.",
    },
  ],
};
