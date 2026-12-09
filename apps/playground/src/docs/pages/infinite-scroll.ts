import type { DocsPage } from "../content.ts";

export const infiniteScrollPage: DocsPage = {
  slug: "infinite-scroll",
  title: "InfiniteScroll",
  lede: "Fires load when a sentinel approaches the viewport, with a manual fallback for keyboard and assistive technology users.",
  intro: [
    "`anga-infinite-scroll` observes a sentinel inside its shadow root. When the sentinel comes within `threshold` pixels of the viewport, or of the scroll container named by `root`, the element dispatches `load` once.",
    "The component never fetches. Your handler sets `loading`, appends the next page, then clears `loading`. The guard resets on that transition, so the same page cannot be requested twice. The sentinel also holds a plain button, so loading remains possible without `IntersectionObserver`.",
  ],
  manifests: ["anga-infinite-scroll"],
  demo: `<anga-infinite-scroll label="Load more" threshold="200">
  <div class="docs-stack">
    <p>Row 1</p>
    <p>Row 2</p>
    <p>Row 3</p>
  </div>
</anga-infinite-scroll>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `import "@prastavna/anga/web/infinite-scroll";

const feed = document.querySelector("anga-infinite-scroll");

feed.addEventListener("load", async () => {
  feed.loading = true;
  const page = await fetch("/api/rows").then((response) => response.json());
  renderRows(page);
  feed.loading = false;
});`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { InfiniteScroll } from "@prastavna/anga/react/infinite-scroll";

export function Feed() {
  const [rows, setRows] = useState(["Row 1"]);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const page = await fetch("/api/rows").then((response) => response.json());
    setRows((current) => [...current, ...page]);
    setLoading(false);
  }

  return (
    <InfiniteScroll loading={loading} loadingText="Loading rows" onLoad={load}>
      {rows.map((row) => (
        <p key={row}>{row}</p>
      ))}
    </InfiniteScroll>
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { InfiniteScroll } from "@prastavna/anga/vue/infinite-scroll";

const rows = ref(["Row 1"]);
const loading = ref(false);

async function load() {
  loading.value = true;
  const page = await fetch("/api/rows").then((response) => response.json());
  rows.value = [...rows.value, ...page];
  loading.value = false;
}
</script>

<template>
  <InfiniteScroll :loading="loading" loading-text="Loading rows" @load="load">
    <p v-for="row in rows" :key="row">{{ row }}</p>
  </InfiniteScroll>
</template>`,
    },
  ],
  notes: [
    {
      title: "The consumer owns loading",
      body: "The element reports that a load is needed; it does not request data. Keep `loading` true until the page is rendered, then set it false to re-arm the sentinel.",
    },
    {
      title: "A real button in the sentinel",
      body: "Without `IntersectionObserver`, or when a reader prefers explicit control, the sentinel button requests the same `load` event. It is disabled while loading or when the component is disabled.",
    },
    {
      title: "Announced once",
      body: 'The status uses `role="status"` and `aria-live="polite"`, and is hidden when idle. A screen reader therefore hears `loadingText` only when a load starts.',
    },
  ],
};
