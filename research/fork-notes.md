# zhaoningtikz-editor 二次开发笔记（fork-notes）

> 本文档为 fork 定制开发的基线记录，随开发推进持续更新。
> 位置：`research/fork-notes.md`（已验证 `git check-ignore` 返回未忽略，可正常纳入版本管理；不修改上游 `.gitignore`）。

## 1. 项目来源与基准版本

| 项 | 值 |
|---|---|
| 上游（原作者） | https://github.com/DominikPeters/tikz-editor.git（remote: `upstream`） |
| 本 fork（origin） | https://github.com/zhey69743-hash/zhaoningtikz-editor.git |
| 基准版本 | 上游 `master`，版本 1.3.0（`apps/desktop/src-tauri/tauri.conf.json` 与各 package.json 中的 version） |
| 基准提交 | `208bf5dd` "Record reviewed Beamer poster option writes" |
| 工作分支 | `research`（基于上游 master 创建） |
| 许可证 | MIT（保留，根 `package.json` 与上游 LICENSE 均不得移除） |

## 2. 技术架构

npm workspaces monorepo（TypeScript + React 19 + Vite 6 + CodeMirror 6 + Tauri v2/Rust）：

- `packages/core`：渲染管线 parser → semantic（场景图）→ svg → render；含 `export/`、`beamer/`、`capabilities/` 能力矩阵。运行时依赖极轻（lezer、harfbuzzjs、xml-formatter）。
- `packages/app`：平台无关共享 React UI（编辑器、菜单、设置、平台抽象层）。Web 与桌面共享此包，UI 中文化只需改这里。
- `packages/lezer-tex` / `lezer-tikz` / `lang-tikz`：CodeMirror 语法 grammar（源码与生成产物均入库）。
- `apps/web`：浏览器壳（Vite），Playwright e2e、性能 profiling。
- `apps/desktop`：Tauri v2 桌面壳；Rust 侧独有能力：原生文件对话框、系统剪贴板、本地 LaTeX→PDF（`src-tauri/src/latex_pdf.rs`）、自动更新器、AI 助手、便携版。
- `apps/ipad` / `apps/landing`：iOS 壳与官网。
- `pgf-docs` / `pgf-src`：本地未入库的 PGF 参考（缺失时 corpus 测试自动跳过）。

平台适配：`packages/app/src/platform/types.ts` 定义 `PlatformPersistence` / `PlatformClipboard` / `PlatformFileApi` 等接口，web/desktop 各自实现。

设置持久化：`packages/app/src/settings/storage.ts`，localStorage 键 `tikz-editor:settings`，带类型校验与未知字段回退默认值的合并逻辑——是后续加 `language`、`customStyles` 字段的扩展点。

导出机制：`packages/app/src/ui/export-commands.ts`（SVG 序列化下载；PNG 走浏览器 canvas；web PDF 走 jspdf；桌面 PDF 走本地 TeX 编译）。

## 3. 本地开发环境与运行命令

环境：Windows（PowerShell 5）+ Node.js v24 + npm workspaces。

```bash
npm run typecheck      # tsc 全仓 + coordinate typing guard + strict-packages（见第 7 节 Windows 问题）
npm run lint:prod      # 生产 lint 门禁（见第 7 节 Windows 引号问题）
npm test               # 全量 vitest（含 grammar 生成）
npm run test:capabilities
npm run test:corpus    # 需本地 pgf-docs，缺失时跳过
npm run build          # 构建 core 各包
npm run dev:web        # 网页端开发
npm run build:desktop  # Tauri 桌面打包（需 Rust 工具链，本机尚未构建过）
```

### 测试内存策略（32GB 内存机器实测约束）

全量 vitest 默认按 CPU 核心数启动 worker（本机约 20+ fork），内存占用超 90%。**不修改 vitest.config.ts**（上游刻意并行跑渲染/fuzz 重文件），改用临时 CLI 参数：

```bash
npx vitest run --maxWorkers=2
```

- **轻量化增量开发模式（阶段 0 收尾确立）**：日常修改只跑针对性测试（`npx vitest run test/<file>.spec.ts`），**不默认运行全量测试**
- 重要版本发布前：才跑全量测试（限 2 worker、后台执行；阶段 0 实测 2 worker 全量仍耗时过长，届时可分批跑目录）
- 若本次无实质性代码修改，不重复执行构建与全量检查
- 严禁同时执行多个构建/测试重任务；先完成构建再跑渲染对比
- 重产物一律放 `artifacts/`（已 gitignore）

### 已知 Windows 环境问题（阶段 0 实测）

1. **`npm run typecheck` 的 coordinate typing guard 在 Windows 上误报**（上游 bug）：
   `scripts/check-coordinate-typing.mjs` 用正斜杠常量做豁免比较，而 Windows `path.relative()` 返回反斜杠路径，导致 `packages/core/src/text/tex/coordinates.ts` 与 `source-coordinates.ts`（合法的坐标构造函数文件）被误判。
   建议（未实施）：脚本内将 `relativePath` 归一化为正斜杠（一行工具链修复）。
2. **`npm run lint:prod` 因单引号 glob 在 cmd 下不剥离而匹配不到文件**（上游 bug，仅 Windows）：
   验证方式（已实测通过，代码 lint 干净）：
   ```powershell
   npx eslint "packages/*/src/**/*.{ts,tsx}" "apps/*/src/**/*.{ts,tsx}" --cache --cache-location node_modules/.cache/eslint/prod/ --cache-strategy content --max-warnings=0
   ```
   建议（未实施）：升级 npm `script-shell` 为 bash，或与上游沟通引号写法；不擅自改 package.json。

## 4. 分支管理规则

- `research`：当前定制开发分支，所有二次开发在此进行
- `master`：跟随上游 master 的同步基线（不要在 master 上直接开发）
- remote：`origin` = 本 fork（zhey69743-hash/zhaoningtikz-editor），`upstream` = 原作者仓库
- 存在一条历史 stash：`stash@{0}: On master: !!GitHub_Desktop<master>`（GitHub Desktop 于 2026-12-07 创建的**空 stash**，无内容差异，保留不动）
- 提交/推送/发布均须用户明确指示，不擅自操作

## 5. 二次开发原则

1. **保留架构与 MIT 许可证**；README 顶部注明 fork 致谢（待做）。
2. **增量开发，避免重构**：新增文件承载定制（i18n 字典、模板、配置），上游文件只做最小侵入接线。
3. **不擅自升级依赖**（阶段 0 audit 只记录不修复）；**不升级依赖**即不执行 `npm audit fix`。
4. 修改 `packages/core` 渲染语义前，先对照 `pgf-docs`/`pgf-src` 确认 PGF 行为，不臆测 TikZ 语义。
5. 修 bug 加回归测试；能力矩阵变更三件套同步更新（`feature-ids.ts` / `matrix.ts` / `registries.ts`）。
6. 产物报告进 `artifacts/`，不入库。
7. 桌面端身份必须剥离上游：`identifier`（现为 `com.tikz.editor`）、`productName`、updater pubkey/endpoints（现指向 tikz.dev）——发布前必须处理。

