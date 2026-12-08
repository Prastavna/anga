import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/kbd/element.ts";
import type { AngaKbd } from "../../src/web/kbd/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-kbd", () => {
  it("renders a native kbd element", async () => {
    const host = await mount(`<anga-kbd>Ctrl</anga-kbd>`);
    const el = host.querySelector("anga-kbd") as AngaKbd;
    const shadow = shadowOf(el);
    const kbd = shadow.querySelector("kbd");

    expect(kbd).toBeTruthy();
    expect(kbd?.getAttribute("part")).toBe("kbd");
    expect(el.textContent).toContain("Ctrl");
    expect(kbd?.hasAttribute("tabindex")).toBe(false);
    expect(el.size).toBe("md");
    expect(el.variant).toBe("default");
  });

  it("reflects the outline variant", async () => {
    const host = await mount(`<anga-kbd variant="outline" size="sm">⌘K</anga-kbd>`);
    const el = host.querySelector("anga-kbd") as AngaKbd;

    expect(el.getAttribute("variant")).toBe("outline");
    expect(el.getAttribute("size")).toBe("sm");
    expect(el.textContent).toContain("⌘K");
  });
});
