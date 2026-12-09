import { html } from "lit";
import type { SsrCase } from "./types.ts";

export const fileUploadCase: SsrCase = {
  tag: "anga-file-upload",
  template: html`<anga-file-upload
    name="documents"
    label="Documents"
    hint="PDF files up to 2 MB"
    accept=".pdf"
    multiple
  ></anga-file-upload>`,
  contains: [
    'part="field"',
    'part="label"',
    'part="dropzone"',
    'part="input"',
    'part="browse"',
    'part="list"',
    'part="empty"',
    'part="hint"',
    'part="error"',
    'type="file"',
    "multiple",
    "Choose files",
    "or drop files here",
    "Documents",
  ],
};
