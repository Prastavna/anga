/**
 * SSR gate.
 *
 * Run with `vpx ./scripts/ssr-check.ts` (or plain Node with TypeScript type
 * stripping): every element must render to declarative shadow DOM without
 * touching `window` or a live document.
 */
import assert from "node:assert/strict";
import { html } from "lit";
import { manifests, renderToString } from "../src/ssr/index.ts";

const DSD = 'shadowrootmode="open"';

interface Case {
  tag: string;
  template: ReturnType<typeof html>;
  contains: string[];
}

const cases: Case[] = [
  {
    tag: "anga-input",
    template: html`<anga-input
      name="email"
      label="Email"
      hint="Receipts only"
      required
    ></anga-input>`,
    contains: ['part="input"', "aria-describedby=", `required`],
  },
  {
    tag: "anga-switch",
    template: html`<anga-switch name="digest" label="Digest"></anga-switch>`,
    contains: ['role="switch"', 'type="checkbox"'],
  },
  {
    tag: "anga-combobox",
    template: html`<anga-combobox
      label="City"
      .options=${[
        { value: "bei", label: "Beijing" },
        { value: "sha", label: "Shanghai" },
      ]}
    ></anga-combobox>`,
    contains: ['role="combobox"', 'aria-expanded="false"', 'role="listbox"'],
  },
  {
    tag: "anga-tabs",
    template: html`<anga-tabs label="Sections">
      <anga-tab slot="tab" panel="one">One</anga-tab>
      <anga-tab-panel name="one">Panel one</anga-tab-panel>
    </anga-tabs>`,
    contains: ['role="tablist"', 'name="tab"', 'role="tab"', 'role="tabpanel"'],
  },
  {
    tag: "anga-dialog",
    template: html`<anga-dialog label="Delete project" open>
      <p>Body</p>
    </anga-dialog>`,
    contains: ["<dialog", 'part="body"', "open"],
  },
  {
    tag: "anga-menu",
    template: html`<anga-menu label="Actions">
      <button slot="trigger" type="button">Open</button>
      <anga-menu-item value="a">Alpha</anga-menu-item>
    </anga-menu>`,
    contains: ['role="menu"', 'name="trigger"', 'role="menuitem"'],
  },
  {
    tag: "anga-tooltip",
    template: html`<anga-tooltip content="Deletes the project">
      <button type="button">Delete</button>
    </anga-tooltip>`,
    contains: ['role="tooltip"', "Deletes the project"],
  },
];

let failures = 0;

for (const testCase of cases) {
  try {
    const markup = await renderToString(testCase.template);
    assert.ok(markup.includes(DSD), `${testCase.tag}: no declarative shadow root`);
    for (const fragment of testCase.contains) {
      assert.ok(markup.includes(fragment), `${testCase.tag}: missing ${fragment}`);
    }
    assert.ok(!markup.includes("undefined"), `${testCase.tag}: rendered "undefined"`);
    console.log(`ok  ${testCase.tag}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${testCase.tag}`);
    console.error(error);
  }
}

assert.equal(manifests.length, 11, "every element is in the manifest registry");
console.log(`ok  ${manifests.length} manifests`);

if (failures > 0) {
  console.error(`\n${failures} SSR case(s) failed`);
  process.exit(1);
}

console.log("\nSSR gate passed");
