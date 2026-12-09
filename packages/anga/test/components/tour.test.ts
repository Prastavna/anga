import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/tour/element.ts";
import type { AngaTour } from "../../src/web/tour/element.ts";
import { tourFixture } from "../fixtures/tour.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

async function create() {
  const host = await mount(`<anga-tour></anga-tour>`);
  const el = host.querySelector("anga-tour") as AngaTour;
  Object.assign(el, tourFixture);
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
}

describe("anga-tour", () => {
  it("renders the current step in a labelled non-modal dialog", async () => {
    const { el, shadow } = await create();
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    const title = shadow.querySelector('[part="title"]')!;

    expect(el.open).toBe(true);
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.getAttribute("aria-modal")).toBe("false");
    expect(panel.getAttribute("aria-labelledby")).toBe(title.id);
    expect(title.textContent?.trim()).toBe("Welcome");
    expect(shadow.querySelector('[part="description"]')?.textContent?.trim()).toBe("A short tour");
    expect(shadow.querySelector('[part="progress"]')?.textContent?.trim()).toBe("Step 1 of 2");
    expect(shadow.querySelector('[part="previous"]')).toBeTruthy();
    expect(shadow.querySelector('[part="next"]')).toBeTruthy();
    expect(shadow.querySelector('[part="close"]')).toBeTruthy();
    expect(shadow.querySelector('[part="arrow"]')).toBeTruthy();
    expect(shadow.activeElement).toBe(panel);
  });

  it("moves with next and previous", async () => {
    const { host, el, shadow } = await create();
    const changes: Array<{ index: number }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as CustomEvent<{ index: number }>).detail),
    );

    const next = shadow.querySelector<HTMLButtonElement>('[part="next"]')!;
    const previous = shadow.querySelector<HTMLButtonElement>('[part="previous"]')!;

    next.click();
    await settle(host);

    expect(el.index).toBe(1);
    expect(changes.at(-1)).toEqual({ index: 1 });
    expect(shadow.querySelector('[part="title"]')?.textContent?.trim()).toBe("Next");
    expect(shadow.querySelector('[part="progress"]')?.textContent?.trim()).toBe("Step 2 of 2");
    expect(next.textContent?.trim()).toBe("Done");
    expect(previous.disabled).toBe(false);

    previous.click();
    await settle(host);

    expect(el.index).toBe(0);
    expect(shadow.querySelector('[part="title"]')?.textContent?.trim()).toBe("Welcome");
  });

  it("closes from the close button", async () => {
    const { host, el, shadow } = await create();
    const closes: Array<{ reason: string }> = [];
    el.addEventListener("close", (event) =>
      closes.push((event as CustomEvent<{ reason: string }>).detail),
    );
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;

    shadow.querySelector<HTMLButtonElement>('[part="close"]')!.click();
    await settle(host);

    expect(el.open).toBe(false);
    expect(closes.at(-1)).toEqual({ reason: "close" });
    expect(panel.hasAttribute("open")).toBe(false);
  });

  it("closes on Escape", async () => {
    const { host, el } = await create();
    const closes: Array<{ reason: string }> = [];
    el.addEventListener("close", (event) =>
      closes.push((event as CustomEvent<{ reason: string }>).detail),
    );

    keydown(document.body, "Escape");
    await settle(host);

    expect(el.open).toBe(false);
    expect(closes.at(-1)).toEqual({ reason: "escape" });
  });

  it("moves with arrow keys when focus is inside the panel", async () => {
    const { host, el, shadow } = await create();
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;

    keydown(panel, "ArrowRight");
    await settle(host);
    expect(el.index).toBe(1);

    keydown(panel, "ArrowLeft");
    await settle(host);
    expect(el.index).toBe(0);
  });

  it("completes on the last step", async () => {
    const { host, el, shadow } = await create();
    const closes: Array<{ reason: string }> = [];
    let completions = 0;
    el.addEventListener("close", (event) =>
      closes.push((event as CustomEvent<{ reason: string }>).detail),
    );
    el.addEventListener("complete", () => {
      completions += 1;
    });

    el.index = 1;
    await settle(host);

    const next = shadow.querySelector<HTMLButtonElement>('[part="next"]')!;
    expect(next.textContent?.trim()).toBe("Done");

    next.click();
    await settle(host);

    expect(el.open).toBe(false);
    expect(closes.at(-1)).toEqual({ reason: "done" });
    expect(completions).toBe(1);
  });

  it("centres the panel when the target is missing", async () => {
    const { host, el, shadow } = await create();

    el.steps = [{ target: "#missing-target", title: "Orphan" }];
    el.index = 0;
    await settle(host);

    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;
    expect(panel.dataset.placement).toBe("center");
    expect(shadow.querySelector('[part="arrow"]')?.hasAttribute("hidden")).toBe(true);
  });
});
