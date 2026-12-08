import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/direction/element.ts";
import { getDirection, type AngaDirection } from "../../src/web/direction/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-direction", () => {
  it("sets dir on the host and renders the chosen wrapper", async () => {
    const host = await mount(`
      <anga-direction dir="rtl" as="section">
        <p>مرحبا</p>
      </anga-direction>
    `);
    const el = host.querySelector("anga-direction") as AngaDirection;
    const root = shadowOf(el).querySelector('[part="root"]') as HTMLElement;

    expect(el.getAttribute("dir")).toBe("rtl");
    expect(root.tagName).toBe("SECTION");
    expect(root.hasAttribute("role")).toBe(false);
    expect(el.textContent).toContain("مرحبا");
    expect(getDirection(el)).toBe("rtl");
  });

  it("defaults to ltr in a div", async () => {
    const host = await mount(`<anga-direction></anga-direction>`);
    const el = host.querySelector("anga-direction") as AngaDirection;
    const root = shadowOf(el).querySelector('[part="root"]') as HTMLElement;

    expect(el.getAttribute("dir")).toBe("ltr");
    expect(root.tagName).toBe("DIV");
    expect(getDirection(el)).toBe("ltr");
  });
});
