export const listFixture: Record<string, unknown> = {
  label: "Members",
  selectionMode: "multiple",
  selected: ["ada"],
  bordered: true,
  items: [
    { id: "ada", title: "Ada Lovelace", description: "Engineer", meta: "Admin" },
    { id: "grace", title: "Grace Hopper", description: "Admiral", meta: "Member" },
  ],
};
