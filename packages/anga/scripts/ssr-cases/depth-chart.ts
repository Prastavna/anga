import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const depthChartCase: SsrCase = {
  tag: "anga-depth-chart",
  template: html`<anga-depth-chart
    label="Order book"
    mid-price="100.5"
    price-precision="2"
    quantity-precision="3"
    summary-levels="2"
    .bids=${[
      { price: 100, size: 2 },
      { price: 99.5, size: 3 },
    ]}
    .asks=${[
      { price: 101, size: 1.5 },
      { price: 101.5, size: 2.5 },
    ]}
  ></anga-depth-chart>`,
  contains: [
    'part="root"',
    'part="svg"',
    'part="grid"',
    'part="bid-area"',
    'part="ask-area"',
    'part="bid-line"',
    'part="ask-line"',
    'part="midline"',
    'part="crosshair"',
    'part="summary"',
    'part="tooltip"',
    'part="empty"',
    'part="loading"',
    'part="error"',
    'part="table"',
    'role="img"',
    'aria-label="Order book"',
    'aria-describedby="anga-depth-chart-caption"',
    'id="anga-depth-chart-caption"',
    "<table",
    "<caption",
    "Bid",
    "Ask",
    "100.50",
    "100.00",
    "99.50",
    "101.50",
    "2.000",
    "1.500",
    "Showing up to 2 levels per side",
  ],
};
