import { afterEach, describe, expect, it } from "vite-plus/test";
import "../../src/web/alert-dialog/element.ts";
import type { AngaAlertDialog } from "../../src/web/alert-dialog/element.ts";
import { cleanup, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function dialogOf(el: AngaAlertDialog): HTMLDialogElement {
  return shadowOf(el).querySelector("dialog")!;
}

function count(el: AngaAlertDialog, name: string): () => number {
  let total = 0;
  el.addEventListener(name, () => {
    total += 1;
  });
  return () => total;
}

describe("anga-alert-dialog", () => {
  it("renders every documented part", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"
        description="This cannot be undone.">
      </anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const shadow = shadowOf(el);

    for (const part of [
      "dialog",
      "panel",
      "icon",
      "title",
      "description",
      "body",
      "actions",
      "cancel",
      "confirm",
    ]) {
      expect(shadow.querySelector(`[part~="${part}"]`), part).toBeTruthy();
    }

    expect(dialogOf(el).open).toBe(true);
    expect(dialogOf(el).getAttribute("aria-label")).toBe("Delete project");
    expect(shadow.querySelector('[part="title"]')!.textContent).toContain("Delete project");
    expect(shadow.querySelector('[part="description"]')!.textContent).toContain("cannot be undone");
  });

  it("focuses Cancel when it opens", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const shadow = shadowOf(el);

    await settle(host);
    expect(shadow.activeElement).toBe(shadow.querySelector('[part="cancel"]'));
  });

  it("emits cancel then close from Cancel", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const cancels = count(el, "cancel");
    const closes = count(el, "close");

    shadowOf(el).querySelector<HTMLButtonElement>('[part="cancel"]')!.click();
    await settle(host);

    expect(cancels()).toBe(1);
    expect(closes()).toBe(1);
    expect(el.open).toBe(false);
    expect(dialogOf(el).open).toBe(false);
  });

  it("emits cancel then close from Escape", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const cancels = count(el, "cancel");
    const closes = count(el, "close");

    keydown(el, "Escape");
    await settle(host);

    expect(cancels()).toBe(1);
    expect(closes()).toBe(1);
    expect(el.open).toBe(false);
  });

  it("treats the native cancel event as Escape", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const cancels = count(el, "cancel");
    const cancel = new Event("cancel", { cancelable: true });

    dialogOf(el).dispatchEvent(cancel);
    await settle(host);

    expect(cancel.defaultPrevented).toBe(true);
    expect(cancels()).toBe(1);
    expect(el.open).toBe(false);
  });

  it("emits confirm and keeps the dialog open", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const confirms = count(el, "confirm");
    const confirmButton = shadowOf(el).querySelector<HTMLButtonElement>('[part="confirm"]')!;

    confirmButton.click();
    await settle(host);

    expect(confirms()).toBe(1);
    expect(el.open).toBe(true);
  });

  it("emits confirm on Enter over Confirm", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const confirms = count(el, "confirm");
    const confirmButton = shadowOf(el).querySelector<HTMLButtonElement>('[part="confirm"]')!;

    keydown(confirmButton, "Enter");
    expect(confirms()).toBe(1);
  });

  it("disables both buttons and sets aria-busy while loading", async () => {
    const host = await mount(`
      <anga-alert-dialog open loading label="Delete project" title="Delete project">
      </anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const shadow = shadowOf(el);
    const cancels = count(el, "cancel");
    const confirms = count(el, "confirm");

    expect(shadow.querySelector('[part="panel"]')!.getAttribute("aria-busy")).toBe("true");
    expect(shadow.querySelector<HTMLButtonElement>('[part="cancel"]')!.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part="confirm"]')!.disabled).toBe(true);

    shadow.querySelector<HTMLButtonElement>('[part="confirm"]')!.click();
    expect(confirms()).toBe(0);
    expect(cancels()).toBe(0);
  });

  it("shows the header close button only when closable", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    const closes = count(el, "close");
    const cancels = count(el, "cancel");

    expect(shadowOf(el).querySelector(".close")!.hasAttribute("hidden")).toBe(true);

    el.closable = true;
    await settle(host);
    shadowOf(el).querySelector<HTMLButtonElement>(".close")!.click();
    await settle(host);

    expect(closes()).toBe(1);
    expect(cancels()).toBe(0);
    expect(el.open).toBe(false);
  });

  it("never closes on a backdrop click", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project"></anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;

    dialogOf(el).click();
    await settle(host);
    expect(el.open).toBe(true);
  });

  it("hides the built-in buttons when actions are slotted", async () => {
    const host = await mount(`
      <anga-alert-dialog open label="Delete project" title="Delete project">
        <button slot="actions" type="button">Keep</button>
      </anga-alert-dialog>
    `);
    const el = host.querySelector("anga-alert-dialog") as AngaAlertDialog;
    await settle(host);

    expect(shadowOf(el).querySelector('[part="cancel"]')!.hasAttribute("hidden")).toBe(true);
    expect(shadowOf(el).querySelector('[part="confirm"]')!.hasAttribute("hidden")).toBe(true);
    expect(el.querySelector('[slot="actions"]')).toBeTruthy();
  });
});
