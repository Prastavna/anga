import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const scatterChartCase: SsrCase = {
  tag: "anga-scatter-chart",
  template: html`<anga-scatter-chart
    label="Spend and revenue"
    x-label="Spend"
    y-label="Revenue"
    interactive
    .points=${[
      { id: "p1", label: "Aurora", x: 12, y: 34, size: 20, group: "Stable" },
      { id: "p2", label: "Borealis", x: 28, y: 52, size: 60, group: "Stable" },
      { id: "p3", label: "Cascade", x: 41, y: 18, size: 35, group: "Watch" },
      { id: "p4", label: "Delta", x: 64, y: 71, size: 90, group: "Watch" },
      { id: "p5", label: "Ember", x: 83, y: 44, size: 10, group: "Watch" },
    ]}
    .groups=${[
      { name: "Stable", tone: "series-1" },
      { name: "Watch", tone: "series-2" },
    ]}
  ></anga-scatter-chart>`,
  contains: [
    'part="root"',
    'part="plot"',
    'part="svg"',
    'part="mark"',
    'part="axis"',
    'part="table"',
    'role="application"',
    'aria-hidden="true"',
    'role="status"',
    'aria-label="Spend and revenue. Interactive chart."',
    "Spend",
    "Revenue",
  ],
};
