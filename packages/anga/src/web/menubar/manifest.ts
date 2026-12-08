import { defineManifest } from "../../core/manifest.ts";

export const menubarManifest = defineManifest({
  tag: "anga-menubar",
  name: "Menubar",
  summary: "A horizontal bar that moves focus between the triggers of child menus.",
  status: "stable",
  props: [
    {
      name: "label",
      type: "string",
      description: "Accessible name for the menubar.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether arrow-key focus movement is off.",
    },
  ],
  events: [],
  slots: [
    {
      name: "",
      description: "(default) <anga-menu> children. Each keeps its own open and keyboard model.",
    },
  ],
  parts: [{ name: "root", description: "The role=menubar container." }],
  tokens: [
    { name: "--anga-space-1", description: "Gap between menus." },
    { name: "--anga-color-bg", description: "Bar background." },
    { name: "--anga-color-border", description: "Bar border." },
    { name: "--anga-radius-sm", description: "Bar corner radius." },
  ],
  a11y: {
    role: "menubar",
    aria: ["aria-label", "aria-disabled"],
    keyboard: [
      { keys: "ArrowRight / ArrowLeft", action: "Move focus between menu triggers, wrapping." },
      { keys: "Home / End", action: "Move focus to the first or last trigger." },
      { keys: "Tab", action: "Leave the bar." },
    ],
    notes: [
      "Each child <anga-menu> owns the open state and the in-menu keyboard model.",
      "The menubar does not handle keys while a child menu is open.",
      "Focus only moves between triggers; the menubar does not open menus itself.",
    ],
  },
});
