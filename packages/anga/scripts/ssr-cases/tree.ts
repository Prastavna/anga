import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const treeCase: SsrCase = {
  tag: "anga-tree",
  template: html`<anga-tree
    label="Files"
    selection-mode="multiple"
    show-lines
    .items=${[
      { id: "a", label: "A", children: [{ id: "a1", label: "A1" }] },
      { id: "b", label: "B" },
    ]}
    .selected=${["a"]}
    .expanded=${["a"]}
  ></anga-tree>`,
  contains: [
    'part="root"',
    'role="tree"',
    'aria-label="Files"',
    'aria-multiselectable="true"',
    'part="item"',
    'role="treeitem"',
    'aria-level="1"',
    'aria-setsize="2"',
    'aria-posinset="1"',
    'aria-expanded="true"',
    'aria-selected="true"',
    'part="row"',
    'part="toggle"',
    'part="label"',
    'part="group"',
    'part="empty"',
    "A1",
  ],
};

export const treeCheckableCase: SsrCase = {
  tag: "anga-tree",
  template: html`<anga-tree
    label="Lazy"
    checkable
    drag-and-drop
    .items=${[{ id: "root", label: "Root", hasChildren: true, checked: true }]}
    .expanded=${["root"]}
    .checked=${["root"]}
  ></anga-tree>`,
  contains: [
    'aria-checked="true"',
    'part="checkbox"',
    'data-state="true"',
    'draggable="true"',
    'aria-expanded="true"',
  ],
};
