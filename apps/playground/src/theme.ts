/*
 * Design systems and the day/night edition, shared by the playground and the
 * docs pages.
 *
 * Every preset is a block of custom properties in a CSS file. Switching is one
 * attribute on <html>; the markup and component behaviour never change. The
 * choice is stored, so a reload does not flash the wrong edition.
 */

const DESIGN_KEY = "anga-demo:design";
const MODE_KEY = "anga-demo:mode";

const designs: Record<string, { note: string }> = {
  morning: { note: "Morning Edition — square corners, hairline rules, Red Hat." },
  soft: { note: "Soft — 12px corners, pill switches, roomier controls." },
  compact: { note: "Compact — smaller controls, tighter spacing, 4px corners." },
  funky: { note: "Funky — fluorescent ink, thick borders, misregistered shadows." },
};

export interface ThemeControls {
  /** The live description under the design-system switcher. */
  note?: HTMLElement | null;
  /** The design-system radio groups. Omitted when the page has no switcher. */
  radios?: Iterable<HTMLInputElement>;
  /** The "Night edition" toggle. Omitted when the page has no toggle. */
  themeButton?: HTMLButtonElement | null;
}

export function initTheme({ note, radios = [], themeButton }: ThemeControls = {}): void {
  const root = document.documentElement;
  const designRadios = Array.from(radios);

  function currentDesign(): string {
    const value = root.dataset.angaStyle;
    return value && value in designs ? value : "morning";
  }

  function syncDesign(): void {
    const design = currentDesign();
    for (const radio of designRadios) radio.checked = radio.value === design;
    if (note) note.textContent = designs[design].note;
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

  if (!themeButton) return;
  const button = themeButton;

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function currentMode(): "light" | "dark" {
    const stored = root.dataset.angaTheme;
    if (stored === "light" || stored === "dark") return stored;
    return darkQuery.matches ? "dark" : "light";
  }

  function syncModeButton(): void {
    button.setAttribute("aria-pressed", String(currentMode() === "dark"));
  }

  button.addEventListener("click", () => {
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
}
