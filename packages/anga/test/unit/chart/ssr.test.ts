import { describe, expect, it } from "vite-plus/test";
import { html } from "lit";
import { renderToString } from "../../../src/ssr/index.ts";
import { chartCase } from "../../../scripts/ssr-cases/chart.ts";

describe("anga-chart SSR", () => {
  it("renders the shared SSR case", async () => {
    const markup = await renderToString(chartCase.template);
    for (const text of chartCase.contains) {
      expect(markup, `SSR case contains ${text}`).toContain(text);
    }
  });

  it("applies formatter functions on the server", async () => {
    const markup = await renderToString(
      html`<anga-chart
        dir="ltr"
        label="Formatted"
        .values=${[1200, 2400]}
        .labels=${["jan", "feb"]}
        .valueFormatter=${(value: number) => `${value} units`}
        .labelFormatter=${(label: string) => label.toUpperCase()}
        .tickFormatter=${(value: number) => `T${value}`}
      ></anga-chart>`,
    );

    expect(markup).toContain("1200 units");
    expect(markup).toContain("JAN");
    expect(markup).toContain("T");
  });

  it("ignores formatter attributes on the server", async () => {
    const markup = await renderToString(
      html`<anga-chart
        dir="ltr"
        value-formatter="alert(1)"
        label-formatter="alert(2)"
        tick-formatter="alert(3)"
        .values=${[1200]}
      ></anga-chart>`,
    );

    expect(markup).toContain("1,200");
    expect(markup).not.toContain("alert(1)</td>");
  });
});