## 6. 功能开发路线图

- **阶段 0（本次）**：基线固化——分支/工作区确认、typecheck/lint/test/build 记录、audit 分析、本文档建设
- **阶段 1**：应用身份与更新器剥离（productName / identifier / updater；README fork 声明）
- **阶段 2**：简体中文界面——新建 `packages/app/src/i18n/`（zh.ts + en fallback，不引入新依赖）；settings 增加 `language` 字段；接入顺序：菜单 → 设置面板 → 工具栏/右键菜单 → 导出/示例对话框；每批跑 lint + 针对性测试 + e2e 验证（测试多用 data-testid，文案断言风险可控）
- **阶段 3**：科研绘图模板与默认样式——新增 `packages/app/src/templates/research-templates.ts` 注册进"打开示例"目录（`packages/app/src/ui/examples/open-example-catalog.ts`）；settings 扩展 `customStyles` 持久化
- **阶段 4**：Windows 桌面打包验证——首次打包验收清单见 `research/STATUS.md` §阶段 4（Rust 编译、桌面安装、用户配置隔离、文件关联、更新器实际运行验证）
- **阶段 5**：上游同步机制——`git fetch upstream` → merge `upstream/master` → 按"接线点清单"核对冲突 → 全量回归
- **阶段 6（发布前）**：安全检查——执行 6.1 清单

### 6.1 发布前安全检查清单（正式发布前必须执行；当前暂不升级依赖）

以下 4 项为**运行时依赖**漏洞（随 web/desktop 产物分发，均在 `packages/app` dependencies）：

| 包 | 声明版本 | 严重度 | 受影响区间 | 用途 |
|---|---|---|---|---|
| jspdf | ^4.2.0 | critical | <=4.2.0 | web 端 PDF 导出 |
| pdfjs-dist | ^6.1.200 | high | >=5.6.83 <6.2.108 | PDF 导入 |
| svgo | ^4.0.1 | high | 4.0.0 - 4.0.2 | SVG 导出优化 |
| mathlive | ^0.107.1 | moderate | <=0.109.2 | 数学公式输入 |

处置原则：
1. 优先随上游升级跟进（fork 单方面改 `packages/app/package.json` 会与上游合并冲突）。
2. 发布前若上游仍未修复，评估 fork 内单独升级（选 minor/patch 区间修复版），并补跑导出/公式相关针对性回归。
3. 传递依赖 dompurify(high)、nanoid(high)、lodash(high) 可能进入打包产物，发布构建后用 `npx vite build` 产物核对实际包含项。
4. 每次发布前重新跑 `npm audit --json` 比对本表是否有过期条目。

## 7. 后续修改记录（Append-only）

### 2026-12-07 阶段 0：基线固化

**Git 状态**：分支 `research`；工作区干净（无修改、无未跟踪非忽略文件）；暂存区空。

**检查结果**：

| 检查 | 结果 | 说明 |
|---|---|---|
| `npm run typecheck` | ❌ 失败 | tsc 编译本身通过；失败于 coordinate typing guard 的 **Windows 路径豁免失效**（见第 3 节问题 1，上游 bug） |
| `npm run lint:prod` | ⚠️ 脚本失败，代码通过 | Windows cmd 不剥离单引号 glob（见第 3 节问题 2）；直接调用 eslint 实测 exit 0，代码干净 |
| `npm test`（--maxWorkers=2） | ⏹ 手动中止，**未完成，不视为测试通过** | 中止前已运行部分全部 ✓（数百个 spec，含 pgfplots oracle 179 tests、pgf-number-format 2298 tests 等），无任何失败；因 2 worker 全量耗时过长，经确认提前停止 |
| `npm run build` | 跳过 | 本阶段无实质代码修改，此前 `npm run build` 已成功（`packages/core/dist` 存在且网页端运行正常），按"无修改不重复构建"原则跳过 |
| `npm audit` | 49 条 | 见下方分析 |

**npm audit 结论（只记录，不修改依赖）**：
- **运行时依赖**（随 web/desktop 产物分发，packages/app dependencies 命中 4 项）：
  - `jspdf ^4.2.0` — critical（`<=4.2.0`，当前版本即在受影响区间）— web 端 PDF 导出用
  - `pdfjs-dist ^6.1.200` — high（`>=5.6.83 <6.2.108`）
  - `svgo ^4.0.1` — high（`4.0.0 - 4.0.2`）
  - `mathlive ^0.107.1` — moderate（`<=0.109.2`）
  - 另有传递依赖 dompurify(high)、nanoid(high)、lodash(high) 可能进入打包产物，需在阶段 1 用 `npx vite build` 后核对 bundle 实际包含项
- **开发/工具链依赖**（vite、vitest/tinypool、eslint 系、webdriverio、playwright 生态、postcss、undici、zod 等）：不影响发布产物；web 漏洞仅影响 dev server 场景
- 处置策略：全部 `fixAvailable=yes` 但按约束**不执行 `npm audit fix`**；优先随上游升级跟进（fork 单方面升版本会和上游 package.json 冲突）；jspdf critical 建议后续阶段单独评估升级到 >4.2.0
- `packages/core` 运行时依赖（lezer、harfbuzzjs、xml-formatter）**全部干净**

**上游同步注意事项（接线点清单，冲突高发区）**：
1. `packages/app/src/app-menu/default-menu.ts` — 菜单接线
2. `packages/app/src/settings/`（types.ts / storage.ts / useSettingsStore.ts）— language/customStyles 字段
3. `packages/app/src/ui/export-commands.ts` — 导出定制
4. `packages/app/src/ui/examples/open-example-catalog.ts` — 模板注册
5. `apps/desktop/src-tauri/tauri.conf.json` + `tauri.windows.conf.json` — 身份/更新器/安装器
6. `scripts/check-coordinate-typing.mjs` — 若实施 Windows 修复
7. 根 `package.json` scripts — 若调整引号写法

同步流程：`git fetch upstream` → `git merge upstream/master`（在 research 分支）→ 对照上述清单逐个核对 → `npm run typecheck` + `npm test` + `npm run test:capabilities` 全量回归（限 2 worker）。

### 2026-12-07 调整：文档迁移与基线补充

