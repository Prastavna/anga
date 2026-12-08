import { defineManifest } from "../../core/manifest.ts";

export const buttonManifest = defineManifest({
  tag: "anga-button",
  name: "Button",
  summary: "A native button with variants, sizes, a loading state and real form submission.",
  status: "stable",
  formAssociated: true,
  props: [
    {
      name: "type",
      type: "string",
      reflect: true,
      default: "button",
      description:
        "button | submit | reset. Defaults to button so a stray click cannot submit a form.",
    },
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "primary",
      description: "primary | secondary | outline | danger.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
    { name: "name", type: "string", reflect: true, description: "Form field name." },
    {
      name: "value",
      type: "string",
      description: "Value submitted with the form when this button is the submitter.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the button.",
    },
    {
      name: "loading",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Shows a spinner, blocks activation and sets aria-busy.",
    },
  ],
  events: [
    {
      name: "click",
      react: "onClick",
      native: true,
      detail: "MouseEvent",
      description: "Native click, composed out of the shadow root.",
    },
    {
      name: "focus",
      react: "onFocus",
      description: "Standard focus event, composed from the host.",
    },
    { name: "blur", react: "onBlur", description: "Standard blur event, composed from the host." },
  ],
  slots: [
    { name: "", description: "The button label." },
    { name: "prefix", description: "Content before the label (usually an icon)." },
    { name: "suffix", description: "Content after the label (usually an icon)." },
  ],
  parts: [
    { name: "button", description: "The native button." },
    { name: "label", description: "Wrapper around the default slot." },
    { name: "spinner", description: "The loading indicator, present when loading." },
  ],
  tokens: [
    { name: "--anga-control-height", description: "Height of the button." },
    { name: "--anga-control-height-sm", description: "Height at size=sm." },
    { name: "--anga-control-height-lg", description: "Height at size=lg." },
    { name: "--anga-control-padding", description: "Inline padding." },
    { name: "--anga-radius-md", description: "Corner radius." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-color-accent", description: "Primary background." },
    { name: "--anga-color-accent-fg", description: "Primary label colour." },
    { name: "--anga-color-bg", description: "Outline background." },
    { name: "--anga-color-bg-subtle", description: "Secondary background and hover surface." },
    { name: "--anga-color-border-strong", description: "Outline border." },
    { name: "--anga-color-fg", description: "Secondary and outline label colour." },
    { name: "--anga-color-danger", description: "Danger background." },
    { name: "--anga-color-danger-fg", description: "Danger label colour." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
    { name: "--anga-font-size-sm", description: "Label size." },
    { name: "--anga-space-2", description: "Gap between spinner, prefix, label and suffix." },
    {
      name: "--anga-button-shadow",
      description: "Optional resting shadow, used by the Funky palette.",
    },
  ],
  a11y: {
    role: "button",
    aria: ["aria-busy", "aria-label", "aria-pressed", "aria-expanded", "aria-haspopup"],
    keyboard: [
      { keys: "Enter / Space", action: "Activates the button (native button behaviour)." },
      {
        keys: "Tab / Shift+Tab",
        action: "Moves focus. The host delegates focus to the native button.",
      },
    ],
    notes: [
      "Built on a native <button>, so role, keyboard activation and the disabled state come for free.",
      "A form-associated custom element cannot be a native submitter, so type=submit calls form.requestSubmit() and type=reset calls form.reset(). A name/value pair is added for the duration of the submit event.",
      "`aria-label` and the common button state attributes on the host are forwarded to the native button, which is the element assistive technology actually sees. Use `aria-label` for icon-only buttons.",
      "`loading` sets the native disabled state and `aria-busy`, so a pending action cannot be fired twice.",
    ],
  },
});
