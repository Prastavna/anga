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
    tag: "anga-button",
    template: html`<anga-button type="submit" name="intent" value="save" variant="primary">
      Save
    </anga-button>`,
    contains: ['part="button"', 'type="button"', "Save"],
  },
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
    tag: "anga-textarea",
    template: html`<anga-textarea
      name="notes"
      label="Notes"
      hint="Markdown is fine"
      required
    ></anga-textarea>`,
    contains: ['part="textarea"', "aria-describedby=", "required", "<textarea"],
  },
  {
    tag: "anga-select",
    template: html`<anga-select
      name="country"
      label="Country"
      hint="Where you live"
      placeholder="Choose a country"
      .options=${[
        { value: "in", label: "India" },
        { value: "us", label: "United States" },
      ]}
    ></anga-select>`,
    contains: ["<select", 'part="select"', "Choose a country", "United States"],
  },
  {
    tag: "anga-checkbox",
    template: html`<anga-checkbox
      name="alerts"
      label="Email alerts"
      hint="At most one per day"
      value="email"
    ></anga-checkbox>`,
    contains: ['type="checkbox"', 'part="box"', "Email alerts"],
  },
  {
    tag: "anga-checkbox-group",
    template: html`<anga-checkbox-group
      name="topics"
      label="Topics"
      hint="Pick any"
      required
      .options=${[
        { value: "email", label: "Email" },
        { value: "product", label: "Product" },
      ]}
    ></anga-checkbox-group>`,
    contains: ['role="group"', 'type="checkbox"', "aria-required", "Email", "Product"],
  },
  {
    tag: "anga-radio-group",
    template: html`<anga-radio-group
      name="plan"
      label="Plan"
      hint="Change any time"
      required
      .options=${[
        { value: "starter", label: "Starter" },
        { value: "pro", label: "Pro" },
      ]}
    ></anga-radio-group>`,
    contains: ['role="radiogroup"', 'type="radio"', "aria-required", "Starter", "Pro"],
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
    tag: "anga-error-summary",
    template: html`<anga-error-summary
      heading="Check these fields"
      .errors=${[{ label: "Email", message: "Enter an email" }]}
    ></anga-error-summary>`,
    contains: ['role="alert"', "Check these fields", "Email", "Enter an email"],
  },
  {
    tag: "anga-message-scroller",
    template: html`<anga-message-scroller label="Conversation">
      <anga-message-item message-id="m1" scroll-anchor>Hello</anga-message-item>
    </anga-message-scroller>`,
    contains: [
      'part="viewport"',
      'part="content"',
      'part="button"',
      'role="region"',
      'role="log"',
      "data-pending-scroll",
      'message-id="m1"',
      "scroll-anchor",
      "Hello",
    ],
  },
  {
    tag: "anga-message-item",
    template: html`<anga-message-item message-id="m1" scroll-anchor>Hello</anga-message-item>`,
    contains: ['part="item"', 'message-id="m1"', "scroll-anchor", "Hello"],
  },
  {
    tag: "anga-message",
    template: html`<anga-message
      align="end"
      name="Ada"
      time="10:02"
      status="Delivered"
      avatar-src="/ada.png"
    >
      <anga-bubble variant="solid" align="end"><p>Hello</p></anga-bubble>
    </anga-message>`,
    contains: [
      'part="row"',
      'part="avatar"',
      'part="content"',
      'part="header"',
      'part="footer"',
      "Ada",
      "10:02",
      "Delivered",
      "/ada.png",
    ],
  },
  {
    tag: "anga-bubble",
    template: html`<anga-bubble variant="solid" align="end"><p>Hello</p></anga-bubble>`,
    contains: ['part="bubble"', 'part="content"', 'part="actions"', 'part="reactions"', "Hello"],
  },
  {
    tag: "anga-marker",
    template: html`<anga-marker variant="status" tone="running" live>
      <anga-spinner slot="icon" size="sm"></anga-spinner>
      Thinking
    </anga-marker>`,
    contains: [
      'part="marker"',
      'part="line"',
      'part="icon"',
      'part="content"',
      'role="status"',
      "Thinking",
    ],
  },
  {
    tag: "anga-spinner",
    template: html`<anga-spinner size="sm" label="Loading"></anga-spinner>`,
    contains: ['part="spinner"', 'role="status"', 'aria-label="Loading"'],
  },
  {
    tag: "anga-prompt-input",
    template: html`<anga-prompt-input
      label="Message"
      placeholder="Ask a follow-up"
      value="Hello"
      max-rows="6"
    ></anga-prompt-input>`,
    contains: [
      'part="group"',
      'role="group"',
      'aria-label="Message"',
      "<textarea",
      'part="textarea"',
      'part="attach"',
      'part="send"',
      'part="button"',
      "Hello",
      "Send",
    ],
  },
  {
    tag: "anga-attachment",
    template: html`<anga-attachment
      name="brief.pdf"
      size="2048"
      type="application/pdf"
      status="uploading"
      progress="40"
      removable
    ></anga-attachment>`,
    contains: [
      'part="media"',
      'part="meta"',
      'part="progress"',
      'part="actions"',
      "brief.pdf",
      "2 KB",
      'role="progressbar"',
      'aria-valuenow="40"',
      "Remove brief.pdf",
    ],
  },
  {
    tag: "anga-disclosure",
    template: html`<anga-disclosure summary="Reasoning" open variant="bordered">
      <p>Compared three cohorts.</p>
    </anga-disclosure>`,
    contains: [
      'part="root"',
      "<details",
      'part="trigger"',
      'part="icon"',
      'part="label"',
      'part="content"',
      "Reasoning",
      "Compared three cohorts.",
      "open",
    ],
  },
  {
    tag: "anga-progress",
    template: html`<anga-progress
      label="Uploading"
      value="40"
      max="100"
      show-value
      size="lg"
    ></anga-progress>`,
    contains: [
      'part="track"',
      'part="fill"',
      'part="value"',
      'role="progressbar"',
      'aria-label="Uploading"',
      'aria-valuenow="40"',
      'aria-valuemax="100"',
      "40%",
    ],
  },
  {
    tag: "anga-popover",
    template: html`<anga-popover label="Citation">
      <button slot="trigger" type="button">Open</button>
      <p>Source</p>
    </anga-popover>`,
    contains: [
      'part="trigger"',
      'part="panel"',
      'popover="manual"',
      'role="dialog"',
      'aria-label="Citation"',
      'name="trigger"',
      "Source",
    ],
  },
  {
    tag: "anga-code-block",
    template: html`<anga-code-block
      language="ts"
      filename="answer.ts"
      .code=${"const answer = 42;\nconsole.log(answer);"}
    ></anga-code-block>`,
    contains: [
      'part="root"',
      'part="header"',
      'part="filename"',
      'part="language"',
      'part="actions"',
      'part="copy"',
      'part="pre"',
      'part="code"',
      'role="group"',
      "answer.ts",
      "const answer = 42;",
      "console.log(answer);",
    ],
  },
  {
    tag: "anga-trace",
    template: html`<anga-trace label="Agent trace">
      <anga-trace-item title="Search" status="running" duration="1.2s"
        >Read three files</anga-trace-item
      >
    </anga-trace>`,
    contains: [
      'part="list"',
      'role="list"',
      'aria-label="Agent trace"',
      'part="item"',
      "Search",
      "1.2s",
      "Read three files",
    ],
  },
  {
    tag: "anga-trace-item",
    template: html`<anga-trace-item title="Search" status="running" duration="1.2s"
      >Read three files</anga-trace-item
    >`,
    contains: [
      'part="item"',
      'part="status"',
      'part="title"',
      'part="duration"',
      'part="content"',
      "Search",
      "1.2s",
      "Read three files",
    ],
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
  {
    tag: "anga-alert",
    template: html`<anga-alert
      variant="warning"
      live
      title="Trial ending"
      description="Two days left."
      dismissible
    ></anga-alert>`,
    contains: [
      'part="root"',
      'part="icon"',
      'part="content"',
      'part="title"',
      'part="description"',
      'part="close"',
      'role="status"',
      'aria-live="polite"',
      "Trial ending",
      "Two days left.",
      "Dismiss",
    ],
  },
  {
    tag: "anga-avatar",
    template: html`<anga-avatar name="Ada Lovelace" status="online"></anga-avatar>`,
    contains: [
      'part="root"',
      'part="image"',
      'part="fallback"',
      'part="status"',
      'role="img"',
      'aria-label="Ada Lovelace"',
      "AL",
    ],
  },
  {
    tag: "anga-badge",
    template: html`<anga-badge variant="success" dot pill>Deployed</anga-badge>`,
    contains: ['part="badge"', 'part="dot"', 'part="icon"', 'part="label"', "Deployed"],
  },
  {
    tag: "anga-card",
    template: html`<anga-card variant="elevated" size="lg">
      <h3 slot="title">Quarterly report</h3>
      <p slot="description">Revenue and churn</p>
      <p>Body copy</p>
    </anga-card>`,
    contains: [
      'part="root"',
      'part="media"',
      'part="header"',
      'part="title"',
      'part="description"',
      'part="actions"',
      'part="content"',
      'part="footer"',
      "Quarterly report",
      "Revenue and churn",
      "Body copy",
    ],
  },
  {
    tag: "anga-empty",
    template: html`<anga-empty
      title="No projects yet"
      description="Create one to begin."
      bordered
    ></anga-empty>`,
    contains: [
      'part="root"',
      'part="icon"',
      'part="title"',
      'part="description"',
      'part="actions"',
      "No projects yet",
      "Create one to begin.",
    ],
  },
  {
    tag: "anga-label",
    template: html`<anga-label for="email" required>Email</anga-label>`,
    contains: ['part="label"', 'part="text"', 'part="required"', 'for="email"', "Email"],
  },
  {
    tag: "anga-separator",
    template: html`<anga-separator .decorative=${false} label="Today"></anga-separator>`,
    contains: [
      'part="root"',
      'part="line"',
      'part="label"',
      'part="trailing"',
      'role="separator"',
      "Today",
    ],
  },
  {
    tag: "anga-skeleton",
    template: html`<anga-skeleton variant="circle" animation="wave" width="64px"></anga-skeleton>`,
    contains: ['part="skeleton"', "64px"],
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

/** The start tag of a rendered panel, for asserting the `hidden` marker. */
const panelTag = (markup: string, name: string): string =>
  new RegExp(`<anga-tab-panel[^>]*name="${name}"[^>]*>`).exec(markup)?.[0] ??
  assert.fail(`no <anga-tab-panel name="${name}"> in ${markup}`);

const panelMarkup = (value: string, firstDisabled = false) =>
  renderToString(html`
    <anga-tabs label="Sections" value=${value}>
      <anga-tab slot="tab" panel="one" ?disabled=${firstDisabled}>One</anga-tab>
      <anga-tab slot="tab" panel="two">Two</anga-tab>
      <anga-tab-panel name="one">Panel one</anga-tab-panel>
      <anga-tab-panel name="two">Panel two</anga-tab-panel>
    </anga-tabs>
  `);

// The panel the client selects is the only one visible in the first response.
const twoSelected = await panelMarkup("two");
assert.ok(panelTag(twoSelected, "one").includes(" hidden"), "unselected first panel is hidden");
assert.ok(!panelTag(twoSelected, "two").includes(" hidden"), "selected second panel is visible");

const firstSelected = await panelMarkup("");
assert.ok(
  !panelTag(firstSelected, "one").includes(" hidden"),
  "first panel is selected by default",
);
assert.ok(panelTag(firstSelected, "two").includes(" hidden"), "default selection hides the rest");

const firstDisabled = await panelMarkup("", true);
assert.ok(panelTag(firstDisabled, "one").includes(" hidden"), "disabled first tab is skipped");
assert.ok(!panelTag(firstDisabled, "two").includes(" hidden"), "next enabled tab is selected");

// A value that names a disabled tab falls back to the first enabled tab.
const disabledTarget = await panelMarkup("one", true);
assert.ok(panelTag(disabledTarget, "one").includes(" hidden"), "disabled value target is skipped");
assert.ok(!panelTag(disabledTarget, "two").includes(" hidden"), "enabled tab takes over");

// A value that matches no tab falls back to the first enabled tab, as it does
// on the client.
const unknownValue = await panelMarkup("missing");
assert.ok(!panelTag(unknownValue, "one").includes(" hidden"), "unknown value falls back");
assert.ok(panelTag(unknownValue, "two").includes(" hidden"), "fallback hides the rest");

// Nested tab groups are handled independently.
const nested = await renderToString(html`
  <anga-tabs value="outer-b">
    <anga-tab slot="tab" panel="outer-a">A</anga-tab>
    <anga-tab slot="tab" panel="outer-b">B</anga-tab>
    <anga-tab-panel name="outer-a">
      <anga-tabs value="inner-b">
        <anga-tab slot="tab" panel="inner-a">IA</anga-tab>
        <anga-tab slot="tab" panel="inner-b">IB</anga-tab>
        <anga-tab-panel name="inner-a">Inner one</anga-tab-panel>
        <anga-tab-panel name="inner-b">Inner two</anga-tab-panel>
      </anga-tabs>
    </anga-tab-panel>
    <anga-tab-panel name="outer-b">Outer two</anga-tab-panel>
  </anga-tabs>
`);
assert.ok(panelTag(nested, "outer-a").includes(" hidden"), "outer unselected panel is hidden");
assert.ok(!panelTag(nested, "outer-b").includes(" hidden"), "outer selected panel is visible");
assert.ok(panelTag(nested, "inner-a").includes(" hidden"), "inner unselected panel is hidden");
assert.ok(!panelTag(nested, "inner-b").includes(" hidden"), "inner selected panel is visible");

// Authored markup is left alone: the author already controls visibility.
const authored = await renderToString(html`
  <anga-tabs value="two">
    <anga-tab slot="tab" panel="one">One</anga-tab>
    <anga-tab slot="tab" panel="two">Two</anga-tab>
    <anga-tab-panel name="one" hidden>Panel one</anga-tab-panel>
    <anga-tab-panel name="two">Panel two</anga-tab-panel>
  </anga-tabs>
`);
const authoredHidden = [...authored.matchAll(/<anga-tab-panel[^>]*>/g)].filter((match) =>
  /\shidden[\s/>]/.test(match[0]),
);
assert.equal(authoredHidden.length, 1, "authored hidden is not duplicated");
console.log("ok  SSR tab panels");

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
