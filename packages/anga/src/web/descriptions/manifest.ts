import { defineManifest } from "../../core/manifest.ts";

export const descriptionsManifest = defineManifest({
  tag: "anga-descriptions",
  name: "Descriptions",
  summary: "A description list laid out in a fixed number of columns.",
  status: "experimental",
  props: [
    {
      name: "items",
      type: "array",
      attribute: false,
      description: "Term and description pairs ({ label, value, span? }).",
    },
    {
      name: "columns",
      type: "number",
      default: 2,
      description: "Number of columns in the grid.",
    },
    {
      name: "bordered",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Draws a border and padding around every item.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg",
    },
    {
      name: "label",
      type: "string",
      default: "Details",
      description: "Accessible name for the list.",
    },
  ],
  events: [],
  slots: [],
  parts: [
    { name: "root", description: "The description list." },
    { name: "item", description: "A term and description pair." },
    { name: "term", description: "The term." },
    { name: "description", description: "The value." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Item background when bordered." },
    { name: "--anga-color-border", description: "Item border when bordered." },
    { name: "--anga-color-fg", description: "Term text." },
    { name: "--anga-color-fg-muted", description: "Description text." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-radius-md", description: "Item corner radius." },
    { name: "--anga-space-2", description: "Gap between items and inside an item." },
    { name: "--anga-space-3", description: "Item padding when bordered." },
    { name: "--anga-font-size-sm", description: "Term and description text size." },
    { name: "--anga-font-size-lg", description: "Description text size at the large size." },
  ],
  a11y: {
    role: "description list",
    aria: ["aria-label"],
    keyboard: [],
    notes: [
      "Uses a native <dl> with <dt> and <dd>, so assistive technology announces the term and value relationship.",
      "The label attribute names the list; it does not replace the visible terms.",
    ],
  },
});
