import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("normalize transform: minmax 把 y 映射到 [0,1], 常数序列映射为 0.5", () => {
  const spec = buildSeriesPlot({
    series: [line([[0, 2], [1, 4], [2, 6]], { transforms: [{ type: "normalize", method: "minmax" }] })],
  });
  const ys = spec.series[0].points.map((p) => p.y);
  assert.deepEqual(ys, [0, 0.5, 1]);
  const flat = buildSeriesPlot({
    series: [line([[0, 5], [1, 5]], { transforms: [{ type: "normalize" }] })],
  });
  assert.deepEqual(flat.series[0].points.map((p) => p.y), [0.5, 0.5]);
});

test("rolling_average: window=3 中心窗口数值正确", () => {
  const spec = buildSeriesPlot({
    series: [line([[0, 0], [1, 3], [2, 6], [3, 9]], { transforms: [{ type: "rolling_average", window: 3 }] })],
  });
  const ys = spec.series[0].points.map((p) => p.y);
  assert.deepEqual(ys, [1.5, 3, 6, 7.5]);
});

test("best-effort(默认): 不支持的 transform 跳过并给出结构化警告", () => {
  const spec = buildSeriesPlot({
    series: [{ type: "scatter", name: "s", points: [[0, 1], [1, 2]], transforms: [{ type: "smooth", window: 3 }] }],
  });
  assert.ok(Array.isArray(spec.warnings) && spec.warnings.length > 0);
  assert.equal(spec.warnings[0].type, "transform");
});