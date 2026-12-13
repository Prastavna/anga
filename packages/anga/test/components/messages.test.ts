import { afterEach, describe, expect, it } from "vite-plus/test";
import { configureMessages, message, resetMessages } from "../../src/messages.ts";

afterEach(resetMessages);

describe("messages", () => {
  it("returns English defaults", () => {
    expect(message("close")).toBe("Close");
    expect(message("selectRow", { index: 3 })).toBe("Select row 3");
  });

  it("merges a partial catalog", () => {
    configureMessages({ close: "Fermer", selectRow: "Ligne {index}" });
    expect(message("close")).toBe("Fermer");
    expect(message("selectRow", { index: 2 })).toBe("Ligne 2");
    expect(message("cancel")).toBe("Cancel");
  });

  it("keeps an unknown placeholder visible", () => {
    expect(message("selectRow", {})).toBe("Select row {index}");
  });

  it("restores the defaults", () => {
    configureMessages({ close: "Fermer" });
    resetMessages();
    expect(message("close")).toBe("Close");
  });
});
