import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { buildPages, fetchPages } from "../docs/catalog.mjs";

const output = "docs/repos-data.json";
const previous = existsSync(output) ? JSON.parse(readFileSync(output, "utf8")) : {};
const pages = process.argv.includes("--stdin")
  ? buildPages(JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, "")))
  : await fetchPages(process.env.GITHUB_TOKEN);
if (!pages.length) throw new Error("Refusing to publish an empty catalog");
if (JSON.stringify(previous.pages) !== JSON.stringify(pages)) {
  const payload = { generated_at:new Date().toISOString(), pages };
  writeFileSync(output, JSON.stringify(payload, null, 2) + "\n");
}
console.log(pages.length, "repositories,", pages.filter(p => p.featured).length, "sites");
