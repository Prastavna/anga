import { readFile, readdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const assetsUrl = new URL("../dist/assets/", import.meta.url);

const files = (await readdir(assetsUrl)).filter((file) => /^web-.*\.js$/.test(file));
if (files.length === 0) {
  throw new Error("No web-*.js chunk found in dist/assets");
}

let bytes = 0;
for (const file of files) {
  bytes += gzipSync(await readFile(new URL(file, assetsUrl))).length;
}

const label = `${Math.round(bytes / 1000)} kB`;
const htmlUrl = new URL("../dist/index.html", import.meta.url);
const html = await readFile(htmlUrl, "utf8");
const figure = /(<dd id="bundle-size"[^>]*>)[^<]*(<\/dd>)/;

if (!figure.test(html)) {
  throw new Error("Could not find the bundle figure in dist/index.html");
}

await writeFile(htmlUrl, html.replace(figure, `$1${label}$2`));
console.log(`Bundle figure updated to ${label} (${files.join(", ")}).`);
