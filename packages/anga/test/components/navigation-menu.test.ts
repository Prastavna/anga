import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/navigation-menu/element.ts";
import "../../src/web/navigation-menu-item/element.ts";
import type { AngaNavigationMenu } from "../../src/web/navigation-menu/element.ts";
import type { AngaNavigationMenuItem } from "../../src/web/navigation-menu-item/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const nav = (body: string) =>
  `<anga-navigation-menu label="Sections">${body}</anga-navigation-menu>`;

const triggerOf = (item: AngaNavigationMenuItem): HTMLButtonElement =>
  shadowOf(item).querySelector<HTMLButtonElement>('[part="trigger"]')!;

describe("anga-navigation-menu", () => {
  it("renders a labelled nav with a list", async () => {
    const host = await mount(
      nav(
        `<anga-navigation-menu-item label="One" value="one"><a href="#one">One</a></anga-navigation-menu-item>`,
      ),
    );
    const el = host.querySelector("anga-navigation-menu") as AngaNavigationMenu;
    const shadow = shadowOf(el);

    expect(el.label).toBe("Sections");
    expect(el.delay).toBe(150);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-label")).toBe("Sections");
    expect(shadow.querySelector('[part="list"]')?.getAttribute("role")).toBe("list");
    expect(shadow.querySelector("slot")).toBeTruthy();
  });

  it("moves focus between item triggers with arrow keys and wraps", async () => {
    const host = await mount(
      nav(`
        <anga-navigation-menu-item label="One" value="one"><a href="#one">One</a></anga-navigation-menu-item>
        <anga-navigation-menu-item label="Two" value="two"><a href="#two">Two</a></anga-navigation-menu-item>
        <anga-navigation-menu-item label="Three" value="three"><a href="#three">Three</a></anga-navigation-menu-item>
      `),
    );
    const el = host.querySelector("anga-navigation-menu") as AngaNavigationMenu;
    const items = Array.from(
      el.querySelectorAll<AngaNavigationMenuItem>("anga-navigation-menu-item"),
    );

    expect(triggerOf(items[0]!).getAttribute("tabindex")).toBe("0");
    expect(triggerOf(items[1]!).getAttribute("tabindex")).toBe("-1");
    expect(triggerOf(items[2]!).getAttribute("tabindex")).toBe("-1");

    triggerOf(items[0]!).focus();
    keydown(triggerOf(items[0]!), "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(items[1]);
    expect(shadowOf(items[1]!).activeElement).toBe(triggerOf(items[1]!));

    keydown(triggerOf(items[1]!), "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(items[2]);

    keydown(triggerOf(items[2]!), "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(triggerOf(items[0]!), "ArrowLeft");
    await settle(host);
    expect(document.activeElement).toBe(items[2]);

    keydown(triggerOf(items[2]!), "Home");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);

    keydown(triggerOf(items[0]!), "End");
    await settle(host);
    expect(document.activeElement).toBe(items[2]);
  });

  it("keeps only one item panel open", async () => {
    const host = await mount(
      nav(`
        <anga-navigation-menu-item label="One" value="one"><a href="#one">One</a></anga-navigation-menu-item>
        <anga-navigation-menu-item label="Two" value="two"><a href="#two">Two</a></anga-navigation-menu-item>
      `),
    );
    const el = host.querySelector("anga-navigation-menu") as AngaNavigationMenu;
    const items = Array.from(
      el.querySelectorAll<AngaNavigationMenuItem>("anga-navigation-menu-item"),
    );

    triggerOf(items[0]!).click();
    await settle(host);
    expect(items[0]!.open).toBe(true);
    expect(items[1]!.open).toBe(false);

    triggerOf(items[1]!).click();
    await settle(host);
    expect(items[0]!.open).toBe(false);
    expect(items[1]!.open).toBe(true);
    expect(items.filter((item) => item.open)).toHaveLength(1);
  });

  it("skips disabled triggers in the roving order", async () => {
    const host = await mount(
      nav(`
        <anga-navigation-menu-item label="One" value="one"><a href="#one">One</a></anga-navigation-menu-item>
        <anga-navigation-menu-item label="Two" value="two"><a href="#two">Two</a></anga-navigation-menu-item>
        <anga-navigation-menu-item label="Three" value="three" disabled><a href="#three">Three</a></anga-navigation-menu-item>
      `),
    );
    const el = host.querySelector("anga-navigation-menu") as AngaNavigationMenu;
    const items = Array.from(
      el.querySelectorAll<AngaNavigationMenuItem>("anga-navigation-menu-item"),
    );

    triggerOf(items[1]!).focus();
    keydown(triggerOf(items[1]!), "ArrowRight");
    await settle(host);
    expect(document.activeElement).toBe(items[0]);
  });

  it("keeps one panel open for programmatic open changes", async () => {
    const host = await mount(
      nav(`
        <anga-navigation-menu-item label="One" value="one"><a href="#one">One</a></anga-navigation-menu-item>
        <anga-navigation-menu-item label="Two" value="two"><a href="#two">Two</a></anga-navigation-menu-item>
      `),
    );
    const el = host.querySelector("anga-navigation-menu") as AngaNavigationMenu;
    const items = Array.from(
      el.querySelectorAll<AngaNavigationMenuItem>("anga-navigation-menu-item"),
    );

    items[0]!.open = true;
    await settle(host);
    items[1]!.open = true;
    await settle(host);

    expect(items[0]!.open).toBe(false);
    expect(items[1]!.open).toBe(true);
  });
});
