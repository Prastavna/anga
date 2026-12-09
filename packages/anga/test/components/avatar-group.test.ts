import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/avatar/element.ts";
import "../../src/web/avatar-group/element.ts";
import type { AngaAvatarGroup, AvatarGroupItem } from "../../src/web/avatar-group/element.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const people: AvatarGroupItem[] = [
  { name: "Ada Lovelace" },
  { name: "Grace Hopper" },
  { name: "Alan Turing" },
];

async function mountGroup(attrs = ""): Promise<{ host: HTMLDivElement; el: AngaAvatarGroup }> {
  const host = await mount(`<anga-avatar-group label="People" ${attrs}></anga-avatar-group>`);
  const el = host.querySelector("anga-avatar-group") as AngaAvatarGroup;
  el.items = people;
  await settle(host);
  return { host, el };
}

describe("anga-avatar-group", () => {
  it("renders the labelled group", async () => {
    const { el } = await mountGroup('max="2" total="5"');
    const root = shadowOf(el).querySelector<HTMLElement>('[part="root"]')!;

    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("People");
  });

  it("shows max avatars and an overflow badge", async () => {
    const { el } = await mountGroup('max="2" total="5"');
    const shadow = shadowOf(el);
    const avatars = shadow.querySelectorAll('[part="avatar"]');
    const overflow = shadow.querySelector<HTMLElement>('[part="overflow"]')!;

    expect(avatars).toHaveLength(2);
    expect(overflow.textContent?.trim()).toBe("+3");
    expect(overflow.getAttribute("aria-label")).toBe("3 more");
    expect(overflow.hasAttribute("hidden")).toBe(false);
  });

  it("uses the item count when total is zero", async () => {
    const { el } = await mountGroup('max="2"');
    const overflow = shadowOf(el).querySelector<HTMLElement>('[part="overflow"]')!;

    expect(overflow.textContent?.trim()).toBe("+1");
  });

  it("hides the overflow badge when everything fits", async () => {
    const { el } = await mountGroup('max="4"');
    const overflow = shadowOf(el).querySelector<HTMLElement>('[part="overflow"]')!;

    expect(overflow.hasAttribute("hidden")).toBe(true);
  });

  it("passes the size to every avatar", async () => {
    const { el } = await mountGroup('max="2" size="lg"');
    const shadow = shadowOf(el);

    expect(el.getAttribute("size")).toBe("lg");
    for (const avatar of shadow.querySelectorAll("anga-avatar")) {
      expect(avatar.getAttribute("size")).toBe("lg");
    }
  });
});
