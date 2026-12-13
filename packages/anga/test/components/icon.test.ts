import { afterEach, describe, expect, it } from "vite-plus/test";
import { star, starFilled } from "@prastavna/icons/ui";
import "../../src/web/icon/element.ts";
import type { AngaIcon } from "../../src/web/icon/element.ts";
import { registerIcon, registerIcons, resolveIcon } from "../../src/icons.ts";
import { cleanup, mount, shadowOf } from "./support.ts";

afterEach(cleanup);

describe("anga-icon", () => {
  it("renders a registered icon and hides it from assistive technology", async () => {
    const host = await mount(`<anga-icon name="check"></anga-icon>`);
    const el = host.querySelector("anga-icon") as AngaIcon;
    const shadow = shadowOf(el);
    const box = shadow.querySelector(".icon");
    const svg = shadow.querySelector("svg");

    expect(box?.getAttribute("part")).toBe("icon");
    expect(box?.getAttribute("aria-hidden")).toBe("true");
    expect(box?.hasAttribute("role")).toBe(false);
    expect(svg?.getAttribute("part")).toBe("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg?.querySelector("path")).toBeTruthy();
  });

  it("becomes a labelled image when label is set", async () => {
    const host = await mount(`<anga-icon name="info" label="Information"></anga-icon>`);
    const el = host.querySelector("anga-icon") as AngaIcon;
    const box = shadowOf(el).querySelector(".icon");

    expect(box?.getAttribute("role")).toBe("img");
    expect(box?.getAttribute("aria-label")).toBe("Information");
    expect(box?.hasAttribute("aria-hidden")).toBe(false);
  });

  it("reflects size and mirror", async () => {
    const host = await mount(`<anga-icon name="star" size="lg" mirror></anga-icon>`);
    const el = host.querySelector("anga-icon") as AngaIcon;

    expect(el.getAttribute("size")).toBe("lg");
    expect(el.hasAttribute("mirror")).toBe(true);
    expect(shadowOf(el).querySelector(".icon")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("keeps the outline when a filled icon is not registered", async () => {
    const host = await mount(`<anga-icon name="check" variant="filled"></anga-icon>`);
    const el = host.querySelector("anga-icon") as AngaIcon;
    const svg = shadowOf(el).querySelector("svg");

    expect(svg?.getAttribute("fill")).toBe("none");
    expect(svg?.getAttribute("stroke")).toBe("currentColor");
  });

  it("falls back to the slot when the name is missing", async () => {
    const host = await mount(
      `<anga-icon name="not-registered"><svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3"></circle></svg></anga-icon>`,
    );
    const el = host.querySelector("anga-icon") as AngaIcon;

    expect(el.hasAttribute("data-missing")).toBe(true);
    expect(shadowOf(el).querySelector("slot")).toBeTruthy();
  });

  it("registers a custom icon", async () => {
    registerIcon("custom-cross", {
      viewBox: "0 0 24 24",
      nodes: [{ tag: "path", attrs: { d: "M4 4l16 16M20 4L4 20" } }],
    });

    const host = await mount(`<anga-icon name="custom-cross"></anga-icon>`);
    const svg = shadowOf(host.querySelector("anga-icon") as AngaIcon).querySelector("svg");

    expect(svg?.querySelector("path")?.getAttribute("d")).toBe("M4 4l16 16M20 4L4 20");
    expect(resolveIcon("custom-cross")?.viewBox).toBe("0 0 24 24");
  });

  it("registers a batch and reads a filled definition", async () => {
    registerIcons({
      dot: { nodes: [{ tag: "circle", attrs: { cx: "12", cy: "12", r: "3" } }] },
      "dot-filled": {
        variant: "filled",
        nodes: [{ tag: "circle", attrs: { cx: "12", cy: "12", r: "3", fill: "currentColor" } }],
      },
    });

    const host = await mount(`<anga-icon name="dot" variant="filled"></anga-icon>`);
    const svg = shadowOf(host.querySelector("anga-icon") as AngaIcon).querySelector("svg");

    expect(svg?.getAttribute("fill")).toBe("currentColor");
    expect(svg?.getAttribute("stroke")).toBe("none");
    expect(svg?.querySelector("circle")?.getAttribute("fill")).toBe("currentColor");
  });

  it("indexes a filled icon by its stable name", () => {
    registerIcons({ star, starFilled });

    expect(resolveIcon("star")?.variant).toBe("outline");
    expect(resolveIcon("star", "filled")?.variant).toBe("filled");
    expect(resolveIcon("star-filled")?.nodes).toBe(starFilled.nodes);
  });

  it("ships the core set", () => {
    for (const name of ["check", "chevron-down", "arrow-right", "calendar", "info"]) {
      expect(resolveIcon(name), name).toBeTruthy();
    }
  });

  it("rejects registration without nodes", () => {
    expect(() => registerIcon("empty", {})).toThrow(/structured nodes/);
  });
});
