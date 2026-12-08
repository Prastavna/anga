/*
 * Colour palettes and the light/dark theme, shared by the playground and the
 * docs pages.
 *
 * A palette is a block of custom properties in a CSS file. Switching is one
 * attribute on <html>; the markup and component behaviour never change. Light
 * and dark are a second, independent attribute, and the toggle follows the
 * system setting until the user makes a choice.
 */

const PALETTE_KEY = "anga-demo:palette";
const MODE_KEY = "anga-demo:mode";

export type Palette = "neutral" | "vibrant" | "funky";
export type Mode = "light" | "dark";

const palettes: Record<Palette, { note: string }> = {
  neutral: { note: "Neutral — ink on paper, the house palette." },
  vibrant: { note: "Vibrant — indigo, emerald, amber and magenta on clean paper." },
  funky: { note: "Funky — riso pink, fluorescent accents, hard shadows." },
};

function isPalette(value: string | undefined): value is Palette {
  return value === "neutral" || value === "vibrant" || value === "funky";
}

/** Older stored choices from the Ocean/Violet pair now resolve to Vibrant. */
function normalizePalette(value: string | undefined): Palette | undefined {
  if (value === "ocean" || value === "violet") return "vibrant";
  return isPalette(value) ? value : undefined;
}

export interface ThemeControls {
  /** The live description under the palette switcher. */
  note?: HTMLElement | null;
  /** The palette radio groups. Omitted when the page has no switcher. */
  radios?: Iterable<HTMLInputElement>;
  /** The light/dark toggle. Omitted when the page has no toggle. */
  themeButton?: HTMLButtonElement | null;
}

export function initTheme({ note, radios = [], themeButton }: ThemeControls = {}): void {
  const root = document.documentElement;
  const paletteRadios = Array.from(radios);

  // Migrate a stale Ocean/Violet attribute before the first render.
  const normalized = normalizePalette(root.dataset.angaPalette);
  if (normalized && normalized !== root.dataset.angaPalette) {
    root.dataset.angaPalette = normalized;
  }

  function currentPalette(): Palette {
    return normalizePalette(root.dataset.angaPalette) ?? "neutral";
  }

  function syncPalette(): void {
    const palette = currentPalette();
    for (const radio of paletteRadios) radio.checked = radio.value === palette;
    if (note) note.textContent = palettes[palette].note;
  }

  for (const radio of paletteRadios) {
    radio.addEventListener("change", () => {
      if (!radio.checked || !isPalette(radio.value)) return;
      root.dataset.angaPalette = radio.value;
      try {
        localStorage.setItem(PALETTE_KEY, radio.value);
      } catch {
        /* Storage may be blocked; the current page still switches. */
      }
      syncPalette();
    });
  }

  syncPalette();

  if (!themeButton) return;
  const button = themeButton;

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function currentMode(): Mode {
    const stored = root.dataset.angaTheme;
    if (stored === "light" || stored === "dark") return stored;
    return darkQuery.matches ? "dark" : "light";
  }

  function syncModeButton(): void {
    const dark = currentMode() === "dark";
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    button.title = dark ? "Switch to light theme" : "Switch to dark theme";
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
