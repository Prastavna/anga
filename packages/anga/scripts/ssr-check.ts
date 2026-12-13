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
import { extraCases } from "./ssr-cases/index.ts";
import type { SsrCase } from "./ssr-cases/types.ts";

const DSD = 'shadowrootmode="open"';

const cases: SsrCase[] = [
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
      loading
      .options=${[
        { value: "bei", label: "Beijing", group: "Asia" },
        { value: "sha", label: "Shanghai", group: "Asia" },
        { value: "par", label: "Paris", group: "Europe" },
      ]}
    ></anga-combobox>`,
    contains: [
      'role="combobox"',
      'aria-expanded="false"',
      'role="listbox"',
      'role="group"',
      'aria-busy="true"',
      'part="loading"',
    ],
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
    tag: "anga-submenu",
    template: html`<anga-submenu label="Share">
      <anga-menu-item value="email">Email</anga-menu-item>
    </anga-submenu>`,
    contains: ['role="menuitem"', 'part="panel"', "Share", "Email"],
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
    tag: "anga-menu-label",
    template: html`<anga-menu-label>Actions</anga-menu-label>`,
    contains: ['part="label"', "Actions"],
  },
  {
    tag: "anga-menu-group",
    template: html`<anga-menu-group label="Edit">
      <anga-menu-item value="copy">Copy</anga-menu-item>
    </anga-menu-group>`,
    contains: ['part="group"', 'role="group"', 'aria-label="Edit"', "Copy"],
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
  {
    tag: "anga-field",
    template: html`<anga-field label="Email" hint="Receipts only" error="Enter an email" required>
      <input type="email" />
    </anga-field>`,
    contains: [
      'part="root"',
      'part="label"',
      'part="control"',
      'part="hint"',
      'part="error"',
      "Email",
      "Receipts only",
      "Enter an email",
    ],
  },
  {
    tag: "anga-slider",
    template: html`<anga-slider label="Volume" value="40" min="0" max="100" show-value>
    </anga-slider>`,
    contains: [
      'part="root"',
      'part="label"',
      'part="control"',
      'part="input"',
      'part="value"',
      'type="range"',
      'for="',
      "40",
    ],
  },
  {
    tag: "anga-toggle",
    template: html`<anga-toggle pressed value="bold">Bold</anga-toggle>`,
    contains: ['part="button"', 'part="label"', 'aria-pressed="true"', "Bold"],
  },
  {
    tag: "anga-toggle-group",
    template: html`<anga-toggle-group label="Text style" value="bold">
      <anga-toggle value="bold">Bold</anga-toggle>
      <anga-toggle value="italic">Italic</anga-toggle>
    </anga-toggle-group>`,
    contains: ['part="root"', 'part="group"', 'role="group"', 'aria-label="Text style"'],
  },
  {
    tag: "anga-input-otp",
    template: html`<anga-input-otp
      label="Code"
      length="4"
      value="12"
      separator="-"
    ></anga-input-otp>`,
    contains: [
      'part="root"',
      'part="label"',
      'part="group"',
      'part="input"',
      'part="separator"',
      'role="group"',
      "Code",
      "12",
    ],
  },
  {
    tag: "anga-input-group",
    template: html`<anga-input-group label="Website">
      <span slot="prefix">https://</span>
      <input type="text" />
    </anga-input-group>`,
    contains: ['part="root"', 'part="prefix"', 'part="control"', 'part="suffix"', 'role="group"'],
  },
  {
    tag: "anga-table",
    template: html`<anga-table
      caption="Rates"
      selectable
      .columns=${[
        { key: "name", label: "Name", sortable: true },
        { key: "value", label: "Value", align: "end" },
      ]}
      .rows=${[{ id: "a", name: "Ada", value: 1 }]}
    ></anga-table>`,
    contains: [
      'part="root"',
      "<table",
      'part="caption"',
      'part="thead"',
      'part="tbody"',
      'part="header-cell"',
      'part="sort"',
      'part="row"',
      'part="cell"',
      'part="checkbox"',
      "Rates",
      "Ada",
    ],
  },
  {
    tag: "anga-data-table",
    template: html`<anga-data-table
      caption="Rates"
      searchable
      filterable
      group-by="name"
      .aggregations=${{ value: "sum" }}
      page-size="5"
      .columns=${[
        { key: "name", label: "Name" },
        { key: "value", label: "Value" },
      ]}
      .rows=${[{ id: "a", name: "Ada", value: 1 }]}
    ></anga-data-table>`,
    contains: [
      'part="root"',
      'part="toolbar"',
      'part="search"',
      'part="filter"',
      'part="group-row"',
      'part="group-summary"',
      'part="table"',
      'part="row"',
      'part="cell"',
      'part="footer"',
      'part="pagination"',
      "Search",
      "Ada",
    ],
  },
  {
    tag: "anga-pagination",
    template: html`<anga-pagination page="2" page-count="5"></anga-pagination>`,
    contains: [
      'part="root"',
      'part="list"',
      'part="item"',
      'part="button"',
      "button current",
      'aria-current="page"',
      "Previous",
      "Next",
    ],
  },
  {
    tag: "anga-breadcrumb",
    template: html`<anga-breadcrumb
      .items=${[
        { label: "Home", href: "/" },
        { label: "Projects", href: "/projects" },
        { label: "Report" },
      ]}
    ></anga-breadcrumb>`,
    contains: [
      'part="root"',
      'part="list"',
      'part="item"',
      'part="link"',
      'part="current"',
      'part="separator"',
      'aria-current="page"',
      "Projects",
      "Report",
    ],
  },
  {
    tag: "anga-calendar",
    template: html`<anga-calendar
      value="2024-03-15"
      locale="en-US"
      with-time
      time="09:30"
    ></anga-calendar>`,
    contains: [
      'part="root"',
      'part="header"',
      'part="title"',
      'part="grid"',
      'role="grid"',
      'part="weekday"',
      'part="week"',
      'part="day"',
      'part="button"',
      'part="time"',
      'part="hour"',
      'part="minute"',
      'part="second"',
      'part="period"',
      "selected",
      "March",
      "2024",
    ],
  },
  {
    tag: "anga-date-picker",
    template: html`<anga-date-picker label="Start date" value="2024-03-15"></anga-date-picker>`,
    contains: [
      'part="root"',
      'part="label"',
      'part="control"',
      'part="button"',
      'part="value"',
      'part="panel"',
      'part="calendar"',
      'part="hint"',
      'part="error"',
      "Start date",
    ],
  },
  {
    tag: "anga-date-picker",
    template: html`<anga-date-picker
      label="Billing month"
      precision="month"
      value="2024-03"
      locale="en-US"
    ></anga-date-picker>`,
    contains: [
      'part="root"',
      'part="value"',
      'part="panel"',
      'part="calendar"',
      'view="month"',
      "Mar",
      "2024",
      "Billing month",
    ],
  },
  {
    tag: "anga-date-range-picker",
    template: html`<anga-date-range-picker
      label="Stay"
      locale="en-US"
      value="2024-03-10/2024-03-14"
      months="2"
    ></anga-date-range-picker>`,
    contains: [
      'part="root"',
      'part="label"',
      'part="control"',
      'part="button"',
      'part="value"',
      'part="panel"',
      'part="pair"',
      'part="calendar"',
      'part="hint"',
      'part="error"',
      'data-calendar="primary"',
      'data-calendar="secondary"',
      "data-in-range",
      "March",
      "2024",
      "Stay",
    ],
  },
  {
    tag: "anga-command",
    template: html`<anga-command
      label="Command"
      .items=${[
        { value: "new", label: "New file", group: "File" },
        { value: "open", label: "Open file", group: "File" },
      ]}
    ></anga-command>`,
    contains: [
      'part="root"',
      'part="search"',
      'part="input"',
      'part="list"',
      'part="group"',
      'part="item"',
      'role="listbox"',
      "New file",
    ],
  },
  {
    tag: "anga-prose",
    template: html`<anga-prose measure="60ch">
      <h2>Heading</h2>
      <p>Body copy.</p>
    </anga-prose>`,
    contains: ['part="root"', "60ch", "Heading", "Body copy."],
  },
  {
    tag: "anga-kbd",
    template: html`<anga-kbd>Ctrl</anga-kbd>`,
    contains: ['part="kbd"', "<kbd", "Ctrl"],
  },
  {
    tag: "anga-item",
    template: html`<anga-item href="/project">
      <span slot="title">Project</span>
      <span slot="description">Updated today</span>
    </anga-item>`,
    contains: [
      'part="root"',
      'part="media"',
      'part="content"',
      'part="title"',
      'part="description"',
      'part="actions"',
      'href="/project"',
      "Project",
    ],
  },
  {
    tag: "anga-aspect-ratio",
    template: html`<anga-aspect-ratio ratio="1.5">
      <img src="/cover.png" alt="" />
    </anga-aspect-ratio>`,
    contains: ['part="root"', "aspect-ratio"],
  },
  {
    tag: "anga-direction",
    template: html`<anga-direction dir="rtl">
      <p>مرحبا</p>
    </anga-direction>`,
    contains: ['part="root"', 'dir="rtl"'],
  },
  {
    tag: "anga-chart",
    template: html`<anga-chart
      label="Revenue"
      .values=${[3, 5, 4, 8]}
      .labels=${["Q1", "Q2", "Q3", "Q4"]}
    ></anga-chart>`,
    contains: [
      'part="root"',
      'part="svg"',
      'part="grid"',
      'part="line"',
      'part="bars"',
      'part="axis"',
      'role="img"',
      'aria-label="Revenue"',
      "Q1",
      "Q4",
    ],
  },
  {
    tag: "anga-toast",
    template: html`<anga-toast
      title="Saved"
      description="The report is up to date."
      variant="success"
      action-label="Undo"
    ></anga-toast>`,
    contains: [
      'part="root"',
      'part="icon"',
      'part="content"',
      'part="title"',
      'part="description"',
      'part="action"',
      'part="close"',
      'part="progress"',
      'role="status"',
      "Saved",
      "Undo",
    ],
  },
  {
    tag: "anga-toaster",
    template: html`<anga-toaster label="Notifications"></anga-toaster>`,
    contains: ['part="root"', 'part="region"', 'role="region"', 'aria-label="Notifications"'],
  },
  {
    tag: "anga-sheet",
    template: html`<anga-sheet label="Filters" open side="left">
      <p>Filter body</p>
    </anga-sheet>`,
    contains: [
      "<dialog",
      'part="dialog"',
      'part="panel"',
      'part="header"',
      'part="title"',
      'part="body"',
      'part="footer"',
      'part="close"',
      'part="backdrop"',
      "Filters",
    ],
  },
  {
    tag: "anga-alert-dialog",
    template: html`<anga-alert-dialog
      label="Delete project"
      title="Delete project"
      description="This cannot be undone."
      variant="danger"
      open
    ></anga-alert-dialog>`,
    contains: [
      "<dialog",
      'part="dialog"',
      'part="panel"',
      'part="icon"',
      'part="title"',
      'part="description"',
      'part="body"',
      'part="actions"',
      'part="cancel"',
      'part="confirm"',
      "Delete project",
      "Cancel",
      "Confirm",
    ],
  },
  {
    tag: "anga-drawer",
    template: html`<anga-drawer label="Details" open>
      <p>Drawer body</p>
    </anga-drawer>`,
    contains: [
      "<dialog",
      'part="dialog"',
      'part="backdrop"',
      'part="panel"',
      'part="handle"',
      'part="header"',
      'part="title"',
      'part="body"',
      'part="footer"',
      'part="close"',
      "Details",
    ],
  },
  {
    tag: "anga-hover-card",
    template: html`<anga-hover-card label="Preview">
      <a href="/ada" slot="trigger">Ada</a>
      <p>Mathematician.</p>
    </anga-hover-card>`,
    contains: ['part="trigger"', 'part="panel"', "Ada", "Mathematician."],
  },
  {
    tag: "anga-context-menu",
    template: html`<anga-context-menu label="Row actions">
      <div>Right-click me</div>
      <anga-menu-item slot="items" value="copy">Copy</anga-menu-item>
    </anga-context-menu>`,
    contains: ['part="trigger"', 'part="panel"', 'role="menu"', "Right-click me", "Copy"],
  },
  {
    tag: "anga-menubar",
    template: html`<anga-menubar label="Main">
      <anga-menu label="File">
        <button slot="trigger" type="button">File</button>
        <anga-menu-item value="new">New</anga-menu-item>
      </anga-menu>
    </anga-menubar>`,
    contains: ['part="root"', 'role="menubar"', 'aria-label="Main"', "File"],
  },
  {
    tag: "anga-scroll-area",
    template: html`<anga-scroll-area label="Activity">
      <p>Line one</p>
    </anga-scroll-area>`,
    contains: [
      'part="root"',
      'part="viewport"',
      'role="region"',
      'aria-label="Activity"',
      'tabindex="0"',
      "Line one",
    ],
  },
  {
    tag: "anga-resizable",
    template: html`<anga-resizable value="40">
      <div slot="start">Left</div>
      <div slot="end">Right</div>
    </anga-resizable>`,
    contains: [
      'part="root"',
      'part="start"',
      'part="handle"',
      'part="end"',
      'role="separator"',
      "aria-orientation",
      "Left",
      "Right",
    ],
  },
  {
    tag: "anga-carousel",
    template: html`<anga-carousel label="Gallery">
      <img src="/one.png" alt="One" />
      <img src="/two.png" alt="Two" />
    </anga-carousel>`,
    contains: [
      'part="root"',
      'part="viewport"',
      'part="track"',
      'part="previous"',
      'part="next"',
      'part="status"',
      'aria-roledescription="carousel"',
      "Gallery",
    ],
  },
  {
    tag: "anga-navigation-menu",
    template: html`<anga-navigation-menu label="Main">
      <anga-navigation-menu-item label="Products">
        <a href="/products">All products</a>
      </anga-navigation-menu-item>
    </anga-navigation-menu>`,
    contains: ['part="root"', 'part="list"', "<nav", 'aria-label="Main"', "Products"],
  },
  {
    tag: "anga-navigation-menu-item",
    template: html`<anga-navigation-menu-item label="Products">
      <a href="/products">All products</a>
    </anga-navigation-menu-item>`,
    contains: [
      'part="root"',
      'part="trigger"',
      'part="indicator"',
      'part="panel"',
      'part="content"',
      'aria-expanded="false"',
      "Products",
      "All products",
    ],
  },
  {
    tag: "anga-accordion",
    template: html`<anga-accordion label="Questions" value="one">
      <anga-accordion-item value="one" title="First">Answer one</anga-accordion-item>
      <anga-accordion-item value="two" title="Second">Answer two</anga-accordion-item>
    </anga-accordion>`,
    contains: ['part="root"', "First", "Second", "Answer one"],
  },
  {
    tag: "anga-accordion-item",
    template: html`<anga-accordion-item value="one" title="First" open>
      Answer one
    </anga-accordion-item>`,
    contains: [
      'part="root"',
      'part="header"',
      'part="trigger"',
      'part="icon"',
      'part="panel"',
      'part="content"',
      'aria-expanded="true"',
      "First",
      "Answer one",
    ],
  },
  {
    tag: "anga-collapsible",
    template: html`<anga-collapsible open>
      <button slot="trigger" type="button">More</button>
      <p>Hidden body</p>
    </anga-collapsible>`,
    contains: ['part="root"', 'part="trigger"', 'part="panel"', "More", "Hidden body"],
  },
  {
    tag: "anga-sidebar",
    template: html`<anga-sidebar label="Workspace">
      <span slot="header">ANGA</span>
      <nav aria-label="Main">Links</nav>
      <span slot="footer">Settings</span>
    </anga-sidebar>`,
    contains: [
      "<aside",
      'part="root"',
      'part="header"',
      'part="content"',
      'part="footer"',
      'part="toggle"',
      'aria-label="Workspace"',
      'aria-expanded="true"',
      "ANGA",
      "Links",
    ],
  },
];

cases.push(...extraCases);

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
