import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/skeleton/element.ts";
import type { AngaSkeleton } from "../../src/web/skeleton/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-skeleton", () => {
  it("renders a decorative placeholder with the default animation", async () => {
    const host = await mount(`<anga-skeleton></anga-skeleton>`);
    const el = host.querySelector("anga-skeleton") as AngaSkeleton;
    const shadow = shadowOf(el);

    expect(el.variant).toBe("rect");
    expect(el.animation).toBe("pulse");
    const skeleton = shadow.querySelector('[part="skeleton"]')!;
    expect(skeleton.getAttribute("aria-hidden")).not.toBe("false");
  });

  it("applies explicit dimensions and reflects the shape", async () => {
    const host = await mount(
      `<anga-skeleton variant="circle" animation="wave" width="64px" height="64px"></anga-skeleton>`,
    );
    const el = host.querySelector("anga-skeleton") as AngaSkeleton;
    const shadow = shadowOf(el);

    expect(el.getAttribute("variant")).toBe("circle");
    expect(el.getAttribute("animation")).toBe("wave");
    const skeleton = shadow.querySelector<HTMLElement>('[part="skeleton"]')!;
    expect(skeleton.style.inlineSize).toBe("64px");
    expect(skeleton.style.blockSize).toBe("64px");
  });

  it("can disable the animation", async () => {
    const host = await mount(`<anga-skeleton animation="none"></anga-skeleton>`);
    const el = host.querySelector("anga-skeleton") as AngaSkeleton;
    await settle(host);
    expect(el.animation).toBe("none");
  });
});
