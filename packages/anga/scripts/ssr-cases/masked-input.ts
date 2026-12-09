import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const maskedInputCase: SsrCase = {
  tag: "anga-masked-input",
  template: html`<anga-masked-input
    name="phone"
    label="Phone"
    mask="999-999-9999"
    hint="US format"
    required
  ></anga-masked-input>`,
  contains: ['type="text"', 'part="input"', "aria-describedby=", "required", "Phone"],
};
