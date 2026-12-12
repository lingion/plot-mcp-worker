# plot-mcp-worker v0.5.0

> Auto-downsampling lands for real, and a correctness pass fixes injection, large-data crashes, and tool schemas that did not match the implementation.

## What's New

### Automatic downsampling

Series over 20,000 points are now actually downsampled instead of only warned about. Uniform decimation keeps the first and last points plus the global min/max y extremes, hard-capped at 20,000 points per series. Each series is handled independently; per-point error arrays stay aligned with the kept indices. The result carries `downsampled: true` and a `downsample` report (method, cap, per-series input/output counts) plus a structured warning. Set `downsample: "off"` to keep the old pass-through behavior. Works in `plot_series` and `multi_plot`, with per-subplot overrides.

### Offline unit-test harness

Math behavior is now locked by 38 offline tests (esbuild + node:test) instead of requiring a running wrangler dev server.

## Fixes

- Plotting more than ~125,000 points no longer crashes the whole tool call with `RangeError: Maximum call stack size exceeded` (17 unbounded `Math.min(...xs)` spread sites replaced with loop min/max).
- 3D HTML short links no longer allow stored XSS: `shape` is whitelisted, `color` restricted to CSS-safe characters, strings JSON-escaped, scene JSON escapes `<`/`>`, non-finite sizes fall back safely instead of producing a blank page.
- `tools/list` no longer returns two tools named `plot_series`; the merged schema now declares the parameters the implementation actually reads (transforms, error bars, group/stack, y-axis controls, bar style, transform policy).
- `analyze_data` no longer advertises itself as a placeholder; `corr` and `groupby` input schemas are complete, so schema-validating clients can use them.
- `transform_policy: "strict"` now really fails on unsupported transforms (it previously echoed the setting and behaved like best-effort); camelCase `transformPolicy` from the README examples works too.
- Log-scale y domains only consider positive values; all-non-positive data reports an explicit error instead of drawing a wrong chart.
- `multi_plot` grid parameters are bounded (rows/cols ≤ 6, cells ≤ 36, gap ≤ 100, in-grid row/col), so oversized grids can no longer produce negative-size cells.
- `minmax` downsampling and `normalize target: "both"` are now declared in the types, matching the implementation; all 13 TypeScript errors are cleared.
- License text corrected to CC BY-NC-SA 4.0.

## Verification

- Tests: node scripts/unit.mjs 38 pass / 0 fail (25 regression locks + 13 new downsampling cases, each fix landed red-first); npm run check (tsc --noEmit) 0 errors. All local, no network.
- Note: the package.json `version` field (0.2.0) has never tracked the release tag line; releases are numbered by tag (this one follows v0.4.14).

---

# plot-mcp-worker v0.5.0

> 自动降采样真实落地,并完成一轮正确性修复:注入、大数据崩溃、工具 schema 与实现脱节。

## 新增

### 自动降采样

超过 20000 点的序列现在真的降采样,不再只发警告。等距抽稀保留首尾点与全局 min/max y 极值点,每条序列硬顶 20000 点。多序列各自独立处理,逐点误差数组与保留索引对齐。结果带 `downsampled: true` 与 `downsample` 报告(方法、上限、逐序列前后点数)和结构化警告。传 `downsample: "off"` 保持旧的直通行为。`plot_series` 与 `multi_plot` 均支持,subplot 可逐单元覆盖。

### 离线单测基座

数学行为由 38 个离线测试(esbuild + node:test)锁定,不再依赖运行中的 wrangler dev。

## 修复

- 超过约 12.5 万点不再让整个工具调用崩在 `RangeError: Maximum call stack size exceeded`(17 处无界 `Math.min(...xs)` 展开改循环 min/max)。
- 3D HTML 短链不再可被存储型 XSS:shape 白名单、color 限 CSS 安全字符、字符串 JSON 转义、scene JSON 转义 `<`/`>`、非有限数值安全兜底不再白屏。
- `tools/list` 不再返回两个同名 `plot_series`;合并后的 schema 声明实现实际读取的参数(transforms、误差棒、group/stack、y 轴控制、柱状样式、变换策略)。
- `analyze_data` 不再自称占位未接线;`corr` 与 `groupby` 输入 schema 补全,按 schema 校验的客户端可以正常使用。
- `transform_policy: "strict"` 现在遇到不支持的变换真的报错(此前只回显设置、行为与 best-effort 相同);README 示例里的驼峰 `transformPolicy` 同样生效。
- log 轴 y 域只统计正值;全非正数据显式报错,不再画错图。
- `multi_plot` 网格参数加上限(rows/cols ≤ 6、cells ≤ 36、gap ≤ 100、row/col 必须在网格内),超大网格不再产出负尺寸单元格。
- `minmax` 降采样与 `normalize target: "both"` 类型声明补齐,与实现一致;13 处 TypeScript 错误清零。
- 许可证文本修正为 CC BY-NC-SA 4.0。

## 验证

- 测试:node scripts/unit.mjs 38 通过 / 0 失败(25 个回归锁 + 13 个新降采样用例,每项修复先红后绿);npm run check(tsc --noEmit)0 错误。全部本地,无网络。
- 说明:package.json 的 version 字段(0.2.0)从未跟随发布 tag 线;发布版本以 tag 为准(本版承接 v0.4.14)。