#!/usr/bin/env node
// Refuse the classroom build while player-facing content still holds "[TBD" placeholders (texts written before
// the numbers they quote existed; ADR-0009). Development builds and the dev server do not run this check.
//   node tools/check-placeholders.mjs        (exit 1 and list file:line when any placeholder is left)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(fileURLToPath(import.meta.url), "..", "..");
const roots = ["packages/content/data", "packages/client/src"].map((r) => join(app, r));
const exts = /\.(ya?ml|json|R|tsx?)$/;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (exts.test(name)) yield p;
  }
}

const hits = [];
for (const root of roots)
  for (const f of files(root))
    readFileSync(f, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (line.includes("[TBD")) hits.push(`${relative(app, f)}:${i + 1}: ${line.trim().slice(0, 120)}`);
      });

if (hits.length) {
  console.error(`Classroom build refused: ${hits.length} "[TBD" placeholder(s) left in player-facing content:`);
  for (const h of hits) console.error("  " + h);
  process.exit(1);
}
console.log("No [TBD] placeholders in player-facing content.");
