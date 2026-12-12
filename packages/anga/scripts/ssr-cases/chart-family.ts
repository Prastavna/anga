import { html } from "lit";
import type { SsrCase } from "./types.ts";

/**
 * SSR cases for the chart family added after the first chart release. Each
 * case proves the element renders declarative shadow DOM, a static image and a
 * data table without a live document.
 */
export const heatmapChartCase: SsrCase = {
  tag: "anga-heatmap-chart",
  template: html`<anga-heatmap-chart
    label="Regional change"
    .rows=${["North", "South"]}
    .columns=${["Q1", "Q2"]}
    .values=${[
      [0.2, -0.1],
      [0.4, 0.3],
    ]}
    format="percent"
  ></anga-heatmap-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="cell"',
    'part="row-label"',
    'part="column-label"',
    'part="table"',
    'role="img"',
    'aria-label="Regional change"',
    "North",
    "Q1",
  ],
};

export const radarChartCase: SsrCase = {
  tag: "anga-radar-chart",
  template: html`<anga-radar-chart
    label="Vehicle profile"
    .axes=${["Speed", "Power", "Range"]}
    .series=${[
      { id: "a", name: "Model A", data: [72, 88, 64] },
      { id: "b", name: "Model B", data: [90, 62, 82] },
    ]}
  ></anga-radar-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="series"',
    'part="axis-label"',
    'part="table"',
    'role="img"',
    'aria-label="Vehicle profile"',
    "Speed",
    "Model A",
  ],
};

export const footprintChartCase: SsrCase = {
  tag: "anga-footprint-chart",
  template: html`<anga-footprint-chart
    label="Footprint"
    price-precision="2"
    .bars=${[
      {
        time: 1,
        levels: [
          { price: 101, bid: 4, ask: 3 },
          { price: 100, bid: 2, ask: 5 },
        ],
      },
    ]}
  ></anga-footprint-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="bar"',
    'part="cell"',
    'part="table"',
    'role="img"',
    'aria-label="Footprint"',
    "101",
  ],
};

export const gaugeChartCase: SsrCase = {
  tag: "anga-gauge-chart",
  template: html`<anga-gauge-chart
    label="Capacity used"
    value="72"
    target="80"
    value-label="Utilisation"
  ></anga-gauge-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="value-arc"',
    'part="target"',
    'role="meter"',
    'aria-valuenow="72"',
    'aria-label="Capacity used"',
    "72",
  ],
};

export const treemapChartCase: SsrCase = {
  tag: "anga-treemap-chart",
  template: html`<anga-treemap-chart
    label="Revenue"
    .data=${[
      {
        label: "Retail",
        children: [
          { label: "North", value: 420 },
          { label: "South", value: 280 },
        ],
      },
    ]}
  ></anga-treemap-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="node leaf"',
    'part="table"',
    'role="img"',
    'aria-label="Revenue"',
    "Retail",
    "North",
  ],
};

export const funnelChartCase: SsrCase = {
  tag: "anga-funnel-chart",
  template: html`<anga-funnel-chart
    label="Sign-up funnel"
    .stages=${[
      { id: "visit", label: "Visitors", value: 12000 },
      { id: "signup", label: "Sign-ups", value: 4200 },
    ]}
  ></anga-funnel-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="bar"',
    'part="table"',
    'role="img"',
    'aria-label="Sign-up funnel"',
    "Visitors",
    "Sign-ups",
  ],
};

export const waterfallChartCase: SsrCase = {
  tag: "anga-waterfall-chart",
  template: html`<anga-waterfall-chart
    label="Profit bridge"
    .items=${[
      { id: "start", label: "Revenue", value: 4200, type: "increase" },
      { id: "cost", label: "Cost", value: -1800, type: "decrease" },
      { id: "net", label: "Net", type: "total" },
    ]}
  ></anga-waterfall-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="bar"',
    'part="table"',
    'role="img"',
    'aria-label="Profit bridge"',
    "Revenue",
    "Net",
  ],
};
