import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const buttonGroupCase: SsrCase = {
  tag: "anga-button-group",
  template: html`<anga-button-group label="Actions">
    <anga-button>Save</anga-button>
    <anga-button variant="outline">Cancel</anga-button>
  </anga-button-group>`,
  contains: ['part="root"', 'role="group"', 'aria-label="Actions"', "Save", "Cancel"],
};
