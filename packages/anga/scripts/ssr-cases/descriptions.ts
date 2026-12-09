import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const descriptionsCase: SsrCase = {
  tag: "anga-descriptions",
  template: html`<anga-descriptions
    label="Details"
    columns="2"
    bordered
    .items=${[
      { label: "Name", value: "Ada Lovelace" },
      { label: "Role", value: "Engineer", span: 2 },
    ]}
  ></anga-descriptions>`,
  contains: [
    'part="root"',
    'part="item"',
    'part="term"',
    'part="description"',
    'aria-label="Details"',
    "grid-column: span 2",
    "Ada Lovelace",
    "Engineer",
  ],
};