1. **fork-notes.md 迁移**：`docs/fork-notes.md` → `research/fork-notes.md`（`/docs` 被上游 `.gitignore` 忽略，`research/` 已验证不被忽略，文件纳入版本管理）。
2. **grammar 生成文件出现行尾"幽灵修改"**：`npm run generate:grammar` 重新生成后，4 个已跟踪文件显示 M 状态——
   `packages/lezer-tex/src/grammar/tex-parser.ts`、`tex-parser.terms.ts`、`packages/lezer-tikz/src/grammar/tikz-parser.ts`、`tikz-parser.terms.ts`。
   `git diff --numstat` 无实质内容差异；根因是本机 `core.autocrlf=true` 与上游 LF 提交的行尾状态冲突（生成器写出 LF，git 认为下次 touch 会转 CRLF）。
   **结论：非实质修改，无内容差异。** 处置：暂保留原样（提交时 git 自动归一化为 LF，不影响仓库内容）；不擅自 checkout 恢复；不建议为此修改上游 .gitattributes。
3. Windows typecheck / lint:prod 兼容性问题及已验证的替代命令见第 3 节；按决策**暂不修改上游检查脚本**。
4. 4 项运行时依赖漏洞列为正式发布前安全检查事项（见 6.1），当前不升级依赖。

### 2026-12-07 阶段 1：应用身份与更新器剥离（完成）

**决策**（用户确认）：应用名 `Zhaoning TikZ Editor`；更新器彻底禁用。

**改动清单**：
1. 桌面配置（`apps/desktop/src-tauri/`）：
   - `tauri.conf.json`：productName / identifier（`com.zhaoning.tikzeditor`）/ 窗口 title / 文件关联 identifier（`com.zhaoning.tikzeditor.tikz`）/ `createUpdaterArtifacts: false` / **删除 plugins.updater 块**（上游 pubkey + tikz.dev endpoint 移除）
   - `tauri.windows.conf.json`、`tauri.macos.conf.json`：窗口 title
   - `tauri.portable.conf.json`：identifier → `com.zhaoning.tikzeditor.portable`
   - `tauri.e2e.conf.json`：identifier → `com.zhaoning.tikzeditor.e2e`
   - `capabilities/desktop.json`：移除 `updater:default` 权限
2. Rust（`src-tauri/src/`）：`portable.rs` PORTABLE_IDENTIFIER；`lib.rs` e2e 断言 + APP_DISPLAY_NAME/APP_AUTHOR("zhaoning")/APP_WEBSITE(fork GitHub) + user_agent + portable 对话框标题；`assistant.rs` MCP title；`presentation.rs` 屏幕保持唤醒名。**Rust 插件注册与 Cargo 依赖保留未动**（减少上游冲突面）
3. 前端平台层（`apps/desktop/src/platform/`）：`adapter.ts` 导出 `UPDATER_ENABLED: boolean = false`，updates API 条件注册（菜单"检查更新"、设置面板"自动检查"开关随 API 缺失自动隐藏，已验证 hook 的 `available` 探测逻辑）；`bridge.ts` portable 下载 URL → fork 仓库；`native-menu.ts` APP_DISPLAY_NAME
4. 共享 UI（`packages/app/src/`）：AboutModal（标题/作者/网站）、App.tsx（窗口标题三元、通知、冲突提示）、Toolbar、UpdateModal、FileConflictModal、default-menu About 项、Acknowledgements 隐私链接 → fork GitHub
5. web 壳：`apps/web/index.html` title → `Zhaoning TikZ Editor Web`
6. 发布配置：`.signpath/artifact-configuration.xml` product-name/subject/author 同步；`test/signpath-config.spec.ts` 断言同步
7. 测试适配（可逆设计）：`desktop-shell.spec.ts` 新增"updates API 未注册"断言测试；3 个更新转发测试移入 `describeWhenUpdaterEnabled` 条件块（`UPDATER_ENABLED=true` 时自动恢复运行）；`bridge.spec.ts` portable URL 断言更新
8. 根 `README.md`：顶部 fork 致谢段（保留原内容与 MIT）

**验证结果**：tsc 主编译 exit 0；lint:prod（替代命令）exit 0；desktop mock 测试 22 passed / 3 skipped（updater 转发按设计跳过）；signpath spec 第一用例通过。
**未执行**：`npm run build:desktop`（Rust 编译验证留待阶段 4 打包时进行）；Playwright e2e（阶段 2/4 再跑）。

**新发现（记录）**：`test/signpath-config.spec.ts` 第二用例在 Windows 失败——`.github/actions/build-sign-windows/action.yml` 工作区为 CRLF（`git ls-files --eol`：i/lf w/crlf），spec 用 `\n` 正则切分匹配不到。属上游测试对行尾敏感 + autocrlf 的环境问题，非本次改动引起，上游 CI（Linux）不受影响。与 grammar 文件行尾现象同根因。

**提交前补充决策（用户确认）**：
1. **署名规则**：原作者 Dominik Peters 署名保留（AboutModal `Author: Dominik Peters` + Rust About 面板），`zhaoning (personal fork)` 以 Fork 字段标注为个人定制版维护者（AboutModal / lib.rs `APP_FORK_MAINTAINER`）；MIT 不变。
2. **SignPath 隔离验证**：`.github/actions/build-sign-windows/action.yml` 全部签名步骤由 `signpath-enabled` 输入门控且默认 false；`release-desktop.yml` 的 `sign_windows` 输入默认 false；SignPath API token 为上游仓库 GitHub Secrets（fork 无凭据）→ 个人版无法误用上游签名服务。`.signpath/artifact-configuration.xml` 的 subject/author 已改为 fork 身份，仅在未来 fork 自建 SignPath 账户时使用。

### 2026-12-07 阶段 2：简体中文界面（完成）

**设计决策**（实现中确定，无需新依赖）：
1. **语言探测默认**：`settings.general.language`（`"zh" | "en"`）默认值由 `i18n/detect.ts` 运行时探测（`navigator.language` 以 zh 开头 → zh，否则 en；无 navigator 环境 → en）。用户机器（中文系统/桌面 WebView）默认中文；**vitest（jsdom/node）与 Playwright 默认 locale 均为 en-US，全部 465 处 e2e 英文断言与 69 个 UI 单测文件无需改动**——这是选择探测而非硬编码 zh 默认的关键原因。设置面板可显式切换并持久化。
2. **英文字符串即词典键**：`translate(text, language)` 在 zh 模式下查 `zh.ts`（键 = 上游英文原文），未命中回退英文原文；en 模式恒等返回。上游文件仅需把字符串包一层 `t()`/`{t("...")}`，词典缺失条目优雅降级。
3. **菜单在消费点翻译**：`default-menu.ts` 等定义数据保持英文（`test/app-menu*.spec.ts` 断言英文标签不受影响）；`App.tsx` 对 `appMenuForDocument(...)` 的结果套 `translateAppMenuDefinition(definition, language)`（memo 依赖含 language，切换语言菜单即时刷新）。桌面原生菜单与 web AppMenuBar 共用该单点。
4. **上下文限定键**：词典支持 `"ParentLabel|ChildLabel"` 形式（如 `"Change Plot Type|Line" → 折线`），解决 plot 类型 "Line" 与绘图工具 "Line" 的译名冲突；子项先查限定键再查普通键。
5. **两类翻译入口**：React 组件用 `useT()`（订阅 settings store，语言切换触发重渲染）；非 React/瞬态场景（dock 标签、右键菜单渲染、Modal 关闭钮）用快照函数 `t()`。

