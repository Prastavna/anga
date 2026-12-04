import { defineManifest } from "../../core/manifest.ts";

export const tabsManifest = defineManifest({
  tag: "anga-tabs",
  name: "Tabs",
  summary: "A tab list and its panels, with roving focus and APG keyboard support.",
  status: "stable",
  props: [
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "change",
      description: "Selected tab's panel name. Two-way in Vue via v-model.",
    },
    { name: "label", type: "string", description: "Accessible name for the tab list." },
    {
      name: "activation",
      type: "string",
      reflect: true,
      default: "automatic",
      description: "automatic | manual",
    },
    {
      name: "tabs",
      type: "array",
      attribute: false,
      description:
        "Tab descriptors ({ value, label, disabled? }). The element renders the <anga-tab> elements itself, for wrapper frameworks that cannot forward the slot attribute. Use instead of the tab slot.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string }",
      description: "Fired when the selected tab changes.",
    },
  ],
  slots: [
    {
      name: "tab",
      description: "One <anga-tab> per tab, or use the `tabs` property instead. Required slot.",
    },
    { name: "", description: "(default) The <anga-tab-panel> elements." },
  ],
  parts: [
    { name: "tablist", description: "The element carrying role=tablist." },
    { name: "tabs", description: "Wrapper around the tab slot." },
    { name: "panels", description: "Wrapper around the panels." },
  ],
  tokens: [
    { name: "--anga-color-accent", description: "Selected tab indicator." },
    { name: "--anga-color-border", description: "Tab list divider." },
    { name: "--anga-border-width", description: "Tab list divider weight." },
  ],
  a11y: {
    role: "tablist / tab / tabpanel",
    aria: ["aria-selected", "aria-controls", "aria-labelledby", "aria-label", "aria-disabled"],
    keyboard: [
      {
        keys: "ArrowRight / ArrowLeft",
        action: "Move to the next/previous tab, wrapping. Reversed in RTL.",
      },
      { keys: "Home / End", action: "Move to the first/last enabled tab." },
      { keys: "Enter / Space", action: "Activate the focused tab in manual activation mode." },
      { keys: "Tab", action: "Leaves the tab list and moves into the active panel." },
    ],
    notes: [
      "Roving tabindex: exactly one tab is in the tab sequence at a time.",
      "ids are generated lazily so the component is safe to render on the server.",
      "Only horizontal orientation is supported in v1.",
    ],
  },
});

export const tabManifest = defineManifest({
  tag: "anga-tab",
  name: "Tab",
  summary: "A single tab in an <anga-tabs> tab list.",
  status: "stable",
  props: [
    { name: "panel", type: "string", description: "Name of the panel this tab controls." },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Skips the tab in keyboard navigation.",
    },
  ],
  events: [],
  slots: [{ name: "", description: "(default) Tab label content." }],
  parts: [],
  tokens: [],
  a11y: {
    role: "tab",
    aria: ["aria-selected", "aria-controls", "aria-disabled"],
    keyboard: [{ keys: "Managed by parent", action: "See <anga-tabs>." }],
    notes: ["Do not add tabindex yourself; the parent owns roving focus."],
  },
});

export const tabPanelManifest = defineManifest({
  tag: "anga-tab-panel",
  name: "TabPanel",
  summary: "The content panel controlled by an <anga-tab>.",
  status: "stable",
  props: [
    { name: "name", type: "string", reflect: true, description: "Matches the tab's panel name." },
  ],
  events: [],
  slots: [{ name: "", description: "(default) Panel content." }],
  parts: [],
  tokens: [],
  a11y: {
    role: "tabpanel",
    aria: ["aria-labelledby", "hidden"],
    keyboard: [
      { keys: "Tab", action: "Panel is focusable so keyboard users can reach the content." },
    ],
    notes: [],
  },
});
