import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const tourCase: SsrCase = {
  tag: "anga-tour",
  template: html`<anga-tour
    label="Tour"
    open
    .steps=${[
      { target: "body", title: "Welcome", description: "A short tour" },
      { target: "body", title: "Next", description: "Second step" },
    ]}
  ></anga-tour>`,
  contains: [
    'part="root"',
    'part="panel"',
    'part="header"',
    'part="title"',
    'part="description"',
    'part="progress"',
    'part="actions"',
    'part="next"',
    'part="previous"',
    'part="close"',
    'part="arrow"',
    'role="dialog"',
    'aria-modal="false"',
    "aria-labelledby=",
    "Step 1 of 2",
    "Welcome",
  ],
};
