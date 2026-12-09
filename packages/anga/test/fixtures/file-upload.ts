export const fileUploadFixture: Record<string, unknown> = {
  label: "Label",
  files: [{ name: "brief.pdf", size: 2048, type: "application/pdf" }],
  accept: ".pdf",
  multiple: true,
  maxSize: 0,
  hint: "Hint",
  error: "Error",
};
