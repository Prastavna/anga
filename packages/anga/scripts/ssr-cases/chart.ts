import { html } from "lit";
import type { SsrCase } from "./types.ts";

/** SSR case for anga-chart with bars, real axes, formatters and the hidden table. */
export const chartCase: SsrCase = {
  tag: "anga-chart",
  template: html`<anga-chart
    dir="ltr"
    label="Weekly sign-ups"
    type="bar"
    height="180"
    show-grid
    max-points="2000"
    .values=${[12, 18, 15, 24, 21]}
    .labels=${["Mon", "Tue", "Wed", "Thu", "Fri"]}
    .valueFormatter=${(value: number) => `$${value}`}
    .labelFormatter=${(label: string) => label.toUpperCase()}
    .tickFormatter=${(value: number) => `T${value}`}
  ></anga-chart>`,
  contains: [
    'part="root"',
    'part="frame"',
    'part="plot"',
    'part="svg"',
    'part="grid"',
    'part="bars"',
    'part="line"',
    'part="overlay"',
    'part="axis"',
    'part="y-axis"',
    'part="table"',
    "Weekly sign-ups",
    "MON",
    "FRI",
    "$12",
    "T",
  ],
};
