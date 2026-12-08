import { validateForm, type FormError } from "@prastavna/anga/web";

export interface DocsExample {
  framework: string;
  language: string;
  code: string;
}

export interface DocsNote {
  title: string;
  body: string;
}

export interface DocsTailwind {
  /** Live demo markup using Tailwind utilities and arbitrary properties. */
  demo?: string;
  /** The snippet shown under the demo. */
  code: string;
  note?: string;
  setup?: (root: HTMLElement) => void;
}

export interface DocsPage {
  slug: string;
  title: string;
  lede: string;
  intro: string[];
  /** Manifest tags in the order the reference should render them. */
  manifests: string[];
  examples: DocsExample[];
  demo?: string;
  setup?: (root: HTMLElement) => void;
  notes?: DocsNote[];
  tailwind?: DocsTailwind;
}

export interface Overview {
  intro: string[];
  install: string;
  starts: DocsExample[];
  theming: string;
  themingNote: string;
  tailwind: string;
  tailwindNote: string;
}

const cityOptions = [
  { value: "mumbai", label: "Mumbai", description: "Maharashtra" },
  { value: "bengaluru", label: "Bengaluru", description: "Karnataka" },
  { value: "delhi", label: "New Delhi", description: "Delhi NCR" },
  { value: "kochi", label: "Kochi", description: "Kerala" },
  { value: "shillong", label: "Shillong", description: "Meghalaya", disabled: true },
];

const languageOptions = [
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "js", label: "JavaScript" },
];

const planOptions = [
  { value: "monthly", label: "Monthly", description: "Billed every month" },
  { value: "annual", label: "Annual", description: "Two months free" },
  { value: "lifetime", label: "Lifetime", description: "One payment", disabled: true },
];

const topicOptions = [
  { value: "email", label: "Email", description: "Product news and release notes." },
  { value: "security", label: "Security", description: "Sign-in alerts and advisories." },
  { value: "research", label: "Research", description: "Occasional user interviews." },
];

type SummaryElement = HTMLElement & {
  errors: FormError[];
  updateComplete: Promise<unknown>;
  focus(): void;
};

/** A tiny helper for demos that report what the reader just did. */
function statusFor(root: HTMLElement, selector: string): (message: string) => void {
  const output = root.querySelector<HTMLOutputElement>(selector);
  return (message) => {
    if (output) output.textContent = message;
  };
}

