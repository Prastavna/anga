import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const numberInputCase: SsrCase = {
  tag: "anga-number-input",
  template: html`<anga-number-input
    name="quantity"
    label="Quantity"
    hint="Between 1 and 100"
    value="12"
    min="1"
    max="100"
    step="1"
    precision="2"
  ></anga-number-input>`,
  contains: [
    'part="field"',
    'part="label"',
    'part="control"',
    'part="prefix"',
    'part="input"',
    'part="suffix"',
    'part="stepper"',
    'part="increment"',
    'part="decrement"',
    'part="hint"',
    'part="error"',
    'role="spinbutton"',
    'aria-valuenow="12"',
    'aria-valuemin="1"',
    'aria-valuemax="100"',
    "Quantity",
  ],
};
