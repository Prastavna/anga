import { defineManifest } from "../../core/manifest.ts";

export const disclosureManifest = defineManifest({
  tag: "anga-disclosure",
  name: "Disclosure",
  summary:
    "A collapsible section with a native details/summary trigger, for reasoning steps, trace details and advanced settings.",
  status: "experimental",
  props: [
    {
      name: "open",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the content is expanded.",
    },
    {
      name: "summary",
      type: "string",
      default: "Details",
      description: "Visible trigger text. The summary slot replaces it.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Blocks user toggling and removes the trigger from the tab order.",
    },
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "plain",
      description: "plain | bordered.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ open: boolean }",
      description: "Fired when the reader expands or collapses the section.",
    },
  ],
  slots: [
    { name: "summary", description: "Custom trigger content, replacing the summary prop." },
    { name: "(default)", description: "The content revealed when the section is open." },
  ],
  parts: [
    { name: "root", description: "The native details element." },
    { name: "trigger", description: "The native summary element." },
    { name: "icon", description: "The rotating chevron." },
    { name: "label", description: "The wrapper around the summary text and slot." },
    { name: "content", description: "The wrapper around the default slot." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Trigger text." },
    { name: "--anga-color-fg-muted", description: "Chevron colour." },
    { name: "--anga-color-border", description: "Bordered variant border." },
    { name: "--anga-color-bg", description: "Bordered variant surface." },
    { name: "--anga-border-width", description: "Bordered variant border weight." },
    { name: "--anga-radius-md", description: "Bordered variant corner radius." },
    { name: "--anga-space-2", description: "Gap between the chevron and label." },
    { name: "--anga-space-3", description: "Trigger and content padding." },
    { name: "--anga-font-size-sm", description: "Trigger text size." },
    { name: "--anga-focus-ring-width", description: "Focus ring width from the base styles." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour from the base styles." },
  ],
  a11y: {
    role: "group (native details/summary)",
    aria: ["aria-expanded (native summary)", "aria-disabled"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves focus to the summary trigger." },
      { keys: "Enter", action: "Toggles the section." },
      { keys: "Space", action: "Toggles the section." },
    ],
    notes: [
      "The trigger is a native summary element, so the expanded state and keyboard behaviour are the platform's.",
      "The content is hidden by the browser while closed; the element does not animate height.",
      "When disabled, the summary leaves the tab order, sets aria-disabled and blocks pointer and keyboard activation.",
      "change fires only for reader toggles; setting open programmatically does not emit it.",
    ],
  },
});
