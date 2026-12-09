import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const statisticCase: SsrCase = {
  tag: "anga-statistic",
  template: html`<anga-statistic
    label="Revenue"
    value="1,240"
    prefix="$"
    suffix="k"
    trend="up"
    trend-value="12%"
    description="vs last month"
    tone="gain"
  ></anga-statistic>`,
  contains: [
    'part="root"',
    'part="label"',
    'part="value"',
    'part="prefix"',
    'part="suffix"',
    'part="trend"',
    'part="description"',
    "Revenue",
    "1,240",
    "12%",
    "vs last month",
  ],
};
