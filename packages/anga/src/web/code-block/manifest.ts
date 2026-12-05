import { defineManifest } from "../../core/manifest.ts";

export const codeBlockManifest = defineManifest({
  tag: "anga-code-block",
  name: "CodeBlock",
  summary:
    "A code surface with an optional filename, language label and copy action. Syntax highlighting stays app-side.",
  status: "experimental",
  props: [
    {
      name: "code",
      type: "string",
      default: "",
      description: "Code text. When empty, the default slot supplies the code.",
    },
    {
      name: "language",
      type: "string",
      default: "",
      description: "Visible language label, such as ts or css. No highlighting is applied.",
    },
    {
      name: "filename",
      type: "string",
      default: "",
      description: "Optional filename shown before the language.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description: "Accessible name. Falls back to the filename, the language or 'Code'.",
    },
    {
      name: "copyable",
      type: "boolean",
      reflect: true,
      default: true,
      description: "Show the copy button.",
    },
    {
      name: "wrap",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Wrap long lines instead of scrolling horizontally.",
    },
    {
      name: "copyLabel",
      type: "string",
      attribute: "copy-label",
      default: "Copy",
      description: "Visible copy button text.",
    },
    {
      name: "copiedLabel",
      type: "string",
      attribute: "copied-label",
      default: "Copied",
      description: "Visible text after a successful copy.",
    },
  ],
  events: [
    {
      name: "copy",
      react: "onCopy",
      detail: "{ code: string; copied: boolean }",
      description:
        "Fired when the copy button is pressed. `copied` is false when the Clipboard API was unavailable or rejected, so the app can fall back.",
    },
  ],
  slots: [
    { name: "", description: "(default) Code content when the code prop is empty." },
    { name: "actions", description: "Extra controls in the header, before the copy button." },
  ],
  parts: [
    { name: "root", description: "The bordered code surface." },
    { name: "header", description: "Filename, language and actions row." },
    { name: "filename", description: "The filename." },
    { name: "language", description: "The language label." },
    { name: "actions", description: "Wrapper for the actions slot and copy button." },
    { name: "copy", description: "The copy button." },
    { name: "pre", description: "The focusable, scrollable pre element." },
    { name: "code", description: "The code element." },
  ],
  tokens: [
    { name: "--anga-code-bg", description: "Code surface." },
    { name: "--anga-code-header-bg", description: "Header surface." },
    { name: "--anga-code-fg", description: "Code text." },
    { name: "--anga-code-border", description: "Surface border." },
    { name: "--anga-code-radius", description: "Surface corner radius." },
    { name: "--anga-code-padding", description: "Code padding." },
    { name: "--anga-font-mono", description: "Code typeface." },
    { name: "--anga-font-size-sm", description: "Header and code size." },
    { name: "--anga-space-2", description: "Gap in the header." },
    { name: "--anga-space-3", description: "Header and code padding." },
    { name: "--anga-color-bg-subtle", description: "Header fallback surface." },
    { name: "--anga-color-border", description: "Surface border fallback." },
    { name: "--anga-color-fg", description: "Header text." },
    { name: "--anga-color-fg-muted", description: "Filename and language text." },
    { name: "--anga-radius-md", description: "Surface radius fallback." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label", "aria-live"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Move to the code region and the copy button." },
      { keys: "Arrow keys", action: "Scroll the focused code region when it overflows." },
      { keys: "Enter / Space", action: "Copy the code when the copy button is focused." },
    ],
    notes: [
      "The code region is focusable so a long line can be scrolled from the keyboard.",
      "Copy attempts the Clipboard API and reports success in the event detail; the app can provide a fallback when it is unavailable.",
      "The element does not highlight syntax. Wrap the slot with the app's highlighter when needed.",
      "The code prop wins over the default slot.",
    ],
  },
});
