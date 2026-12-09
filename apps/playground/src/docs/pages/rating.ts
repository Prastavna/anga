import type { DocsPage } from "../content.ts";

export const ratingPage: DocsPage = {
  slug: "rating",
  title: "Rating",
  lede: "A star rating built on a native radio group with form participation.",
  intro: [
    "`anga-rating` renders one native radio per star, so selection, form submission and validation follow the platform. The radios are visually hidden behind two SVG marks, one empty and one filled.",
    "The value is a number. Zero means no rating and submits nothing; a required rating needs at least one star. When the field is optional, clicking the current star clears it.",
  ],
  manifests: ["anga-rating"],
  demo: `<div class="docs-demo__grid">
  <anga-rating label="Rating" name="rating" value="3" hint="Pick a value from one to five."></anga-rating>
  <anga-rating label="Read only" value="4" readonly></anga-rating>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-rating
  label="Rating"
  name="rating"
  value="3"
  max="5"
  hint="Pick a value from one to five."
></anga-rating>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { Rating } from "@prastavna/anga/react/rating";

export function Review() {
  const [rating, setRating] = useState(3);

  return (
    <Rating
      label="Rating"
      name="rating"
      value={rating}
      hint="Pick a value from one to five."
      onChange={(event) => setRating(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { Rating } from "@prastavna/anga/vue/rating";

const rating = ref(3);
</script>

<template>
  <Rating
    v-model="rating"
    label="Rating"
    name="rating"
    hint="Pick a value from one to five."
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Native radios, visible stars",
      body: "The radio inputs stay in the accessibility tree and in the form. Only the visual mark is replaced, so arrow keys, Space and form reset keep working.",
    },
    {
      title: "Clearing is opt-in",
      body: "`allow-clear` is on by default. Clicking the current star clears an optional rating; `required` turns clearing off, because a required field must keep at least one star.",
    },
    {
      title: "Readonly still submits",
      body: "In readonly mode the stars render as a non-interactive image, but the value remains in the form data.",
    },
  ],
};