**改动清单**：
1. 新增 `packages/app/src/i18n/`：`types.ts`（Language + LANGUAGES 原生语言名）、`detect.ts`、`translate.ts`、`zh.ts`（约 240 条词典）、`menu.ts`（菜单树翻译）、`t.ts`（快照 t）、`use-t.ts`（响应式 useT）、`index.ts`
2. settings：`types.ts` GeneralSettings 加 `language` 字段（默认 `detectLanguage()`）；`storage.ts` 以 `readOption(["zh","en"])` 校验加载
3. 接入面（批次内全部完成）：
   - 主菜单：`App.tsx`（menuDefinition 翻译单点 + language 订阅）；`AppMenuBar.tsx`（"Clear Open Recent"/"No Recent Files"）
   - 设置面板：`SettingsModal.tsx` 全量文案 + 新增"界面语言"选择行（`#setting-language`）；更新偏好错误提示
   - 工具栏：`Toolbar.tsx`（工具 label/title、形状与图表画廊、矩阵选择器、更新角标）、`ToolbarToolPopup.tsx`（aria）、`dock-panel-menus.tsx`（panelTitle、面板右键菜单、▾ 按钮、dock 标签渲染与宽度测量）、`inspector-panel/InspectorPanel.tsx`（工具选项面板：标题/提示/Stroke/Fill/Defaults）
   - 右键菜单：`CanvasContextMenu.tsx`（渲染时翻译 label）、`context-menu/canvas-context-menu.ts`（overlay 动态标签组合）
   - 导出/示例对话框：`SvgExportModal.tsx`、`PngExportModal.tsx`、`OpenExampleModal.tsx`、`Modal.tsx`（默认关闭 aria）
   - 演示控件：`presentation/NewSlideButton.tsx`、`presentation/PresentationToolbar.tsx`（含幻灯片版式名）
4. 测试：`test/web/settings-storage.spec.ts`（round-trip 用例补 language 字段；新增 zh 加载 + 非法语言回退用例）；新增 `test/web/i18n.spec.ts`（translate 回退/限定键/菜单树结构保全/zh 词典非空校验）

**验证结果**：tsc 主编译 exit 0（修复 zh.ts 重复键 "Present"）；lint 替代命令 exit 0（修复 detect.ts 的 no-unnecessary-condition）；针对性 vitest 10 个文件 87 用例全过（i18n、settings-storage、settings-modal-recovery、app-menu ×2、app-menu-bar-recent-files、canvas-context-menu、native-quit-menu、resolved-color-scheme、export-ownership）。

**已知遗留（后续批次可选）**：
- dock 标签（面板页签）在语言切换后需下一次布局重渲染（或重载）才更新；flexlayout 模型 JSON 中的面板名保持英文
- 未覆盖面：App.tsx 通知/冲突提示、状态栏、检查器大部分文案、示例目录内容（标题/描述）、桌面平台层对话框（portable 提示等）——英文回退，可按需补词典条目
- 部分组合式文案按"英文短语 + 数值"拼接（如"在下一步出现 (2)"），语序与理想中文略有差异但可读
- e2e 未在 zh 模式下运行（Playwright 默认 en-US locale）；如需 zh e2e 覆盖，可在 helpers 注入 `general.language: "zh"` 后补关键路径用例

**收尾记录（用户认可后提交）**：
- 用户认可汉化成果，阶段 2 结束，**汉化范围冻结，不再扩大**；保留现有 i18n 机制、中英文切换、系统语言探测方案。
- 上述"已知遗留"转为**后续优化清单**，暂不处理；后续开发坚持实用优先、适度开发，不追求功能与界面过度完善。
- **路线图优先级调整**：下一阶段优先 **Windows 桌面端构建与安装验证**（验收清单见 STATUS.md §阶段 4），原阶段 3 科研模板、阶段 5 上游同步顺延。
- 提交前冒烟：i18n / settings-storage / settings-modal-recovery / canvas-context-menu / app-menu 共 69 用例全过；另发现 `generated-chart-kind-previews.ts`、`generated-open-example-previews.ts` 两个 generated 文件为零内容差异的行尾幽灵文件（测试运行触发），与 4 个 grammar 文件同类，均排除出提交。
- 提交信息：`feat: add Simplified Chinese UI with i18n layer`；不推送。

## 跨 AI 工具交接机制

- `research/STATUS.md`：**状态快照**（阶段进度、工作区状态、Windows 环境事实、验证命令、硬性约束）——任何 AI 工具接手时首先读取并按需更新
- `AGENTS.md`：末尾追加"Fork customization"段，指引新会话先读 STATUS.md，列明幽灵行尾文件、增量测试策略与硬性约束
- 本文件（fork-notes.md）：**append-only 历史档案**，记录每个阶段的决策、改动清单、验证结果与问题；新阶段追加新小节，不重写旧记录
- 交接约定：切换工具（如 Trae → Codex）时无需口头交接，STATUS.md 即为唯一权威入口；若 STATUS.md 与实际状态不符，以 `git status` / `git log` 实测为准并修正 STATUS.md

### 2026-12-07 阶段 0 收尾

1. **全量测试中止**：`npx vitest run --maxWorkers=2` 运行约 25 分钟后经确认手动停止。中止前已完成的数百个 spec **全部通过、零失败**（覆盖 tex 排版/数学/语义/beamer/pgfplots oracle/export 等）。**全量测试未完成，不视为测试通过**；基线以"lint 干净 + tsc 编译通过 + 大样本针对性测试通过"记录。
2. **构建决策**：本阶段无实质代码修改，沿用此前成功的构建结果（网页端已运行验证），不重复 build。
3. **提交**：仅提交 `research/fork-notes.md`；4 个 grammar 行尾幽灵文件（零内容差异）与任何自动生成文件不混入本次提交。
4. **模式确立**：阶段 0 结束，转入轻量化增量开发——按实际修改功能执行针对性测试，不默认全量。

### 2026-12-07 阶段 3：Windows 桌面端构建与安装验证（完成）

