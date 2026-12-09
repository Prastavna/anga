import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const colorPickerCase: SsrCase = {
  tag: "anga-color-picker",
  template: html`<anga-color-picker
    label="Brand"
    name="brand"
    value="#3366ff"
    hint="Hint"
    error="Error"
    clearable
    .presets=${["#3366ff", "#ff3366"]}
  ></anga-color-picker>`,
  contains: [
    'part="field"',
    'part="label"',
    'part="control"',
    'part="swatch"',
    'part="input"',
    'part="panel"',
    'part="presets"',
    'part="preset"',
    'part="clear"',
    'part="hint"',
    'part="error"',
    'type="color"',
    "Brand",
    "#3366ff",
    "Hint",
    "Error",
  ],
};
