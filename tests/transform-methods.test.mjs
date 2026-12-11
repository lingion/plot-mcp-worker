import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("normalize transform: target=both 同时归一 x 和 y(README/实现分支已支持)", () => {
  const spec = buildSeriesPlot({
    series: [line([[10, 2], [20, 4], [30, 6]], { transforms: [{ type: "normalize", target: "both" }] })],
  });
  assert.deepEqual(spec.series[0].points.map((p) => p.x), [0, 0.5, 1]);
  assert.deepEqual(spec.series[0].points.map((p) => p.y), [0, 0.5, 1]);
});

test("downsample transform: method=minmax 保留每桶极值, uniform 等距采样", () => {
  const points = Array.from({ length: 100 }, (_, i) => [i, i === 37 ? 1000 : i % 7]);
  const mm = buildSeriesPlot({
    series: [line(points, { transforms: [{ type: "downsample", method: "minmax", maxPoints: 10 }] })],
  });
  const mmPts = mm.series[0].points;
  assert.ok(mmPts.length <= 20 && mmPts.length >= 2);
  assert.ok(mmPts.some((p) => p.x === 37 && p.y === 1000), "minmax must keep the spike");
  const uni = buildSeriesPlot({
    series: [line(points, { transforms: [{ type: "downsample", maxPoints: 10 }] })],
  });
  assert.equal(uni.series[0].points.length, 10);
  assert.equal(uni.series[0].points[0].x, 0);
  assert.equal(uni.series[0].points[9].x, 99);
});

