import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-text";
import "@fontsource-variable/red-hat-mono";
import { manifests } from "@prastavna/anga/web";

import { initTheme } from "./theme.ts";
import { families } from "./docs/families.ts";

const status = document.querySelector<HTMLOutputElement>("#status")!;
const dialog = document.querySelector<HTMLElement & { open: boolean; close(): void }>("#dialog")!;

initTheme({
  note: document.querySelector("#palette-note"),
  radios: document.querySelectorAll<HTMLInputElement>('input[name="palette"]'),
  themeButton: document.querySelector<HTMLButtonElement>("#theme"),
});

const elementCount = document.querySelector<HTMLElement>("#element-count");
if (elementCount) elementCount.textContent = String(manifests.length);

type Option = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  group?: string;
};
type Tab = { value: string; label: string; disabled?: boolean };

const city = document.querySelector<HTMLElement & { options: Option[] }>("#city")!;
city.options = [
  { value: "mumbai", label: "Mumbai", description: "Maharashtra", group: "West" },
  { value: "bengaluru", label: "Bengaluru", description: "Karnataka", group: "South" },
  { value: "kochi", label: "Kochi", description: "Kerala", group: "South" },
  { value: "delhi", label: "New Delhi", description: "Delhi NCR", group: "North" },
  {
    value: "shillong",
    label: "Shillong",
    description: "Meghalaya",
    group: "North East",
    disabled: true,
  },
];

const dataTabs = document.querySelector<HTMLElement & { tabs: Tab[] }>("#data-tabs")!;
dataTabs.innerHTML = `
  <anga-tab-panel name="summary"><p>One small object per tab. No slot attribute, no wrapper trickery.</p></anga-tab-panel>
  <anga-tab-panel name="activity"><p>Panels stay ordinary children; only the tab strip is generated.</p></anga-tab-panel>
  <anga-tab-panel name="settings"><p>The generated tabs are real <code>&lt;anga-tab&gt;</code> elements in the light DOM, so ARIA and roving focus are unchanged.</p></anga-tab-panel>
`;
dataTabs.tabs = [
  { value: "summary", label: "Summary" },
  { value: "activity", label: "Activity" },
  { value: "settings", label: "Settings" },
];

const language = document.querySelector<HTMLElement & { options: Option[] }>("#language")!;
language.options = [
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "js", label: "JavaScript" },
];

const plan = document.querySelector<HTMLElement & { options: Option[] }>("#plan")!;
plan.options = [
  { value: "monthly", label: "Monthly", description: "Billed every month" },
  { value: "annual", label: "Annual", description: "Two months free" },
  { value: "lifetime", label: "Lifetime", description: "One payment", disabled: true },
];

const topics = document.querySelector<HTMLElement & { options: Option[] }>("#topics")!;
topics.options = [
  { value: "product", label: "Product", description: "Release notes and changes." },
  { value: "security", label: "Security", description: "Sign-in alerts and advisories." },
  { value: "research", label: "Research", description: "Occasional user interviews." },
];

city.addEventListener("change", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail;
  const label = city.options.find((option) => option.value === value)?.label ?? value;
  status.textContent = `City: ${label}.`;
});

language.addEventListener("change", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail;
  const label = language.options.find((option) => option.value === value)?.label ?? value;
  status.textContent = `Language: ${label}.`;
});

plan.addEventListener("change", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail;
  const label = plan.options.find((option) => option.value === value)?.label ?? value;
  status.textContent = `Plan: ${label}.`;
});

document.querySelector("#actions")!.addEventListener("select", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail;
  status.textContent = `Action: ${value}.`;
});

document.querySelector("#data-tabs")!.addEventListener("change", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail;
  status.textContent = `Tab changed to ${value}.`;
});

document.querySelector("#open-dialog")!.addEventListener("click", () => {
  dialog.open = true;
});

for (const button of dialog.querySelectorAll("[data-close]")) {
  button.addEventListener("click", () => {
    dialog.close();
  });
}

dialog.addEventListener("close", () => {
  status.textContent = "Dialog closed.";
});

document.querySelector("anga-switch")!.addEventListener("change", (event) => {
  const detail = (event as CustomEvent<{ checked: boolean }>).detail;
  status.textContent = `Digest ${detail.checked ? "on" : "off"}.`;
});

document.querySelector("anga-tabs")!.addEventListener("change", (event) => {
  const detail = (event as CustomEvent<{ value: string }>).detail;
  status.textContent = `Tab changed to ${detail.value}.`;
});

document.querySelector("#settings")!.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target as HTMLFormElement);
  status.textContent = `Submitted: ${[...data.keys()].join(", ") || "nothing"}.`;
});

document.querySelector("#settings")!.addEventListener("reset", () => {
  status.textContent = "Form reset.";
});

const catalogue = document.querySelector<HTMLElement>("#catalogue");
if (catalogue) {
  catalogue.innerHTML = families
    .map((family) => {
      const id = `catalogue-${family.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;
      const links = family.items
        .map((item) => `<a class="catalogue__link" href="./docs/#/${item.slug}">${item.title}</a>`)
        .join("");
      return `<section class="catalogue__family" aria-labelledby="${id}">
        <div class="catalogue__head">
          <h3 id="${id}" class="catalogue__name">${family.name}</h3>
          <span class="catalogue__blurb">${family.blurb}</span>
        </div>
        <div class="catalogue__links">${links}</div>
      </section>`;
    })
    .join("");
}
