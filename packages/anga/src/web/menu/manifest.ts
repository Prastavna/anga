import { defineManifest } from "../../core/manifest.ts";

export const menuManifest = defineManifest({
  tag: "anga-menu",
  name: "Menu",
  summary: "A menu button and its top-layer menu, with roving focus and typeahead.",
  status: "stable",
  props: [
    {
      name: "open",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Whether the menu is open. Attribute-free; set it as a property.",
    },
    { name: "label", type: "string", description: "Accessible name for the menu." },
    {
      name: "placement",
      type: "string",
      reflect: true,
      default: "bottom-start",
      description: "Preferred placement; flips when it would overflow.",
    },
    {
      name: "closeOnSelect",
      type: "boolean",
      attribute: "close-on-select",
      default: true,
      description: "Close the menu and restore focus after an item is chosen.",
    },
  ],
  events: [
    {
      name: "select",
      react: "onSelect",
      detail: "{ value: string; checked?: boolean }",
      description: "Fired when an enabled item is chosen.",
    },
  ],
  slots: [
    { name: "trigger", description: "The button that opens the menu. Required." },
    {
      name: "",
      description:
        "(default) <anga-menu-item>, <anga-menu-label>, <anga-menu-group>, <anga-menu-separator> and <anga-submenu> children.",
    },
  ],
  parts: [
    { name: "trigger", description: "Wrapper around the trigger slot." },
    { name: "panel", description: "The top-layer role=menu surface." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Menu surface." },
    { name: "--anga-color-border-strong", description: "Menu border." },
    { name: "--anga-border-width", description: "Menu border weight." },
  ],
  a11y: {
    role: "menu / menuitem",
    aria: ["aria-haspopup", "aria-expanded", "aria-disabled"],
    keyboard: [
      { keys: "Enter / Space / ArrowDown", action: "Open the menu and focus the first item." },
      { keys: "ArrowUp", action: "Open the menu and focus the last item." },
      { keys: "ArrowDown / ArrowUp", action: "Move between items, wrapping." },
      { keys: "Home / End", action: "Move to the first/last enabled item." },
      { keys: "Enter / Space", action: "Choose the focused item." },
      { keys: "ArrowRight", action: "Open the focused submenu (ArrowLeft in RTL)." },
      { keys: "Escape", action: "Close the focused submenu first, then the menu." },
      { keys: "Printable keys", action: "Typeahead within the menu." },
      { keys: "Tab", action: "Close the menu and leave it." },
    ],
    notes: [
      "The panel is a top-layer popover so it is never clipped by a dialog or scroll container.",
      "The trigger receives aria-haspopup=menu and aria-expanded; aria-controls is intentionally omitted because the panel is inside the shadow root and cross-root id references do not resolve.",
    ],
  },
});

export const menuItemManifest = defineManifest({
  tag: "anga-menu-item",
  name: "MenuItem",
  summary: "A single command in an <anga-menu>.",
  status: "stable",
  props: [
    { name: "value", type: "string", description: "Value reported by the menu's select event." },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Skips the item in keyboard navigation and ignores clicks.",
    },
    {
      name: "type",
      type: "string",
      reflect: true,
      default: "item",
      description: "item | checkbox | radio. Checkbox and radio items expose the checked state.",
    },
    {
      name: "checked",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Checked state for a checkbox or radio item.",
    },
    {
      name: "name",
      type: "string",
      description: "Group name for radio items. Items with the same name are exclusive.",
    },
    {
      name: "shortcut",
      type: "string",
      description: "Keyboard hint shown at the end of the row. It does not bind the shortcut.",
    },
    { name: "description", type: "string", description: "Secondary text under the label." },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string; checked: boolean }",
      description: "Fired by a checkbox or radio item when its checked state changes.",
    },
  ],
  slots: [{ name: "", description: "(default) Item label and any inline content." }],
  parts: [
    { name: "indicator", description: "Check or radio mark for a stateful item." },
    { name: "text", description: "Label and description column." },
    { name: "description", description: "Secondary text." },
    { name: "shortcut", description: "Keyboard hint." },
  ],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Focused item background." },
    { name: "--anga-color-fg-muted", description: "Indicator, description and shortcut." },
    { name: "--anga-font-size-xs", description: "Description and shortcut size." },
    { name: "--anga-font-mono", description: "Shortcut face." },
  ],
  a11y: {
    role: "menuitem, menuitemcheckbox or menuitemradio",
    aria: ["aria-disabled", "aria-checked"],
    keyboard: [{ keys: "Managed by parent", action: "See <anga-menu>." }],
    notes: [
      "Do not add tabindex yourself; the menu owns roving focus.",
      "A checkbox item toggles itself and emits change before the menu emits select. A radio item clears its siblings with the same name.",
    ],
  },
});