**构建**：Rust stable-msvc 1.100.1 经 rsproxy.cn 镜像安装（进程级环境变量，未改全局）；`npm run build:desktop` 沙箱外执行成功（Tauri 需写 `%LOCALAPPDATA%\tauri`）；cargo 走系统代理 + `CARGO_NET_GIT_FETCH_WITH_CLI=true`。产物：NSIS 安装包 14.2 MB + portable exe 27.6 MB，均已保存至 `artifacts/desktop/`。

**重要 bug 修复（阶段 1 遗留）**：安装后启动即 panic 101——`PluginInitialization("updater", "invalid type: null, expected struct Config")`。根因：阶段 1 删除 tauri.conf.json 的 `plugins.updater` 配置块，但 lib.rs 仍注册 `tauri_plugin_updater` 插件，初始化时反序列化 null 配置失败。修复：删除 lib.rs 的插件注册行（Cargo 依赖保留，减少上游冲突面）。**教训：mock 测试覆盖不了真实 Rust 插件初始化，更新器禁用必须实际运行验证。**

**验收结果**（详见 STATUS.md §阶段 3 验收结果）：构建/安装/卸载/配置隔离/文件关联双击/更新器禁用/中文界面全部实测通过。卸载后用户配置保留、重装正常；本机无上游安装，卸载未影响其他软件；卸载后已重装个人版供日常使用。portable 运行验证因审批器拦截改为手动步骤（STATUS.md 有说明），待用户确认。

**环境经验**（已写入 STATUS.md，后续构建必读）：rsproxy 镜像、代理设置、沙箱外构建、WMI 启动应用避免 shell 进程树清理、Computer Use 用 UIA+Ctrl+, 快捷键。

**待提交**：lib.rs 修复 + 本文档/STATUS.md（提交信息由用户指定，不擅自提交）。

### 2026-12-07 阶段 4.1：科研绘图边界与留白优化（完成，已提交推送）

**需求澄清（用户）**：主要目的是让 PNG 导出外围留白小、插入 Word 后视觉紧凑，而非严格控制物理尺寸。自动边界 + 自定义留白已满足；不开发目标图幅控制、尺寸偏差提示、字号补偿等复杂功能，后续按实际使用问题按需开发。

**问题**：原版自动边界模式固定加 18pt 留白，论文插图白边过大、导出尺寸不符科研绘图规范。

**改动**：
1. `settings/types.ts` + `storage.ts`：`CanvasSettings` 加 `autoPaddingPt: number`（默认 3，范围 0–72pt，持久化）。
2. `compute.ts`：`ComputeRequest.autoPaddingPt?`；`resolveSvgPadding(parse, autoPaddingPt)` 对自动模式返回 `autoPaddingPt ?? 3`、fixed 模式仍 0；`computeSnapshotIncremental` 透传；导出 `resolveSvgPaddingForScene(scene, autoPaddingPt)` helper（repeat preview 子场景无 fixed bounds，直接用配置值）。画布与导出均走 computeSnapshot，天然一致，无重复留白。
3. `App.tsx`：主渲染 request 传 `autoPaddingPt`（useSettingsStore 订阅，改值即重渲染）；repeat preview 的硬编码 `padding:18` 改读设置值。
4. `InspectorPanel.tsx` + `.module.css`：Figure Bounds 区域 auto 模式下新增「自动留白」控件（数字输入 + 0/1/3/18pt 预设按钮）+「输出尺寸 W×H cm」（来自 `snapshot.svg.viewBox`，复用现有尺寸显示机制）。fixed 模式仅显示 Position/Size，留白控件隐藏，行为不变。
5. `SettingsModal.tsx`：画布分类同步加自动留白行（同一 settings 字段）。
6. `i18n/zh.ts`：4 词条（自动留白/输出尺寸等）。
7. `test/web/settings-storage.spec.ts`：round-trip 用例补 `autoPaddingPt`。

**验证**：tsc 主编译 exit 0；eslint 生产门禁 exit 0；`settings-storage.spec.ts` 15 用例全过；网页端浏览器实测：默认 3pt（输出尺寸随示例不同，Flowchart 6.12×4.4 cm），0pt→紧贴内容，18pt→白边显著增大，画布留白与输出尺寸实时联动；fixed 模式不受影响。

**PNG 导出一致性（实测）**：PNG 导出直接用 `svgResult.viewBox`（已含 padding），像素 = viewBox × dpi/72，白边像素 = padding × dpi/72。网页实测 Flowchart 3pt/144DPI → 349×251 px、源图 174.3×125.3 pt；core 渲染实测 0/1/3/18pt 的 viewBox 宽度 182.50/184.50/188.50/218.50 pt（严格每边线性 +2pt/边），144 DPI 像素白边 0/2/6/36 px。

**约束遵守**：未改图形内容/坐标/字号/线宽、未缩放、未重构核心引擎、未升依赖、未全量测试；最小范围修改（9 代码/测试文件 + 2 文档）。

**收尾**：用户确认后提交（`feat: configurable auto figure-bounds padding defaulting to 3pt`）、推送 research、生成新版安装包；不开发模板库等无关功能。

### 2026-12-07 阶段 4.2：应用更名 Zh TikZ Editor + 个人专属图标（完成，已打包验收）

**决策**（用户）：应用显示名由 `Zhaoning TikZ Editor` 统一改为 `Zh TikZ Editor`；identifier（`com.zhaoning.tikzeditor`）、GitHub 仓库名、配置目录、版本号（1.3.0）均不变；保留原作者署名与 MIT。

**改名清单**（显示文本，共 20 余处）：
- 桌面配置：`tauri.conf.json` productName + 窗口 title；`tauri.windows.conf.json` / `tauri.macos.conf.json` title
- Rust：`lib.rs` APP_DISPLAY_NAME / arXiv user_agent / portable 错误对话框标题；`portable.rs` 错误消息 ×2；`assistant.rs` MCP clientInfo title；`presentation.rs` 屏幕保持唤醒名
- 桌面平台层：`adapter.ts` 默认窗口标题；`native-menu.ts` APP_DISPLAY_NAME；`bridge.ts` portable 更新 ZIP 文件名
- 共享 UI：Toolbar（Web 标题）、AboutModal、UpdateModal、FileConflictModal、App.tsx（未更新提示/冲突提示/窗口标题三元）、`default-menu.ts` + `i18n/zh.ts`（About 菜单项）
- web 壳：`apps/web/index.html` title
- 发布元数据：`.signpath/artifact-configuration.xml` product-name/subject ×3；`test/signpath-config.spec.ts` 断言同步；`apps/desktop/e2e/bridge.spec.ts` URL 断言同步

