import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const timeInputCase: SsrCase = {
  tag: "anga-time-input",
  template: html`<anga-time-input
    name="meeting"
    label="Meeting"
    hint="Office hours only"
    value="09:30"
    min="08:00"
    max="18:00"
    step="60"
    required
  ></anga-time-input>`,
  contains: ['type="time"', 'part="input"', 'part="clear"', "aria-describedby=", "required"],
};
