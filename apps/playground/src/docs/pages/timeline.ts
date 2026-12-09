import type { DocsPage } from "../content.ts";

export const timelinePage: DocsPage = {
  slug: "timeline",
  title: "Timeline",
  lede: "A chronological list of events with status markers, times and connecting lines.",
  intro: [
    "`anga-timeline` renders an ordered list from `items`. Each event has a marker, a title, an optional description and an optional time. A time becomes a native `<time>` element.",
    "The `status` value colours the marker: `default`, `success`, `warning` or `danger`. The event text stays the source of truth, so the meaning does not depend on colour alone.",
  ],
  manifests: ["anga-timeline"],
  demo: `<anga-timeline id="demo-timeline" label="Activity"></anga-timeline>`,
  setup: (root) => {
    const timeline = root.querySelector<HTMLElement & { items: unknown[] }>("#demo-timeline");
    if (!timeline) return;
    timeline.items = [
      {
        id: "a",
        title: "Created",
        description: "Project created",
        time: "09:30",
        status: "success",
      },
      { id: "b", title: "Updated", time: "10:15", status: "warning" },
      {
        id: "c",
        title: "Deploy failed",
        description: "The build stopped at the type check.",
        time: "10:42",
        status: "danger",
      },
    ];
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-timeline id="activity" label="Activity"></anga-timeline>

<script type="module">
  document.querySelector("#activity").items = [
    {
      id: "a",
      title: "Created",
      description: "Project created",
      time: "09:30",
      status: "success",
    },
    { id: "b", title: "Updated", time: "10:15", status: "warning" },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { Timeline } from "@prastavna/anga/react/timeline";
import type { TimelineItem } from "@prastavna/anga/web/timeline";

const items: TimelineItem[] = [
  {
    id: "a",
    title: "Created",
    description: "Project created",
    time: "09:30",
    status: "success",
  },
  { id: "b", title: "Updated", time: "10:15", status: "warning" },
];

export function Activity() {
  return <Timeline label="Activity" items={items} dense />;
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { Timeline } from "@prastavna/anga/vue/timeline";

const items = [
  {
    id: "a",
    title: "Created",
    description: "Project created",
    time: "09:30",
    status: "success",
  },
  { id: "b", title: "Updated", time: "10:15", status: "warning" },
];
</script>

<template>
  <Timeline label="Activity" :items="items" dense />
</template>`,
    },
  ],
  notes: [
    {
      title: "Items are data",
      body: "`items` is a property of `{ id, title, description?, time?, status? }` objects. It has no attribute form.",
    },
    {
      title: "Ordered list",
      body: "The events are a native ordered list. The marker is decorative; the title and description carry the event.",
    },
    {
      title: "Dense layout",
      body: "`dense` tightens the space between events and reduces the text size. The last event keeps its line node and hides it with CSS.",
    },
  ],
};
