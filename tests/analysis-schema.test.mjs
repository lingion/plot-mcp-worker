import { test } from "node:test";
import assert from "node:assert/strict";
import { loadToolsTable, readSource } from "./helpers.mjs";

test("analysis 注册 schema 覆盖 corr(series) 与 groupby(groups) 输入", () => {
  const tools = loadToolsTable();
  const entry = tools.find((t) => t.name === "analysis");
  assert.ok(entry, "analysis must be registered");
  const props = entry.inputSchema.properties;
  assert.ok("series" in props, "analysis schema missing series (corr input)");
  assert.ok("groups" in props, "analysis schema missing groups (groupby input)");
  assert.ok(!/placeholder|not yet wired/i.test(entry.description), "analysis description must not claim unimplemented");
});