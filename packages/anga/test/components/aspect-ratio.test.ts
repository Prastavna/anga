import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/aspect-ratio/element.ts";
import type { AngaAspectRatio } from "../../src/web/aspect-ratio/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-aspect-ratio", () => {
  it("applies the ratio and fit", async () => {
    const host = await mount(`
      <anga-aspect-ratio ratio="1.5" fit="contain">
        <img src="/cover.png" alt="Cover" />
      </anga-aspect-ratio>
    `);
    const el = host.querySelector("anga-aspect-ratio") as AngaAspectRatio;
    const shadow = shadowOf(el);
    const root = shadow.querySelector('[part="root"]') as HTMLElement;

    expect(root.style.aspectRatio).toContain("1.5");
    expect(el.ratio).toBe(1.5);
    expect(el.getAttribute("fit")).toBe("contain");
    expect(shadow.querySelector("slot")).toBeTruthy();
  });

  it("uses a 16 by 9 default", async () => {
    const host = await mount(`<anga-aspect-ratio></anga-aspect-ratio>`);
    const el = host.querySelector("anga-aspect-ratio") as AngaAspectRatio;
    const root = shadowOf(el).querySelector('[part="root"]') as HTMLElement;

    expect(el.ratio).toBe(1.7777778);
    expect(root.style.aspectRatio).toContain("1.7777778");
    expect(el.fit).toBe("cover");
  });
});
