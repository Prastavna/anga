import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const timelineCase: SsrCase = {
  tag: "anga-timeline",
  template: html`<anga-timeline
    label="Activity"
    .items=${[
      {
        id: "a",
        title: "Created",
        description: "Project created",
        time: "09:30",
        status: "success",
      },
      { id: "b", title: "Updated", time: "10:15", status: "warning" },
    ]}
  ></anga-timeline>`,
  contains: [
    'part="root"',
    'part="list"',
    'part="item"',
    'part="marker"',
    'part="line"',
    'part="content"',
    'part="title"',
    'part="description"',
    'part="time"',
    'part="empty"',
    'data-status="success"',
    "<time",
    "Created",
    "09:30",
  ],
};
