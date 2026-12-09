import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/file-upload/element.ts";
import type { AngaFileUpload } from "../../src/web/file-upload/element.ts";
import { internalsOf } from "../setup.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function makeFile(name: string, size: number, type = "application/pdf"): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("anga-file-upload", () => {
  it("renders the empty state with label, drop zone and hint", async () => {
    const host = await mount(`
      <anga-file-upload label="Documents" hint="PDF files only"></anga-file-upload>
    `);
    const el = host.querySelector("anga-file-upload") as AngaFileUpload;
    const shadow = shadowOf(el);
    const input = shadow.querySelector<HTMLInputElement>('input[type="file"]')!;

    expect(shadow.querySelector('[part="field"]')).toBeTruthy();
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Documents");
    expect(shadow.querySelector('[part="dropzone"]')).toBeTruthy();
    expect(shadow.querySelector('[part="browse"]')?.textContent).toContain("Choose files");
    expect(input.multiple).toBe(false);

    const empty = shadow.querySelector<HTMLElement>('[part="empty"]')!;
    expect(empty.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelectorAll('[part="item"]').length).toBe(0);

    const hint = shadow.querySelector<HTMLElement>('[part="hint"]')!;
    expect(input.getAttribute("aria-describedby")).toContain(hint.id);
  });

  it("renders a file list with name and human-readable size", async () => {
    const host = await mount(`<anga-file-upload label="Documents" multiple></anga-file-upload>`);
    const el = host.querySelector("anga-file-upload") as AngaFileUpload;
    const shadow = shadowOf(el);

    el.files = [makeFile("brief.pdf", 2048)];
    await settle(host);

    expect(shadow.querySelector('[part="item"]')).toBeTruthy();
    expect(shadow.querySelector('[part="name"]')?.textContent).toContain("brief.pdf");
    expect(shadow.querySelector('[part="size"]')?.textContent).toContain("2 KB");
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("removes a file and emits remove", async () => {
    const host = await mount(`<anga-file-upload label="Documents"></anga-file-upload>`);
    const el = host.querySelector("anga-file-upload") as AngaFileUpload;
    const shadow = shadowOf(el);
    const file = makeFile("brief.pdf", 2048);

    el.files = [file];
    await settle(host);

    const removed: Array<{ file: File }> = [];
    el.addEventListener("remove", (event) =>
      removed.push((event as unknown as CustomEvent<{ file: File }>).detail),
    );

    shadow.querySelector<HTMLButtonElement>('[part="remove"]')!.click();
    await settle(host);

    expect(el.files).toHaveLength(0);
    expect(removed.at(-1)?.file.name).toBe("brief.pdf");
    expect(shadow.querySelector('[part="item"]')).toBeNull();
  });

  it("rejects an oversized file and keeps the selection empty", async () => {
    const host = await mount(`
      <anga-file-upload label="Documents" accept=".pdf" max-size="1024"></anga-file-upload>
    `);
    const el = host.querySelector("anga-file-upload") as AngaFileUpload;
    const shadow = shadowOf(el);
    const input = shadow.querySelector<HTMLInputElement>('input[type="file"]')!;

    const rejected: Array<{ file: File; reason: string }> = [];
    el.addEventListener("reject", (event) =>
      rejected.push((event as unknown as CustomEvent<{ file: File; reason: string }>).detail),
    );

    const big = makeFile("big.pdf", 2048);
    Object.defineProperty(input, "files", { value: [big], configurable: true });
    input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await settle(host);

    expect(rejected.at(-1)?.reason).toBe("size");
    expect(rejected.at(-1)?.file.name).toBe("big.pdf");
    expect(el.files).toHaveLength(0);
  });

  it("submits each file under the field name", async () => {
    const host = await mount(
      `<anga-file-upload name="documents" label="Documents"></anga-file-upload>`,
    );
    const el = host.querySelector("anga-file-upload") as AngaFileUpload;
    const internals = internalsOf(el)!;
    const captured: unknown[] = [];
    internals.setFormValue = (value) => captured.push(value);

    el.files = [makeFile("brief.pdf", 16)];
    await settle(host);

    const data = captured.at(-1);
    expect(data).toBeInstanceOf(FormData);
    const value = (data as FormData).get("documents");
    expect(value).toBeInstanceOf(File);
    expect((value as File).name).toBe("brief.pdf");
  });
});
