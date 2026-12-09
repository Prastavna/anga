import type { DocsPage } from "../content.ts";

export const avatarGroupPage: DocsPage = {
  slug: "avatar-group",
  title: "AvatarGroup",
  lede: "A compact row of avatars with a +N overflow badge.",
  intro: [
    "`anga-avatar-group` shows a bounded set of `anga-avatar` elements and summarises the rest. The group is decorative context around real avatars; each avatar keeps its own accessible name.",
    "`max` controls how many avatars are visible. `total` sets the real member count; leave it at zero to use the length of `items`.",
  ],
  manifests: ["anga-avatar-group"],
  demo: `<anga-avatar-group label="Project members" max="3" total="8" size="md"></anga-avatar-group>`,
  setup: (root) => {
    const el = root.querySelector("anga-avatar-group") as
      | (HTMLElement & { items: Array<{ name: string }> })
      | null;
    if (el) {
      el.items = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }];
    }
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-avatar-group label="Project members" max="3" total="8"></anga-avatar-group>

<script>
  const group = document.querySelector("anga-avatar-group");
  group.items = [
    { name: "Ada Lovelace" },
    { name: "Grace Hopper" },
    { name: "Alan Turing" },
  ];
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { AvatarGroup } from "@prastavna/anga/react/avatar-group";

const people = [
  { name: "Ada Lovelace" },
  { name: "Grace Hopper" },
  { name: "Alan Turing" },
];

export function Members() {
  return <AvatarGroup label="Project members" items={people} max={3} total={8} />;
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { AvatarGroup } from "@prastavna/anga/vue/avatar-group";

const people = [
  { name: "Ada Lovelace" },
  { name: "Grace Hopper" },
  { name: "Alan Turing" },
];
</script>

<template>
  <AvatarGroup label="Project members" :items="people" :max="3" :total="8" />
</template>`,
    },
  ],
  notes: [
    {
      title: "Overflow is announced",
      body: "The +N badge has its own `aria-label`, such as 3 more, so assistive technology does not read the plus sign as literal text.",
    },
    {
      title: "Total is separate from items",
      body: "Pass every visible avatar in `items` and the full count in `total`. The badge is `total - max`, which lets a large member list stay small without fetching every avatar.",
    },
  ],
};
