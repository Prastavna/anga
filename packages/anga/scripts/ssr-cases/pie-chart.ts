import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const pieChartCase: SsrCase = {
  tag: "anga-pie-chart",
  template: html`<anga-pie-chart
    label="Traffic sources"
    inner-radius="0.6"
    center-label="Sessions"
    locale="en-US"
    .data=${[
      { id: "direct", label: "Direct", value: 42 },
      { id: "search", label: "Search", value: 28 },
      { id: "social", label: "Social", value: 18 },
      { id: "refund", label: "Refund", value: -4 },
    ]}
  ></anga-pie-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="slice"',
    'part="center"',
    'part="center-value"',
    'part="legend"',
    'part="table"',
    'role="img"',
    'aria-label="Traffic sources"',
    "Direct",
    "Share",
  ],
};
