import type { DocsPage } from "../content.ts";

export const iconPage: DocsPage = {
  slug: "icon",
  title: "Icon",
  lede: "An inline SVG icon from a small registered set, decorative by default and labelled on request.",
  intro: [
    "`anga-icon` renders structured icon nodes from the ANGA registry. The default set covers the controls and common page affordances; apps register the rest from `@prastavna/icons` or their own source.",
    "The icon is decorative unless `label` is set. A visible label on the parent button or link is the accessible name; an icon-only control needs its own `aria-label`.",
  ],
  manifests: ["anga-icon"],
  demo: `<div class="docs-demo__grid">
  <div class="docs-demo__row">
    <anga-icon name="check"></anga-icon>
    <anga-icon name="search"></anga-icon>
    <anga-icon name="calendar"></anga-icon>
    <anga-icon name="info"></anga-icon>
    <anga-icon name="alert-triangle"></anga-icon>
  </div>
  <div class="docs-demo__row">
    <anga-icon name="star" size="sm"></anga-icon>
    <anga-icon name="star" size="md"></anga-icon>
    <anga-icon name="star" size="lg"></anga-icon>
    <anga-icon name="star" size="xl"></anga-icon>
  </div>
  <div class="docs-demo__row">
    <anga-button>
      <anga-icon slot="prefix" name="check"></anga-icon>
      Save changes
    </anga-button>
    <anga-button aria-label="Search">
      <anga-icon name="search"></anga-icon>
    </anga-button>
    <anga-button variant="outline" aria-label="Next">
      <anga-icon name="chevron-right"></anga-icon>
    </anga-button>
  </div>
  <div class="docs-demo__row">
    <anga-icon name="arrow-right" mirror label="Back"></anga-icon>
    <anga-icon name="info" label="Information"></anga-icon>
    <anga-icon>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 3v18M3 12h18" />
      </svg>
    </anga-icon>
  </div>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-icon name="check"></anga-icon>

<anga-button>
  <anga-icon slot="prefix" name="check"></anga-icon>
  Save changes
</anga-button>

<anga-button aria-label="Search">
  <anga-icon name="search"></anga-icon>
</anga-button>

<anga-icon name="info" label="Information"></anga-icon>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { Icon } from "@prastavna/anga/react/icon";
import { Button } from "@prastavna/anga/react/button";

export function SaveBar() {
  return (
    <>
      <Button>
        <Icon slot="prefix" name="check" />
        Save changes
      </Button>
      <Button aria-label="Search">
        <Icon name="search" />
      </Button>
      <Icon name="info" label="Information" />
    </>
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { Icon } from "@prastavna/anga/vue/icon";
import { Button } from "@prastavna/anga/vue/button";
</script>

<template>
  <Button>
    <Icon slot="prefix" name="check" />
    Save changes
  </Button>
  <Button aria-label="Search">
    <Icon name="search" />
  </Button>
  <Icon name="info" label="Information" />
</template>`,
    },
    {
      framework: "Register",
      language: "ts",
      code: `import { registerIcon, registerIcons } from "@prastavna/anga/icons";
import { alarm, alarmFilled } from "@prastavna/icons/time";

// One icon.
registerIcon("alarm", alarm);

// A batch. A filled icon is also indexed by its stable name,
// so this registers alarm, alarmFilled and alarm-filled.
registerIcons({ alarm, alarmFilled });

// Then use it.
// <anga-icon name="alarm"></anga-icon>
// <anga-icon name="alarm" variant="filled"></anga-icon>`,
    },
  ],
  notes: [
    {
      title: "Decorative by default",
      body: "The inner SVG is always aria-hidden. When `label` is empty the whole icon is hidden from assistive technology, so a button with visible text does not announce a second name.",
    },
    {
      title: "Keyboard and click",
      body: "`anga-icon` is presentational. Put the action on a real button or link and let the icon sit inside it. The icon is not focusable and has no key handling.",
    },
    {
      title: "The core set is small",
      body: "ANGA ships common controls and page icons: check, close, search, chevrons, arrows, calendar, clock, file, user and status icons. Register product icons from `@prastavna/icons` or a local set.",
    },
    {
      title: "SSR registration",
      body: "The registry is module state. Register consumer icons before `renderToString` so the first response contains them. The core set registers when `@prastavna/anga/web/icon` loads.",
    },
    {
      title: "Filled variants",
      body: '`variant="filled"` looks for `${name}-filled` and falls back to the outline. A filled source from `@prastavna/icons` is also indexed by its stable name, so `registerIcons({ star, starFilled })` resolves both. Filled variants in `@prastavna/icons` are still experimental, so check the visual result first.',
    },
    {
      title: "Missing icons",
      body: "An unknown name renders the default slot and sets `data-missing`. Put a fallback SVG in the slot when an app may not have registered the full set.",
    },
  ],
};
