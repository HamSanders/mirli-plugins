#!/usr/bin/env node
/**
 * The plugin's skills are copies of the ones Mirli ships in
 * HamSanders/soundbox under server/skills/. That repository is the source;
 * edit them there, then copy them here.
 *
 *   node scripts/sync-skills.mjs <path-to-soundbox-checkout>          copy them
 *   node scripts/sync-skills.mjs <path-to-soundbox-checkout> --check  exit 1 if they differ
 */

import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const DEST = join(ROOT, "plugins", "mirli", "skills");

const [checkout, flag] = process.argv.slice(2);
if (!checkout) {
  console.error("usage: node scripts/sync-skills.mjs <path-to-soundbox-checkout> [--check]");
  process.exit(2);
}
const SRC = join(checkout, "server", "skills");
if (!existsSync(SRC)) {
  console.error(`no server/skills in ${checkout}`);
  process.exit(2);
}

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const rel = (base) => files(base).map((f) => relative(base, f).replaceAll("\\", "/")).sort();

if (flag === "--check") {
  const a = rel(SRC);
  const b = existsSync(DEST) ? rel(DEST) : [];
  const differ = [...new Set([...a, ...b])].filter(
    (f) =>
      !a.includes(f) ||
      !b.includes(f) ||
      !readFileSync(join(SRC, f)).equals(readFileSync(join(DEST, f))),
  );
  if (differ.length) {
    console.error(`skills differ from ${SRC}:\n  ${differ.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`skills match (${a.length} files)`);
} else {
  rmSync(DEST, { recursive: true, force: true });
  cpSync(SRC, DEST, { recursive: true });
  console.log(`copied ${rel(DEST).length} files from ${SRC}`);
}
