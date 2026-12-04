import { defineManifest } from "../../core/manifest.ts";

export const dialogManifest = defineManifest({
  tag: "anga-dialog",
  name: "Dialog",
  summary: "A modal or non-modal dialog with native focus management and Escape handling.",
  status: "stable",
  props: [
    {
      name: "open",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the dialog is visible.",
    },
    {
      name: "modal",
      type: "boolean",
      default: true,
      description: "Uses showModal(): focus trap, inert background, top layer.",
    },
    {
      name: "closable",
      type: "boolean",
      reflect: true,
      default: true,
      description: "Whether Escape, the backdrop and the close button can close it.",
    },
    {
      name: "label",
      type: "string",
      description: "Accessible name. Ignored when a title is slotted.",
    },
    {
      name: "closeLabel",
      type: "string",
      attribute: "close-label",
      default: "Close",
      description: "Accessible name for the close button.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg | full",
    },
  ],
  events: [
    {
      name: "close",
      react: "onClose",
      detail: "{}",
      description: "Fired after the dialog closes, however it was closed.",
    },
  ],
  slots: [
    { name: "title", description: "Dialog heading. Used as the accessible name." },
    { name: "", description: "(default) Dialog body." },
    { name: "footer", description: "Action row." },
  ],
  parts: [
    { name: "dialog", description: "The native <dialog> element." },
    { name: "surface", description: "The visual surface inside the dialog." },
    { name: "header", description: "Title row." },
    { name: "title", description: "Title container." },
    { name: "close", description: "Close button." },
    { name: "body", description: "Body container." },
    { name: "footer", description: "Footer container." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Surface background." },
    { name: "--anga-radius-lg", description: "Surface corner radius." },
    { name: "--anga-border-width", description: "Surface border weight." },
    { name: "--anga-z-modal", description: "Stacking for nested overlays." },
  ],
  a11y: {
    role: "dialog",
    aria: ["aria-modal (native)", "aria-label"],
    keyboard: [
      { keys: "Escape", action: "Closes the dialog when closable." },
      { keys: "Tab / Shift+Tab", action: "Cycles within the dialog while open (modal mode)." },
    ],
    notes: [
      "Built on the native <dialog> element: the browser owns the top layer, the inert background and Escape.",
      "Focus cycling is implemented by ANGA because native modal dialogs only trap focus inside their DOM subtree, and slotted content lives in the light DOM.",
      "Focus returns to the previously focused element automatically.",
      "The accessible name is taken from the label property, or from the text of the slotted title, whichever is present.",
    ],
  },
});
