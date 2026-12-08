import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/prose/element.ts";
import type { AngaProse } from "../../src/web/prose/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-prose", () => {
  it("renders slotted rich text in a measured column", async () => {
    const host = await mount(`
      <anga-prose measure="65ch" size="lg">
        <h2>Quarterly review</h2>
        <p>Revenue rose. Read the <a href="#notes">notes</a>.</p>
      </anga-prose>
    `);
    const el = host.querySelector("anga-prose") as AngaProse;
    const shadow = shadowOf(el);
    const root = shadow.querySelector('[part="root"]') as HTMLElement;

    expect(root).toBeTruthy();
    expect(root.style.maxInlineSize).toBe("65ch");
    expect(el.size).toBe("lg");
    expect(el.variant).toBe("body");
    expect(el.textContent).toContain("Quarterly review");
    expect(el.textContent).toContain("Revenue rose.");
  });

  it("applies the compact variant and reflects the size", async () => {
    const host = await mount(`<anga-prose size="sm" variant="compact"></anga-prose>`);
    const el = host.querySelector("anga-prose") as AngaProse;

    expect(el.getAttribute("size")).toBe("sm");
    expect(el.getAttribute("variant")).toBe("compact");
  });
});
