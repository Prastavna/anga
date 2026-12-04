/* Verify every subpath in package.json points at a real build artifact. */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const packageDir = resolve(here, "..");
const pkg = JSON.parse(readFileSync(resolve(packageDir, "package.json"), "utf8"));

let failures = 0;

for (const [subpath, target] of Object.entries(pkg.exports)) {
  if (subpath === "./package.json") continue;
  const entries =
    typeof target === "string"
      ? [target]
      : [target.types, target.default, target.import, target.require].filter(Boolean);

  for (const entry of entries) {
    if (typeof entry !== "string") continue;
    const file = resolve(packageDir, entry);
    if (!existsSync(file)) {
      failures += 1;
      console.error(`missing ${subpath}: ${entry}`);
    }
  }
}

if (failures > 0) {
  console.error(`\n${failures} missing export target(s)`);
  process.exit(1);
}

console.log(`ok  ${Object.keys(pkg.exports).length - 1} export subpaths`);
