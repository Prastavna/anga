import type { DocsPage } from "../content.ts";

export const maskedInputPage: DocsPage = {
  slug: "masked-input",
  title: "MaskedInput",
  lede: "A formatted text field for phone numbers, codes and other fixed-shape values.",
  intro: [
    "`anga-masked-input` applies a mask while the reader types. Literal characters are inserted automatically, the caret stays near the same logical position, and pasted text is formatted before it reaches the value.",
    "The mask syntax is small: `9` accepts a digit, `A` a letter, `S` an alphanumeric and `*` any character. Everything else is a literal. `value` and the events carry the formatted string; `unmask` decides whether FormData receives the formatted value or only the entered characters.",
  ],
  manifests: ["anga-masked-input"],
  demo: `<div class="docs-demo__grid">
  <anga-masked-input
    name="demo-phone"
    label="Phone"
    mask="999-999-9999"
    value="555-123-4567"
    hint="US format. Literals are added as you type."
  ></anga-masked-input>
  <anga-masked-input
    name="demo-code"
    label="Booking code"
    mask="AA-99-SS"
    placeholder="AB-12-CD"
    hint="Two letters, two digits, two more characters."
  ></anga-masked-input>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-masked-input
  name="phone"
  label="Phone"
  mask="999-999-9999"
  hint="US format."
></anga-masked-input>

<script type="module">
  const field = document.querySelector("anga-masked-input");
  field.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { MaskedInput } from "@prastavna/anga/react/masked-input";

export function PhoneField() {
  const [phone, setPhone] = useState("");

  return (
    <MaskedInput
      name="phone"
      label="Phone"
      mask="999-999-9999"
      hint="US format."
      value={phone}
      onChange={(event) => setPhone(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { MaskedInput } from "@prastavna/anga/vue/masked-input";

const phone = ref("");
</script>

<template>
  <MaskedInput
    v-model="phone"
    name="phone"
    label="Phone"
    mask="999-999-9999"
    hint="US format."
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Mask tokens",
      body: "`9` is a digit, `A` a letter, `S` an alphanumeric and `*` any character. Every other character is a literal and is inserted for the reader. Characters that no token accepts are rejected.",
    },
    {
      title: "Formatted or raw form data",
      body: "`value` and both events use the formatted string. With `unmask` at its default of `true`, FormData receives only the entered characters; set `unmask` to `false` to submit the literals as well.",
    },
    {
      title: "Paste and caret",
      body: "A paste is formatted at the current selection rather than appended, and the caret is restored after each reformat. Backspace and Delete reformat the remaining characters.",
    },
  ],
};
