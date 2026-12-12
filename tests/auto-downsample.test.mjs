import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";
import { loadToolsTable } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot } = await importBundle("plot");

// 与 src/constants.ts MAX_POINTS 对齐(测试断言用字面量, 防止常量被误改后测试同流合污)
const MAX_POINTS = 20000;

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

function sinPoints(n) {
  return Array.from({ length: n }, (_, i) => [i, Math.sin(i / 1000)]);
}

test("20 万点超限输入自动降采样到上限以内, 并如实标注 downsampled 与原/后点数", () => {
  const N = 200000;
  const spec = buildSeriesPlot({ series: [line(sinPoints(N))] });
  assert.ok(spec.series[0].points.length <= MAX_POINTS,
    `expected <= ${MAX_POINTS} points, got ${spec.series[0].points.length}`);
  assert.equal(spec.downsampled, true);
  assert.ok(spec.downsample, "spec.downsample metadata missing");
  assert.equal(spec.downsample.series.length, 1);
  assert.equal(spec.downsample.series[0].input, N);
  assert.equal(spec.downsample.series[0].output, spec.series[0].points.length);
});

test("自动降采样保留首尾点", () => {
  const N = 200000;
  const points = sinPoints(N);
  const spec = buildSeriesPlot({ series: [line(points)] });
  const out = spec.series[0].points;
  assert.deepEqual([out[0].x, out[0].y], points[0]);
  assert.deepEqual([out[out.length - 1].x, out[out.length - 1].y], points[N - 1]);
});

test("自动降采样保留全局 min/max 极值点(尖峰位于等距网格之外)", () => {
  const N = 200000;
  const points = sinPoints(N);
  points[123457] = [123457, 999];   // 全局 max, 不在均匀采样格点上
  points[98765] = [98765, -999];    // 全局 min
  const spec = buildSeriesPlot({ series: [line(points)] });
  const out = spec.series[0].points;
  assert.ok(out.some(p => p.x === 123457 && p.y === 999), "global max point lost");
  assert.ok(out.some(p => p.x === 98765 && p.y === -999), "global min point lost");
  // 注: 轴边界走既有 IQR 离群裁剪(上一轮已定行为, 本轮不改动), 此处只锁"极值点保留在输出数据里"
});

test("恰好等于阈值(20000 点)不降采样, 无 downsampled 标注", () => {
  const points = sinPoints(MAX_POINTS);
  const spec = buildSeriesPlot({ series: [line(points)] });
  assert.equal(spec.series[0].points.length, MAX_POINTS);
  assert.equal(spec.downsampled, undefined);
  assert.equal(spec.downsample, undefined);
  assert.deepEqual(spec.series[0].points.map(p => [p.x, p.y]), points);
});

test("downsample=off 关闭自动降采样, 点数原样保留且沿用既有 performance 警告", () => {
  const N = 200000;
  const spec = buildSeriesPlot({ series: [line(sinPoints(N))], downsample: "off" });
  assert.equal(spec.series[0].points.length, N);
  assert.equal(spec.downsampled, undefined);
  assert.equal(spec.downsample, undefined);
  const perf = (spec.warnings ?? []).filter(w => w.type === "performance");
  assert.equal(perf.length, 1, "off mode must keep the legacy performance warning");
});

test("多序列各自处理: 超限序列降采样, 未超限序列逐点原样", () => {
  const big = sinPoints(30000);
  const small = sinPoints(100);
  const spec = buildSeriesPlot({
    series: [line(big, { name: "big" }), line(small, { name: "small" })],
  });
  assert.ok(spec.series[0].points.length <= MAX_POINTS);
  assert.equal(spec.series[1].points.length, 100);
  assert.deepEqual(spec.series[1].points.map(p => [p.x, p.y]), small);
  assert.equal(spec.downsampled, true);
  assert.equal(spec.downsample.series.length, 1, "only the over-limit series is reported");
  assert.equal(spec.downsample.series[0].name, "big");
  assert.equal(spec.downsample.series[0].input, 30000);
  assert.equal(spec.downsample.series[0].output, spec.series[0].points.length);
});

