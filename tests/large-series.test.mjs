import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("20 万点 series 不再触发 Math.min(...xs) 调用栈溢出, 边界值正确", () => {
  const N = 200000;
  const points = Array.from({ length: N }, (_, i) => [i, Math.sin(i / 1000)]);
  const spec = buildSeriesPlot({ series: [line(points)] });
  assert.ok(Number.isFinite(spec.xMin) && Number.isFinite(spec.xMax));
  assert.ok(Number.isFinite(spec.yMin) && Number.isFinite(spec.yMax));
  // x 域覆盖 [0, N-1] 加 5% padding
  assert.ok(spec.xMin < 0 && spec.xMax > N - 1);
  // y 域覆盖 sin 的 [-1, 1]
  assert.ok(spec.yMin <= -1 && spec.yMax >= 1);
});

