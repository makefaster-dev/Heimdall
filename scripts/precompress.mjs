#!/usr/bin/env node
/**
 * Precompress the static text assets in public/ so a web server with
 * gzip_static (or equivalent) can serve the compressed sibling directly
 * instead of compressing on every request. Run after `npm run production`.
 *
 * Usage: node scripts/precompress.mjs
 */
import { gzipSync } from "node:zlib";
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const PUBLIC_DIR = new URL("../public", import.meta.url).pathname;
const TEXT_EXTENSIONS = new Set([".css", ".js", ".svg", ".json", ".xml", ".map", ".html", ".txt"]);

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

let count = 0;
for (const file of walk(PUBLIC_DIR)) {
  if (!TEXT_EXTENSIONS.has(extname(file))) continue;
  if (file.split("/").pop().startsWith("._")) continue;
  const source = readFileSync(file);
  const compressed = gzipSync(source, { level: 9 });
  // Skip files that do not benefit; serving the original is cheaper.
  if (compressed.length >= source.length) continue;
  writeFileSync(`${file}.gz`, compressed);
  count += 1;
  console.log(`${file.replace(PUBLIC_DIR + "/", "")}: ${statSync(file).size} -> ${compressed.length}`);
}
console.log(`precompressed ${count} files`);
