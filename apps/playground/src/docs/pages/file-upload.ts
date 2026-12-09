import type { DocsPage } from "../content.ts";

export const fileUploadPage: DocsPage = {
  slug: "file-upload",
  title: "File upload",
  lede: "A file picker with a drop zone, a removable file list and native form submission.",
  intro: [
    '`anga-file-upload` wraps a native `<input type="file">` in a label that also acts as the drop zone. The input keeps focus, keyboard behaviour and the platform picker; the visible focus ring is drawn on the drop zone with `:focus-within`.',
    "The element collects `File` objects and submits them as `FormData` through `ElementInternals`. It does not upload: listen for `change` and send the files with your own request. Files that fail `accept` or `maxSize` are reported through `reject` instead of being added.",
  ],
  manifests: ["anga-file-upload"],
  demo: `<div class="docs-demo__grid">
  <anga-file-upload
    name="demo-documents"
    label="Documents"
    hint="PDF files up to 2 MB."
    accept=".pdf"
    multiple
    max-size="2097152"
  ></anga-file-upload>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-file-upload
  name="documents"
  label="Documents"
  hint="PDF files up to 2 MB."
  accept=".pdf"
  multiple
  max-size="2097152"
></anga-file-upload>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { FileUpload } from "@prastavna/anga/react/file-upload";

export function DocumentsField() {
  const [files, setFiles] = useState<File[]>([]);

  return (
    <FileUpload
      name="documents"
      label="Documents"
      hint="PDF files up to 2 MB."
      accept=".pdf"
      multiple
      files={files}
      onChange={(event) => setFiles(event.detail.files)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { FileUpload } from "@prastavna/anga/vue/file-upload";

const files = ref<File[]>([]);
</script>

<template>
  <FileUpload
    name="documents"
    label="Documents"
    hint="PDF files up to 2 MB."
    accept=".pdf"
    multiple
    :files="files"
    @change="files = $event.detail.files"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "The drop zone is a label",
      body: "Clicking the drop zone opens the native picker because the drop zone is a `<label>` for the file input. No click handler is needed, and the input stays reachable with Tab.",
    },
    {
      title: "Rejected files are reported, not added",
      body: "`accept` and `maxSize` are checked before a file enters the list. Listen for `reject` to show a message; `event.detail.reason` is `type` or `size`.",
    },
    {
      title: "Form data is native",
      body: "Each selected file is appended to a `FormData` under `name`, so a native form submit sends the files without JavaScript.",
    },
  ],
};
