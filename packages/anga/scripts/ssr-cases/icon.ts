import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const iconCase: SsrCase = {
  tag: "anga-icon",
  template: html`<anga-icon name="check" label="Check" size="lg"></anga-icon>`,
  contains: [
    'part="icon"',
    'part="svg"',
    'role="img"',
    'aria-label="Check"',
    'viewBox="0 0 24 24"',
    "<path",
  ],
};
