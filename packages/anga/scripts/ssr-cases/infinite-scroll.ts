import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const infiniteScrollCase: SsrCase = {
  tag: "anga-infinite-scroll",
  template: html`<anga-infinite-scroll
    label="Load more"
    loading
    loading-text="Loading more"
    threshold="200"
  >
    <p>Rows</p>
  </anga-infinite-scroll>`,
  contains: [
    'part="root"',
    'part="content"',
    'part="sentinel"',
    'part="status"',
    'role="status"',
    'aria-live="polite"',
    'aria-busy="true"',
    "Load more",
    "Loading more",
    "Rows",
  ],
};
