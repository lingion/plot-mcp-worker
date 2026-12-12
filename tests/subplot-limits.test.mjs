import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { buildSeriesPlot, buildSubplot, analyzeData, describeValues } = await importBundle("plot");

function line(points, extra = {}) {
  return { type: "line", name: "s", points, ...extra };
}

test("buildSubplot: rows/cols 超上限时拒绝而不是产出负尺寸单元格", () => {
  assert.throws(
    () => buildSubplot({ rows: 1000, cols: 1000, plots: [{ series: [line([[0, 0], [1, 1]])] }] }),
    /rows|cols|too many/i,
  );
});

test("buildSubplot: 合法网格单元格尺寸全为正", () => {
  const r = buildSubplot({ rows: 2, cols: 2, plots: [{ series: [line([[0, 0], [1, 1]])] }] });
  for (const cell of r.cells) {
    assert.ok(cell.width > 0 && cell.height > 0);
  }
});