**防重复安装（NSIS）**：自定义模板 `windows/installer.nsi` 的卸载注册表键是 `${PRODUCTNAME}`，改名会导致新装被视为全新产品。已在 `.onInit`（SetContext 之后）加入旧名迁移：读旧名卸载项的 InstallLocation（回退 `%LOCALAPPDATA%\Zhaoning TikZ Editor`），存在 `uninstall.exe` 时 `ExecWait '"...\uninstall.exe" /S _?=...'` 静默卸载，并删除旧快捷方式与旧卸载键。旧卸载器不删 `%APPDATA%\com.zhaoning.tikzeditor`，配置与最近文件保留（阶段 3 已实测卸载保留配置）。MSI 未做迁移逻辑，升级时建议先卸载旧名版本。

**图标**：用户提供 `Zhaoning-TikZ-Editor.ico`（7 帧 16/24/32/48/64/128/256，32bpp）→ 替换 `icons/icon.ico`（Windows 快捷方式/任务栏/窗口/exe 资源/NSIS 安装包共用）；`icons/icon.png` 由 ico 的 256×256 帧无损提取（About 面板 `include_bytes!` 使用）。原图比例与内容未修改。`icon.icns` 与各尺寸 png 未动（macOS/Linux/iOS 仍为旧图标，本次范围仅 Windows）。

**验证**：tsc 主编译、eslint 生产门禁、signpath 配置测试；仓库内 `Zhaoning TikZ Editor` 残留仅存在于本文档、STATUS.md 历史验收记录与阶段 4.2 迁移说明中（有意保留）。

**下次打包验收项**：安装包/开始菜单/快捷方式/窗口标题为 `Zh TikZ Editor`；旧名安装被静默移除（无重复安装/快捷方式）；配置与最近文件保留；图标在快捷方式/任务栏/窗口/安装包显示一致；便携版需重新构建（当前 artifacts 内为旧名旧版）。

**范围约束**：未改 identifier/仓库/配置目录/版本号；未升级依赖；未全量测试；未重新打包；未改其他业务功能。

**收尾（2026-12-07）**：
- 提交 `46372de3 feat: rename to Zh TikZ Editor and replace app icons`（34 文件）并推送 origin/research（`5dfeffa0..46372de3`）。提交前排除了 6 个纯行尾幽灵文件与 `artifacts/`。
- 构建：NSIS `Zh TikZ Editor_1.3.0_x64-setup.exe`（15,162,324 B）与便携版 `ZhTikZEditor-1.3.0-portable.exe`（29,215,232 B），文件版本信息 product/description 均为 `Zh TikZ Editor` 1.3.0；已复制到 `artifacts/desktop/`。上一版（旧名）setup/msi/portable 归档到 `artifacts/desktop/backup-v4.1-old-name/` 作为回退备份。
- 迁移前备份用户配置到 `artifacts/backup/2026-12-07-pre-rename/`（`%APPDATA%\com.zhaoning.tikzeditor`、`%LOCALAPPDATA%\com.zhaoning.tikzeditor`、旧快捷方式）。
- 安装实测：新版目录/开始菜单+桌面快捷方式/卸载键均正确创建为 `Zh TikZ Editor`；**但安装器内的旧名迁移未生效**——旧 `%LOCALAPPDATA%\Zhaoning TikZ Editor` 目录、exe、快捷方式、卸载键全部残留。根因：`installer.nsi` 中 `ExecWait '"$R8\uninstall.exe" /S _?=$R8'` 的 `_?=` 参数未加引号，旧路径含空格被截断为 `...\Zhaoning`，卸载器未按预期执行；且未校验退出码，静默失败被忽略。手动执行 `uninstall.exe /S _?="...\Zhaoning TikZ Editor"`（带引号）后旧名残留全部清除，证明旧卸载器本身可用，且未触碰 `%APPDATA%\com.zhaoning.tikzeditor`。
- 安装后验证：Win32 MainWindowTitle = `Zh TikZ Editor`，进程路径 `%LOCALAPPDATA%\Zh TikZ Editor\tikz-editor.exe`；exe 图标为新个人图标（`ExtractAssociatedIcon`）；快捷方式指向新 exe、IconLocation `,0`（随 exe 图标）；窗口自定义标题栏左上角为新图标；任务栏无本应用固定项。
- 配置保留：`recent-files.json` 与备份逐字节一致（4 条：3 个论文 `.tex` + `assoc-test.tikz`，文件均存在）；localStorage 设置保留（中文界面、`autoPaddingPt=3`、workspace v4 文档标签与画布正常恢复）。
- About：Windows 桌面端无 About 入口（上游设计为 Web 端模态 + macOS 原生面板，`default-menu.ts` 中 SHOW_ABOUT 仅 `platforms:["web"]`）。源码层面已确认 AboutModal 名称 `Zh TikZ Editor Web` 与新图标 `app-icon-256.png`；macOS 原生面板使用 APP_DISPLAY_NAME 与 `icon.png`（新图标）。未为 Windows 新增 About 入口（避免超范围）。
- 附带发现（未改代码，列入下次构建）：`apps/desktop/index.html` title 仍为 `TikZ Editor`（WebView2 文档标题；原生窗口标题正确）；`apps/desktop/scripts/portable-README.txt`、`windows/update-checks.*` 仍为旧品牌英文文案。下次构建需修复迁移引号问题：`ExecWait '"$R8\uninstall.exe" /S _?="$R8"'`，并在返回后 `Delete "$R8\uninstall.exe"` / `RMDir "$R8"`（失败只提示，不强制删用户数据）。
- 本机另存更早的 `D:\TikZ Editor`（上游名、旧图标）独立安装及其桌面/开始菜单快捷方式，非本阶段迁移目标，按"不强制删除旧版"保留，待用户确认后手动卸载。
- 未构建 MSI、未全量测试、未重复安装卸载、未增加其他功能；完成后暂停开发。

**个人科研基准版（2026-12-07）**：阶段 4.2 收尾提交（含文档）打标签 `research-v0.1.0` 并推送；项目状态定为"个人日常使用阶段，按需迭代"。后续不主动增加功能、不扩大范围，只按实际科研绘图需求做增量、最小修改。待办（NSIS 迁移引号修复、残余品牌文字、依赖安全、coordinate guard、Windows About 入口、`D:\TikZ Editor` 旧安装）集中记录在 `research/STATUS.md` §后续待办（暂不修复）。本轮未改业务代码、未重新编译打包、未执行额外测试、未准备内测发布包；最新安装包/便携版、上一版备份、编译缓存均保留。

### 2026-12-07 阶段 4.3：修复 PNG 导出 DPI 元数据（完成，待提交/打包）

**问题**：PNG 导出走 `renderPngExport`（`packages/app/src/ui/export-commands.ts`，网页端与桌面端共用），用 `canvas.toBlob` 生成 PNG；该产物不含 `pHYs` chunk，Windows/Word 读取时默认按 96 DPI。用户选 600 DPI 导出，像素尺寸正确（按 600/72 放大），但文件分辨率仍 96 DPI，导致 Word 按 96 DPI 反推的物理尺寸被放大。

