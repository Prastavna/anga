import type { DocsPage } from "../content.ts";

export const statisticPage: DocsPage = {
  slug: "statistic",
  title: "Statistic",
  lede: "A KPI block for one formatted value, with an optional unit and trend.",
  intro: [
    "`anga-statistic` is presentational. Pass the value as a string, so the app keeps control of locale, rounding and currency formatting.",
    "`prefix` and `suffix` sit next to the value. `trend` adds an arrow and `trendValue`; `tone` colours the value for gain or loss.",
  ],
  manifests: ["anga-statistic"],
  demo: `<div class="docs-demo__grid">
  <anga-statistic
    label="Revenue"
    value="1,240"
    prefix="$"
    suffix="k"
    trend="up"
    trend-value="12%"
    description="vs last month"
    tone="gain"
  ></anga-statistic>
  <anga-statistic
    label="Churn"
    value="2.4"
    suffix="%"
    trend="down"
    trend-value="0.6%"
    description="vs last month"
  ></anga-statistic>
</div>`,
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-statistic
  label="Revenue"
  value="1,240"
  prefix="$"
  suffix="k"
  trend="up"
  trend-value="12%"
  description="vs last month"
  tone="gain"
></anga-statistic>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { Statistic } from "@prastavna/anga/react/statistic";

export function Revenue() {
  return (
    <Statistic
      label="Revenue"
      value="1,240"
      prefix="$"
      suffix="k"
      trend="up"
      trendValue="12%"
      description="vs last month"
      tone="gain"
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { Statistic } from "@prastavna/anga/vue/statistic";
</script>

<template>
  <Statistic
    label="Revenue"
    value="1,240"
    prefix="$"
    suffix="k"
    trend="up"
    trend-value="12%"
    description="vs last month"
    tone="gain"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Text, not a number",
      body: "The value is a string. This keeps the API honest when a figure needs a locale separator, a compact unit or a placeholder.",
    },
    {
      title: "Trend has a word",
      body: "The arrow is decorative. A visually hidden word gives the direction to a screen reader.",
    },
  ],
};
