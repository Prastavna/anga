import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-text";
import "@fontsource-variable/red-hat-mono";
import "@prastavna/anga/styles.css";
import "@prastavna/anga/web";

const status = document.querySelector<HTMLOutputElement>("#status")!;
const dialog = document.querySelector<HTMLElement & { open: boolean }>("#dialog")!;
const theme = document.querySelector<HTMLButtonElement>("#theme")!;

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

theme.addEventListener("click", () => {
  const night = document.documentElement.getAttribute("data-anga-theme") !== "dark";
  if (night) document.documentElement.setAttribute("data-anga-theme", "dark");
  else document.documentElement.removeAttribute("data-anga-theme");
  theme.setAttribute("aria-pressed", String(night));
  theme.textContent = night ? "Morning edition" : "Night edition";
});