export const menuLabelManifest = defineManifest({
  tag: "anga-menu-label",
  name: "MenuLabel",
  summary: "A non-focusable label for a group of menu items.",
  status: "stable",
  props: [],
  events: [],
  slots: [{ name: "", description: "(default) Label text." }],
  parts: [{ name: "label", description: "The label text." }],
  tokens: [
    { name: "--anga-color-fg-muted", description: "Label colour." },
    { name: "--anga-font-size-xs", description: "Label size." },
  ],
  a11y: {
    role: "presentation",
    aria: ["aria-hidden"],
    keyboard: [{ keys: "None", action: "Not focusable and skipped by the menu." }],
    notes: ["Use a label to name a run of items; it is hidden from assistive technology."],
  },
});

export const menuGroupManifest = defineManifest({
  tag: "anga-menu-group",
  name: "MenuGroup",
  summary: "A labelled group of related menu items.",
  status: "stable",
  props: [{ name: "label", type: "string", description: "Accessible name for the group." }],
  events: [],
  slots: [{ name: "", description: "(default) Menu items." }],
  parts: [{ name: "group", description: "The group wrapper." }],
  tokens: [],
  a11y: {
    role: "group",
    aria: ["aria-label"],
    keyboard: [{ keys: "Managed by parent", action: "See <anga-menu>." }],
    notes: [],
  },
});

export const menuSeparatorManifest = defineManifest({
  tag: "anga-menu-separator",
  name: "MenuSeparator",
  summary: "A divider between groups of menu items.",
  status: "experimental",
  props: [],
  events: [],
  slots: [],
  parts: [],
  tokens: [{ name: "--anga-color-border", description: "Divider colour." }],
  a11y: {
    role: "separator",
    aria: [],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [],
  },
});

export const submenuManifest = defineManifest({
  tag: "anga-submenu",
  name: "Submenu",
  summary: "A nested menu opened from a row inside a menu.",
  status: "stable",
  props: [
    {
      name: "label",
      type: "string",
      description: "The row label and the accessible name of the nested menu.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Skips the row in keyboard navigation and ignores clicks.",
    },
    {
      name: "open",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Whether the nested menu is open. Attribute-free; set it as a property.",
    },
  ],
  events: [
    {
      name: "select",
      react: "onSelect",
      detail: "{ value: string; checked?: boolean }",
      description:
        "Fired when one of its items is chosen. The event bubbles, so a listener on the parent menu receives it too.",
    },
  ],
  slots: [
    {
      name: "",
      description: "(default) Menu items, labels, separators and nested submenus.",
    },
  ],
  parts: [
    { name: "row", description: "The focusable menuitem row." },
    { name: "label", description: "The row label." },
    { name: "chevron", description: "Directional marker; mirrored in RTL." },
    { name: "panel", description: "The top-layer nested role=menu surface." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Nested menu surface." },
    { name: "--anga-color-border-strong", description: "Nested menu border." },
    { name: "--anga-border-width", description: "Nested menu border weight." },
    { name: "--anga-color-bg-subtle", description: "Focused row background." },
    { name: "--anga-color-fg-muted", description: "Chevron colour." },
    { name: "--anga-font-size-sm", description: "Row label size." },
  ],
  a11y: {
    role: "menuitem with aria-haspopup=menu, plus a nested menu",
    aria: ["aria-haspopup", "aria-expanded", "aria-disabled"],
    keyboard: [
      {
        keys: "Enter / Space / ArrowRight",
        action: "Open the submenu and focus its first item (ArrowLeft in RTL).",
      },
      {
        keys: "ArrowLeft",
        action: "Close the submenu and return focus to its row (ArrowRight in RTL).",
      },
      { keys: "ArrowDown / ArrowUp", action: "Move between the submenu's items, wrapping." },
      { keys: "Home / End", action: "Move to the first/last enabled item." },
      { keys: "Enter / Space", action: "Choose the focused item." },
      { keys: "Escape", action: "Close the submenu only; a second Escape closes the menu." },
      { keys: "Printable keys", action: "Typeahead within the submenu." },
    ],
    notes: [
      "The row joins the parent menu's roving order; the nested panel is a separate top-layer popover so it is never clipped.",
      "Labels are a property because the default slot belongs to the nested items. In RTL the panel opens to the left, the chevron mirrors and the expand/collapse arrows swap.",
      "The host is a wrapper. The menuitem role sits on the inner row so a children-presentational menuitem does not flatten the nested menu.",
    ],
  },
});
