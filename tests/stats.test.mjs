import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("describeValues: 1..10 的均值/中位数/样本方差数值正确", () => {
  const s = describeValues([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(s.count, 10);
  assert.equal(s.mean, 5.5);
  assert.equal(s.median, 5.5);
  assert.equal(s.sum, 55);
  // 样本方差 (n-1): 82.5/9
  assert.ok(Math.abs(s.variance - 82.5 / 9) < 1e-12);
  assert.ok(Math.abs(s.std - Math.sqrt(82.5 / 9)) < 1e-12);
});

test("describeValues: 单值输入 std=0, 分位数等于该值", () => {
  const s = describeValues([7]);
  assert.equal(s.std, 0);
  assert.equal(s.q1, 7);
  assert.equal(s.median, 7);
  assert.equal(s.q3, 7);
});

test("corr: 完全线性相关矩阵为 1, 反相关为 -1", () => {
  const r = analyzeData({
    action: "corr",
    series: [
      { name: "A", data: [1, 2, 3, 4, 5] },
      { name: "B", data: [2, 4, 6, 8, 10] },
      { name: "C", data: [10, 8, 6, 4, 2] },
    ],
  });
  assert.ok(Math.abs(r.matrix[0][1] - 1) < 1e-12);
  assert.ok(Math.abs(r.matrix[0][2] + 1) < 1e-12);
  assert.ok(Math.abs(r.matrix[1][1] - 1) < 1e-12);
});

test("groupby: 按组统计均值正确", () => {
  const r = analyzeData({ action: "groupby", data: [1, 3, 10, 20], groups: ["a", "a", "b", "b"] });
  const a = r.groups.find((g) => g.group === "a");
  const b = r.groups.find((g) => g.group === "b");
  assert.equal(a.stats.mean, 2);
  assert.equal(b.stats.mean, 15);
});

