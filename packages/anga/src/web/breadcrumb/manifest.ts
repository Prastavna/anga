import { defineManifest } from "../../core/manifest.ts";

export const breadcrumbManifest = defineManifest({
  tag: "anga-breadcrumb",
  name: "Breadcrumb",
  summary: "A navigation trail with links, a current page and optional collapsing.",
  status: "stable",
  props: [
    {
      name: "items",
      type: "array",
      attribute: false,
      description:
        "Trail items ({ label, href?, current? }). The last item, or the item with current, is the current page.",
    },
    {
      name: "label",
      type: "string",
      default: "Breadcrumb",
      description: "Accessible name for the navigation landmark.",
    },
    {
      name: "separator",
      type: "string",
      default: "/",
      description: "Text between two items.",
    },
    {
      name: "maxItems",
      type: "number",
      attribute: "max-items",
      default: 0,
      description: "Most items to show. 0 shows every item. The first and last item always stay.",
    },
  ],
  events: [],
  slots: [],
  parts: [
    { name: "root", description: "The navigation landmark." },
    { name: "list", description: "The ordered list of items." },
    { name: "item", description: "A list item." },
    { name: "link", description: "An item that links to another page." },
    { name: "current", description: "The current page item." },
    { name: "separator", description: "The text between two items." },
    { name: "ellipsis", description: "The mark that stands for hidden items." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Link and current text." },
    { name: "--anga-color-fg-muted", description: "Separator and plain text." },
    { name: "--anga-color-accent", description: "Link hover text." },
    { name: "--anga-radius-sm", description: "Link corner radius." },
    { name: "--anga-font-size-sm", description: "Trail text size." },
    { name: "--anga-space-1", description: "Gap between items and separator." },
    { name: "--anga-focus-ring-width", description: "Link focus ring width." },
    { name: "--anga-focus-ring-color", description: "Link focus ring colour." },
    { name: "--anga-focus-ring-offset", description: "Link focus ring offset." },
  ],
  a11y: {
    role: "navigation",
    aria: ["aria-label", "aria-current", "aria-hidden"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves focus between the links." },
      { keys: "Enter", action: "Follows the focused link." },
    ],
    notes: [
      "The root is a native nav with an aria-label. The trail is a native ordered list.",
      "An item with href renders a native link. The current item renders text with aria-current=page.",
      "Separators are aria-hidden and are not focusable.",
      "When maxItems is set, the middle collapses to an ellipsis. The first and last item always stay.",
    ],
  },
});
