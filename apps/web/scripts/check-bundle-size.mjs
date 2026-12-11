// Fails the build when the JavaScript every visitor downloads first grows past
// its budget, so the speed work can't quietly undo itself. Run after `vite build`.
// Budgets are gzip sizes with ~15% headroom over 12 Dec 2026; raise them on
// purpose, in review, never to make CI green.
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const dist = new URL("../dist/", import.meta.url).pathname;
const html = readFileSync(join(dist, "index.html"), "utf8");
// Everything index.html loads up front: the entry script and its preloaded chunks.
const initial = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map(m => m[1]);
const gz = f => gzipSync(readFileSync(join(dist, "assets", f))).length;
const kb = n => (n / 1024).toFixed(1) + " KB";

const BUDGET_ENTRY = 105 * 1024;   // index-*.js
const BUDGET_INITIAL = 260 * 1024; // all JS loaded before the first page renders

const entry = initial.find(f => f.startsWith("index-"));
if (!entry) throw new Error("No index-*.js entry found in dist/index.html");
const entrySize = gz(entry);
const initialSize = initial.reduce((t, f) => t + gz(f), 0);
console.log(`entry ${entry}: ${kb(entrySize)} (budget ${kb(BUDGET_ENTRY)})`);
console.log(`initial JS (${initial.length} files): ${kb(initialSize)} (budget ${kb(BUDGET_INITIAL)})`);
const all = readdirSync(join(dist, "assets")).filter(f => f.endsWith(".js"));
console.log(`total JS files: ${all.length}`);
if (entrySize > BUDGET_ENTRY || initialSize > BUDGET_INITIAL) {
  console.error("Bundle size budget exceeded. Split the new code into a lazy route or raise the budget deliberately.");
  process.exit(1);
}
