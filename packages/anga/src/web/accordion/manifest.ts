import { defineManifest } from "../../core/manifest.ts";

export const accordionManifest = defineManifest({
  tag: "anga-accordion",
  name: "Accordion",
  summary: "A set of collapsible sections that opens one or many at a time.",
  status: "stable",
  props: [
    {
      name: "type",
      type: "string",
      reflect: true,
      default: "single",
      description: "single | multiple. Single keeps at most one item open.",
    },
    {
      name: "collapsible",
      type: "boolean",
      default: true,
      description: "In single mode, allows the open item to close.",
    },
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "change",
      description: "The open item value in single mode, or an array of values in multiple mode.",
    },
    {
      name: "label",
      type: "string",
      description: "Accessible name for the accordion wrapper.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string | string[] }",
      description: "Fired when the open items change.",
    },
  ],
  slots: [
    {
      name: "",
      description: "(default) <anga-accordion-item> children.",
    },
  ],
  parts: [{ name: "root", description: "The wrapper that manages the items." }],
  tokens: [
    { name: "--anga-color-fg", description: "Accordion text." },
    { name: "--anga-color-bg", description: "Accordion surface." },
    { name: "--anga-color-border", description: "Accordion border." },
    { name: "--anga-border-width", description: "Accordion border weight." },
    { name: "--anga-radius-md", description: "Accordion corner radius." },
    { name: "--anga-font-size-sm", description: "Accordion text size." },
  ],
  a11y: {
    role: "presentation",
    aria: ["aria-label"],
    keyboard: [
      { keys: "ArrowUp / ArrowDown", action: "Move between item triggers, wrapping." },
      { keys: "Home / End", action: "Move to the first or last enabled trigger." },
    ],
    notes: [
      "Single mode closes the open item when another item opens.",
      "Multiple mode keeps value as an array of open item values.",
    ],
  },
});
