import { defineManifest } from "../../core/manifest.ts";

export const datePickerManifest = defineManifest({
  tag: "anga-date-picker",
  name: "DatePicker",
  summary:
    "A form-associated field that picks a day, month or year in a top-layer calendar and keeps native button semantics.",
  status: "stable",
  formAssociated: true,
  props: [
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "change",
      description:
        "Selected value at the current precision: YYYY-MM-DD, YYYY-MM or YYYY. Two-way in Vue via v-model.",
    },
    { name: "label", type: "string", description: "Visible label and accessible name." },
    { name: "hint", type: "string", description: "Helper text, wired through aria-describedby." },
    { name: "error", type: "string", description: "Error text. Also marks the field invalid." },
    {
      name: "placeholder",
      type: "string",
      default: "",
      description:
        "Text shown while no value is selected. Empty uses Pick a date, Pick a month or Pick a year for the precision.",
    },
    {
      name: "min",
      type: "string",
      description: "Earliest selectable value. Accepts YYYY-MM-DD, YYYY-MM or YYYY.",
    },
    {
      name: "max",
      type: "string",
      description: "Latest selectable value. Accepts YYYY-MM-DD, YYYY-MM or YYYY.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the field.",
    },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Requires a date before the form can submit.",
    },
    {
      name: "locale",
      type: "string",
      default: "",
      description:
        "BCP 47 locale for the displayed date and the calendar. Empty uses the document language, then the runtime language.",
    },
    {
      name: "firstDayOfWeek",
      type: "number",
      attribute: "first-day-of-week",
      default: -1,
      description: "First calendar column: 0 = Sunday, 6 = Saturday. -1 follows the locale.",
    },
    {
      name: "timeZone",
      type: "string",
      attribute: "time-zone",
      default: "",
      description: "IANA zone used by the calendar to decide today. Empty uses the runtime zone.",
    },
    {
      name: "precision",
      type: "string",
      reflect: true,
      default: "day",
      description:
        "day | month | year. Sets the value format and the calendar view: date, month or year.",
    },
    {
      name: "clearable",
      type: "boolean",
      default: true,
      description: "Shows a button that empties the value.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string }",
      description: "Fired when the selected day, month or year changes or is cleared.",
    },
  ],
  slots: [],
  parts: [
    { name: "root", description: "Field wrapper." },
    { name: "label", description: "The visible label." },
    { name: "control", description: "The bordered control surface." },
    { name: "button", description: "The native button that opens the panel." },
    { name: "value", description: "The formatted value or the placeholder." },
    { name: "clear", description: "The clear button." },
    { name: "panel", description: "The top-layer panel." },
    { name: "calendar", description: "The calendar inside the panel." },
    { name: "hint", description: "Helper text." },
    { name: "error", description: "Error text." },
  ],
  tokens: [
    { name: "--anga-control-height", description: "Control height." },
    { name: "--anga-control-padding", description: "Horizontal control padding." },
    { name: "--anga-color-bg", description: "Control surface." },
    { name: "--anga-color-fg", description: "Control text." },
    { name: "--anga-color-fg-muted", description: "Placeholder text." },
    { name: "--anga-color-border-strong", description: "Control border." },
    { name: "--anga-color-ring", description: "Focus border." },
    { name: "--anga-border-width", description: "Control border weight." },
    { name: "--anga-radius-md", description: "Control corner radius." },
    { name: "--anga-shadow-popover", description: "Panel shadow." },
    { name: "--anga-font-size-sm", description: "Control text size." },
    { name: "--anga-focus-ring-width", description: "Keyboard focus ring width." },
    { name: "--anga-focus-ring-color", description: "Keyboard focus ring colour." },
    { name: "--anga-space-2", description: "Gap between the value and the chevron." },
  ],
  a11y: {
    role: "button / dialog",
    aria: ["aria-expanded", "aria-haspopup", "aria-label", "aria-describedby", "aria-invalid"],
    keyboard: [
      { keys: "Enter / Space", action: "Open the calendar from the button." },
      { keys: "Arrow keys", action: "Move the focused day, month or year inside the calendar." },
      { keys: "PageUp / PageDown", action: "Move to the previous/next month, year or decade." },
      {
        keys: "Enter / Space",
        action: "Select the focused day, month or year and close the panel.",
      },
      { keys: "Escape", action: "Close the panel and return focus to the button." },
    ],
    notes: [
      "The panel is a manual top-layer popover, so a dialog or scroll container cannot clip it.",
      "The calendar keeps its own roving tabindex and keyboard model while open.",
      "precision sets the value format and the calendar view. day selects a date, month selects a month and year selects a year. The day and month views still drill up with the title.",
      "The displayed value and the calendar follow the locale. The grid is always Gregorian, and the numbering system and direction follow the locale.",
      "Required and empty is reported through ElementInternals.",
    ],
  },
});
