/**
 * SSR gate.
 *
 * Run with `vpx ./scripts/ssr-check.ts` (or plain Node with TypeScript type
 * stripping): every element must render to declarative shadow DOM without
 * touching `window` or a live document.
 */
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { html } from "lit";
import { manifests, renderToString } from "../src/ssr/index.ts";
import { adapters } from "../src/registry.ts";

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
  {
    tag: "anga-tab",
    template: html`<anga-tab panel="one">One</anga-tab>`,
    contains: ['role="tab"', "One"],
  },
  {
    tag: "anga-tab-panel",
    template: html`<anga-tab-panel name="one">Panel one</anga-tab-panel>`,
    contains: ['role="tabpanel"', "Panel one"],
  },
  {
    tag: "anga-menu-item",
    template: html`<anga-menu-item value="a">Alpha</anga-menu-item>`,
    contains: ['role="menuitem"', "Alpha"],
  },
  {
    tag: "anga-menu-separator",
    template: html`<anga-menu-separator></anga-menu-separator>`,
    contains: ['role="separator"'],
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

assert.equal(manifests.length, adapters.length, "every adapter is in the manifest registry");

const repeated = await renderToString(html`
  ${Array.from({ length: 10 }, () => html`<anga-input label="Email" name="email"></anga-input>`)}
`);
const repeatedGzip = gzipSync(Buffer.from(repeated)).length;
assert.ok(
  repeatedGzip < 4096,
  `SSR payload regressed: 10 inputs are ${repeatedGzip} bytes gzipped`,
);
console.log(`ok  SSR payload: 10 inputs, ${repeatedGzip} bytes gzipped`);
const missingCases = adapters.filter(
  (adapter) => !cases.some((testCase) => testCase.tag === adapter.manifest.tag),
);
assert.deepEqual(
  missingCases.map((adapter) => adapter.manifest.tag),
  [],
  "every element has an SSR case",
);
console.log(`ok  ${manifests.length} manifests`);

if (failures > 0) {
  console.error(`\n${failures} SSR case(s) failed`);
  process.exit(1);
}

console.log("\nSSR gate passed");
