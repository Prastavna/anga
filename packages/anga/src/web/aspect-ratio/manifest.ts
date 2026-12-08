import { defineManifest } from "../../core/manifest.ts";

export const aspectRatioManifest = defineManifest({
  tag: "anga-aspect-ratio",
  name: "AspectRatio",
  summary: "A wrapper that holds a fixed width-to-height ratio.",
  status: "stable",
  props: [
    {
      name: "ratio",
      type: "number",
      default: 1.7777778,
      description: "Width divided by height.",
    },
    {
      name: "fit",
      type: "string",
      reflect: true,
      default: "cover",
      description: "cover | contain. Sets object-fit on the slotted media.",
    },
  ],
  events: [],
  slots: [{ name: "(default)", description: "Image, video or other media to fit." }],
  parts: [{ name: "root", description: "The ratio box." }],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Empty box surface." },
    { name: "--anga-radius-sm", description: "Box corner radius." },
  ],
  a11y: {
    role: "none",
    aria: [],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: ["The wrapper adds no role. Give the slotted media its own alt text or label."],
  },
});
