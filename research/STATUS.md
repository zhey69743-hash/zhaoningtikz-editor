# zhaoningtikz-editor 开发状态快照（跨 AI 工具交接）

> 本文件是**当前状态快照**，供任意 AI 工具（Trae / Codex 等）快速接手。
> 历史决策与完整记录见 `research/fork-notes.md`；环境与协作规则见根 `AGENTS.md`。
> 每完成一个阶段更新本文件。

## 快照信息

- 更新时间：2026-12-07（阶段 2 收尾，用户认可后提交）
- 分支：`research`（origin = zhey69743-hash/zhaoningtikz-editor；upstream = DominikPeters/tikz-editor）
- 基准：上游 master `208bf5dd`，版本 1.3.0
- 已提交：`17d9603d`（阶段 0）、`be982420`（阶段 1）、阶段 2（本次提交）
- 未推送（用户要求：不擅自推送）

## 当前进度

| 阶段 | 内容 | 状态 |
|---|---|---|
| 0 | 基线固化（检查、文档、审计） | 完成，已提交 |
| 1 | 应用身份（Zhaoning TikZ Editor / com.zhaoning.tikzeditor）+ 更新器禁用 | 完成，已提交 |
| 2 | 简体中文界面（自建 i18n，settings 加 language） | 完成，已提交；范围冻结，遗留项见 fork-notes §阶段 2 后续优化清单 |
| 3 | **Windows 桌面构建与安装验证**（下一阶段优先） | 未开始（验收清单见本文 §阶段 4 首次桌面打包验收清单） |
| 4 | 科研绘图模板与默认样式 | 顺延，未开始 |
| 5 | 上游同步机制 | 顺延，未开始 |

> 路线图调整（用户指示）：阶段 2 后优先做 Windows 桌面端构建与安装验证（原阶段 4），原阶段 3 模板与阶段 5 上游同步顺延。实用优先、适度开发，不追求过度完善。

## 工作区状态（阶段 2 后）

- 已修改（阶段 2 实质改动，17 个源文件 + 1 个测试）：`packages/app/src/settings/{types,storage}.ts`、`packages/app/src/ui/`（App、AppMenuBar、SettingsModal、Toolbar、ToolbarToolPopup、CanvasContextMenu、dock-panel-menus、Modal、SvgExportModal、PngExportModal、OpenExampleModal、inspector-panel/InspectorPanel）、`packages/app/src/presentation/`（NewSlideButton、PresentationToolbar）、`packages/app/src/context-menu/canvas-context-menu.ts`、`test/web/settings-storage.spec.ts`
- 新增：`packages/app/src/i18n/`（types / detect / translate / zh / menu / t / use-t / index）+ `test/web/i18n.spec.ts`
- 阶段 1 的桌面/Rust/README 改动已在 `be982420` 提交
- **已知幽灵差异（勿提交、勿恢复）**：`packages/lezer-tex/src/grammar/tex-parser{,.terms}.ts`、`packages/lezer-tikz/src/grammar/tikz-parser{,.terms}.ts`，以及 `packages/app/src/ui/examples/generated-chart-kind-previews.ts`、`generated-open-example-previews.ts` —— 均为纯 autocrlf 行尾状态，`git diff --numstat` 零内容差异（后者在阶段 2 测试运行后出现，同类成因）
- stash：`stash@{0}` 为 GitHub Desktop 空 stash，保留不动

## Windows 环境关键事实（Codex 必读）

1. **npm scripts 带单引号 glob 的在 cmd 下失败**（`lint:prod`、`lint:test` 等）。替代命令：
   ```powershell
   npx eslint "packages/*/src/**/*.{ts,tsx}" "apps/*/src/**/*.{ts,tsx}" --cache --cache-location node_modules/.cache/eslint/prod/ --cache-strategy content --max-warnings=0
   ```
2. **`npm run typecheck` 会在 coordinate typing guard 误报失败**（上游 bug：`scripts/check-coordinate-typing.mjs` 豁免路径比较未归一化分隔符）。tsc 主编译本身可通过：
   ```powershell
   npx tsc -p tsconfig.json --noEmit --incremental --tsBuildInfoFile node_modules/.cache/tsc/typecheck.tsbuildinfo
   ```
   守卫修复方案已记录 fork-notes.md（1 行，待用户确认后实施）。
3. `core.autocrlf=true`：工作区文本文件为 CRLF，仓库为 LF。依赖 `\n` 精确正则的测试（如 `test/signpath-config.spec.ts` 第二用例）在 Windows 失败，属环境问题非代码问题，上游 CI（Linux）不受影响。
4. **内存约束**（32GB）：全量 vitest 默认 worker 过多导致内存 >90%。禁止并行运行多个构建/测试；全量测试用 `npx vitest run --maxWorkers=2` 且仅在发布前。
5. 32 位 shell 环境：PowerShell 5（不支持 `&&`、`head`、三元运算符）。

## 测试策略（轻量化增量模式，用户确立）

- 日常修改只跑针对性测试：`npx vitest run test/<file>.spec.ts`
- **不默认全量测试**；重要发布前才跑全量（限 2 worker）
- 无实质代码修改不重复构建
- 阶段 0 全量测试被中止：未完成不视为通过；lint + tsc + 大样本针对性测试为基线口径

## 验证命令速查（Windows 可用）

```powershell
npx tsc -p tsconfig.json --noEmit --incremental --tsBuildInfoFile node_modules/.cache/tsc/typecheck.tsbuildinfo   # 主编译
npx eslint "packages/*/src/**/*.{ts,tsx}" "apps/*/src/**/*.{ts,tsx}" --max-warnings=0                             # 生产 lint
npx vitest run test/signpath-config.spec.ts                                                                        # 单个测试
npm run test:e2e:mock -w @tikz-editor/desktop                                                                      # 桌面平台 mock
npm run dev:web                                                                                                    # 网页端
```

## 硬性约束（任何阶段都适用）

- 不升级/替换依赖（含不执行 `npm audit fix`）
- 不擅自提交、推送、发布；提交信息由用户指定
- 保留上游署名与 MIT 许可证；zhaoning 标记为 fork 维护者（见 AboutModal.tsx / lib.rs / README.md）
- 不修改 `.gitignore`；不为省内存改 vitest.config.ts
- 不删除工作区已有修改与 stash
- pgfplots 实现源不得读取（AGENTS.md 许可约束）；PGF 语义以 `pgf-docs`/`pgf-src` 为准，不臆测

## 阶段 4 首次桌面打包验收清单

1. `npm run build:desktop` Rust 编译成功（阶段 1 修改后首次验证）
2. NSIS 安装包实际安装/卸载，开始菜单与文件名显示 `Zhaoning TikZ Editor`
3. 用户配置隔离：新 identifier 下 localStorage/存储不与上游安装版互相污染；portable 版数据目录 `tikz-editor-data` 正常
4. `.tikz` 文件关联注册且双击打开正确
5. 更新器实际运行验证：设置面板无"自动检查更新"项、菜单无"检查更新"、启动无网络请求发往 `tikz.dev`
6. portable exe 运行正常（下载 URL 指向 fork 仓库仅在未来启用 updater 时有意义）

## 上游同步提醒

接线点清单与流程见 fork-notes.md §上游同步注意事项。合并后必跑：tsc 主编译 + lint 替代命令 + test:capabilities + 针对性测试。
