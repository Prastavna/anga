import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/scroll-area/element.ts";
import type { AngaScrollArea } from "../../src/web/scroll-area/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

describe("anga-scroll-area", () => {
  it("renders a labelled, focusable region", async () => {
    const host = await mount(`
      <anga-scroll-area label="Build output" tabindex="3">
        <p>Line one</p>
      </anga-scroll-area>
    `);
    const el = host.querySelector("anga-scroll-area") as AngaScrollArea;
    const shadow = shadowOf(el);
    const viewport = shadow.querySelector<HTMLElement>('[part="viewport"]');

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(viewport).toBeTruthy();
    expect(viewport!.getAttribute("role")).toBe("region");
    expect(viewport!.getAttribute("aria-label")).toBe("Build output");
    expect(viewport!.getAttribute("tabindex")).toBe("3");
    expect(el.tabindex).toBe(3);
    expect(el.orientation).toBe("vertical");
    expect(viewport!.className).toContain("viewport-vertical");

    el.focus();
    expect(shadow.activeElement).toBe(viewport);
  });

  it("omits aria-label when no label is set", async () => {
    const host = await mount(`<anga-scroll-area></anga-scroll-area>`);
    const el = host.querySelector("anga-scroll-area") as AngaScrollArea;
    const viewport = shadowOf(el).querySelector('[part="viewport"]');

    expect(viewport!.getAttribute("aria-label")).toBeNull();
    expect(viewport!.getAttribute("tabindex")).toBe("0");
  });

  it("scrolls through its public methods", async () => {
    const host = await mount(`<anga-scroll-area>Long content</anga-scroll-area>`);
    const el = host.querySelector("anga-scroll-area") as AngaScrollArea;
    const viewport = shadowOf(el).querySelector<HTMLElement>('[part="viewport"]')!;

    Object.defineProperty(viewport, "scrollHeight", { configurable: true, value: 500 });
    Object.defineProperty(viewport, "scrollWidth", { configurable: true, value: 300 });

    el.scrollToEnd();
    expect(viewport.scrollTop).toBe(500);

    el.scrollToStart();
    expect(viewport.scrollTop).toBe(0);

    viewport.scrollTop = 100;
    el.scrollBy(25);
    expect(viewport.scrollTop).toBe(125);
  });

  it("scrolls horizontally and keeps native overflow", async () => {
    const host = await mount(
      `<anga-scroll-area orientation="horizontal">Wide content</anga-scroll-area>`,
    );
    const el = host.querySelector("anga-scroll-area") as AngaScrollArea;
    const viewport = shadowOf(el).querySelector<HTMLElement>('[part="viewport"]')!;

    expect(viewport.className).toContain("viewport-horizontal");

    Object.defineProperty(viewport, "scrollWidth", { configurable: true, value: 600 });
    el.scrollToEnd();
    expect(viewport.scrollLeft).toBe(600);

    viewport.scrollLeft = 100;
    el.scrollBy(25);
    expect(viewport.scrollLeft).toBe(125);
  });

  it("hides the scrollbar without disabling scrolling", async () => {
    const host = await mount(`<anga-scroll-area scrollbar="hidden">Text</anga-scroll-area>`);
    const el = host.querySelector("anga-scroll-area") as AngaScrollArea;

    expect(el.scrollbar).toBe("hidden");
    expect(el.getAttribute("scrollbar")).toBe("hidden");
    expect(shadowOf(el).querySelector('[part="viewport"]')!.className).toContain(
      "scrollbar-hidden",
    );

    el.scrollbar = "always";
    await settle(host);
    expect(shadowOf(el).querySelector('[part="viewport"]')!.className).toContain(
      "scrollbar-always",
    );
  });
});
