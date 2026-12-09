import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const splitButtonCase: SsrCase = {
  tag: "anga-split-button",
  template: html`<anga-split-button
    label="Save"
    menu-label="More save options"
    .items=${[
      { value: "draft", label: "Save draft" },
      { value: "publish", label: "Publish" },
    ]}
  ></anga-split-button>`,
  contains: [
    'part="root"',
    'part="primary"',
    'part="menu"',
    'part="trigger"',
    'part="panel"',
    'part="item"',
    'role="menu"',
    "Save",
    "Save draft",
  ],
};
