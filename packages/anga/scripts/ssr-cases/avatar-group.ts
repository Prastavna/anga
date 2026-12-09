import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const avatarGroupCase: SsrCase = {
  tag: "anga-avatar-group",
  template: html`<anga-avatar-group
    label="People"
    max="2"
    total="5"
    .items=${[{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }]}
  ></anga-avatar-group>`,
  contains: [
    'part="root"',
    'part="avatar"',
    'part="overflow"',
    'role="group"',
    'aria-label="People"',
    'aria-label="3 more"',
  ],
};
