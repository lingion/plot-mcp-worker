/**
 * Unit test runner: bundles pure-logic modules with esbuild and runs
 * node:test suites against them. No network, no wrangler needed.
 * Run: npm test  (or node scripts/unit.mjs)
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = mkdtempSync(join(tmpdir(), "plot-unit-"));

const entries = {
  plot: "src/plot.ts",
  utils: "src/utils.ts",
  extras: "src/extras.ts",
  index: "src/index.ts",
};

const bundlePaths = {};
for (const [name, entry] of Object.entries(entries)) {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    // wasm/ttf modules are only touched by async PNG rendering, never by the
    // pure builders under test — stub them so the bundle loads in plain node.
    plugins: [{
      name: "stub-assets",
      setup(build) {
        build.onResolve({ filter: /\.(wasm|ttf)$/ }, (args) => ({ path: args.path, namespace: "stub-asset" }));
        build.onLoad({ filter: /.*/, namespace: "stub-asset" }, () => ({
          contents: "export default new ArrayBuffer(0);",
          loader: "js",
        }));
      },
    }],
  });
  const file = join(outDir, `${name}.mjs`);
  writeFileSync(file, result.outputFiles[0].text);
  bundlePaths[name] = file;
}

const env = { ...process.env };
for (const [name, file] of Object.entries(bundlePaths)) {
  env[`PLOT_BUNDLE_${name.toUpperCase()}`] = file;
}

const testArgs = process.argv.slice(2);
const files = testArgs.length > 0 ? testArgs : ["tests/*.test.mjs"];
const run = spawnSync(process.execPath, ["--test", ...files], {
  cwd: root,
  env,
  stdio: "inherit",
});
process.exit(run.status ?? 1);