**修复**：新增 `packages/app/src/ui/png-dpi-metadata.ts`（纯字节函数，无 DOM 依赖）：
- `crc32(bytes)`：标准 CRC-32（IEEE 802.3，poly 0xEDB88320）
- `dpiToPixelsPerMeter(dpi)`：`round(dpi / 0.0254)`（1 英寸 = 0.0254 m）
- `injectPngDpiChunk(pngBytes, dpi)`：校验 PNG 签名后，在 IHDR 后插入 `pHYs` chunk（length=9、X/Y ppm、unit=1 米、CRC 覆盖 type+data）；若已含 `pHYs` 则原地替换 data+CRC（长度固定 9），非法输入/无 IHDR 时返回原字节不抛错

`renderPngExport` 在 `canvas.toBlob` 后调用 `addPngDpiMetadata(blob, dpi)` 注入；读取 blob 字节优先 `blob.arrayBuffer()`，缺失时回退 `FileReader`，任何失败降级返回原 blob，不破坏导出。`blob.type` 回退用 `PNG_EXPORT_MIME_TYPE`（新增 import）。

**验证**（针对性，非全量）：
- 单元测试 `test/png-export-dpi.spec.ts` 16 项：ppm 换算（96→3780/300→11811/600→23622/1200→47244）、`pHYs` 字节与 CRC 一致性、替换不重复、非法输入降级、同 viewBox 不同 DPI 物理尺寸一致（相对误差 < 2%）
- 系统读回：测试写盘 `artifacts/png-dpi-verification/export-{96,300,600,1200}dpi.png`，`System.Drawing` 读回 96.01/300.00/600.00/1200.00 DPI，均正确
- 回归：`test/png-export.spec.ts` + `export-cancellation/ownership/surface-lifecycle` 共 37 项通过；eslint（改动文件）、tsc 主编译通过

**范围约束**：未改像素尺寸计算（仍 `ceil(viewBox × dpi/72)`）、Auto 模式、外围留白、透明背景、图形渲染逻辑；未引入新依赖（纯手写 CRC32/chunk）；未全量测试；未提交、未打包。

### 2026-12-07 阶段 4.3 收尾：版本 1.3.1、安装迁移与真实导出验收（完成）

**提交**（分支 `research`，均已推送）：
- `33abf78e fix: write PNG pHYs DPI metadata on export`（代码、测试、阶段 4.3 文档）
- `c99b9f28 fix: migrate legacy install without quoted registry path and update branding text`
- `b7bee968 chore: bump version to 1.3.1`
- 本轮文档收尾提交见 `research-v0.1.1` 标签；旧标签 `research-v0.1.0` 保留不动。

**版本 1.3.1 范围**：11 个 workspace `package.json`、`package-lock.json`（含内部依赖引用）、桌面/iPad `tauri.conf.json`、`Cargo.toml`、`Cargo.lock`、iOS `project.yml` / `Info.plist`。未升级任何第三方依赖。

**NSIS 旧名迁移（根因确认 + 修复 + 实测）**：
- 复现：先静默安装旧名 `Zhaoning TikZ Editor_1.3.0_x64-setup.exe`，其卸载键 `InstallLocation` 实测为带外层引号的 `"C:\Users\yuzhe\AppData\Local\Zhaoning TikZ Editor"`。原迁移代码直接拼 `"$R8\uninstall.exe"`，`IfFileExists` 必然失败，与阶段 4.2 观察到"安装器内未生效"一致。
- 修复：读取后剥离首尾引号（`StrCpy` 取首字符 + `StrLen`/`IntOp` 去尾字符）；`ExecWait '"$R8\uninstall.exe" /S _?=$R8'` 保持 `_?=` 末位无引号；卸载后检查 `$R8\tikz-editor.exe` 是否消失，仅成功时删除旧快捷方式、卸载键、残留 `uninstall.exe`，失败仅记录、保留现场供手动处理，不删除用户数据。
- 实测：旧名安装在位时静默安装 1.3.1，旧目录/exe/桌面与开始菜单快捷方式/卸载键全部清除；新名目录/快捷方式/卸载键完整；`recent-files.json` 5 条与备份一致；界面仍为中文，LevelDB 中 `language=zh`、`uiFontSizePx=14`、`workspaceVersion=4`、`autoPaddingPt` 键存在。

**残余品牌文字**：`apps/desktop/index.html` 标题、`scripts/portable-README.txt`（名称 + 手动更新说明）、`windows/update-checks.nsh` / `.wxs` 的自动更新文案均改为 `Zh TikZ Editor`。NSIS 自动更新勾选页仍显示（updater 已禁用），跳过该页留作待办。

**构建**（沙箱外执行；先 `--bundles nsis`，后 portable，串行）：
- `npm run tauri:build -w @tikz-editor/desktop -- --bundles nsis` → `Zh TikZ Editor_1.3.1_x64-setup.exe`（15,214,224 B，SHA256 `44B6E6A08B7D82CF07B301ACAB24928E156CE76B5CC673C68E288726EA1F014E`）
- `npm run tauri:build:portable -w @tikz-editor/desktop` → `ZhTikZEditor-1.3.1-portable.exe`（29,215,744 B，SHA256 `0B22EEC26DFA2DEAFFEEB6A824EC89C53C31B008B2FF70F526A754AA0F42DD03`）
- 安装前备份 1.3.0 产物到 `artifacts/desktop/backup-v1.3.0/`；更早 `backup-v4.1-old-name/` 保留。
- 用户配置备份 `artifacts/backup/2026-12-07-pre-1.3.1/`（377 文件）。

**真实 WebView2 导出验收（安装后的 v1.3.1）**：从菜单"导出 → PNG..."打开对话框，UIA 将 DPI 设为 600（预览显示 5036×1597 px、600 DPI），经原生保存对话框保存 `artifacts/desktop/app-export-600dpi.png`（196,879 B，SHA256 `CF554FEFD3CFFABD36F8DA410CBBDA1C66945167A8FBE3F2E73D5B8D235ED2CA`）。读回：5036×1597 px；`pHYs` 位于 IHDR 之后、长度 9、ppmX=ppmY=23622、unit=1；CRC 计算值 `0x14944341` 与文件存储一致；System.Drawing `HorizontalResolution`/`VerticalResolution` = 599.9988 DPI；物理尺寸 21.32×6.76 cm，与源图 604.3×191.6 pt（21.32×6.76 cm）一致。

**UIA 环境经验**：中文输入法下 `SendKeys` 会把数字/点号转成全角，保存对话框文件名必须用剪贴板粘贴完整路径；文件名 Pane（AutomationId 1001）不支持 `ValuePattern`，需先鼠标点击再 `Ctrl+A`/`Ctrl+V`。

