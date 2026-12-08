import { defineManifest } from "../../core/manifest.ts";

export const navigationMenuManifest = defineManifest({
  tag: "anga-navigation-menu",
  name: "NavigationMenu",
  summary: "A horizontal navigation bar with roving focus and one open panel at a time.",
  status: "stable",
  props: [
    {
      name: "label",
      type: "string",
      default: "Main",
      description: "Accessible name for the navigation landmark.",
    },
    {
      name: "delay",
      type: "number",
      default: 150,
      description: "Hover delay in milliseconds before an item panel opens.",
    },
  ],
  events: [],
  slots: [
    {
      name: "",
      description: "(default) <anga-navigation-menu-item> children.",
    },
  ],
  parts: [
    { name: "root", description: "The nav landmark." },
    { name: "list", description: "The list that holds the items." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Item text." },
    { name: "--anga-font-size-sm", description: "Item text size." },
    { name: "--anga-space-1", description: "Gap between items." },
  ],
  a11y: {
    role: "navigation / list",
    aria: ["aria-label"],
    keyboard: [
      {
        keys: "ArrowLeft / ArrowRight",
        action: "Move between item triggers, wrapping at both ends.",
      },
      { keys: "Home / End", action: "Move to the first or last enabled trigger." },
    ],
    notes: [
      "Only one item panel stays open. Opening an item closes the others.",
      "Disabled items are skipped by the roving focus order.",
    ],
  },
});
