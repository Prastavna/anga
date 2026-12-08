import { defineManifest } from "../../core/manifest.ts";

export const scrollAreaManifest = defineManifest({
  tag: "anga-scroll-area",
  name: "ScrollArea",
  summary: "A focusable, natively scrolling region with styled scrollbars.",
  status: "stable",
  props: [
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "vertical",
      description: "vertical | horizontal | both. The axes the viewport scrolls.",
    },
    {
      name: "scrollbar",
      type: "string",
      reflect: true,
      default: "auto",
      description: "auto | always | hidden. hidden keeps native scrolling.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description: "Accessible name of the scroll region.",
    },
    {
      name: "tabindex",
      type: "number",
      default: 0,
      description: "Tab index of the scroll region. Use -1 to remove it from the tab order.",
    },
  ],
  events: [],
  slots: [{ name: "", description: "(default) The scrollable content." }],
  parts: [
    { name: "root", description: "Outer clipping wrapper." },
    { name: "viewport", description: "The natively scrolling, focusable region." },
  ],
  tokens: [
    { name: "--anga-scrollbar-size", description: "Thickness of the styled scrollbar." },
    { name: "--anga-scrollbar-thumb", description: "Scrollbar thumb colour." },
    { name: "--anga-scrollbar-track", description: "Scrollbar track colour." },
    { name: "--anga-scrollbar-radius", description: "Scrollbar thumb radius." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
    { name: "--anga-focus-ring-offset", description: "Focus ring offset." },
  ],
  a11y: {
    role: "region",
    aria: ["aria-label", "tabindex"],
    keyboard: [
      {
        keys: "Arrow keys / PageUp / PageDown / Home / End",
        action: "Scroll the focused region with native overflow.",
      },
      { keys: "Tab", action: "Moves focus into and out of the region." },
    ],
    notes: [
      "Native scrolling is kept: the viewport is a real overflow container, not a simulated scrollbar.",
      "scrollbar=hidden removes the visual scrollbar but keeps wheel, touch and keyboard scrolling.",
    ],
  },
});