test("等距抽稀: 输出为原序列的有序子集, 相邻间隔以均匀步长为主", () => {
  const N = 200000;
  const spec = buildSeriesPlot({ series: [line(sinPoints(N))] });
  const out = spec.series[0].points;
  // 有序子集(x = 原始索引, 严格递增)
  for (let i = 1; i < out.length; i++) {
    assert.ok(out[i].x > out[i - 1].x, "output must be strictly increasing in x");
  }
  const gaps = [];
  for (let i = 1; i < out.length; i++) gaps.push(out[i].x - out[i - 1].x);
  const step = N / MAX_POINTS; // 10
  const uniform = gaps.filter(g => g >= step - 1 && g <= step + 1).length;
  assert.ok(uniform / gaps.length > 0.95,
    `expected mostly uniform gaps (~${step}), got ${uniform}/${gaps.length}`);
});

test("自动降采样发出结构化 downsample 警告, 含原/后点数", () => {
  const N = 200000;
  const spec = buildSeriesPlot({ series: [line(sinPoints(N), { name: "wave" })] });
  const ds = (spec.warnings ?? []).filter(w => w.type === "downsample");
  assert.equal(ds.length, 1);
  assert.equal(ds[0].detail.series, "wave");
  assert.equal(ds[0].detail.input, N);
  assert.equal(ds[0].detail.output, spec.series[0].points.length);
  // 自动降采样已发生, 不应再误报 "large dataset without downsampling"
  assert.equal((spec.warnings ?? []).filter(w => w.type === "performance").length, 0);
});

test("用户手动 downsample transform 已把点数降到上限内时, 自动降采样不再介入", () => {
  const N = 200000;
  const spec = buildSeriesPlot({
    series: [line(sinPoints(N), { transforms: [{ type: "downsample", method: "uniform", maxPoints: 100 }] })],
  });
  assert.equal(spec.series[0].points.length, 100);
  assert.equal(spec.downsampled, undefined);
  assert.equal(spec.downsample, undefined);
});

test("逐点 error 数组随自动降采样同步重索引, 保持点-误差对齐", () => {
  const N = 20001; // 刚好超限 1 点
  const points = sinPoints(N);
  const error = points.map((_, i) => i % 7);
  const spec = buildSeriesPlot({ series: [line(points, { error })] });
  const out = spec.series[0].points;
  assert.ok(out.length <= MAX_POINTS);
  assert.equal(spec.series[0].error.length, out.length);
  for (let k = 0; k < out.length; k++) {
    assert.equal(spec.series[0].error[k], error[out[k].x], `error misaligned at output index ${k}`);
  }
});

test("subplot 超限单元同样自动降采样并标注", () => {
  const N = 200000;
  const result = buildSubplot({
    rows: 1, cols: 2,
    plots: [
      { row: 0, col: 0, series: [line(sinPoints(N))] },
      { row: 0, col: 1, series: [line(sinPoints(50))] },
    ],
  });
  const cell0 = result.cells[0].spec;
  const cell1 = result.cells[1].spec;
  assert.ok(cell0.series[0].points.length <= MAX_POINTS);
  assert.equal(cell0.downsampled, true);
  assert.equal(cell0.downsample.series[0].input, N);
  assert.equal(cell1.series[0].points.length, 50);
  assert.equal(cell1.downsampled, undefined);
});

test("subplot 顶层 downsample=off 传递到各单元, 点数原样保留", () => {
  const N = 200000;
  const result = buildSubplot({
    rows: 1, cols: 1, downsample: "off",
    plots: [{ row: 0, col: 0, series: [line(sinPoints(N))] }],
  });
  const spec = result.cells[0].spec;
  assert.equal(spec.series[0].points.length, N);
  assert.equal(spec.downsampled, undefined);
});

test("plot_series 与 multi_plot 注册 schema 提供 downsample 开关(auto/off, 默认 auto)", () => {
  const tools = loadToolsTable();
  for (const name of ["plot_series", "multi_plot"]) {
    const entry = tools.find(t => t.name === name);
    assert.ok(entry, `${name} must be registered`);
    const prop = entry.inputSchema.properties.downsample;
    assert.ok(prop, `${name} schema missing downsample switch`);
    assert.deepEqual(prop.enum, ["auto", "off"]);
    assert.equal(prop.default, "auto");
  }
});