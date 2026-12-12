import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-mono";
import "@fontsource-variable/red-hat-text";
import "@prastavna/anga/styles.css";
import "@prastavna/anga/palettes/neutral.css";
import "@prastavna/anga/web";
import { cases } from "./cases.ts";

/**
 * Fixture runtime.
 *
 * Read `?case=`, size the fixture, render once and then wait for every custom
 * element, the web fonts and a paint of the SVG before the ready marker is set.
 * The marker is the only thing the specs wait on, so a slow font or a second
 * layout pass cannot race the screenshot.
 */

const fixtureRoot = document.querySelector<HTMLElement>("#fixture");
if (!fixtureRoot) throw new Error("Visual fixture root is missing");
type Updatable = HTMLElement & { updateComplete: Promise<unknown> };

function isUpdatable(element: Element): element is Updatable {
  return element instanceof HTMLElement && "updateComplete" in element;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function paints(fixtureRoot: HTMLElement): boolean {
  const hosts = fixtureRoot.querySelectorAll<HTMLElement>(
    "anga-chart, anga-pie-chart, anga-scatter-chart, anga-depth-chart, anga-financial-chart, anga-heatmap-chart, anga-radar-chart, anga-footprint-chart, anga-gauge-chart, anga-treemap-chart, anga-funnel-chart, anga-waterfall-chart",
  );
  if (hosts.length === 0) return true;
  for (const host of hosts) {
    const root = host.shadowRoot;
    if (!root) return false;
    const svg = root.querySelector("svg");
    if (!svg || svg.getBoundingClientRect().width < 1) return false;

    // Dynamic SVG nodes are drawn by nested templates. Wait for at least one
    // painted mark so a screenshot cannot capture an empty plot.
    if (host.localName === "anga-chart") {
      if (!root.querySelector('[part="line"] path, [part="bars"] path, [part="area"] path')) {
        return false;
      }
    } else if (host.localName === "anga-pie-chart") {
      if (!root.querySelector('[part="slice"]')) return false;
    } else if (host.localName === "anga-scatter-chart") {
      if (!root.querySelector('[part="mark"]')) return false;
    } else if (host.localName === "anga-depth-chart") {
      if (!root.querySelector('[part="bid-area"], [part="ask-area"], [part="heatmap-cell"]')) {
        return false;
      }
    } else if (host.localName === "anga-financial-chart") {
      const canvas = root.querySelector("canvas");
      if (!canvas || canvas.clientWidth < 1 || canvas.clientHeight < 1) return false;
    } else if (host.localName === "anga-heatmap-chart") {
      if (!root.querySelector('[part="cell"]')) return false;
    } else if (host.localName === "anga-radar-chart") {
      if (!root.querySelector('[part="series"]')) return false;
    } else if (host.localName === "anga-footprint-chart") {
      if (!root.querySelector('[part="cell"]')) return false;
    } else if (host.localName === "anga-gauge-chart") {
      if (!root.querySelector('[part="value-arc"]')) return false;
    } else if (host.localName === "anga-treemap-chart") {
      if (!root.querySelector('[part~="leaf"]')) return false;
    } else if (host.localName === "anga-funnel-chart") {
      if (!root.querySelector('[part="bar"]')) return false;
    } else if (host.localName === "anga-waterfall-chart") {
      if (!root.querySelector('[part="bar"]')) return false;
    }
  }
  return true;
}

type FinancialHost = HTMLElement & {
  chart: unknown;
  refreshTheme(): void;
};

async function waitForFinancial(root: HTMLElement): Promise<void> {
  const element = root.querySelector<FinancialHost>("anga-financial-chart");
  if (!element) return;
  for (let frame = 0; frame < 240; frame += 1) {
    if (element.chart) break;
    await nextFrame();
  }
  if (!element.chart) throw new Error("Financial chart did not become ready");
  await nextFrame();
  await nextFrame();
  // Fonts can load after the engine creates its canvas. Reapply the theme so
  // canvas text uses the loaded family, then wait for one more paint.
  element.refreshTheme();
  await nextFrame();
  await nextFrame();
}

async function settle(fixtureRoot: HTMLElement): Promise<void> {
  // Two rounds: the first Lit update draws with the fallback width, the
  // ResizeObserver pass draws again at the measured width.
  for (let round = 0; round < 10; round += 1) {
    const pending = Array.from(fixtureRoot.querySelectorAll("*")).filter(isUpdatable);
    await Promise.all(pending.map((element) => element.updateComplete));
    await nextFrame();
    if (paints(fixtureRoot)) break;
  }

  await Promise.all([
    document.fonts.load('400 16px "Red Hat Text Variable"'),
    document.fonts.load('500 12px "Red Hat Text Variable"'),
    document.fonts.load('700 16px "Red Hat Display Variable"'),
    document.fonts.load('400 12px "Red Hat Mono Variable"'),
  ]);
  await document.fonts.ready;
  await nextFrame();
  await nextFrame();

  await waitForFinancial(fixtureRoot);

  if (!paints(fixtureRoot)) {
    throw new Error("Visual fixture rendered without chart marks");
  }
}

async function run(fixture: HTMLElement): Promise<void> {
  const name = new URLSearchParams(location.search).get("case") ?? "chart-line";
  const definition = cases[name];

  fixture.dataset.visualCase = name;

  if (!definition) {
    fixture.dataset.visualError = `Unknown case: ${name}`;
    throw new Error(`Unknown visual case: ${name}`);
  }

  document.documentElement.dataset.angaPalette = "neutral";
  fixture.style.width = `${definition.width}px`;
  fixture.style.height = `${definition.height}px`;

  if (definition.theme === "dark") {
    fixture.dataset.angaTheme = "dark";
    fixture.dataset.visualTheme = "dark";
  }

  if (definition.dir === "rtl") {
    fixture.setAttribute("dir", "rtl");
    fixture.dataset.visualDir = "rtl";
  }

  definition.render(fixture);
  await settle(fixture);
  fixture.dataset.visualReady = "true";
}

void run(fixtureRoot);
