import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("transform_policy=strict: 不支持的 transform 报错而不是静默跳过", () => {
  assert.throws(
    () => buildSeriesPlot({
      transform_policy: "strict",
      series: [{ type: "scatter", name: "s", points: [[0, 1], [1, 2]], transforms: [{ type: "smooth", window: 3 }] }],
    }),
    /smooth|strict/i,
  );
});

test("transform_policy=strict: 未知 transform 类型报错", () => {
  assert.throws(
    () => buildSeriesPlot({
      transform_policy: "strict",
      series: [line([[0, 1], [1, 2]], { transforms: [{ type: "bogus" }] })],
    }),
    /bogus|unknown/i,
  );
});

test("transformPolicy 驼峰别名与 snake_case 等效(README 用驼峰)", () => {
  assert.throws(
    () => buildSeriesPlot({
      transformPolicy: "strict",
      series: [{ type: "scatter", name: "s", points: [[0, 1], [1, 2]], transforms: [{ type: "smooth", window: 3 }] }],
    }),
    /smooth|strict/i,
  );
});

