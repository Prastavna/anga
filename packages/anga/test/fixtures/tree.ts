export const treeFixture: Record<string, unknown> = {
  label: "Files",
  items: [
    { id: "a", label: "A", children: [{ id: "a1", label: "A1" }] },
    { id: "b", label: "B" },
  ],
  selectionMode: "multiple",
  selected: ["a"],
  expanded: ["a"],
  indent: 16,
  showLines: true,
};