**明确未验证（不得视为通过）**：
- Word 中实际插图效果（用户人工验收）；
- 1.3.1 便携版运行与 `tikz-editor-data` 行为；
- MSI 构建与文案；
- 全量测试、完整 `npm run typecheck`（Windows guard 已知问题未修）。

**Git/工作区**：只提交源码、测试与三份交接文档；`.trae/`、`artifacts/` 未提交；stash 保留；未升级依赖、未重构无关代码、未增加功能。

## 附：未决基线问题

| # | 问题 | 影响面 | 状态与建议 |
|---|---|---|---|
| 1 | coordinate guard Windows 路径 bug → `npm run typecheck` 失败 | 阻塞 typecheck 门禁 | 待用户确认后实施 1 行工具链修复（路径分隔符归一化）；在此之前 typecheck 以"tsc 编译通过、guard 误报"口径记录 |
| 2 | package.json 脚本单引号 glob → lint:prod 等 script 在 Windows cmd 失配 | 开发体验；不影响代码质量 | **已决策**：记录替代命令（第 3 节），暂不修改上游脚本 |
| 3 | jspdf 等 4 个运行时依赖漏洞 | web/desktop 产物安全性 | **已决策**：列为发布前安全检查（6.1），当前不升级 |
| 4 | updater 指向原作者域名 | 发布行为正确性 | **已处理**（阶段 1）：updater 配置移除、API 条件注册、URL 改指 fork；重新启用见阶段 1 记录第 3/7 条 |
| 5 | grammar 4 文件行尾幽灵修改（M 状态、无内容差异） | 基线整洁度 | **已决策**：保留原样，提交时自动归一化；不擅自恢复，不改 .gitattributes |

### 2026-12-07 阶段 4.3：独立代码审查与交接收尾（未提交、未打包）

**审查结论**：TRAE 原实现的核心方案正确：在网页/桌面共用的 `renderPngExport` 编码后插入或替换 PNG `pHYs`，使用 `round(dpi / 0.0254)`、米单位及正确 CRC；不改变像素尺寸、Auto、留白、透明背景或渲染。原实现仍有异常输入边界与资源释放时机的问题，不能表述为完全无缺陷。前文“Canvas 产物不含 pHYs”是过强概括：编码器也可能写默认分辨率，关键问题是未按用户所选 DPI 写入。

**独立审查实际补强**：
1. `packages/app/src/ui/png-dpi-metadata.ts`：验证首个 IHDR 长度、各块边界、pHYs 长度/位置/重复、IDAT/IEND 完整性及 DPI 有效范围；异常输入原样返回，避免越界或覆盖相邻块。替换在副本上进行，不修改输入；此函数不是通用 PNG 解码器，不逐一校验原图所有 CRC/压缩数据。
2. `packages/app/src/ui/export-commands.ts`：Canvas 编码完成后先在 finally 中释放画布，再读取 blob 并注入元数据，避免高 DPI 导出的大画布在后处理期间继续占用内存。读取/注入失败仍回退原 blob。
3. `test/png-export-dpi.spec.ts`：使用 Node zlib CRC 作独立校验，补异常长度、截断和不可用 DPI；经真实共享导出函数配合模拟 Canvas 生成 PNG，读取 IHDR/pHYs 验证四档 DPI 的物理尺寸取整界限，并断言读 blob 前画布已经释放。原有 `test/web/export-surface-lifecycle.spec.ts` 复用验证，未修改。

**已经完成的验证（沿用本轮已有记录，本次文档收尾未重新执行）**：
- TRAE 初版 DPI 测试 16 项通过；`test/png-export.spec.ts`、`test/web/export-cancellation.spec.ts`、`test/web/export-ownership.spec.ts`、`test/web/export-surface-lifecycle.spec.ts` 共 37 项通过。
- 独立审查补强后 `test/png-export-dpi.spec.ts` 25 项与生命周期测试 5 项，共 30 项通过；改动文件 ESLint 与 tsc 主编译通过。以上批次有重叠，不累加为独立测试总数；未执行全量测试，也不宣称完整 typecheck 脚本通过（Windows guard 已知问题仍在）。
- `artifacts/png-dpi-verification/export-{96,300,600,1200}dpi.png` 四个文件存在，均为 1×1 元数据样例；已有 System.Drawing 读回结果约 96.01/300/600/1200 DPI。它们不是实际科研图导出，不等于 WebView2 或 Word 验收。物理尺寸测试使用模拟 Canvas，真实保存与 Word 插图仍待新版安装后验证。

**本次文档收尾实际修改**：仅 `research/STATUS.md` 和本文件。STATUS 补齐审查结论、准确验证边界、提交/构建/安装条件与 Git 清单，删除重复品牌段落，并区分阶段 4.2 历史收尾与当前状态；本文件追加记录，保留历史。

**Git 快照**：分支 `research`；HEAD 与本地 `origin/research` 都是 `4fc82ed0`，附注标签 `research-v0.1.0` 解引用也指向该提交。本次未 fetch。已跟踪未暂存：`packages/app/src/ui/export-commands.ts`、两份 research 文档；未跟踪：`packages/app/src/ui/png-dpi-metadata.ts`、`test/png-export-dpi.spec.ts`、`.trae/rules/git-commit-message.md`。暂存区空，stash 保留，当前状态未列出历史 6 个行尾幽灵文件。`.trae` 规则占位文件不属于 PNG 功能，默认排除；artifacts 验证产物不纳入提交。

**未决风险与后续边界**：元数据注入异常时回退会保留导出，但不能保证所选 DPI 写入；ppm 整数化及像素向上取整存在小幅误差。阶段 4.3 尚未构建、安装，现有安装包仍是阶段 4.2。NSIS 迁移、残余品牌、依赖安全、Windows guard 等历史问题继续暂缓，未修改相关代码。特别更正阶段 4.2 历史迁移分析：独立源码审查发现 `InstallLocation` 写入带引号路径，直接拼接会导致存在性检查失败；此前建议给 `_?=` 参数加引号不应继续采用。以 STATUS 当前待办为准：规范化路径、保留末尾无引号 `_?=$R8`、在实际安装开始后迁移并检查退出结果；本次不实施。

**接管决策**：PNG 改动具备代码提交准备条件，用户授权后仅纳入 3 个代码/测试文件与 2 份文档；当前暂不提交或推送。可在后续授权后进入构建验证，不等于构建已成功。安装需先有包含 4.3 的新包，并明确既有安装器待办的处理范围，再完成真实导出/Word 验收。不得自行顺带修复历史待办、升级依赖或重复已完成测试。本次只核对文件/Git 并更新文档，未运行测试、构建或安装。
