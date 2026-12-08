/* Copies the stylesheets into dist so consumers can import them directly. */
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "../dist");

mkdirSync(outDir, { recursive: true });

for (const file of [
  "anga.css",
  "tailwind.css",
  "shadcn.css",
  "palettes/neutral.css",
  "palettes/ocean.css",
  "palettes/violet.css",
  "palettes/funky.css",
]) {
  const target = resolve(outDir, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(resolve(here, `../src/styles/${file}`), target);
  console.log(`styles: dist/${file}`);
}