export const overview: Overview = {
  intro: [
    "ANGA is a set of accessible UI components that ship as web components, with generated React and Vue adapters. One behaviour, three ways to consume it.",
    "A component is a custom element plus a manifest. The manifest declares props, events, slots, parts, tokens and the keyboard contract. The same manifests drive the adapters, the conformance suite and the reference tables on these pages.",
  ],
  install: "pnpm add @prastavna/anga",
  starts: [
    {
      framework: "Vanilla",
      language: "html",
      code: `import "@prastavna/anga/styles.css";
import "@prastavna/anga/web";

// Every element is registered. No framework required.
const input = document.createElement("anga-input");
input.label = "Email";
input.hint = "Receipts only";
document.querySelector("form")?.append(input);`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { Input } from "@prastavna/anga/react/input";

export function EmailField() {
  return (
    <Input
      name="email"
      type="email"
      label="Email"
      hint="Receipts only"
      onInput={(event) => console.log(event.detail.value)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { Input } from "@prastavna/anga/vue/input";

const email = ref("");
</script>

<template>
  <Input v-model="email" name="email" type="email" label="Email" hint="Receipts only" />
</template>`,
    },
  ],
  theming: `import "@prastavna/anga/styles.css";
import "@prastavna/anga/themes/funky.css";

// One attribute switches the design system for a subtree or the page.
document.documentElement.dataset.angaStyle = "funky";`,
  themingNote:
    "A design system is a block of `--anga-*` custom properties. Components inherit the tokens across the shadow boundary, so the markup, ARIA and keyboard behaviour never change. Morning Edition is the default; Soft, Compact and Funky ship as presets.",
  tailwind: `@import "tailwindcss";
@import "@prastavna/anga/styles.css";
@import "@prastavna/anga/tailwind.css";`,
  tailwindNote:
    "The optional bridge maps the token layer to utilities (`bg-background`, `text-muted-foreground`, `h-control`) and gives each preset a custom variant such as `anga-funky`. Components still live in shadow DOM, so there are two moves: set `--anga-*` tokens on the host, or target a `::part()`. Every component page below has a worked example.",
};

export const pages: DocsPage[] = [
  {
    slug: "button",
    title: "Button",
    lede: "A native button with the house variants, a loading state and real form submission.",
    intro: [
      '`anga-button` keeps a native `<button>` inside its shadow root, so Enter, Space, the disabled state and screen-reader semantics are the platform\'s. The element is form-associated, so `type="submit"` and `type="reset"` reach the form even though the native button sits in a shadow tree.',
      "Use `variant` for the four house styles and `size` for the control scale. An icon-only button needs `aria-label`; the host forwards it, along with `aria-pressed`, `aria-expanded` and `aria-haspopup`, to the button assistive technology actually sees.",
    ],
    manifests: ["anga-button"],
    demo: `<div class="docs-demo__grid">
  <div class="docs-demo__row">
    <anga-button>Save changes</anga-button>
    <anga-button variant="secondary">Preview</anga-button>
    <anga-button variant="outline">Cancel</anga-button>
    <anga-button variant="danger">Delete</anga-button>
  </div>
  <div class="docs-demo__row">
    <anga-button size="sm">Small</anga-button>
    <anga-button>Medium</anga-button>
    <anga-button size="lg">Large</anga-button>
    <anga-button loading>Uploading</anga-button>
    <anga-button disabled>Disabled</anga-button>
  </div>
  <output id="demo-button-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const report = statusFor(root, "#demo-button-status");
      for (const button of root.querySelectorAll<HTMLElement>("anga-button")) {
        button.addEventListener("click", () => {
          report(`Clicked ${button.textContent?.trim() || "the button"}.`);
        });
      }
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-button type="submit" name="intent" value="save">
  Save changes
</anga-button>

<anga-button variant="outline" type="reset">
  Reset
</anga-button>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Button } from "@prastavna/anga/react/button";

export function SaveBar({ pending }: { pending: boolean }) {
  return (
    <div>
      <Button type="submit" loading={pending}>
        Save changes
      </Button>
      <Button variant="outline" type="reset">
        Reset
      </Button>
    </div>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Button } from "@prastavna/anga/vue/button";

const pending = ref(false);
</script>

<template>
  <Button type="submit" :loading="pending">Save changes</Button>
  <Button variant="outline" type="reset">Reset</Button>
</template>`,
      },
    ],
    notes: [
      {
        title: "Form buttons",
        body: '`type` defaults to `button`, so a stray click cannot submit a form. Set `type="submit"` to call `form.requestSubmit()` or `type="reset"` to call `form.reset()`. A `name`/`value` pair is present in FormData for the duration of the submit event.',
      },
      {
        title: "Icon-only buttons",
        body: "The visible slot is the accessible name. When there is no visible text, put `aria-label` on the host; it is forwarded to the native button. `title`-only labelling is not a substitute.",
      },
      {
        title: "Loading",
        body: "`loading` renders a spinner, disables activation and sets `aria-busy`. The native disabled state is what prevents a second submit; the spinner is the visible affordance.",
      },
    ],
    tailwind: {
      demo: `<anga-button
  class="
    [--anga-control-height:2.75rem]
    [--anga-radius-md:0.75rem]
    [&::part(button)]:tracking-[0.08em]
  "
>
  Tailwind button
</anga-button>`,
      code: `<anga-button
  class="
    [--anga-control-height:2.75rem]
    [--anga-radius-md:0.75rem]
    [&::part(button)]:tracking-[0.08em]
  "
>
  Tailwind button
</anga-button>`,
      note: "The height and radius come from tokens; `::part(button)` reaches a structural detail such as letter-spacing.",
    },
  },
  {
    slug: "input",
    title: "Input",
    lede: "A single-line text field that carries its label, hint and error through one accessible contract.",
    intro: [
      "`anga-input` delegates focus to a native `<input>` inside its shadow root and participates in forms through `ElementInternals`. The label is a real `<label>` in the same tree as the control, so it is announced without extra ARIA.",
      "Pass `hint` for a persistent description, or `error` to describe a problem; both are wired through `aria-describedby`. Setting `invalid` mirrors `aria-invalid` for server- or app-driven validation.",
    ],
    manifests: ["anga-input"],
    demo: `<div class="docs-demo__grid">
  <anga-input
    name="demo-email"
    type="email"
    label="Email"
    hint="We only use it for receipts."
    placeholder="you@example.com"
    autocomplete="email"
    required
  ></anga-input>
  <anga-input
    name="demo-pan"
    label="PAN"
    hint="Ten characters, as printed on the card."
    error="That does not look like a PAN."
    invalid
    value="ABCDE1234"
  ></anga-input>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-input
  name="email"
  type="email"
  label="Email"
  hint="We only use it for receipts."
  placeholder="you@example.com"
  autocomplete="email"
  required
></anga-input>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Input } from "@prastavna/anga/react/input";

export function EmailField() {
  const [email, setEmail] = useState("");

  return (
    <Input
      name="email"
      type="email"
      label="Email"
      hint="We only use it for receipts."
      value={email}
      onInput={(event) => setEmail(event.detail.value)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Input } from "@prastavna/anga/vue/input";

const email = ref("");
</script>

<template>
  <Input
    v-model="email"
    name="email"
    type="email"
    label="Email"
    hint="We only use it for receipts."
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "A label, not a placeholder",
        body: "Placeholders disappear on input and are not an accessible name. Always pass `label`; `placeholder` is only a formatting hint.",
      },
      {
        title: "Form behaviour is native",
        body: "The element implements the form-associated custom element callbacks, so `required` and `invalid` participate in browser validation and submission like a native field.",
      },
    ],
    tailwind: {
      demo: `<anga-input
  class="
    [--anga-control-height:3.25rem]
    [--anga-color-border-strong:oklch(0.62_0.12_250)]
    [&::part(control)]:rounded-xl
  "
  label="Tailwind input"
  hint="Tokens on the host inherit into the shadow root."
  placeholder="Taller, rounder, blue"
></anga-input>`,
      code: `<anga-input
  class="
    [--anga-control-height:3.25rem]
    [--anga-color-border-strong:oklch(0.62_0.12_250)]
    [&::part(control)]:rounded-xl
  "
  label="Tailwind input"
  hint="Tokens on the host inherit into the shadow root."
></anga-input>`,
      note: "The height and border come from tokens; `::part(control)` rounds the control surface itself. `::part(input)` reaches the native input.",
    },
  },
  {
    slug: "textarea",
    title: "Textarea",
    lede: "A multi-line text field with the same label, hint and error contract as Input.",
    intro: [
      "`anga-textarea` is the multi-line sibling of `anga-input`. It delegates focus to a native `<textarea>` in its shadow root, so selection, undo, spellcheck and screen-reader announcements are the platform's.",
      "Use `rows` to set the visible height. The control resizes vertically by default; `readonly` and `disabled` keep the same visual language as the other form controls.",
    ],
    manifests: ["anga-textarea"],
    demo: `<div class="docs-demo__grid">
  <anga-textarea
    name="demo-notes"
    label="Notes"
    hint="Markdown is fine. Enter adds a new line."
    placeholder="What changed this week?"
    rows="4"
  ></anga-textarea>
  <anga-textarea
    name="demo-summary"
    label="Summary"
    hint="Keep it under 120 characters."
    error="The summary is required."
    invalid
    required
    rows="3"
  ></anga-textarea>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-textarea
  name="notes"
  label="Notes"
  hint="Markdown is fine."
  placeholder="What changed this week?"
  rows="4"
></anga-textarea>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Textarea } from "@prastavna/anga/react/textarea";

export function NotesField() {
  const [notes, setNotes] = useState("");

  return (
    <Textarea
      name="notes"
      label="Notes"
      hint="Markdown is fine."
      placeholder="What changed this week?"
      rows={4}
      value={notes}
      onInput={(event) => setNotes(event.detail.value)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Textarea } from "@prastavna/anga/vue/textarea";

const notes = ref("");
</script>

<template>
  <Textarea
    v-model="notes"
    name="notes"
    label="Notes"
    hint="Markdown is fine."
    placeholder="What changed this week?"
    :rows="4"
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Enter is a newline",
        body: "A textarea never submits the form on Enter; that would make multi-line input unusable. Implicit submission still works from a single-line Input elsewhere in the form.",
      },
      {
        title: "Rows, not height",
        body: "`rows` sets the text height in lines. For a fixed pixel height, style `::part(control)` from the app instead.",
      },
    ],
    tailwind: {
      demo: `<anga-textarea
  class="
    [--anga-radius-md:0.75rem]
    [--anga-border-width:2px]
    [&::part(control)]:bg-black/5
  "
  label="Tailwind textarea"
  hint="A thicker border, a rounder surface and a tinted control."
  rows="3"
></anga-textarea>`,
      code: `<anga-textarea
  class="
    [--anga-radius-md:0.75rem]
    [--anga-border-width:2px]
    [&::part(control)]:bg-black/5
  "
  label="Tailwind textarea"
  hint="A thicker border, a rounder surface and a tinted control."
  rows="3"
></anga-textarea>`,
      note: "`--anga-border-width` and `--anga-radius-md` inherit into the shadow root; `::part(control)` tints the surface.",
    },
  },
  {
    slug: "select",
    title: "Select",
    lede: "A native select with a styled surface, driven by an options array.",
    intro: [
      "`anga-select` wraps a native `<select>`. The popup, mobile picker, type-ahead and keyboard model stay exactly as the platform implements them, while the surface follows the ANGA tokens.",
      "Options are data: a native select only reads `<option>` children in its own tree, so slotted light-DOM options would be ignored. Pass `{ value, label, disabled? }` objects and let the element render the real options.",
    ],
    manifests: ["anga-select"],
    demo: `<div class="docs-demo__grid">
  <anga-select
    id="demo-language"
    name="demo-language"
    label="Language"
    hint="The editor language for this project."
    placeholder="Choose a language"
    required
  ></anga-select>
  <output id="demo-language-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const select = root.querySelector<HTMLElement & { options: typeof languageOptions }>(
        "#demo-language",
      );
      if (!select) return;
      const report = statusFor(root, "#demo-language-status");
      select.options = languageOptions;
      select.addEventListener("change", (event) => {
        const { value } = (event as CustomEvent<{ value: string }>).detail;
        const label = languageOptions.find((option) => option.value === value)?.label ?? value;
        report(`Language: ${label}.`);
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-select id="language" name="language" label="Language" placeholder="Choose a language"></anga-select>

<script type="module">
  const select = document.querySelector("#language");
  select.options = [
    { value: "html", label: "HTML" },
    { value: "css", label: "CSS" },
    { value: "js", label: "JavaScript" },
  ];
  select.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Select } from "@prastavna/anga/react/select";
import type { SelectOption } from "@prastavna/anga/web/select";

const languages: SelectOption[] = [
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "js", label: "JavaScript" },
];

export function LanguageField() {
  const [language, setLanguage] = useState("");

  return (
    <Select
      name="language"
      label="Language"
      placeholder="Choose a language"
      options={languages}
      value={language}
      onChange={(event) => setLanguage(event.detail.value)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Select } from "@prastavna/anga/vue/select";

const language = ref("");
const languages = [
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "js", label: "JavaScript" },
];
</script>

<template>
  <Select
    v-model="language"
    name="language"
    label="Language"
    placeholder="Choose a language"
    :options="languages"
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Options are data",
        body: "Each option is `{ value, label, disabled? }`. The native select is the source of truth for the popup and keyboard behaviour; the element mirrors the selection into `value` and FormData.",
      },
      {
        title: "Placeholder and defaults",
        body: "With a placeholder, the first option is disabled and the field starts empty, so `required` is meaningful. Without one, the first enabled option becomes the default, matching a native select.",
      },
    ],
    tailwind: {
      demo: `<anga-select
  id="demo-language-tw"
  class="
    [--anga-control-height:2.75rem]
    [--anga-radius-md:0.75rem]
    [&::part(chevron)]:text-blue-600
  "
  label="Tailwind select"
  hint="A taller control and a blue chevron."
></anga-select>`,
      setup: (root) => {
        const select = root.querySelector<HTMLElement & { options: typeof languageOptions }>(
          "#demo-language-tw",
        );
        if (select) select.options = languageOptions;
      },
      code: `<anga-select
  class="
    [--anga-control-height:2.75rem]
    [--anga-radius-md:0.75rem]
    [&::part(chevron)]:text-blue-600
  "
  label="Tailwind select"
  hint="A taller control and a blue chevron."
></anga-select>`,
      note: "The height and radius come from tokens; `::part(chevron)` colours the dropdown marker.",
    },
  },
  {
    slug: "checkbox",
    title: "Checkbox",
    lede: "A single checkbox for independent opt-ins, with an indeterminate state.",
    intro: [
      "`anga-checkbox` is a native checkbox with a drawn box, so Space, form submission and screen-reader state come for free. Use it when each choice is independent; use a radio group when exactly one option must be chosen.",
      "Set `indeterminate` from script to show a mixed state. The native control exposes it to assistive technology as mixed, and the next toggle clears it.",
    ],
    manifests: ["anga-checkbox"],
    demo: `<div class="docs-demo__grid">
  <anga-checkbox
    name="demo-alerts"
    value="email"
    label="Email alerts"
    hint="At most one per day."
  ></anga-checkbox>
  <anga-checkbox
    name="demo-terms"
    value="accepted"
    label="I accept the terms"
    checked
    required
  ></anga-checkbox>
  <anga-checkbox
    id="demo-mixed"
    name="demo-scope"
    value="all"
    label="Select all sections"
    hint="Some sections are selected."
  ></anga-checkbox>
</div>`,
    setup: (root) => {
      const mixed = root.querySelector<HTMLElement & { indeterminate: boolean }>("#demo-mixed");
      if (mixed) mixed.indeterminate = true;
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-checkbox
  name="alerts"
  value="email"
  label="Email alerts"
  hint="At most one per day."
></anga-checkbox>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Checkbox } from "@prastavna/anga/react/checkbox";

export function AlertsSetting() {
  const [alerts, setAlerts] = useState(false);

  return (
    <Checkbox
      name="alerts"
      value="email"
      label="Email alerts"
      hint="At most one per day."
      checked={alerts}
      onChange={(event) => setAlerts(event.detail.checked)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Checkbox } from "@prastavna/anga/vue/checkbox";

const alerts = ref(false);
</script>

<template>
  <Checkbox
    v-model="alerts"
    name="alerts"
    value="email"
    label="Email alerts"
    hint="At most one per day."
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Mixed state",
        body: "`indeterminate` is a property, not an attribute. It is for parent checkboxes that summarise a set; setting it does not change `checked`, and the first user toggle clears it.",
      },
      {
        title: "Independent choices",
        body: "Give checkboxes the same `name` and different `value` to submit a list, as native checkboxes do. Every checked control contributes its own FormData entry.",
      },
    ],
    tailwind: {
      demo: `<anga-checkbox
  class="
    [--anga-checkbox-size:1.5rem]
    [--anga-color-accent:oklch(0.6_0.15_160)]
    [--anga-radius-sm:0.375rem]
  "
  label="Tailwind checkbox"
  hint="A larger, rounder, emerald box."
  checked
></anga-checkbox>`,
      code: `<anga-checkbox
  class="
    [--anga-checkbox-size:1.5rem]
    [--anga-color-accent:oklch(0.6_0.15_160)]
    [--anga-radius-sm:0.375rem]
  "
  label="Tailwind checkbox"
  hint="A larger, rounder, emerald box."
  checked
></anga-checkbox>`,
      note: "`--anga-checkbox-size` scales the box; the accent token fills it when checked, and the radius token rounds it.",
    },
  },
  {
    slug: "checkbox-group",
    title: "Checkbox group",
    lede: "A data-driven set of checkboxes with one label, hint, error and form value.",
    intro: [
      "Use `anga-checkbox-group` when several independent choices belong to one question. The group owns the label, hint and error that separate `anga-checkbox` elements cannot share, and every checkbox is rendered in one shadow root.",
      "`value` is an array of checked option values. `required` means at least one option must be checked, which native HTML cannot express for a group; the element reports it through `ElementInternals`. Checked values submit as repeated FormData entries under `name`.",
    ],
    manifests: ["anga-checkbox-group"],
    demo: `<div class="docs-demo__grid">
  <anga-checkbox-group
    id="demo-topics"
    name="demo-topics"
    label="Topics"
    hint="Choose at least one."
    required
  ></anga-checkbox-group>
  <output id="demo-topics-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const group = root.querySelector<HTMLElement & { options: typeof topicOptions }>(
        "#demo-topics",
      );
      if (!group) return;
      const report = statusFor(root, "#demo-topics-status");
      group.options = topicOptions;
      group.addEventListener("change", (event) => {
        const { value } = (event as CustomEvent<{ value: string[] }>).detail;
        report(value.length ? `Selected: ${value.join(", ")}.` : "Nothing selected.");
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-checkbox-group id="topics" name="topics" label="Topics" required></anga-checkbox-group>

<script type="module">
  const group = document.querySelector("#topics");
  group.options = [
    { value: "email", label: "Email", description: "Product news and release notes." },
    { value: "security", label: "Security", description: "Sign-in alerts and advisories." },
    { value: "research", label: "Research", description: "Occasional user interviews." },
  ];
  group.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { CheckboxGroup } from "@prastavna/anga/react/checkbox-group";
import type { CheckboxGroupOption } from "@prastavna/anga/web/checkbox-group";

const topics: CheckboxGroupOption[] = [
  { value: "email", label: "Email", description: "Product news and release notes." },
  { value: "security", label: "Security", description: "Sign-in alerts and advisories." },
  { value: "research", label: "Research", description: "Occasional user interviews." },
];

export function TopicPicker() {
  const [selected, setSelected] = useState<string[]>(["email"]);

  return (
    <CheckboxGroup
      name="topics"
      label="Topics"
      hint="Choose at least one."
      options={topics}
      value={selected}
      required
      onChange={(event) => setSelected(event.detail.value)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { CheckboxGroup } from "@prastavna/anga/vue/checkbox-group";

const selected = ref<string[]>(["email"]);
const topics = [
  { value: "email", label: "Email", description: "Product news and release notes." },
  { value: "security", label: "Security", description: "Sign-in alerts and advisories." },
  { value: "research", label: "Research", description: "Occasional user interviews." },
];
</script>

<template>
  <CheckboxGroup
    v-model="selected"
    name="topics"
    label="Topics"
    hint="Choose at least one."
    :options="topics"
    required
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Group, not single checkbox",
        body: "Use `anga-checkbox` for one independent opt-in and `anga-checkbox-group` when choices answer one question. The group supplies the shared legend-like label, hint and error, plus array-valued `v-model`.",
      },
      {
        title: "Required means at least one",
        body: "Each option is an independent native checkbox, so HTML `required` would demand all of them. The group implements the useful rule: zero checked options is invalid, one or more is valid.",
      },
      {
        title: "Form data",
        body: "Every checked value becomes its own FormData entry under `name`, matching same-named native checkboxes. Options are data so every checkbox stays in one tree; descriptions are wired with `aria-describedby`.",
      },
    ],
    tailwind: {
      demo: `<anga-checkbox-group
  id="demo-topics-tw"
  class="
    [--anga-checkbox-size:1.375rem]
    [--anga-color-accent:oklch(0.6_0.15_160)]
    [--anga-space-3:1rem]
  "
  label="Tailwind checkbox group"
  hint="A larger, emerald box with roomier rows."
  orientation="vertical"
></anga-checkbox-group>`,
      setup: (root) => {
        const group = root.querySelector<HTMLElement & { options: typeof topicOptions }>(
          "#demo-topics-tw",
        );
        if (group) group.options = topicOptions;
      },
      code: `<anga-checkbox-group
  class="
    [--anga-checkbox-size:1.375rem]
    [--anga-color-accent:oklch(0.6_0.15_160)]
    [--anga-space-3:1rem]
  "
  label="Tailwind checkbox group"
  hint="A larger, emerald box with roomier rows."
  orientation="vertical"
></anga-checkbox-group>`,
      note: "Size and accent tokens theme the box; the spacing token controls the gap between the box and its label.",
    },
  },
  {
    slug: "radio-group",
    title: "Radio group",
    lede: "A data-driven set of radios with native arrow-key selection.",
    intro: [
      "`anga-radio-group` renders native radios that share one name inside a single shadow root. The browser therefore provides roving focus, arrow-key selection and Space activation without custom key handling.",
      "Options are data rather than slotted `<anga-radio>` elements. Radios in separate shadow roots are not grouped by the platform, so slots would silently lose arrow-key behaviour.",
    ],
    manifests: ["anga-radio-group"],
    demo: `<div class="docs-demo__grid">
  <anga-radio-group
    id="demo-plan"
    name="demo-plan"
    label="Plan"
    hint="Change or cancel at any time."
    value="monthly"
    required
  ></anga-radio-group>
  <output id="demo-plan-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const group = root.querySelector<HTMLElement & { options: typeof planOptions }>("#demo-plan");
      if (!group) return;
      const report = statusFor(root, "#demo-plan-status");
      group.options = planOptions;
      group.addEventListener("change", (event) => {
        const { value } = (event as CustomEvent<{ value: string }>).detail;
        const label = planOptions.find((option) => option.value === value)?.label ?? value;
        report(`Plan: ${label}.`);
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-radio-group id="plan" name="plan" label="Plan" value="monthly"></anga-radio-group>

<script type="module">
  const group = document.querySelector("#plan");
  group.options = [
    { value: "monthly", label: "Monthly", description: "Billed every month" },
    { value: "annual", label: "Annual", description: "Two months free" },
  ];
  group.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { RadioGroup } from "@prastavna/anga/react/radio-group";
import type { RadioOption } from "@prastavna/anga/web/radio-group";

const plans: RadioOption[] = [
  { value: "monthly", label: "Monthly", description: "Billed every month" },
  { value: "annual", label: "Annual", description: "Two months free" },
];

export function PlanField() {
  const [plan, setPlan] = useState("monthly");

  return (
    <RadioGroup
      name="plan"
      label="Plan"
      hint="Change or cancel at any time."
      options={plans}
      value={plan}
      onChange={(event) => setPlan(event.detail.value)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { RadioGroup } from "@prastavna/anga/vue/radio-group";

const plan = ref("monthly");
const plans = [
  { value: "monthly", label: "Monthly", description: "Billed every month" },
  { value: "annual", label: "Annual", description: "Two months free" },
];
</script>

<template>
  <RadioGroup
    v-model="plan"
    name="plan"
    label="Plan"
    hint="Change or cancel at any time."
    :options="plans"
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Options are data",
        body: "Each option is `{ value, label, description?, disabled? }`. Description text is wired through `aria-describedby` on its radio. Data keeps every radio in one tree, which is what makes the native group work.",
      },
      {
        title: "Orientation",
        body: '`orientation="horizontal"` changes the layout only. Arrow keys follow the browser\'s native group behaviour, with RTL reversing left and right.',
      },
    ],
    tailwind: {
      demo: `<anga-radio-group
  id="demo-plan-tw"
  class="
    [--anga-radio-size:1.375rem]
    [--anga-color-accent:oklch(0.6_0.15_160)]
    [--anga-space-2:0.75rem]
  "
  label="Tailwind radio group"
  hint="A larger dot with more breathing room."
  orientation="vertical"
></anga-radio-group>`,
      setup: (root) => {
        const group = root.querySelector<HTMLElement & { options: typeof planOptions }>(
          "#demo-plan-tw",
        );
        if (group) group.options = planOptions;
      },
      code: `<anga-radio-group
  class="
    [--anga-radio-size:1.375rem]
    [--anga-color-accent:oklch(0.6_0.15_160)]
    [--anga-space-2:0.75rem]
  "
  label="Tailwind radio group"
  hint="A larger dot with more breathing room."
  orientation="vertical"
></anga-radio-group>`,
      note: "Size and accent tokens theme the dot; `--anga-space-2` controls the gap between options.",
    },
  },
  {
    slug: "switch",
    title: "Switch",
    lede: "A two-state toggle for settings that apply immediately.",
    intro: [
      '`anga-switch` is a native checkbox with `role="switch"`, so Space, form submission and screen-reader state come for free. Use it for preferences that take effect at once.',
      "For a choice that needs a Save or Submit step, use the Input family or a radio group instead. A switch implies an immediate effect.",
    ],
    manifests: ["anga-switch"],
    demo: `<anga-switch
  name="demo-digest"
  label="Weekly digest"
  hint="One email, every Monday."
></anga-switch>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-switch
  name="digest"
  label="Weekly digest"
  hint="One email, every Monday."
></anga-switch>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Switch } from "@prastavna/anga/react/switch";

export function DigestSetting() {
  const [on, setOn] = useState(false);

  return (
    <Switch
      name="digest"
      label="Weekly digest"
      hint="One email, every Monday."
      checked={on}
      onChange={(event) => setOn(event.detail.checked)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Switch } from "@prastavna/anga/vue/switch";

const digest = ref(false);
</script>

<template>
  <Switch
    v-model="digest"
    name="digest"
    label="Weekly digest"
    hint="One email, every Monday."
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Space only",
        body: "The APG switch pattern uses Space. Enter deliberately does not toggle, matching the spec rather than a checkbox's form-submit behaviour.",
      },
    ],
    tailwind: {
      demo: `<anga-switch
  class="[--anga-switch-width:3.75rem] [--anga-color-accent:oklch(0.6_0.15_160)]"
  label="Tailwind switch"
  hint="A wider track and an emerald thumb when on."
></anga-switch>`,
      code: `<anga-switch
  class="[--anga-switch-width:3.75rem] [--anga-color-accent:oklch(0.6_0.15_160)]"
  label="Tailwind switch"
  hint="A wider track and an emerald thumb when on."
></anga-switch>`,
      note: "`[--anga-switch-width:3.75rem]` widens the track; the accent token colours it when checked. `::part(track)` and `::part(thumb)` handle shape.",
    },
  },
  {
    slug: "disclosure",
    title: "Disclosure",
    lede: "A native collapsible section for reasoning steps, trace details and advanced settings.",
    intro: [
      "`anga-disclosure` is a native `<details>` with a native `<summary>` trigger. The platform owns the expanded state, Enter/Space activation and hiding the content, so there is no custom keyboard code to drift.",
      "The element adds a controlled `open` prop, a `change` event, a disabled guard and two house variants. Content stays in the light DOM, which keeps links, code and nested disclosures ordinary.",
    ],
    manifests: ["anga-disclosure"],
    demo: `<div class="docs-demo__grid" id="docs-disclosure">
  <anga-disclosure id="demo-disclosure" summary="Reasoning" variant="bordered">
    <p>Compared three cohorts and kept the fourth for a follow-up.</p>
    <anga-disclosure summary="Show the query" variant="plain">
      <p><code>cohort = template-first, blank-workspace, skip-invite</code></p>
    </anga-disclosure>
  </anga-disclosure>

  <anga-disclosure summary="Advanced settings" variant="bordered">
    <p>Changes apply immediately. Disable the section to lock it while saving.</p>
  </anga-disclosure>

  <output id="demo-disclosure-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const report = statusFor(root, "#demo-disclosure-status");
      for (const disclosure of root.querySelectorAll("anga-disclosure")) {
        disclosure.addEventListener("change", (event) => {
          if (event.target !== disclosure) return;
          const { open } = (event as unknown as CustomEvent<{ open: boolean }>).detail;
          const name = disclosure.getAttribute("summary") || "Section";
          report(`${name} ${open ? "opened" : "closed"}.`);
        });
      }
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-disclosure summary="Reasoning" variant="bordered">
  <p>Compared three cohorts and kept the fourth for a follow-up.</p>

  <anga-disclosure summary="Show the query">
    <p><code>cohort = template-first, blank-workspace, skip-invite</code></p>
  </anga-disclosure>
</anga-disclosure>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Disclosure } from "@prastavna/anga/react/disclosure";

export function Reasoning() {
  const [open, setOpen] = useState(false);

  return (
    <Disclosure
      summary="Reasoning"
      variant="bordered"
      open={open}
      onChange={(event) => setOpen(event.detail.open)}
    >
      <p>Compared three cohorts and kept the fourth for a follow-up.</p>
    </Disclosure>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Disclosure } from "@prastavna/anga/vue/disclosure";

const open = ref(false);
</script>

<template>
  <Disclosure
    summary="Reasoning"
    variant="bordered"
    :open="open"
    @change="open = $event.open"
  >
    <p>Compared three cohorts and kept the fourth for a follow-up.</p>
  </Disclosure>
</template>`,
      },
    ],
    notes: [
      {
        title: "Native details, native keyboard",
        body: "The trigger is a real summary element, so Enter and Space toggle, Tab focuses it and the browser hides collapsed content. `aria-expanded` comes from the platform.",
      },
      {
        title: "Controlled open",
        body: "`change` fires for reader toggles only. Setting `open` from the app updates the section without echoing a second change, which keeps a React or Vue controlled value from fighting the element.",
      },
      {
        title: "Disabled is a user guard",
        body: "`disabled` removes the trigger from the tab order, sets `aria-disabled` and blocks pointer and keyboard activation. The app can still set `open` programmatically.",
      },
      {
        title: "No height animation",
        body: "The content is hidden by the browser rather than animated. That keeps measurements stable for the message scroller and respects reduced motion without a special case.",
      },
    ],
    tailwind: {
      demo: `<anga-disclosure
  summary="Tailwind disclosure"
  variant="bordered"
  class="[--anga-color-border:oklch(0.7_0.1_250)] [--anga-radius-md:0.75rem] [&::part(trigger)]:tracking-wide"
>
  <p>The border and radius are tokens; the trigger reaches through a part.</p>
</anga-disclosure>`,
      code: `<anga-disclosure
  summary="Tailwind disclosure"
  variant="bordered"
  class="[--anga-color-border:oklch(0.7_0.1_250)] [--anga-radius-md:0.75rem] [&::part(trigger)]:tracking-wide"
>
  <p>The border and radius are tokens; the trigger reaches through a part.</p>
</anga-disclosure>`,
      note: "`--anga-color-border` and `--anga-radius-md` cross the shadow boundary; `::part(trigger)` styles the summary.",
    },
  },
  {
    slug: "progress",
    title: "Progress",
    lede: "A determinate or indeterminate bar for uploads, context meters and long tasks.",
    intro: [
      "`anga-progress` is a presentational bar. The app owns the work; the element owns the track, the accessible value and the indeterminate stripe.",
      "Pass `label` for a real progressbar. Without a label the bar is decorative and `aria-hidden`, which is what you want when the surrounding text already says “Uploading 3 of 8 files”.",
    ],
    manifests: ["anga-progress"],
    demo: `<div class="docs-demo__grid" id="docs-progress">
  <anga-progress id="demo-progress" label="Uploading report" value="40" show-value></anga-progress>
  <anga-progress label="Preparing the transcript" indeterminate value-text="Working"></anga-progress>

  <div class="docs-demo__row">
    <anga-progress label="Accent" value="60"></anga-progress>
    <anga-progress label="Success" value="100" tone="success"></anga-progress>
    <anga-progress label="Warning" value="75" tone="warning"></anga-progress>
    <anga-progress label="Danger" value="20" tone="danger"></anga-progress>
  </div>

  <div class="docs-demo__row">
    <anga-progress label="Small" value="50" size="sm"></anga-progress>
    <anga-progress label="Medium" value="50"></anga-progress>
    <anga-progress label="Large" value="50" size="lg"></anga-progress>
  </div>

  <div class="docs-demo__row">
    <anga-button id="demo-progress-advance" size="sm">Advance</anga-button>
    <output id="demo-progress-status" class="docs-demo__status" aria-live="polite"></output>
  </div>
</div>`,
    setup: (root) => {
      const progress = root.querySelector<HTMLElement & { value: number }>("#demo-progress");
      const advance = root.querySelector<HTMLButtonElement>("#demo-progress-advance");
      const report = statusFor(root, "#demo-progress-status");
      advance?.addEventListener("click", () => {
        if (!progress) return;
        const next = progress.value >= 100 ? 0 : Math.min(100, progress.value + 20);
        progress.value = next;
        report(next === 100 ? "Complete." : `${next}%`);
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-progress
  label="Uploading report"
  value="40"
  max="100"
  show-value
></anga-progress>

<anga-progress
  label="Preparing the transcript"
  indeterminate
  value-text="Working"
></anga-progress>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Progress } from "@prastavna/anga/react/progress";

export function Upload({ percent }: { percent: number }) {
  return (
    <>
      <Progress label="Uploading report" value={percent} max={100} showValue />
      <Progress label="Preparing the transcript" indeterminate valueText="Working" />
    </>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Progress } from "@prastavna/anga/vue/progress";
</script>

<template>
  <Progress label="Uploading report" :value="40" :max="100" show-value />
  <Progress label="Preparing the transcript" indeterminate value-text="Working" />
</template>`,
      },
    ],
    notes: [
      {
        title: "Label or decorate",
        body: "A labelled bar is a `progressbar` with `aria-valuenow`, `aria-valuemax` and an optional `value-text`. An unlabelled bar is `aria-hidden`; use that when the text beside it already carries the state.",
      },
      {
        title: "Indeterminate",
        body: "Set `indeterminate` when there is no useful percentage. The stripe slides, `aria-valuenow` disappears and the bar stays a progressbar for assistive technology.",
      },
      {
        title: "Tones and sizes",
        body: "`tone` covers accent, success, warning and danger; `size` scales the track from sm to lg. Both are tokens, so a theme can override them.",
      },
      {
        title: "Reduced motion",
        body: "With prefers-reduced-motion the stripe becomes a still, half-opacity bar instead of sliding. The track shape and value stay readable.",
      },
    ],
    tailwind: {
      demo: `<anga-progress
  label="Tailwind progress"
  value="65"
  show-value
  class="[--anga-progress-height:0.75rem] [--anga-progress-color:oklch(0.6_0.15_160)]"
></anga-progress>`,
      code: `<anga-progress
  label="Tailwind progress"
  value="65"
  show-value
  class="[--anga-progress-height:0.75rem] [--anga-progress-color:oklch(0.6_0.15_160)]"
></anga-progress>`,
      note: "The height and fill colour are tokens; the visible percentage stays outside the track as a real text node.",
    },
  },
  {
    slug: "popover",
    title: "Popover",
    lede: "A non-modal top-layer surface anchored to a trigger, for citations, context cards and pickers.",
    intro: [
      "`anga-popover` keeps the trigger in your markup and renders the panel in the top layer. It owns open/close, positioning, light dismiss and Escape; the app owns the content and any focus trap.",
      "Use it for a citation card, a small picker or a context panel. When the content is a command list, use `anga-menu`; when it is a short hover hint, use `anga-tooltip`; when it is modal, use `anga-dialog`.",
    ],
    manifests: ["anga-popover"],
    demo: `<div class="docs-demo__grid" id="docs-popover">
  <div class="docs-demo__row">
    <anga-popover id="demo-popover" label="Citation details">
      <button slot="trigger" type="button" class="button button--outline">Show citation</button>
      <p><strong>Q3 cohort report</strong></p>
      <p>Compared template-first, blank-workspace and skip-invite accounts.</p>
      <button id="demo-popover-close" type="button" class="button">Close</button>
    </anga-popover>

    <anga-popover id="demo-popover-focus" label="Model picker" placement="top-start" focus-on-open>
      <button slot="trigger" type="button" class="button button--outline">Choose model</button>
      <div class="docs-demo__row">
        <button type="button" class="button button--outline">Fast</button>
        <button type="button" class="button button--outline">Balanced</button>
        <button type="button" class="button button--outline">Deep</button>
      </div>
    </anga-popover>
  </div>
  <output id="demo-popover-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const report = statusFor(root, "#demo-popover-status");
      for (const popover of root.querySelectorAll("anga-popover")) {
        popover.addEventListener("change", (event) => {
          const { open } = (event as unknown as CustomEvent<{ open: boolean }>).detail;
          const label = popover.getAttribute("label") || "Popover";
          report(`${label} ${open ? "opened" : "closed"}.`);
        });
      }

      root.querySelector("#demo-popover-close")?.addEventListener("click", () => {
        const popover = root.querySelector<HTMLElement & { open: boolean }>("#demo-popover");
        if (popover) {
          popover.open = false;
          report("Citation details closed.");
        }
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-popover label="Citation details">
  <button slot="trigger" type="button">Show citation</button>
  <p><strong>Q3 cohort report</strong></p>
  <p>Compared template-first, blank-workspace and skip-invite accounts.</p>
</anga-popover>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Popover } from "@prastavna/anga/react/popover";

export function Citation() {
  const [open, setOpen] = useState(false);

  return (
    <Popover
      label="Citation details"
      open={open}
      onChange={(event) => setOpen(event.detail.open)}
    >
      <button slot="trigger" type="button">
        Show citation
      </button>
      <p>Compared template-first, blank-workspace and skip-invite accounts.</p>
    </Popover>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Popover } from "@prastavna/anga/vue/popover";

const open = ref(false);
</script>

<template>
  <Popover
    label="Citation details"
    :open="open"
    @change="open = $event.open"
  >
    <template #trigger>
      <button type="button">Show citation</button>
    </template>
    <p>Compared template-first, blank-workspace and skip-invite accounts.</p>
  </Popover>
</template>`,
      },
    ],
    notes: [
      {
        title: "Non-modal by design",
        body: "The panel is a manual top-layer popover. Focus is not trapped and the background stays active. Use `anga-dialog` when the app needs a modal.",
      },
      {
        title: "Trigger wiring",
        body: "The slotted trigger gets `aria-haspopup` and `aria-expanded`. The panel is in a shadow root, so `aria-controls` is intentionally omitted rather than pointing at an id the browser cannot resolve.",
      },
      {
        title: "Focus",
        body: "`focus-on-open` moves focus to the first focusable content element, or to the panel itself. ArrowDown on the trigger opens and focuses the first item. Escape closes and returns focus to the trigger.",
      },
      {
        title: "Content semantics",
        body: "The panel defaults to `role=dialog` with `label` as its name. Set `panel-role=region` for a named region or `panel-role=none` when the content already carries its own list, menu or region semantics.",
      },
    ],
    tailwind: {
      demo: `<anga-popover
  label="Tailwind popover"
  class="[--anga-popover-max-width:20rem] [&::part(panel)]:rounded-xl"
>
  <button slot="trigger" type="button" class="button">Open</button>
  <p>The width token reaches the panel; the part handles the corner.</p>
</anga-popover>`,
      code: `<anga-popover
  label="Tailwind popover"
  class="[--anga-popover-max-width:20rem] [&::part(panel)]:rounded-xl"
>
  <button slot="trigger" type="button" class="button">Open</button>
  <p>The width token reaches the panel; the part handles the corner.</p>
</anga-popover>`,
      note: "`--anga-popover-max-width` crosses the shadow boundary; `::part(panel)` styles the top-layer surface.",
    },
  },
  {
    slug: "code-block",
    title: "Code block",
    lede: "A code surface with a filename, language label and a copy action. Highlighting stays app-side.",
    intro: [
      "`anga-code-block` owns the frame, the header, the scrollable code region and the copy attempt. It does not parse or highlight code; pass plain text with `code` or slot highlighted markup.",
      "The copy button tries the Clipboard API and reports whether it succeeded. When it is unavailable, the `copy` event still carries the code so the app can fall back.",
    ],
    manifests: ["anga-code-block"],
    demo: `<div class="docs-demo__grid" id="docs-code-block">
  <anga-code-block
    id="demo-code"
    filename="answer.ts"
    language="ts"
    code="const answer = 42;&#10;console.log(answer);"
  ></anga-code-block>

  <anga-code-block
    id="demo-code-wrap"
    language="css"
    wrap
    code=".transcript { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.75rem; }"
  ></anga-code-block>

  <output id="demo-code-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const report = statusFor(root, "#demo-code-status");
      for (const block of root.querySelectorAll("anga-code-block")) {
        block.addEventListener("copy", (event) => {
          const { code, copied } = (
            event as unknown as CustomEvent<{ code: string; copied: boolean }>
          ).detail;
          const lines = code.split("\n").length;
          report(
            copied
              ? `Copied ${lines} line${lines === 1 ? "" : "s"}.`
              : "Clipboard unavailable; use the copy event.",
          );
        });
      }
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-code-block filename="answer.ts" language="ts">const answer = 42;
console.log(answer);</anga-code-block>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { CodeBlock } from "@prastavna/anga/react/code-block";

const code = "const answer = 42;\\nconsole.log(answer);";

export function Answer() {
  return (
    <CodeBlock
      filename="answer.ts"
      language="ts"
      code={code}
      onCopy={(event) => console.log(event.detail.copied)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { CodeBlock } from "@prastavna/anga/vue/code-block";

const code = "const answer = 42;\\nconsole.log(answer);";
</script>

<template>
  <CodeBlock
    filename="answer.ts"
    language="ts"
    :code="code"
    @copy="($event) => console.log($event.copied)"
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "No highlighting",
        body: "The element renders plain text. Keep the highlighter in the app: pass highlighted markup through the default slot, or keep the plain `code` prop.",
      },
      {
        title: "Copy is a report, not a promise",
        body: "The button attempts the Clipboard API and emits `copy` with `{ code, copied }`. If the browser rejects the write, `copied` is false and the app can use its own fallback.",
      },
      {
        title: "Keyboard scrolling",
        body: "The code region is focusable, so arrow keys can scroll a long line when the block overflows. `wrap` switches to wrapping instead of horizontal scrolling.",
      },
      {
        title: "Prop or slot",
        body: "The `code` prop wins when it is non-empty; otherwise the default slot supplies the code. The copy action reads from the same source.",
      },
    ],
    tailwind: {
      demo: `<anga-code-block
  language="ts"
  code="const answer = 42;"
  class="[--anga-code-radius:0.75rem] [&::part(pre)]:p-4"
></anga-code-block>`,
      code: `<anga-code-block
  language="ts"
  code="const answer = 42;"
  class="[--anga-code-radius:0.75rem] [&::part(pre)]:p-4"
></anga-code-block>`,
      note: "`--anga-code-radius` crosses the shadow boundary; `::part(pre)` reaches the scroll region padding.",
    },
  },
  {
    slug: "trace",
    title: "Trace",
    lede: "A list of agent steps with status, duration and an expandable detail for each step.",
    intro: [
      "A trace is a composition, not a new interaction model. `anga-trace` is the labelled list; `anga-trace-item` is one step, and its detail is an `anga-disclosure` when the step is collapsible.",
      "Status is a small icon plus a visually hidden word: pending, running, done or error. Running uses the same spinner as the rest of the library. Use `collapsible=false` for a step that has no detail.",
    ],
    manifests: ["anga-trace", "anga-trace-item"],
    demo: `<div class="docs-demo__grid" id="docs-trace">
  <anga-trace id="demo-trace" label="Agent trace">
    <anga-trace-item title="Search the workspace" status="done" duration="0.8s">
      <p>Matched three files in the onboarding folder.</p>
    </anga-trace-item>

    <anga-trace-item title="Read onboarding notes" status="running" duration="1.2s" open>
      <p>Reading the notes and keeping the last visible row steady.</p>
    </anga-trace-item>

    <anga-trace-item title="Compare cohorts" status="pending">
      <p>Waiting for the previous step to finish.</p>
    </anga-trace-item>

    <anga-trace-item title="Query the warehouse" status="error" duration="0.3s">
      <p>The warehouse timed out. Retry after the next scheduled run.</p>
    </anga-trace-item>
  </anga-trace>

  <output id="demo-trace-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const report = statusFor(root, "#demo-trace-status");
      for (const item of root.querySelectorAll("anga-trace-item")) {
        item.addEventListener("change", (event) => {
          if (event.target !== item) return;
          const { open } = (event as unknown as CustomEvent<{ open: boolean }>).detail;
          const title = item.getAttribute("title") || "Step";
          report(`${title} ${open ? "opened" : "closed"}.`);
        });
      }
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-trace label="Agent trace">
  <anga-trace-item title="Search the workspace" status="done" duration="0.8s">
    <p>Matched three files in the onboarding folder.</p>
  </anga-trace-item>

  <anga-trace-item title="Read onboarding notes" status="running" duration="1.2s">
    <p>Reading the notes and keeping the last visible row steady.</p>
  </anga-trace-item>

  <anga-trace-item id="static-step" title="Compare cohorts" status="pending"></anga-trace-item>

<script>
  // A boolean attribute cannot express false; use the property.
  document.querySelector("#static-step").collapsible = false;
</script>
</anga-trace>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Trace } from "@prastavna/anga/react/trace";
import { TraceItem } from "@prastavna/anga/react/trace-item";

export function AgentTrace() {
  return (
    <Trace label="Agent trace">
      <TraceItem title="Search the workspace" status="done" duration="0.8s">
        <p>Matched three files in the onboarding folder.</p>
      </TraceItem>
      <TraceItem title="Read onboarding notes" status="running" duration="1.2s" open>
        <p>Reading the notes.</p>
      </TraceItem>
      <TraceItem title="Compare cohorts" status="pending" collapsible={false} />
    </Trace>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Trace } from "@prastavna/anga/vue/trace";
import { TraceItem } from "@prastavna/anga/vue/trace-item";
</script>

<template>
  <Trace label="Agent trace">
    <TraceItem title="Search the workspace" status="done" duration="0.8s">
      <p>Matched three files in the onboarding folder.</p>
    </TraceItem>
    <TraceItem title="Read onboarding notes" status="running" duration="1.2s" open>
      <p>Reading the notes.</p>
    </TraceItem>
    <TraceItem title="Compare cohorts" status="pending" :collapsible="false" />
  </Trace>
</template>`,
      },
    ],
    notes: [
      {
        title: "A composition, not a new widget",
        body: "The trace is a `role=list`; each item is a `role=listitem`. When a step is collapsible, the item uses `anga-disclosure`, so the toggle keeps the native summary keyboard and expanded state.",
      },
      {
        title: "Status is announced",
        body: "The icon is decorative. A visually hidden word (Pending, Running, Done, Error) sits in the row, so screen readers hear the state without relying on colour.",
      },
      {
        title: "Static steps",
        body: "Set the `collapsible` property to `false` when a step has no detail. A boolean attribute cannot express false, so in vanilla HTML set `el.collapsible = false`; React and Vue bind the property directly. The row stays in the list but is not a button, and the detail slot is not shown.",
      },
      {
        title: "Custom titles",
        body: "The `title` slot replaces the title prop. Use it for a link, a code span or a nested badge; the status and duration stay in the row.",
      },
    ],
    tailwind: {
      demo: `<anga-trace label="Tailwind trace" class="[--anga-trace-gap:0.75rem]">
  <anga-trace-item
    title="Search the workspace"
    status="done"
    duration="0.8s"
    class="[&::part(title)]:font-semibold"
  >
    <p>Matched three files.</p>
  </anga-trace-item>
</anga-trace>`,
      code: `<anga-trace label="Tailwind trace" class="[--anga-trace-gap:0.75rem]">
  <anga-trace-item
    title="Search the workspace"
    status="done"
    duration="0.8s"
    class="[&::part(title)]:font-semibold"
  >
    <p>Matched three files.</p>
  </anga-trace-item>
</anga-trace>`,
      note: "`--anga-trace-gap` crosses the shadow boundary; `::part(title)` reaches the step title.",
    },
  },
  {
    slug: "combobox",
    title: "Combobox",
    lede: "A text input with a filtered listbox, keyboard-first and form-associated.",
    intro: [
      "Focus never leaves the input: `aria-activedescendant` points at the active option. IDREFs do not cross a shadow boundary, so the input, listbox and options are rendered in one shadow root. That is why options are data rather than slotted markup.",
      "The listbox is a top-layer popover, so a dialog or a scrolling pane cannot clip it. Filtering is built in and matches both the label and the value.",
    ],
    manifests: ["anga-combobox"],
    demo: `<div class="docs-demo__grid">
  <anga-combobox
    id="demo-city"
    name="city"
    label="City"
    hint="Type to filter. Arrow keys move the active option."
    placeholder="Start typing a city"
  ></anga-combobox>
  <output id="demo-city-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const city = root.querySelector<HTMLElement & { options: typeof cityOptions }>("#demo-city");
      if (!city) return;
      const report = statusFor(root, "#demo-city-status");
      city.options = cityOptions;
      city.addEventListener("change", (event) => {
        const { value } = (event as CustomEvent<{ value: string }>).detail;
        const label = cityOptions.find((option) => option.value === value)?.label ?? value;
        report(`Selected ${label}.`);
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-combobox id="city" name="city" label="City"></anga-combobox>

<script type="module">
  const city = document.querySelector("#city");
  city.options = [
    { value: "mumbai", label: "Mumbai", description: "Maharashtra" },
    { value: "bengaluru", label: "Bengaluru", description: "Karnataka" },
    { value: "kochi", label: "Kochi", description: "Kerala" },
  ];
  city.addEventListener("change", (event) => {
    console.log(event.detail.value);
  });
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Combobox } from "@prastavna/anga/react/combobox";
import type { ComboboxOption } from "@prastavna/anga/web/combobox";

const cities: ComboboxOption[] = [
  { value: "mumbai", label: "Mumbai", description: "Maharashtra" },
  { value: "bengaluru", label: "Bengaluru", description: "Karnataka" },
  { value: "kochi", label: "Kochi", description: "Kerala" },
];

export function CityField() {
  const [city, setCity] = useState("");

  return (
    <Combobox
      label="City"
      hint="Type to filter"
      options={cities}
      value={city}
      onChange={(event) => setCity(event.detail.value)}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Combobox } from "@prastavna/anga/vue/combobox";

const city = ref("");
const cities = [
  { value: "mumbai", label: "Mumbai", description: "Maharashtra" },
  { value: "bengaluru", label: "Bengaluru", description: "Karnataka" },
  { value: "kochi", label: "Kochi", description: "Kerala" },
];
</script>

<template>
  <Combobox v-model="city" label="City" hint="Type to filter" :options="cities" />
</template>`,
      },
    ],
    notes: [
      {
        title: "Options are data",
        body: "`options` is a property, not a slot. Each option is `{ value, label, description?, disabled? }`. Author-provided option markup is deferred because it would break `aria-activedescendant` across roots.",
      },
      {
        title: "Single select",
        body: "v0.1 filters synchronously and selects one option. Async loading, groups and multi-select chips are follow-ups.",
      },
    ],
    tailwind: {
      demo: `<anga-combobox
  id="demo-city-tw"
  class="
    [--anga-border-width:2px]
    [--anga-radius-md:0.75rem]
    [&::part(listbox)]:shadow-2xl
  "
  label="Tailwind combobox"
  hint="A thicker border and a deeper listbox shadow."
  placeholder="Start typing a city"
></anga-combobox>`,
      setup: (root) => {
        const city = root.querySelector<HTMLElement & { options: typeof cityOptions }>(
          "#demo-city-tw",
        );
        if (city) city.options = cityOptions;
      },
      code: `<anga-combobox
  class="
    [--anga-border-width:2px]
    [--anga-radius-md:0.75rem]
    [&::part(listbox)]:shadow-2xl
  "
  label="Tailwind combobox"
  hint="A thicker border and a deeper listbox shadow."
></anga-combobox>`,
      note: "`::part(listbox)` styles the top-layer popover; `::part(option)` and `::part(empty)` are available too.",
    },
  },
  {
    slug: "tabs",
    title: "Tabs",
    lede: "A tab list and its panels, with roving focus and APG keyboard support.",
    intro: [
      '`anga-tabs` owns the relationship between a tab and its panel: ids, `aria-controls`, roving focus and the selected state. Slotted markup uses `<anga-tab slot="tab" panel="name">`.',
      "When a wrapper framework cannot forward a native `slot` attribute — Vue templates — pass the `tabs` property instead. The element reconciles the array into real `<anga-tab>` children, so ids and keyboard behaviour are unchanged.",
    ],
    manifests: ["anga-tabs", "anga-tab", "anga-tab-panel"],
    demo: `<div class="docs-demo__grid">
  <anga-tabs id="demo-tabs" label="Account sections" value="profile">
    <anga-tab slot="tab" panel="profile">Profile</anga-tab>
    <anga-tab slot="tab" panel="billing">Billing</anga-tab>
    <anga-tab slot="tab" panel="archived" disabled>Archived</anga-tab>
    <anga-tab-panel name="profile">
      <p>Arrow keys move between tabs. Home and End jump to the ends.</p>
    </anga-tab-panel>
    <anga-tab-panel name="billing">
      <p>Panels are focusable, so keyboard users can scroll long content.</p>
    </anga-tab-panel>
    <anga-tab-panel name="archived">
      <p>This tab is disabled, so it is skipped.</p>
    </anga-tab-panel>
  </anga-tabs>
  <output id="demo-tabs-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const tabs = root.querySelector("#demo-tabs");
      if (!tabs) return;
      const report = statusFor(root, "#demo-tabs-status");
      tabs.addEventListener("change", (event) => {
        const { value } = (event as CustomEvent<{ value: string }>).detail;
        report(`Selected ${value}.`);
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-tabs label="Account sections" value="profile">
  <anga-tab slot="tab" panel="profile">Profile</anga-tab>
  <anga-tab slot="tab" panel="billing">Billing</anga-tab>
  <anga-tab slot="tab" panel="archived" disabled>Archived</anga-tab>

  <anga-tab-panel name="profile">Profile settings</anga-tab-panel>
  <anga-tab-panel name="billing">Invoices and receipts</anga-tab-panel>
  <anga-tab-panel name="archived">Nothing here yet</anga-tab-panel>
</anga-tabs>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Tab, Tabs } from "@prastavna/anga/react/tabs";
import { TabPanel } from "@prastavna/anga/react/tab-panel";

export function AccountSections() {
  const [active, setActive] = useState("profile");

  return (
    <Tabs label="Account sections" value={active} onChange={(event) => setActive(event.detail.value)}>
      <Tab slot="tab" panel="profile">Profile</Tab>
      <Tab slot="tab" panel="billing">Billing</Tab>
      <Tab slot="tab" panel="archived" disabled>Archived</Tab>
      <TabPanel name="profile">Profile settings</TabPanel>
      <TabPanel name="billing">Invoices and receipts</TabPanel>
      <TabPanel name="archived">Nothing here yet</TabPanel>
    </Tabs>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Tabs } from "@prastavna/anga/vue/tabs";
import { TabPanel } from "@prastavna/anga/vue/tab-panel";

const active = ref("profile");
const tabs = [
  { value: "profile", label: "Profile" },
  { value: "billing", label: "Billing" },
  { value: "archived", label: "Archived", disabled: true },
];
</script>

<template>
  <Tabs v-model="active" label="Account sections" :tabs="tabs">
    <TabPanel name="profile">Profile settings</TabPanel>
    <TabPanel name="billing">Invoices and receipts</TabPanel>
    <TabPanel name="archived">Nothing here yet</TabPanel>
  </Tabs>
</template>`,
      },
    ],
    notes: [
      {
        title: "Roving tabindex",
        body: "Exactly one tab is in the tab sequence at a time. Arrow keys move within the list; Tab leaves the list and enters the active panel.",
      },
      {
        title: "Activation modes",
        body: "`activation` is `automatic` by default. Set it to `manual` when panels are expensive to render; Enter or Space then activates the focused tab.",
      },
    ],
    tailwind: {
      demo: `<anga-tabs class="[--anga-space-6:1.5rem]" label="Tailwind tabs" value="one">
  <anga-tab slot="tab" panel="one">One</anga-tab>
  <anga-tab slot="tab" panel="two">Two</anga-tab>
  <anga-tab-panel name="one">
    <p class="rounded-[var(--anga-radius-md)] bg-muted p-4 text-muted-foreground">
      Slotted panels are light DOM, so every utility works.
    </p>
  </anga-tab-panel>
  <anga-tab-panel name="two">
    <p class="rounded-[var(--anga-radius-md)] bg-muted p-4 text-muted-foreground">
      The host token widens the gap between tabs.
    </p>
  </anga-tab-panel>
</anga-tabs>`,
      code: `<anga-tabs class="[--anga-space-6:1.5rem]" label="Tailwind tabs" value="one">
  <anga-tab slot="tab" panel="one">One</anga-tab>
  <anga-tab slot="tab" panel="two">Two</anga-tab>
  <anga-tab-panel name="one">
    <p class="rounded-[var(--anga-radius-md)] bg-muted p-4 text-muted-foreground">
      Slotted panels are light DOM, so every utility works.
    </p>
  </anga-tab-panel>
</anga-tabs>`,
      note: "The gap token reaches the tab list. Panel content is ordinary light DOM, so `bg-muted` and friends work without a part.",
    },
  },
  {
    slug: "dialog",
    title: "Dialog",
    lede: "A modal or non-modal dialog with native top-layer behaviour and Escape handling.",
    intro: [
      "Built on the native `<dialog>` element: the browser owns the top layer, the inert background and Escape. ANGA supplies focus cycling, because a native modal dialog only traps focus inside its DOM subtree and slotted content lives in the light DOM.",
      "Set the `open` property to show the dialog, and call `close()` to dismiss it. The `close` event fires however it was closed — Escape, the backdrop, the close button or your own code — so a single listener keeps app state in sync.",
    ],
    manifests: ["anga-dialog"],
    demo: `<div class="docs-demo__grid">
  <div class="docs-demo__row">
    <button class="button" type="button" data-demo-open>Delete project</button>
    <output id="demo-dialog-status" class="docs-demo__status" aria-live="polite"></output>
  </div>

  <anga-dialog id="demo-dialog" size="sm">
    <h2 slot="title">Delete project</h2>
    <p>This removes the project and its history. You cannot undo it.</p>
    <div slot="footer" class="docs-demo__row">
      <button class="button button--outline" type="button" data-demo-close>Cancel</button>
      <button class="button button--danger" type="button" data-demo-close>Delete</button>
    </div>
  </anga-dialog>
</div>`,
    setup: (root) => {
      const dialog = root.querySelector<HTMLElement & { open: boolean; close?: () => void }>(
        "#demo-dialog",
      );
      const open = root.querySelector<HTMLButtonElement>("[data-demo-open]");
      if (!dialog || !open) return;
      const report = statusFor(root, "#demo-dialog-status");
      const close = () => {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.open = false;
      };
      open.addEventListener("click", () => {
        dialog.open = true;
      });
      for (const button of dialog.querySelectorAll("[data-demo-close]")) {
        button.addEventListener("click", close);
      }
      dialog.addEventListener("close", () => report("Dialog closed."));
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<button id="open" type="button">Delete project</button>

<anga-dialog id="dialog" size="sm">
  <h2 slot="title">Delete project</h2>
  <p>This removes the project and its history.</p>
  <div slot="footer">
    <button type="button" data-close>Cancel</button>
    <button type="button" data-close>Delete</button>
  </div>
</anga-dialog>

<script type="module">
  const dialog = document.querySelector("#dialog");
  document.querySelector("#open").addEventListener("click", () => (dialog.open = true));
  for (const button of dialog.querySelectorAll("[data-close]")) {
    button.addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("close", () => console.log("closed"));
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useState } from "react";
import { Dialog } from "@prastavna/anga/react/dialog";

export function DeleteProject() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Delete project
      </button>
      <Dialog open={open} size="sm" onClose={() => setOpen(false)}>
        <h2 slot="title">Delete project</h2>
        <p>This removes the project and its history.</p>
        <div slot="footer">
          <button type="button" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" onClick={() => setOpen(false)}>Delete</button>
        </div>
      </Dialog>
    </>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Dialog } from "@prastavna/anga/vue/dialog";

const open = ref(false);
</script>

<template>
  <button type="button" @click="open = true">Delete project</button>

  <Dialog :open="open" size="sm" @close="open = false">
    <template #title><h2>Delete project</h2></template>
    <p>This removes the project and its history.</p>
    <template #footer>
      <button type="button" @click="open = false">Cancel</button>
      <button type="button" @click="open = false">Delete</button>
    </template>
  </Dialog>
</template>`,
      },
    ],
    notes: [
      {
        title: "Focus returns home",
        body: "When the dialog closes, focus returns to the element that opened it. The slotted title becomes the accessible name; `label` is the fallback.",
      },
      {
        title: "Non-modal",
        body: "Set `modal` to `false` to use `show()` instead of `showModal()`. Focus cycling and the inert background are modal-only.",
      },
    ],
    tailwind: {
      demo: `<div class="docs-demo__grid">
  <div class="docs-demo__row">
    <button class="button" type="button" data-demo-tw-open>Open styled dialog</button>
    <output id="demo-dialog-tw-status" class="docs-demo__status" aria-live="polite"></output>
  </div>

  <anga-dialog
    id="demo-dialog-tw"
    class="[&::part(surface)]:rounded-2xl [&::part(surface)]:shadow-2xl"
    size="sm"
  >
    <h2 slot="title">Tailwind dialog</h2>
    <p class="text-muted-foreground">
      The surface radius and shadow come from <code>::part(surface)</code>.
    </p>
    <div slot="footer" class="docs-demo__row">
      <button class="button button--outline" type="button" data-demo-tw-close>Close</button>
    </div>
  </anga-dialog>
</div>`,
      setup: (root) => {
        const dialog = root.querySelector<HTMLElement & { open: boolean; close?: () => void }>(
          "#demo-dialog-tw",
        );
        const open = root.querySelector<HTMLButtonElement>("[data-demo-tw-open]");
        if (!dialog || !open) return;
        const report = statusFor(root, "#demo-dialog-tw-status");
        const close = () => {
          if (typeof dialog.close === "function") dialog.close();
          else dialog.open = false;
        };
        open.addEventListener("click", () => {
          dialog.open = true;
        });
        for (const button of dialog.querySelectorAll("[data-demo-tw-close]")) {
          button.addEventListener("click", close);
        }
        dialog.addEventListener("close", () => report("Dialog closed."));
      },
      code: `<anga-dialog
  class="[&::part(surface)]:rounded-2xl [&::part(surface)]:shadow-2xl"
  size="sm"
>
  <h2 slot="title">Tailwind dialog</h2>
  <p class="text-muted-foreground">Slotted content is light DOM.</p>
  <div slot="footer" class="docs-demo__row">
    <button class="button button--outline" type="button">Close</button>
  </div>
</anga-dialog>`,
      note: "The slotted body accepts utilities because it stays in the light DOM. `::part(surface)` changes the visual panel inside the shadow root.",
    },
  },
  {
    slug: "menu",
    title: "Menu",
    lede: "A menu button and its top-layer menu, with roving focus and typeahead.",
    intro: [
      "`anga-menu` is a menu button. Your trigger stays light-DOM markup in the `trigger` slot; the panel is a top-layer popover with roving focus, typeahead and arrow-key navigation.",
      "Choosing an enabled item fires one `select` event carrying the item's `value`. The menu closes and focus returns to the trigger by default.",
    ],
    manifests: ["anga-menu", "anga-menu-item", "anga-menu-separator"],
    demo: `<div class="docs-demo__grid">
  <anga-menu id="demo-menu" label="Project actions">
    <button slot="trigger" class="button button--outline" type="button">Actions</button>
    <anga-menu-item value="rename">Rename project</anga-menu-item>
    <anga-menu-item value="duplicate">Duplicate</anga-menu-item>
    <anga-menu-separator></anga-menu-separator>
    <anga-menu-item value="archive">Archive</anga-menu-item>
    <anga-menu-item value="delete" disabled>Delete (locked)</anga-menu-item>
  </anga-menu>
  <output id="demo-menu-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
    setup: (root) => {
      const menu = root.querySelector("#demo-menu");
      if (!menu) return;
      const report = statusFor(root, "#demo-menu-status");
      menu.addEventListener("select", (event) => {
        const { value } = (event as CustomEvent<{ value: string }>).detail;
        report(`Chose ${value}.`);
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-menu label="Project actions">
  <button slot="trigger" type="button">Actions</button>
  <anga-menu-item value="rename">Rename project</anga-menu-item>
  <anga-menu-item value="duplicate">Duplicate</anga-menu-item>
  <anga-menu-separator></anga-menu-separator>
  <anga-menu-item value="delete" disabled>Delete</anga-menu-item>
</anga-menu>

<script type="module">
  document.querySelector("anga-menu").addEventListener("select", (event) => {
    console.log(event.detail.value);
  });
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Menu } from "@prastavna/anga/react/menu";
import { MenuItem } from "@prastavna/anga/react/menu-item";
import { MenuSeparator } from "@prastavna/anga/react/menu-separator";

export function ProjectActions() {
  return (
    <Menu label="Project actions" onSelect={(event) => console.log(event.detail.value)}>
      <button slot="trigger" type="button">Actions</button>
      <MenuItem value="rename">Rename project</MenuItem>
      <MenuItem value="duplicate">Duplicate</MenuItem>
      <MenuSeparator />
      <MenuItem value="delete" disabled>Delete</MenuItem>
    </Menu>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Menu } from "@prastavna/anga/vue/menu";
import { MenuItem } from "@prastavna/anga/vue/menu-item";
import { MenuSeparator } from "@prastavna/anga/vue/menu-separator";

const choose = (value: string) => console.log(value);
</script>

<template>
  <Menu label="Project actions" @select="choose($event.value)">
    <template #trigger>
      <button type="button">Actions</button>
    </template>
    <MenuItem value="rename">Rename project</MenuItem>
    <MenuItem value="duplicate">Duplicate</MenuItem>
    <MenuSeparator />
    <MenuItem value="delete" disabled>Delete</MenuItem>
  </Menu>
</template>`,
      },
    ],
    notes: [
      {
        title: "A trigger is required",
        body: "The `trigger` slot holds the app's own button. The menu adds `aria-haspopup` and `aria-expanded`; it does not replace your markup.",
      },
      {
        title: "Commands only",
        body: "Checkbox/radio items, submenus and group labels are deferred. Use a dialog or a listbox when the content is not a command.",
      },
    ],
    tailwind: {
      demo: `<div class="docs-demo__grid">
  <anga-menu
    id="demo-menu-tw"
    class="[&::part(panel)]:rounded-xl [&::part(panel)]:shadow-xl"
    label="Tailwind menu"
  >
    <button slot="trigger" class="button button--outline" type="button">Styled menu</button>
    <anga-menu-item value="one">Rounded, shadowed panel</anga-menu-item>
    <anga-menu-item value="two">Still a top-layer popover</anga-menu-item>
  </anga-menu>
  <output id="demo-menu-tw-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
      setup: (root) => {
        const menu = root.querySelector("#demo-menu-tw");
        if (!menu) return;
        const report = statusFor(root, "#demo-menu-tw-status");
        menu.addEventListener("select", (event) => {
          const { value } = (event as CustomEvent<{ value: string }>).detail;
          report(`Chose ${value}.`);
        });
      },
      code: `<anga-menu
  class="[&::part(panel)]:rounded-xl [&::part(panel)]:shadow-xl"
  label="Tailwind menu"
>
  <button slot="trigger" type="button">Styled menu</button>
  <anga-menu-item value="one">Rounded, shadowed panel</anga-menu-item>
</anga-menu>`,
      note: "The panel stays in the top layer; `::part(panel)` still reaches it. The trigger is your own light-DOM button.",
    },
  },
  {
    slug: "tooltip",
    title: "Tooltip",
    lede: "A short description shown on hover or focus, dismissed with Escape.",
    intro: [
      "A tooltip names or describes the element it is attached to. Focus shows it immediately; hover waits for `delay` milliseconds. Escape hides it without moving focus.",
      "The bubble is never focusable and ignores pointer events, per the APG tooltip pattern. It extends the trigger's `aria-describedby` rather than replacing it.",
    ],
    manifests: ["anga-tooltip"],
    demo: `<div class="docs-demo__row">
  <anga-tooltip content="Archived projects can be restored for 30 days.">
    <button class="button button--outline" type="button">Archive rules</button>
  </anga-tooltip>
  <span class="docs-muted">Hover or focus the button.</span>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-tooltip content="Archived projects can be restored for 30 days.">
  <button type="button">Archive rules</button>
</anga-tooltip>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Tooltip } from "@prastavna/anga/react/tooltip";

<Tooltip content="Archived projects can be restored for 30 days.">
  <button type="button">Archive rules</button>
</Tooltip>;`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Tooltip } from "@prastavna/anga/vue/tooltip";
</script>

<template>
  <Tooltip content="Archived projects can be restored for 30 days.">
    <button type="button">Archive rules</button>
  </Tooltip>
</template>`,
      },
    ],
    notes: [
      {
        title: "One trigger",
        body: "The default slot takes a single element. The tooltip positions itself against that trigger and flips when it would overflow.",
      },
      {
        title: "Text only",
        body: "Do not put interactive content in a tooltip. Use a popover or dialog when the reader needs to act on it.",
      },
    ],
    tailwind: {
      demo: `<anga-tooltip
  class="[--anga-color-tooltip-bg:oklch(0.3_0.08_250)] [--anga-color-tooltip-fg:white]"
  content="Tokens theme the bubble; the trigger stays your own markup."
>
  <button class="button button--outline" type="button">Styled tooltip</button>
</anga-tooltip>`,
      code: `<anga-tooltip
  class="[--anga-color-tooltip-bg:oklch(0.3_0.08_250)] [--anga-color-tooltip-fg:white]"
  content="Tokens theme the bubble; the trigger stays your own markup."
>
  <button class="button button--outline" type="button">Styled tooltip</button>
</anga-tooltip>`,
      note: "Both tooltip tokens are set on the host. `::part(bubble)` is available for radius, padding and type.",
    },
  },
  {
    slug: "forms",
    title: "Forms & validation",
    lede: "One submit handler, one error summary, and the same contract in three frameworks.",
    intro: [
      "Every ANGA form control participates in native forms through `ElementInternals`. `anga-button` submits and resets; the input family and both choice groups expose labels, hints, errors and constraint validation. The missing piece is the form-level story: collect the invalid fields, announce them, then move focus.",
      "`validateForm(form)` calls `form.checkValidity()` and returns `{ valid, errors }`. Each error carries a label, the control's own validation message and the element to focus. Feed that array to `anga-error-summary`; it renders an alert only while there is something to fix.",
      "Put `novalidate` on the form so the submit handler runs even when a control is invalid. Without it the browser blocks submission before your handler and the summary never appears.",
    ],
    manifests: ["anga-error-summary"],
    demo: `<form class="stack" data-demo-form novalidate>
  <anga-input
    name="work-email"
    type="email"
    label="Work email"
    hint="Receipts only."
    placeholder="you@example.com"
    autocomplete="email"
    required
  ></anga-input>

  <anga-checkbox-group
    id="demo-form-topics"
    name="topics"
    label="Topics"
    hint="Choose at least one."
    required
  ></anga-checkbox-group>

  <anga-error-summary heading="Check these fields"></anga-error-summary>

  <div class="docs-demo__row">
    <anga-button type="submit">Save settings</anga-button>
    <anga-button type="reset" variant="outline">Reset</anga-button>
    <output id="demo-form-status" class="docs-demo__status" aria-live="polite"></output>
  </div>
</form>`,
    setup: (root) => {
      const form = root.querySelector<HTMLFormElement>("form[data-demo-form]");
      const group = root.querySelector<HTMLElement & { options: typeof topicOptions }>(
        "#demo-form-topics",
      );
      const summary = root.querySelector<SummaryElement>("anga-error-summary");
      const report = statusFor(root, "#demo-form-status");
      if (!form || !summary) return;
      if (group) group.options = topicOptions;

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const result = validateForm(form);
        summary.errors = result.errors;
        if (!result.valid) {
          await summary.updateComplete;
          summary.focus();
          report("");
          return;
        }
        const data = new FormData(form);
        const email = data.get("work-email");
        report(`Saved ${typeof email === "string" ? email : "the form"}.`);
      });

      form.addEventListener("reset", () => {
        summary.errors = [];
        report("");
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<form id="settings" novalidate>
  <anga-input name="email" type="email" label="Work email" required></anga-input>
  <anga-checkbox-group id="topics" name="topics" label="Topics" required></anga-checkbox-group>
  <anga-error-summary id="summary" heading="Check these fields"></anga-error-summary>
  <anga-button type="submit">Save settings</anga-button>
</form>

<script type="module">
  import { validateForm } from "@prastavna/anga/web";

  const form = document.querySelector("#settings");
  const summary = document.querySelector("#summary");
  const topics = document.querySelector("#topics");
  topics.options = [
    { value: "email", label: "Email" },
    { value: "security", label: "Security" },
  ];

  form.addEventListener("submit", async (event) => {
    const result = validateForm(form);
    summary.errors = result.errors;
    if (!result.valid) {
      event.preventDefault();
      await summary.updateComplete;
      summary.focus();
    }
  });

  form.addEventListener("reset", () => {
    summary.errors = [];
  });
</script>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { useRef, useState } from "react";
import { Button } from "@prastavna/anga/react/button";
import { CheckboxGroup } from "@prastavna/anga/react/checkbox-group";
import { ErrorSummary } from "@prastavna/anga/react/error-summary";
import { Input } from "@prastavna/anga/react/input";
import type { AngaErrorSummary } from "@prastavna/anga/web/error-summary";
import { validateForm, type FormError } from "@prastavna/anga/web";

const topics = [
  { value: "email", label: "Email" },
  { value: "security", label: "Security" },
];

export function SettingsForm() {
  const summary = useRef<AngaErrorSummary>(null);
  const [errors, setErrors] = useState<FormError[]>([]);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        const result = validateForm(event.currentTarget);
        setErrors(result.errors);
        if (!result.valid) {
          event.preventDefault();
          const element = summary.current;
          element?.updateComplete.then(() => element.focus());
        }
      }}
      onReset={() => setErrors([])}
    >
      <Input name="email" type="email" label="Work email" required />
      <CheckboxGroup name="topics" label="Topics" options={topics} required />
      <ErrorSummary ref={summary} errors={errors} heading="Check these fields" />
      <Button type="submit">Save settings</Button>
      <Button type="reset" variant="outline">Reset</Button>
    </form>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { ref } from "vue";
import { Button } from "@prastavna/anga/vue/button";
import { CheckboxGroup } from "@prastavna/anga/vue/checkbox-group";
import { ErrorSummary } from "@prastavna/anga/vue/error-summary";
import { Input } from "@prastavna/anga/vue/input";
import { validateForm, type FormError } from "@prastavna/anga/web";

const form = ref<HTMLFormElement | null>(null);
const errors = ref<FormError[]>([]);
const topics = [
  { value: "email", label: "Email" },
  { value: "security", label: "Security" },
];

async function onSubmit(event: SubmitEvent) {
  const result = validateForm(form.value!);
  errors.value = result.errors;
  if (result.valid) return;

  event.preventDefault();
  const summary = form.value?.querySelector<
    HTMLElement & { updateComplete: Promise<unknown>; focus(): void }
  >("anga-error-summary");
  await summary?.updateComplete;
  summary?.focus();
}
</script>

<template>
  <form ref="form" novalidate @submit="onSubmit" @reset="errors = []">
    <Input name="email" type="email" label="Work email" required />
    <CheckboxGroup name="topics" label="Topics" :options="topics" required />
    <ErrorSummary :errors="errors" heading="Check these fields" />
    <Button type="submit">Save settings</Button>
    <Button type="reset" variant="outline">Reset</Button>
  </form>
</template>`,
      },
    ],
    notes: [
      {
        title: "Why novalidate",
        body: "With native validation left on, the browser prevents the submit event when a field is invalid, so your handler never runs. `novalidate` hands control to `validateForm`, which still uses the same constraint validation and messages.",
      },
      {
        title: "Announce, then move focus",
        body: "Populating `errors` turns the summary into an alert. Focus it after the failed submit so keyboard users land on the list; activating an entry focuses the field that needs attention. The element exposes `focus()` for exactly this.",
      },
      {
        title: "Clear on reset",
        body: "A successful reset restores each control's default and should empty the summary. Listen for the native `reset` event and set `summary.errors = []`.",
      },
      {
        title: "Server rendering",
        body: "Tags render on the server, but submitted values are a hydrated concern. A form works once its controls are upgraded; see the SSR guide for the declarative-shadow-DOM recipe.",
      },
    ],
  },
  {
    slug: "chat",
    title: "Chat",
    lede: "A streaming transcript, message rows, bubbles, markers, the scroller that holds them together and the composer that sends the next turn.",
    intro: [
      "The chat layer is split the same way as the rest of ANGA. `anga-message-scroller` owns the viewport and the streaming behaviour; `anga-message` and `anga-bubble` are presentational surfaces; `anga-marker` and `anga-spinner` cover the quiet status rows around a turn.",
      "`anga-message` covers the common case with props: `align`, `name`, `time`, `status`, `avatar-src` and `avatar-alt`. Each part also accepts a named slot, so a custom avatar, header or footer replaces the fallback without changing the layout. Vue forwards named slots through the adapter; React and plain HTML use the native `slot` attribute.",
      "The scroller is transport-agnostic. It does not know about an AI SDK, SSE or persistence; the app appends rows and calls `scrollToEnd()` when it wants to return to the live edge. Message ids make rows addressable for `scrollToMessage()` and visibility tracking.",
      "`anga-prompt-input` closes the loop. It reads text and attachments, fires `submit` and `stop`, and turns the default send control into Stop while `status` is streaming. Attachments reuse `anga-attachment`, so progress, retry and removal are the same chip in the composer and in a saved turn.",
    ],
    manifests: [
      "anga-message-scroller",
      "anga-message-item",
      "anga-message",
      "anga-bubble",
      "anga-marker",
      "anga-spinner",
      "anga-prompt-input",
      "anga-attachment",
    ],
    demo: `<div class="docs-demo__grid">
  <div class="docs-demo__row">
    <button class="button" type="button" id="docs-chat-send">Send a streamed reply</button>
    <output id="docs-chat-status" class="docs-demo__status" aria-live="polite"></output>
  </div>

  <anga-message-scroller
    id="docs-chat"
    label="Docs conversation"
    auto-scroll
    default-scroll-position="end"
    scroll-previous-item-peek="48"
    style="block-size: 24rem; border: var(--anga-border-width) solid var(--anga-color-border)"
  >
    <anga-message-item message-id="docs-date">
      <anga-marker variant="date">Today</anga-marker>
    </anga-message-item>
    <anga-message-item message-id="docs-u1" scroll-anchor>
      <anga-message align="end" name="You" time="09:41">
        <anga-bubble variant="solid" align="end">
          <p>Can you summarise what changed?</p>
        </anga-bubble>
      </anga-message>
    </anga-message-item>
    <anga-message-item message-id="docs-a1">
      <anga-message name="Agent" time="09:41">
        <anga-bubble variant="muted">
          <p>
            Two things: the form controls now participate in native forms, and the chat surface can
            stream a reply without moving the reader.
          </p>
        </anga-bubble>
        <anga-attachment
          slot="footer"
          name="cohorts.csv"
          size="18432"
          type="text/csv"
          removable
        ></anga-attachment>
      </anga-message>
    </anga-message-item>
    <anga-message-item message-id="docs-note">
      <anga-marker variant="note" tone="info">
        <anga-spinner slot="icon" size="sm"></anga-spinner>
        Compared 3 cohorts
      </anga-marker>
    </anga-message-item>
    <anga-message-item message-id="docs-a2">
      <anga-message name="Agent" time="09:42" status="Delivered">
        <anga-bubble variant="muted">
          <p>Want me to turn that into an experiment?</p>
        </anga-bubble>
      </anga-message>
    </anga-message-item>
  </anga-message-scroller>

  <anga-prompt-input
    id="docs-composer"
    label="Message"
    placeholder="Ask a follow-up"
    accept="image/*,.pdf,.txt"
    multiple
  ></anga-prompt-input>
</div>`,
    setup: (root) => {
      type ChatScroller = HTMLElement & {
        busy: boolean;
        scrollToEnd(): void;
        updateComplete: Promise<unknown>;
      };

      const scroller = root.querySelector<ChatScroller>("#docs-chat");
      const send = root.querySelector<HTMLButtonElement>("#docs-chat-send");
      if (!scroller || !send) return;

      const report = statusFor(root, "#docs-chat-status");
      let sequence = 0;

      const makeItem = (
        messageId: string,
        role: "user" | "assistant",
        text: string,
        anchor = false,
      ): HTMLElement => {
        const item = document.createElement("anga-message-item");
        item.setAttribute("message-id", messageId);
        if (anchor) item.setAttribute("scroll-anchor", "");

        const message = document.createElement("anga-message");
        message.setAttribute("align", role === "user" ? "end" : "start");
        message.setAttribute("name", role === "user" ? "You" : "Agent");
        message.setAttribute("time", "now");

        const bubble = document.createElement("anga-bubble");
        bubble.setAttribute("variant", role === "user" ? "solid" : "muted");
        bubble.setAttribute("align", role === "user" ? "end" : "start");

        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        bubble.append(paragraph);
        message.append(bubble);
        item.append(message);
        return item;
      };

      send.addEventListener("click", () => {
        if (scroller.dataset.streaming === "true") return;

        sequence += 1;
        const user = makeItem(
          `docs-new-u-${sequence}`,
          "user",
          "Great. What should I measure first?",
          true,
        );
        const assistant = makeItem(`docs-new-a-${sequence}`, "assistant", "");
        const paragraph = assistant.querySelector("p")!;
        const reply =
          "Start with the first invite completion rate, then add 24-hour return as a guardrail. " +
          "Keep the checklist visible only for accounts that arrived without a template, and write " +
          "the rollback rule down before the results arrive.";

        scroller.append(user, assistant);
        scroller.busy = true;
        scroller.dataset.streaming = "true";
        report("Streaming…");

        let index = 0;
        const step = (): void => {
          index = Math.min(reply.length, index + 6);
          paragraph.textContent = reply.slice(0, index);

          if (index < reply.length) {
            requestAnimationFrame(step);
            return;
          }

          scroller.busy = false;
          scroller.dataset.streaming = "false";
          report("Reply complete.");
        };

        requestAnimationFrame(step);
      });

      const composer = root.querySelector<HTMLElement>("#docs-composer");
      composer?.addEventListener("submit", (event) => {
        const { text } = (event as unknown as CustomEvent<{ text: string }>).detail;
        if (!text) return;

        sequence += 1;
        scroller.append(
          makeItem(`docs-composer-u-${sequence}`, "user", text, true),
          makeItem(
            `docs-composer-a-${sequence}`,
            "assistant",
            "Noted. I will fold that into the next experiment.",
          ),
        );
        scroller.scrollToEnd();
      });

      root.querySelectorAll("anga-message anga-attachment[removable]").forEach((chip) => {
        chip.addEventListener("remove", () => chip.remove());
      });
    },
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-message-scroller label="Conversation" auto-scroll default-scroll-position="last-anchor">
  <anga-message-item message-id="m1" scroll-anchor>
    <anga-message align="end" name="You" time="10:02">
      <anga-bubble variant="solid" align="end">
        <p>Can you help me find the activation drop?</p>
      </anga-bubble>
    </anga-message>
  </anga-message-item>

  <anga-message-item message-id="m2">
    <anga-message name="Agent" time="10:02" status="Delivered">
      <anga-bubble variant="muted">
        <p>The invite step is where people pause.</p>
      </anga-bubble>
    </anga-message>
  </anga-message-item>
</anga-message-scroller>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { MessageScroller } from "@prastavna/anga/react/message-scroller";
import { MessageItem } from "@prastavna/anga/react/message-item";
import { Message } from "@prastavna/anga/react/message";
import { Bubble } from "@prastavna/anga/react/bubble";
import { Marker } from "@prastavna/anga/react/marker";

export function Transcript() {
  return (
    <MessageScroller label="Conversation" autoScroll defaultScrollPosition="last-anchor">
      <MessageItem messageId="m1" scrollAnchor>
        <Message align="end" name="You" time="10:02">
          <Bubble variant="solid" align="end">
            <p>Can you help me find the activation drop?</p>
          </Bubble>
        </Message>
      </MessageItem>

      <MessageItem messageId="m2">
        <Message name="Agent" time="10:02" status="Delivered">
          <Bubble variant="muted">
            <p>The invite step is where people pause.</p>
          </Bubble>
        </Message>
      </MessageItem>

      <MessageItem messageId="m3">
        <Marker variant="note" tone="info">Compared 3 cohorts</Marker>
      </MessageItem>
    </MessageScroller>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { MessageScroller } from "@prastavna/anga/vue/message-scroller";
import { MessageItem } from "@prastavna/anga/vue/message-item";
import { Message } from "@prastavna/anga/vue/message";
import { Bubble } from "@prastavna/anga/vue/bubble";
</script>

<template>
  <MessageScroller label="Conversation" auto-scroll default-scroll-position="last-anchor">
    <MessageItem message-id="m1" scroll-anchor>
      <Message align="end" name="You" time="10:02" avatar-src="/you.png">
        <Bubble variant="solid" align="end">
          <p>Can you help me find the activation drop?</p>
        </Bubble>
        <template #footer><span>Delivered</span></template>
      </Message>
    </MessageItem>

    <MessageItem message-id="m2">
      <Message name="Agent" time="10:02">
        <Bubble variant="muted">
          <p>The invite step is where people pause.</p>
        </Bubble>
      </Message>
    </MessageItem>
  </MessageScroller>
</template>`,
      },
      {
        framework: "Composer",
        language: "html",
        code: `<anga-prompt-input
  id="composer"
  label="Message"
  placeholder="Ask a follow-up"
  accept="image/*,.pdf"
  max-rows="8"
>
  <anga-button slot="actions" variant="outline" size="sm">Model</anga-button>
</anga-prompt-input>

<script>
  const composer = document.querySelector("#composer");

  composer.addEventListener("submit", async (event) => {
    const { text, files } = event.detail;
    composer.status = "streaming";
    await streamReply(text, files);
    composer.status = "idle";
  });

  composer.addEventListener("stop", () => abort());
</script>`,
      },
      {
        framework: "Composer (React)",
        language: "tsx",
        code: `import { useState } from "react";
import { PromptInput } from "@prastavna/anga/react/prompt-input";

export function Composer() {
  const [status, setStatus] = useState<"idle" | "streaming">("idle");

  return (
    <PromptInput
      label="Message"
      status={status}
      onSubmit={(event) => {
        setStatus("streaming");
        streamReply(event.detail.text, event.detail.files).finally(() =>
          setStatus("idle"),
        );
      }}
      onStop={() => abort()}
    />
  );
}`,
      },
    ],
    notes: [
      {
        title: "Props and slots",
        body: 'Message renders an avatar image or initials from `name`, a header from `name` and `time`, and a footer from `status`. Provide `slot="avatar"`, `slot="header"` or `slot="footer"` to replace one part without giving up the others. The Vue adapter forwards named slots for you.',
      },
      {
        title: "Markers announce only when live",
        body: 'A date break or a static note should stay quiet. Set `live` on a status marker that describes something happening now, such as a running tool or a streamed step. The separator variant uses `role="separator"`.',
      },
      {
        title: "Spinners are decorative by default",
        body: 'An unlabelled spinner is `aria-hidden` so it can sit inside a control that already sets `aria-busy`. Pass `label` for a standalone loading state and it becomes a polite `role="status"`.',
      },
      {
        title: "The scroller owns position",
        body: "Message and Bubble are presentational; the transcript behaviour lives in the scroller. Append rows, set `busy` while a turn streams, and call `scrollToEnd()` when the app deliberately returns to the live edge.",
      },
      {
        title: "The composer owns the send loop",
        body: 'PromptInput is a labelled `role="group"`, not a form, so it never submits an ancestor form. It clears itself after `submit` and reports `{ text, files }`; set `status` to `streaming` to turn the default control into Stop, and use the `stop` event to abort. Paste, drop and the attach button add files, filtered by `accept`. The `send` slot replaces the default control. `addFiles(files)` and `clear()` cover programmatic attachment and reset.',
      },
      {
        title: "Chat tokens",
        body: "Set `--anga-chat-*` on the host or a subtree to re-theme the surfaces: max widths, bubble and user colours, radius, avatar size and marker text. `themes/shadcn.css` maps the same tokens to a shadcn palette.",
      },
    ],
    tailwind: {
      demo: `<div class="docs-demo__grid">
  <anga-message name="Tailwind" time="now">
    <anga-bubble
      variant="muted"
      class="[--anga-chat-bubble-radius:1rem] [&::part(bubble)]:shadow-lg"
    >
      <p>Tokens change the surface; <code>::part(bubble)</code> adds the shadow.</p>
    </anga-bubble>
  </anga-message>
</div>`,
      code: `<anga-message name="Tailwind" time="now">
  <anga-bubble
    variant="muted"
    class="[--anga-chat-bubble-radius:1rem] [&::part(bubble)]:shadow-lg"
  >
    <p>Tokens change the surface; <code>::part(bubble)</code> adds the shadow.</p>
  </anga-bubble>
</anga-message>`,
      note: "`--anga-chat-bubble-radius` inherits into the shadow root; `::part(bubble)` reaches the surface for structural styling.",
    },
  },
  {
    slug: "card",
    title: "Card",
    lede: "A surface that groups a title, description, content and actions.",
    intro: [
      "`anga-card` is a presentation surface, not a layout engine. It provides the frame, the header rhythm and named regions for media, title, description, actions, body and footer.",
      "Empty regions collapse. Put a real heading in the title slot so readers can navigate to the card.",
    ],
    manifests: ["anga-card"],
    demo: `<div class="docs-demo__grid">
  <anga-card>
    <h3 slot="title">Quarterly report</h3>
    <p slot="description">Revenue and churn for the last quarter.</p>
    <p>Revenue grew 12%. Churn stayed flat at 2.1%.</p>
    <anga-button slot="footer" size="sm">Open report</anga-button>
  </anga-card>
  <anga-card variant="elevated">
    <h3 slot="title">Elevated</h3>
    <p>Use for a card that floats above the page.</p>
  </anga-card>
  <anga-card variant="accent" interactive>
    <h3 slot="title">Interactive</h3>
    <p>Hover and focus feedback for a card that leads somewhere.</p>
  </anga-card>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-card>
  <h3 slot="title">Quarterly report</h3>
  <p slot="description">Revenue and churn</p>
  <p>Body copy</p>
  <anga-button slot="footer" size="sm">Open report</anga-button>
</anga-card>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Card } from "@prastavna/anga/react/card";
import { Button } from "@prastavna/anga/react/button";

export function Report() {
  return (
    <Card>
      <h3 slot="title">Quarterly report</h3>
      <p slot="description">Revenue and churn</p>
      <p>Body copy</p>
      <Button slot="footer" size="sm">Open report</Button>
    </Card>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Card } from "@prastavna/anga/vue/card";
import { Button } from "@prastavna/anga/vue/button";
</script>

<template>
  <Card>
    <h3 slot="title">Quarterly report</h3>
    <p slot="description">Revenue and churn</p>
    <p>Body copy</p>
    <Button slot="footer" size="sm">Open report</Button>
  </Card>
</template>`,
      },
    ],
    notes: [
      {
        title: "Regions are slots",
        body: "Use `media`, `title`, `description`, `actions`, the default slot for the body and `footer`. The `header` slot replaces title and description when you need full control.",
      },
      {
        title: "Variants",
        body: "`outline` is the default. `elevated` adds a shadow, `accent` uses the subtle surface and `ghost` removes the frame. `size` and `orientation` change padding and the media position.",
      },
    ],
  },
  {
    slug: "badge",
    title: "Badge",
    lede: "A compact label for status, counts and categories.",
    intro: [
      "`anga-badge` is static text with a small surface. It carries no role and is not focusable.",
      "The `dot` is decorative. Put the meaning in the label, not in the colour alone.",
    ],
    manifests: ["anga-badge"],
    demo: `<div class="docs-demo__row">
  <anga-badge>Default</anga-badge>
  <anga-badge variant="secondary">Secondary</anga-badge>
  <anga-badge variant="outline">Outline</anga-badge>
  <anga-badge variant="success" dot>Deployed</anga-badge>
  <anga-badge variant="warning" dot>Pending</anga-badge>
  <anga-badge variant="danger">Failed</anga-badge>
  <anga-badge pill>Pill</anga-badge>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-badge variant="success" dot>Deployed</anga-badge>
<anga-badge variant="danger" size="sm">Failed</anga-badge>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Badge } from "@prastavna/anga/react/badge";

export function Status() {
  return (
    <>
      <Badge variant="success" dot>Deployed</Badge>
      <Badge variant="danger" size="sm">Failed</Badge>
    </>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Badge } from "@prastavna/anga/vue/badge";
</script>

<template>
  <Badge variant="success" dot>Deployed</Badge>
  <Badge variant="danger" size="sm">Failed</Badge>
</template>`,
      },
    ],
    notes: [
      {
        title: "Not a live region",
        body: "A badge never announces a change by itself. Put the change in an alert or a live region when the reader must notice it.",
      },
    ],
  },
  {
    slug: "avatar",
    title: "Avatar",
    lede: "A user image with initials fallback and an optional presence dot.",
    intro: [
      "`anga-avatar` renders one accessible image. Pass `name` for the initials fallback and `alt` for the accessible name.",
      "The presence dot is decorative; repeat the presence in text when it matters.",
    ],
    manifests: ["anga-avatar"],
    demo: `<div class="docs-demo__row">
  <anga-avatar name="Ada Lovelace"></anga-avatar>
  <anga-avatar name="Grace Hopper" status="online" size="lg"></anga-avatar>
  <anga-avatar name="Alan Turing" status="busy" shape="square" size="lg"></anga-avatar>
  <anga-avatar name="Katherine Johnson" size="xl" src="https://i.pravatar.cc/96?img=5"></anga-avatar>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-avatar name="Ada Lovelace" src="/ada.png" status="online"></anga-avatar>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Avatar } from "@prastavna/anga/react/avatar";

export function User() {
  return <Avatar name="Ada Lovelace" src="/ada.png" status="online" />;
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Avatar } from "@prastavna/anga/vue/avatar";
</script>

<template>
  <Avatar name="Ada Lovelace" src="/ada.png" status="online" />
</template>`,
      },
    ],
    notes: [
      {
        title: "One name",
        body: 'The frame carries `role="img"` and the accessible name; the inner image has an empty alt. A broken image returns to the initials.',
      },
    ],
  },
  {
    slug: "skeleton",
    title: "Skeleton",
    lede: "A placeholder shape shown while content loads.",
    intro: [
      "`anga-skeleton` is always hidden from assistive technology. Announce loading on the region that owns the content, or with a labelled spinner.",
      "Match the shape of the final content so the layout does not jump.",
    ],
    manifests: ["anga-skeleton"],
    demo: `<div class="docs-demo__grid">
  <anga-skeleton height="1.25rem" width="60%"></anga-skeleton>
  <anga-skeleton variant="text"></anga-skeleton>
  <anga-skeleton variant="text" width="40%"></anga-skeleton>
  <div class="docs-demo__row">
    <anga-skeleton variant="circle"></anga-skeleton>
    <anga-skeleton variant="circle" animation="wave"></anga-skeleton>
  </div>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-skeleton variant="text" width="40%"></anga-skeleton>
<anga-skeleton variant="circle" animation="wave"></anga-skeleton>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Skeleton } from "@prastavna/anga/react/skeleton";

export function LoadingRow() {
  return (
    <>
      <Skeleton variant="text" width="40%" />
      <Skeleton variant="circle" animation="wave" />
    </>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Skeleton } from "@prastavna/anga/vue/skeleton";
</script>

<template>
  <Skeleton variant="text" width="40%" />
  <Skeleton variant="circle" animation="wave" />
</template>`,
      },
    ],
    notes: [
      {
        title: "Motion",
        body: "`pulse` is the default, `wave` sweeps a highlight and `none` is still. Reduced-motion preferences stop the animation.",
      },
    ],
  },
  {
    slug: "separator",
    title: "Separator",
    lede: "A hairline rule between regions, with an optional inline label.",
    intro: [
      "A separator is decorative by default: it has no role and no orientation for assistive technology.",
      'Set `decorative="false"` (property `decorative = false`) when the break carries meaning.',
    ],
    manifests: ["anga-separator"],
    demo: `<div class="docs-demo__grid">
  <p>Above the rule</p>
  <anga-separator></anga-separator>
  <p>Below the rule</p>
  <anga-separator label="Today"></anga-separator>
  <div class="docs-demo__row" style="block-size: 3rem">
    <span>Left</span>
    <anga-separator orientation="vertical"></anga-separator>
    <span>Right</span>
  </div>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-separator></anga-separator>
<anga-separator label="Today"></anga-separator>
<anga-separator orientation="vertical"></anga-separator>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Separator } from "@prastavna/anga/react/separator";

export function Rules() {
  return (
    <>
      <Separator />
      <Separator label="Today" />
      <Separator orientation="vertical" />
    </>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Separator } from "@prastavna/anga/vue/separator";
</script>

<template>
  <Separator />
  <Separator label="Today" />
  <Separator orientation="vertical" />
</template>`,
      },
    ],
    notes: [],
  },
  {
    slug: "label",
    title: "Label",
    lede: "A standalone field label, with required and disabled states.",
    intro: [
      "`anga-label` renders a native label and forwards a click to the control named by `for`.",
      "A `for` attribute cannot cross a shadow boundary, so the element focuses the target itself. Controls that own their label should keep using their built-in `label` prop.",
    ],
    manifests: ["anga-label"],
    demo: `<div class="docs-demo__grid">
  <anga-label for="demo-label-input" required>Email</anga-label>
  <input id="demo-label-input" type="email" placeholder="ada@example.com" />
  <anga-label for="demo-label-input" size="sm">Small label</anga-label>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-label for="email" required>Email</anga-label>
<input id="email" type="email" />`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Label } from "@prastavna/anga/react/label";

