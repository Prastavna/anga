/// <reference types="node" />
import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";

const PORT = 5199;
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const VISUAL_SPECS = "visual/**/*.visual.spec.ts";

export default defineConfig({
  testDir: "./test/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  reporter: [["list"], ["html", { open: "never" }]],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      maxDiffPixelRatio: 0.002,
      threshold: 0.2,
    },
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    screenshot: "off",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: "visual/**",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      testIgnore: "visual/**",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testIgnore: "visual/**",
      use: { ...devices["Desktop Safari"] },
    },
    {
      // Screenshot baselines are compared on one engine and one viewport. The
      // fixture page owns the inner size; this only fixes the browser window.
      name: "visual",
      testMatch: VISUAL_SPECS,
      snapshotPathTemplate: "test/browser/__screenshots__/{projectName}/{testFilePath}/{arg}{ext}",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 1,
        locale: "en-GB",
        timezoneId: "UTC",
        reducedMotion: "reduce",
        colorScheme: "light",
      },
    },
  ],
  webServer: {
    command: `pnpm --filter @prastavna/anga-playground exec vp dev --host 127.0.0.1 --port ${PORT} --strictPort`,
    cwd: repoRoot,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
