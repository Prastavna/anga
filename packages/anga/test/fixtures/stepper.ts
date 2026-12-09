export const stepperFixture: Record<string, unknown> = {
  label: "Checkout",
  value: "two",
  steps: [
    { id: "one", label: "Cart", description: "Review" },
    { id: "two", label: "Address", description: "Where" },
    { id: "three", label: "Pay", description: "Card" },
  ],
  orientation: "horizontal",
  clickable: true,
};
