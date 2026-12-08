import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/carousel/element.ts";
import type { AngaCarousel } from "../../src/web/carousel/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

async function fixture() {
  const host = await mount(`
    <anga-carousel label="Gallery">
      <div>One</div>
      <div aria-label="Second slide">Two</div>
      <div>Three</div>
    </anga-carousel>
  `);
  const el = host.querySelector("anga-carousel") as AngaCarousel;
  const shadow = shadowOf(el);
  return {
    host,
    el,
    shadow,
    root: shadow.querySelector<HTMLElement>('[part="root"]')!,
    previous: shadow.querySelector<HTMLButtonElement>('[part="previous"]')!,
    next: shadow.querySelector<HTMLButtonElement>('[part="next"]')!,
    status: shadow.querySelector<HTMLElement>('[part="status"]')!,
  };
}

describe("anga-carousel", () => {
  it("renders the region, track and slide semantics", async () => {
    const { el, shadow, root, previous, next, status } = await fixture();
    const slides = Array.from(el.children) as HTMLElement[];

    expect(root.getAttribute("role")).toBe("region");
    expect(root.getAttribute("aria-roledescription")).toBe("carousel");
    expect(root.getAttribute("aria-label")).toBe("Gallery");
    expect(root.getAttribute("tabindex")).toBe("0");
    expect(shadow.querySelector('[part="viewport"]')).toBeTruthy();
    expect(shadow.querySelector('[part="track"]')).toBeTruthy();

    expect(slides).toHaveLength(3);
    expect(slides[0]!.getAttribute("role")).toBe("group");
    expect(slides[0]!.getAttribute("aria-roledescription")).toBe("slide");
    expect(slides[0]!.getAttribute("aria-label")).toBe("1 of 3");
    expect(slides[1]!.getAttribute("aria-label")).toBe("Second slide");
    expect(slides[2]!.getAttribute("aria-label")).toBe("3 of 3");

    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(false);
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent?.trim()).toBe("Slide 1 of 3");
  });

  it("moves with the built-in buttons and updates the status", async () => {
    const { host, el, previous, next, status } = await fixture();
    const changes: Array<{ index: number }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as CustomEvent<{ index: number }>).detail),
    );

    next.click();
    await settle(host);
    expect(el.index).toBe(1);
    expect(status.textContent?.trim()).toBe("Slide 2 of 3");
    expect(changes.at(-1)).toEqual({ index: 1 });

    next.click();
    await settle(host);
    expect(el.index).toBe(2);
    expect(next.disabled).toBe(true);
    expect(previous.disabled).toBe(false);

    previous.click();
    await settle(host);
    expect(el.index).toBe(1);
  });

  it("wraps with loop and disables at the ends without it", async () => {
    const { host, el, previous, next } = await fixture();

    el.loop = true;
    await settle(host);
    expect(previous.disabled).toBe(false);
    expect(next.disabled).toBe(false);

    el.index = 2;
    await settle(host);
    next.click();
    await settle(host);
    expect(el.index).toBe(0);

    previous.click();
    await settle(host);
    expect(el.index).toBe(2);

    el.loop = false;
    await settle(host);
    expect(next.disabled).toBe(true);
  });

  it("changes slides with the keyboard", async () => {
    const { host, el, shadow, root } = await fixture();

    el.focus();
    expect(shadow.activeElement).toBe(root);

    keydown(root, "ArrowRight");
    await settle(host);
    expect(el.index).toBe(1);

    keydown(root, "ArrowLeft");
    await settle(host);
    expect(el.index).toBe(0);

    keydown(el, "ArrowRight");
    await settle(host);
    expect(el.index).toBe(1);

    el.orientation = "vertical";
    await settle(host);
    keydown(root, "ArrowDown");
    await settle(host);
    expect(el.index).toBe(2);

    keydown(root, "ArrowUp");
    await settle(host);
    expect(el.index).toBe(1);
  });

  it("reads slides-per-view and applies it to the track", async () => {
    const host = await mount(`
      <anga-carousel slides-per-view="2">
        <div>One</div>
        <div>Two</div>
      </anga-carousel>
    `);
    const el = host.querySelector("anga-carousel") as AngaCarousel;
    const root = shadowOf(el).querySelector<HTMLElement>('[part="root"]')!;

    expect(el.slidesPerView).toBe(2);
    expect(el.getAttribute("slides-per-view")).toBe("2");
    expect(root.style.getPropertyValue("--carousel-per-view")).toBe("2");
  });

  it("lets slot controls replace the built-in buttons", async () => {
    const { host, el, next, shadow } = await fixture();
    const custom = document.createElement("button");
    custom.type = "button";
    custom.slot = "next";
    custom.textContent = "Forward";
    el.append(custom);
    await settle(host);

    expect(next.hasAttribute("hidden")).toBe(true);
    expect(el.querySelector('[slot="next"]')).toBe(custom);
    expect(shadow.querySelectorAll('[part="next"]')).toHaveLength(1);
  });
});
