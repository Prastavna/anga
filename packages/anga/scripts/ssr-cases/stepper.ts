import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const stepperCase: SsrCase = {
  tag: "anga-stepper",
  template: html`<anga-stepper
    label="Checkout"
    value="two"
    .steps=${[
      { id: "one", label: "Cart", description: "Review" },
      { id: "two", label: "Address", description: "Where" },
      { id: "three", label: "Pay", description: "Card" },
    ]}
  >
    <p>Address details</p>
  </anga-stepper>`,
  contains: [
    'part="root"',
    'part="list"',
    'part="step"',
    'part="indicator"',
    'part="label"',
    'part="description"',
    'part="connector"',
    'part="panel"',
    'part="empty"',
    'aria-current="step"',
    "Address",
    "Address details",
  ],
};
