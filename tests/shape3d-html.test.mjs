import { test } from "node:test";
import assert from "node:assert/strict";
import { importBundle } from "./helpers.mjs";

const { renderShape3DHtml } = await importBundle("extras");

test("shape3d HTML: 恶意 shape 不能逃出 JS 字符串字面量(白名单外回落 cube)", () => {
  const html = renderShape3DHtml({ shape: "cube';alert(1);//" });
  assert.ok(!html.includes("alert(1)"), "injected script must not appear");
  assert.ok(html.includes('const shape="cube"'), "unknown shape falls back to cube");
});

test("shape3d HTML: 恶意 color 不能注入脚本(CSS 安全字符白名单)", () => {
  const html = renderShape3DHtml({ shape: "cube", color: "red';alert(2);//" });
  assert.ok(!html.includes("alert(2)"));
  assert.ok(html.includes('const color="#4f46e5"'), "unsafe color falls back to default");
});

test("shape3d HTML: title/expr 中的 </script> 被转义, 无法提前闭合脚本块", () => {
  const html = renderShape3DHtml({
    shape: "surface3d",
    title: "</script><script>alert(3)</script>",
    expr: "x</script><script>alert(4)</script>",
  });
  // 页面只应有固定数量脚本块: 2 个外部 src + 1 个内联, 注入不得新增
  const closers = html.match(/<\/script>/g) || [];
  assert.equal(closers.length, 3, `expected exactly 3 script closers, got ${closers.length}`);
  // expr 里的标签必须以 < 转义形式留在 JSON 字符串内, 不得出现裸标签
  assert.ok(!html.includes("<script>alert(4)"), "expr payload must not contain a raw script tag");
  assert.ok(html.includes("\\u003cscript\\u003ealert(4)"), "expr payload must be escaped inside JSON");
});

test("shape3d HTML: NaN/Infinity 数值回落默认, 不产出非法 JS 字面量", () => {
  const html = renderShape3DHtml({ shape: "cube", size: "abc", vector: ["x", null, {}] });
  assert.ok(html.includes("const s=1"), "invalid size falls back to 1");
  assert.ok(!/x:\[0,(NaN|Infinity)/.test(html), "vector must be finite numbers");
});