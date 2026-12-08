import { defineManifest } from "../../core/manifest.ts";

export const skeletonManifest = defineManifest({
  tag: "anga-skeleton",
  name: "Skeleton",
  summary: "A placeholder shape shown while content loads.",
  status: "stable",
  props: [
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "rect",
      description: "text | rect | circle.",
    },
    {
      name: "animation",
      type: "string",
      reflect: true,
      default: "pulse",
      description: "pulse | wave | none. Reduced-motion preferences turn it off.",
    },
    {
      name: "width",
      type: "string",
      description: "Any CSS length. Defaults to the container width.",
    },
    { name: "height", type: "string", description: "Any CSS length. Defaults to the line height." },
  ],
  events: [],
  slots: [],
  parts: [{ name: "skeleton", description: "The placeholder surface." }],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Placeholder surface." },
    { name: "--anga-color-border", description: "Wave highlight and border." },
    { name: "--anga-radius-sm", description: "Rectangle radius." },
    { name: "--anga-radius-pill", description: "Circle radius." },
    { name: "--anga-font-size-sm", description: "Default text height." },
  ],
  a11y: {
    role: "none (aria-hidden)",
    aria: ["aria-hidden"],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [
      "The placeholder is hidden from assistive technology. Announce loading with a live region, aria-busy on the containing region, or a spinner with a label.",
      "Prefer a shape that matches the final content so the layout does not jump.",
    ],
  },
});