export function EmailField() {
  return (
    <>
      <Label for="email" required>Email</Label>
      <input id="email" type="email" />
    </>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Label } from "@prastavna/anga/vue/label";
</script>

<template>
  <Label for="email" required>Email</Label>
  <input id="email" type="email" />
</template>`,
      },
    ],
    notes: [
      {
        title: "Required is visual",
        body: "The marker is decorative. The control must also set `required` or `aria-required`.",
      },
    ],
  },
  {
    slug: "empty",
    title: "Empty",
    lede: "An empty-state block with media, title, description and actions.",
    intro: [
      "`anga-empty` gives an empty list, table or search result a clear next step.",
      "Say what the reader can do, not only that the list is empty.",
    ],
    manifests: ["anga-empty"],
    demo: `<anga-empty
  bordered
  title="No projects yet"
  description="Create a project to start tracking work."
>
  <anga-button slot="actions" size="sm">Create project</anga-button>
</anga-empty>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-empty title="No projects yet" description="Create a project to start.">
  <anga-button slot="actions" size="sm">Create project</anga-button>
</anga-empty>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Empty } from "@prastavna/anga/react/empty";
import { Button } from "@prastavna/anga/react/button";

export function NoProjects() {
  return (
    <Empty title="No projects yet" description="Create a project to start.">
      <Button slot="actions" size="sm">Create project</Button>
    </Empty>
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Empty } from "@prastavna/anga/vue/empty";
import { Button } from "@prastavna/anga/vue/button";
</script>

<template>
  <Empty title="No projects yet" description="Create a project to start.">
    <Button slot="actions" size="sm">Create project</Button>
  </Empty>
</template>`,
      },
    ],
    notes: [
      {
        title: "After an action",
        body: "When the empty state replaces content after a search or a delete, put it in a live region or move focus to its heading.",
      },
    ],
  },
  {
    slug: "alert",
    title: "Alert",
    lede: "An inline message for information, success, warning and danger.",
    intro: [
      "`anga-alert` is an inline message. It stays in the flow; use a toast for a short-lived notice.",
      "`live` makes the alert a live region after it appears. A message present at load does not need it.",
    ],
    manifests: ["anga-alert"],
    demo: `<div class="docs-demo__grid">
  <anga-alert variant="info" title="Heads up" description="Your plan renews on 1 May."></anga-alert>
  <anga-alert variant="success" title="Saved" description="The report is up to date."></anga-alert>
  <anga-alert variant="warning" title="Trial ending" description="Two days left."></anga-alert>
  <anga-alert variant="danger" title="Upload failed" description="Check the file and try again." dismissible></anga-alert>
</div>`,
    examples: [
      {
        framework: "Vanilla",
        language: "html",
        code: `<anga-alert
  variant="danger"
  live
  dismissible
  title="Upload failed"
  description="Check the file and try again."
></anga-alert>`,
      },
      {
        framework: "React",
        language: "tsx",
        code: `import { Alert } from "@prastavna/anga/react/alert";

export function UploadError() {
  return (
    <Alert
      variant="danger"
      live
      dismissible
      title="Upload failed"
      description="Check the file and try again."
      onDismiss={() => {}}
    />
  );
}`,
      },
      {
        framework: "Vue",
        language: "vue",
        code: `<script setup lang="ts">
import { Alert } from "@prastavna/anga/vue/alert";
</script>

<template>
  <Alert
    variant="danger"
    live
    dismissible
    title="Upload failed"
    description="Check the file and try again."
    @dismiss="() => {}"
  />
</template>`,
      },
    ],
    notes: [
      {
        title: "Live, not chatty",
        body: '`live` uses `role="status"` for polite messages and `role="alert"` for danger. Do not put a live alert around content that changes on every keystroke.',
      },
      {
        title: "Dismiss does not remove",
        body: "The close button emits `dismiss`. The author removes the alert and keeps focus predictable.",
      },
    ],
  },
];

export function pageFor(slug: string): DocsPage | undefined {
  return pages.find((page) => page.slug === slug);
}
