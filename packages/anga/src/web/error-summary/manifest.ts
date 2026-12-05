import { defineManifest } from "../../core/manifest.ts";

export const errorSummaryManifest = defineManifest({
  tag: "anga-error-summary",
  name: "ErrorSummary",
  summary: "A focusable alert that lists invalid fields and moves focus to the one you pick.",
  status: "stable",
  props: [
    {
      name: "errors",
      type: "array",
      attribute: false,
      description:
        "Invalid controls from validateForm(form): ({ label, message, name?, element? }). Renders nothing while empty.",
    },
    {
      name: "heading",
      type: "string",
      default: "Please fix the following:",
      description: "Heading announced with the summary.",
    },
  ],
  events: [],
  slots: [],
  parts: [
    { name: "summary", description: "The alert container." },
    { name: "heading", description: "The summary heading." },
    { name: "list", description: "The list of invalid fields." },
    { name: "item", description: "One list item." },
    { name: "link", description: "The button that focuses its field." },
  ],
  tokens: [
    { name: "--anga-color-danger", description: "Border accent." },
    { name: "--anga-color-bg-subtle", description: "Summary background." },
    { name: "--anga-color-fg", description: "Heading and link text." },
    { name: "--anga-color-fg-muted", description: "Validation message text." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-radius-md", description: "Corner radius." },
    { name: "--anga-space-1", description: "Gap between list items." },
    { name: "--anga-space-2", description: "Gap inside the summary." },
    { name: "--anga-space-3", description: "Summary padding." },
    { name: "--anga-space-4", description: "List indentation." },
    { name: "--anga-font-size-sm", description: "Heading and link text size." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
  ],
  a11y: {
    role: "alert",
    aria: ["aria-labelledby"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves between the summary's field links." },
      { keys: "Enter / Space", action: "Focuses the field named by the link." },
    ],
    notes: [
      "The summary renders nothing until `errors` is non-empty. Adding errors turns it into an alert, so assistive technology announces the message without moving focus.",
      "Call `summary.focus()` after a failed submit to move keyboard focus to the summary. Activating an entry moves focus to the control that failed, which is the pattern the WAI form-validation guidance recommends.",
      "Use a `novalidate` form so the submit handler runs and `validateForm(form)` can render the summary. Without it the browser blocks submission before the handler.",
    ],
  },
});
