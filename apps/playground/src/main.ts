import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-text";
import "@fontsource-variable/red-hat-mono";
import "@prastavna/anga/styles.css";
import "@prastavna/anga/web";

const status = document.querySelector<HTMLOutputElement>("#status")!;
const dialog = document.querySelector<HTMLElement & { open: boolean }>("#dialog")!;
const theme = document.querySelector<HTMLButtonElement>("#theme")!;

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
