import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Import an esbuild bundle produced by scripts/unit.mjs (env var points at it). */
export async function importBundle(name) {
  const file = process.env[`PLOT_BUNDLE_${name.toUpperCase()}`];
  if (!file) throw new Error(`missing PLOT_BUNDLE_${name.toUpperCase()} — run via scripts/unit.mjs`);
  return import(pathToFileURL(file).href);
}

export function readSource(relPath) {
  return readFileSync(join(repoRoot, relPath), "utf8");
}

/** Parse the TOOLS array literal out of src/index.ts and evaluate it standalone. */
export function loadToolsTable() {
  const src = readSource("src/index.ts");
  const start = src.indexOf("const TOOLS = [");
  if (start < 0) throw new Error("TOOLS array not found");
  // find matching closing "];" at column 0
  const end = src.indexOf("\n];", start);
  if (end < 0) throw new Error("TOOLS array end not found");
  const body = src.slice(start + "const TOOLS = ".length, end + "\n]".length);
  // The literal references schema consts defined above it — pull every
  // top-level schema declaration in source order so cross-references resolve.
  let prelude = "";
  for (const m of src.matchAll(/^const (\w+Schema|teachingToolProperties) = /gm)) {
    const declStart = m.index;
    const declEnd = src.indexOf(";\n", declStart);
    prelude += src.slice(declStart, declEnd + 1).replace(/ as const/g, "") + "\n";
  }
  // strip remaining `as const` inside TOOLS body and schema refs to plain JS
  const js = prelude + "return " + body.replace(/ as const/g, "") + ";";
  return new Function(js)();
}