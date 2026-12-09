import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const listCase: SsrCase = {
  tag: "anga-list",
  template: html`<anga-list
    label="Members"
    selection-mode="multiple"
    bordered
    .selected=${["ada"]}
    .items=${[
      { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
      { id: "grace", title: "Grace Hopper", href: "/members/grace" },
    ]}
  ></anga-list>`,
  contains: [
    'part="root"',
    'part="list"',
    'part="item"',
    'part="content"',
    'part="title"',
    'part="description"',
    'part="meta"',
    'part="action"',
    'part="empty"',
    'aria-label="Members"',
    "Ada Lovelace",
    "Engineer",
    'href="/members/grace"',
  ],
};
