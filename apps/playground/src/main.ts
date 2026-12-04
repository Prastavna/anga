import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-text";
import "@fontsource-variable/red-hat-mono";
import "@prastavna/anga/styles.css";
import "@prastavna/anga/themes/soft.css";
import "@prastavna/anga/themes/compact.css";
import "@prastavna/anga/themes/funky.css";
import "@prastavna/anga/web";

const status = document.querySelector<HTMLOutputElement>("#status")!;
const dialog = document.querySelector<HTMLElement & { open: boolean }>("#dialog")!;

/* Design systems ---------------------------------------------------------
 * Every preset is a block of custom properties in a CSS file. Switching is
 * one attribute on <html>; the markup and component behaviour never change.
 */

const DESIGN_KEY = "anga-demo:design";
const MODE_KEY = "anga-demo:mode";
const root = document.documentElement;

const designs: Record<string, { note: string }> = {
  morning: { note: "Morning Edition — square corners, hairline rules, Red Hat." },
  soft: { note: "Soft — 12px corners, pill switches, roomier controls." },
  compact: { note: "Compact — smaller controls, tighter spacing, 4px corners." },
  funky: { note: "Funky — fluorescent ink, thick borders, misregistered shadows." },
};

const designRadios = document.querySelectorAll<HTMLInputElement>('input[name="design-system"]');
const designNote = document.querySelector<HTMLElement>("#design-note")!;

function currentDesign(): string {
  const value = root.dataset.angaStyle;
  return value && value in designs ? value : "morning";
}

function syncDesign(): void {
  const design = currentDesign();
  for (const radio of designRadios) radio.checked = radio.value === design;
  designNote.textContent = designs[design].note;
}

for (const radio of designRadios) {
  radio.addEventListener("change", () => {
    if (!radio.checked) return;
    root.dataset.angaStyle = radio.value;
    try {
      localStorage.setItem(DESIGN_KEY, radio.value);
    } catch {
      /* Storage may be blocked; the current page still switches. */
    }
    syncDesign();
  });
}

syncDesign();

/* Day / night ------------------------------------------------------------
 * The theme follows the system preference until the reader makes a choice;
 * the choice is stored so a reload does not flash the wrong edition.
 */

const modeButton = document.querySelector<HTMLButtonElement>("#theme")!;
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function currentMode(): "light" | "dark" {
  const stored = root.dataset.angaTheme;
  if (stored === "light" || stored === "dark") return stored;
  return darkQuery.matches ? "dark" : "light";
}

function syncModeButton(): void {
  modeButton.setAttribute("aria-pressed", String(currentMode() === "dark"));
}

modeButton.addEventListener("click", () => {
  const next = currentMode() === "dark" ? "light" : "dark";
  root.dataset.angaTheme = next;
  try {
    localStorage.setItem(MODE_KEY, next);
  } catch {
    /* Ignore storage errors. */
  }
  syncModeButton();
});

darkQuery.addEventListener("change", syncModeButton);
syncModeButton();

type Option = { value: string; label: string; description?: string; disabled?: boolean };
type Tab = { value: string; label: string; disabled?: boolean };

const city = document.querySelector<HTMLElement & { options: Option[] }>("#city")!;
city.options = [
  { value: "mumbai", label: "Mumbai", description: "Maharashtra" },
  { value: "bengaluru", label: "Bengaluru", description: "Karnataka" },
  { value: "delhi", label: "New Delhi", description: "Delhi NCR" },
  { value: "kochi", label: "Kochi", description: "Kerala" },
  { value: "shillong", label: "Shillong", description: "Meghalaya", disabled: true },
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

city.addEventListener("change", (event) => {
  const { value } = (event as CustomEvent<{ value: string }>).detail;
  const label = city.options.find((option) => option.value === value)?.label ?? value;
  status.textContent = `City: ${label}.`;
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
    dialog.open = false;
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
