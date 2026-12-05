import { defineManifest } from "../../core/manifest.ts";

export const traceItemManifest = defineManifest({
  tag: "anga-trace-item",
  name: "TraceItem",
  summary:
    "One step in an <anga-trace>: status, title, duration and an optional expandable detail.",
  status: "experimental",
  props: [
    {
      name: "title",
      type: "string",
      default: "",
      description: "Step title. The title slot replaces it.",
    },
    {
      name: "status",
      type: "string",
      reflect: true,
      default: "done",
      description: "pending | running | done | error.",
    },
    {
      name: "duration",
      type: "string",
      default: "",
      description: "Duration or timing label, such as `1.2s`.",
    },
    {
      name: "open",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the detail is expanded.",
    },
    {
      name: "collapsible",
      type: "boolean",
      reflect: true,
      default: true,
      description: "Use an inner disclosure. Set the property to false for a static row.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Blocks expansion when collapsible.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ open: boolean }",
      description: "Fired when the reader expands or collapses the detail.",
    },
  ],
  slots: [
    { name: "title", description: "Custom title content, replacing the title prop." },
    { name: "", description: "(default) Detail content revealed when expanded." },
  ],
  parts: [
    { name: "item", description: "The status, title and duration row." },
    { name: "status", description: "Status icon plus its visually hidden label." },
    { name: "title", description: "The title wrapper." },
    { name: "duration", description: "The duration label, when set." },
    { name: "content", description: "The detail body." },
  ],
  tokens: [
    { name: "--anga-font-size-sm", description: "Title size." },
    { name: "--anga-font-size-xs", description: "Duration size." },
    { name: "--anga-color-fg", description: "Title text." },
    { name: "--anga-color-fg-muted", description: "Pending and duration text." },
    { name: "--anga-color-pending", description: "Running status." },
    { name: "--anga-color-gain", description: "Done status." },
    { name: "--anga-color-danger", description: "Error status." },
    { name: "--anga-space-2", description: "Gap in the row." },
    { name: "--anga-space-3", description: "Static row padding." },
  ],
  a11y: {
    role: "listitem",
    aria: ["aria-expanded (via the inner disclosure summary)"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Move focus to the step summary." },
      { keys: "Enter / Space", action: "Expand or collapse the detail." },
    ],
    notes: [
      "The status icon is decorative; the status word is visually hidden inside the row.",
      "When collapsible, a native details/summary handles the expansion and aria-expanded.",
      "With collapsible=false the row is static and the detail is not shown.",
      "The host sets role=listitem when it connects, so the trace list stays semantic.",
    ],
  },
});
