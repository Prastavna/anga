import type { DocsPage } from "../content.ts";

export const buttonGroupPage: DocsPage = {
  slug: "button-group",
  title: "ButtonGroup",
  lede: "A labelled row or column of buttons that can share one border.",
  intro: [
    "`anga-button-group` is layout and semantics only: it gives its buttons one accessible name and, when attached, removes the seams between them.",
    "The children stay real `anga-button` elements. Every button keeps its variant, size, loading state and form behaviour.",
  ],
  manifests: ["anga-button-group"],
  demo: `<div class="docs-demo__grid">
  <anga-button-group label="Save actions">
    <anga-button>Save</anga-button>
    <anga-button variant="outline">Save draft</anga-button>
  </anga-button-group>
  <anga-button-group label="Navigation" orientation="vertical">
    <anga-button variant="secondary">Previous</anga-button>
    <anga-button variant="secondary">Next</anga-button>
  </anga-button-group>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-button-group label="Save actions">
  <anga-button>Save</anga-button>
  <anga-button variant="outline">Save draft</anga-button>
</anga-button-group>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { ButtonGroup } from "@prastavna/anga/react/button-group";
import { Button } from "@prastavna/anga/react/button";

export function SaveActions() {
  return (
    <ButtonGroup label="Save actions">
      <Button>Save</Button>
      <Button variant="outline">Save draft</Button>
    </ButtonGroup>
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ButtonGroup } from "@prastavna/anga/vue/button-group";
import { Button } from "@prastavna/anga/vue/button";
</script>

<template>
  <ButtonGroup label="Save actions">
    <Button>Save</Button>
    <Button variant="outline">Save draft</Button>
  </ButtonGroup>
</template>`,
    },
  ],
  notes: [
    {
      title: "Attached is a layout choice",
      body: "`attached` joins the borders and removes the inner corner radii. Set `attached` to false when the buttons should read as separate actions.",
    },
    {
      title: "One name for the set",
      body: "The `label` becomes the accessible name of the group. Keep it short and describe the set, not the first button.",
    },
  ],
};
