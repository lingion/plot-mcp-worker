import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("log 轴: 全正数据 y 域保持为正(不跨 0)", () => {
  const points = Array.from({ length: 50 }, (_, i) => [i + 1, Math.pow(10, i / 10)]);
  const spec = buildSeriesPlot({ series: [line(points)], y_scale: "log" });
  assert.ok(spec.yMin > 0, `log-scale yMin must be positive, got ${spec.yMin}`);
  assert.ok(spec.yMax > spec.yMin);
});

test("log 轴: 含非正值的数据过滤后仍有正域; 全非正时明确报错", () => {
  const mixed = buildSeriesPlot({ series: [line([[1, -5], [2, 0], [3, 10], [4, 100]])], y_scale: "log" });
  assert.ok(mixed.yMin > 0);
  assert.throws(
    () => buildSeriesPlot({ series: [line([[1, -5], [2, 0]])], y_scale: "log" }),
    /log/i,
  );
});

