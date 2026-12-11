import { test } from "node:test";
import assert from "node:assert/strict";
import { loadToolsTable, readSource } from "./helpers.mjs";

test("tools/list 注册表中工具名唯一(MCP 客户端按 name 建索引, 重复会覆盖或报错)", () => {
  const tools = loadToolsTable();
  const names = tools.map((t) => t.name);
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(dup, [], `duplicate tool names: ${dup.join(", ")}`);
});

test("每个注册工具都有对应的分发路径(health/analysis 直连, 其余走 legacy switch)", () => {
  const tools = loadToolsTable();
  const src = readSource("src/index.ts");
  const handlerStart = src.indexOf("async function _legacyToolHandler");
  const handlerEnd = src.indexOf("function resolveCanonicalToLegacy");
  const handler = src.slice(handlerStart, handlerEnd);
  const compat = readSource("src/compat.ts");
  const special = new Set(["health", "analysis", "diagram", "geometry_3d", "teaching", "template", "multi_plot"]);
  for (const tool of tools) {
    const routed = special.has(tool.name)
      || handler.includes(`case "${tool.name}"`)
      || compat.includes(`${tool.name}: {`);
    assert.ok(routed, `tool ${tool.name} has no dispatch path`);
  }
});

test("plot_series 注册 schema 覆盖实现实际消费的参数(transforms/error/bar_style/y_scale/debug 等)", () => {
  const tools = loadToolsTable();
  const entry = tools.find((t) => t.name === "plot_series");
  assert.ok(entry, "plot_series must be registered");
  const props = entry.inputSchema.properties;
  for (const key of ["y_min", "y_max", "y_scale", "bar_style", "debug", "transform_policy"]) {
    assert.ok(key in props, `plot_series schema missing top-level arg: ${key}`);
  }
  const seriesProps = props.series.items.properties;
  assert.ok(seriesProps.type.enum.includes("bar"), "series type enum missing bar");
  for (const key of ["transforms", "error", "group", "stack"]) {
    assert.ok(key in seriesProps, `series item schema missing: ${key}`);
  }
});
