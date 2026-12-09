import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const multiSelectCase: SsrCase = {
  tag: "anga-multi-select",
  template: html`<anga-multi-select
    name="topics"
    label="Topics"
    hint="Pick any"
    .options=${[
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
    ]}
    .values=${["one"]}
  ></anga-multi-select>`,
  contains: [
    'part="field"',
    'part="control"',
    'part="chip"',
    'part="chip-remove"',
    'part="input"',
    'role="combobox"',
    'aria-expanded="false"',
    'aria-autocomplete="list"',
    'role="listbox"',
    'aria-multiselectable="true"',
    'part="option"',
    'part="check"',
    'part="empty"',
    'part="hint"',
    "One",
  ],
};
