import { html } from "lit";
import type { SsrCase } from "./types.ts";

const bars = [
  { time: 1736155800, open: 100, high: 103, low: 99, close: 102, volume: 1200 },
  { time: 1736155860, open: 102, high: 105, low: 101, close: 104, volume: 1500 },
  { time: 1736155920, open: 104, high: 106, low: 102, close: 103, volume: 900 },
];

export const financialChartCase: SsrCase = {
  tag: "anga-financial-chart",
  template: html`<anga-financial-chart
    label="Apple Inc"
    height="300"
    locale="en-US"
    time-zone="UTC"
    range="1D"
    loading
    .bars=${bars}
    .overlays=${[{ id: "sma", kind: "sma", period: 2 }]}
    .panes=${[{ id: "rsi", period: 2 }]}
    .drawings=${[
      {
        id: "trend",
        type: "trendline",
        points: [
          { time: 1736155800, price: 100 },
          { time: 1736155920, price: 104 },
        ],
      },
      { id: "level", type: "horizontal", points: [{ time: 1736155800, price: 102 }] },
    ]}
  ></anga-financial-chart>`,
  contains: [
    'part="root"',
    'part="canvas"',
    'part="legend"',
    'part="data-table"',
    'part="drawing-list"',
    'part="fallback"',
    'aria-busy="true"',
    'aria-label="Apple Inc"',
    "Apple Inc",
    "SMA 2",
    "Last close",
    "Trend line",
    "Horizontal level",
  ],
};
