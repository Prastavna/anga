import { defineManifest } from "../../core/manifest.ts";

export const toasterManifest = defineManifest({
  tag: "anga-toaster",
  name: "Toaster",
  summary: "A fixed live region that queues, limits and removes toasts.",
  status: "stable",
  props: [
    {
      name: "position",
      type: "string",
      reflect: true,
      default: "bottom-end",
      description: "top-start | top-center | top-end | bottom-start | bottom-center | bottom-end.",
    },
    {
      name: "label",
      type: "string",
      default: "Notifications",
      description: "Accessible name for the live region.",
    },
    {
      name: "max",
      type: "number",
      default: 3,
      description: "Maximum number of visible toasts. The oldest is removed first.",
    },
  ],
  events: [],
  slots: [],
  parts: [
    { name: "root", description: "Layout wrapper." },
    { name: "region", description: "Fixed live region that holds the toasts." },
  ],
  tokens: [
    { name: "--anga-space-2", description: "Gap between toasts." },
    { name: "--anga-space-4", description: "Viewport inset." },
    { name: "--anga-toast-max-width", description: "Maximum region width." },
    { name: "--anga-toast-z-index", description: "Stacking order of the region." },
  ],
  a11y: {
    role: "region",
    aria: ["role=region", "aria-label"],
    keyboard: [],
    notes: [
      "The region is a landmark, not a live region of its own. Each anga-toast provides role=status or role=alert.",
      "The region is fixed to the viewport and does not scroll with the page.",
    ],
  },
});
