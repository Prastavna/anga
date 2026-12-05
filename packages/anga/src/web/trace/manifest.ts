import { defineManifest } from "../../core/manifest.ts";

export const traceManifest = defineManifest({
  tag: "anga-trace",
  name: "Trace",
  summary: "A labelled list of agent steps, each an <anga-trace-item>.",
  status: "experimental",
  props: [
    {
      name: "label",
      type: "string",
      default: "Agent trace",
      description: "Accessible name of the trace list.",
    },
  ],
  events: [],
  slots: [{ name: "", description: "(default) <anga-trace-item> children." }],
  parts: [{ name: "list", description: "The role=list wrapper." }],
  tokens: [
    { name: "--anga-trace-gap", description: "Gap between steps." },
    { name: "--anga-space-2", description: "Gap fallback." },
  ],
  a11y: {
    role: "list",
    aria: ["aria-label"],
    keyboard: [{ keys: "Managed by the items", action: "Tab reaches each step's summary." }],
    notes: [
      "The trace is a list; each anga-trace-item is a listitem.",
      "The container owns no state. Expanding, status and duration belong to the item.",
    ],
  },
});
