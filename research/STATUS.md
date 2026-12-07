# zhaoningtikz-editor 开发状态快照（跨 AI 工具交接）

> 本文件是**当前状态快照**，供任意 AI 工具（Trae / Codex 等）快速接手。
> 历史决策与完整记录见 `research/fork-notes.md`；环境与协作规则见根 `AGENTS.md`。
> 每完成一个阶段更新本文件。

## 快照信息

- 更新时间：2026-12-07（阶段 4.3 完成并验收：PNG DPI 元数据修复、NSIS 旧名迁移修复、1.3.1 打包安装与真实导出验证）
- 分支：`research`（origin = zhey69743-hash/zhaoningtikz-editor；upstream = DominikPeters/tikz-editor）
- 基准：上游 master `208bf5dd`；本 fork 当前版本 **1.3.1**
- 阶段 4.3 提交：`33abf78e`（PNG pHYs 修复）、`c99b9f28`（NSIS 旧名迁移与残余品牌文字）、`b7bee968`（版本统一 1.3.1）
- 基准标签：`research-v0.1.0`（阶段 4.2 收尾，保留不动）、`research-v0.1.1`（本轮个人科研使用基准，指向阶段 4.3 收尾提交）
- 当前 HEAD 含本轮全部改动，已推送 `origin/research`；本轮未 fetch，不代表远端其他分支状态

**当前状态：个人日常使用阶段，按需迭代。** 阶段 4.3 的代码、针对性测试、1.3.1 安装包、安装迁移与真实 WebView2 600 DPI 导出均已验证。**Word 中的实际插图效果尚未验收，由用户人工确认**；便携版运行、MSI 与全量测试未执行。不主动增加功能或扩大范围，后续只按实际科研绘图需求做最小增量。

## 当前进度

| 阶段 | 内容 | 状态 |
|---|---|---|
| 0 | 基线固化（检查、文档、审计） | 完成，已提交 |
| 1 | 应用身份（Zhaoning TikZ Editor / com.zhaoning.tikzeditor）+ 更新器禁用 | 完成，已提交 |
| 2 | 简体中文界面（自建 i18n，settings 加 language） | 完成，已提交；范围冻结，遗留项见 fork-notes §阶段 2 后续优化清单 |
| 3 | Windows 桌面构建与安装验证 | 完成，已提交（`84db2cdb`）并推送；验收结果见本文 §阶段 3 验收结果 |
| 4.1 | 科研绘图边界与留白优化（自动留白 18→3pt、可配置） | 完成，已提交（`837c0600`）并推送 |
| 4.2 | 应用更名为 **Zh TikZ Editor** + 个人专属图标 | 完成，已提交（`46372de3`）并推送；已打包安装，验收见 §阶段 4.2 收尾验收结果 |
| 4.3 | 修复 PNG 导出 DPI 元数据（写入 pHYs 分辨率） | 完成，已提交（`33abf78e`）；1.3.1 已打包安装，真实导出验收见 §阶段 4.3 验收结果 |
| — | **个人日常使用阶段（按需迭代）** | 基准标签 `research-v0.1.1`；待办见 §后续待办（暂不修复） |
| 4 | 科研绘图模板与默认样式 | 顺延，未开始（不主动启动） |
| 5 | 上游同步机制 | 顺延，未开始（不主动启动） |

> 路线图调整（用户指示）：阶段 2 后优先做 Windows 桌面端构建与安装验证（原阶段 4），原阶段 3 模板与阶段 5 上游同步顺延。实用优先、适度开发，不追求过度完善。

## 工作区状态（阶段 4.3 收尾后）

- **版本**：全部 workspace package.json、`package-lock.json`、桌面/iPad 的 `tauri.conf.json`、`Cargo.toml`/`Cargo.lock`、iOS 版本文件统一为 **1.3.1**
- **阶段 4.3 PNG 导出 DPI 元数据**：`packages/app/src/ui/png-dpi-metadata.ts`（`crc32` / `dpiToPixelsPerMeter` / `injectPngDpiChunk`）在 `renderPngExport`（网页端/桌面端唯一 PNG 导出入口）的 `canvas.toBlob` 后写入 `pHYs`（ppm=`round(dpi/0.0254)`、单位米、CRC32）；已含 `pHYs` 原地替换，异常输入原样返回。未改像素尺寸/Auto/留白/透明背景/渲染逻辑
- **NSIS 旧名迁移（已修复并实测）**：旧安装器把 `InstallLocation` 写成带外层引号的路径，导致 `IfFileExists "$R8\uninstall.exe"` 恒失败。修复：先剥离首尾引号，`_?=$R8` 保持末位无引号；卸载后检查旧 `tikz-editor.exe` 是否消失，仅在成功时清理旧快捷方式/卸载键/残留卸载器目录，失败则保留供手动处理
- **残余品牌文字（已修复）**：`apps/desktop/index.html` 标题、`scripts/portable-README.txt`、`windows/update-checks.nsh` / `.wxs` 更新为 `Zh TikZ Editor`。NSIS 仍会显示自动更新勾选页（updater 已禁用），小程序改进留作待办
- **当前已安装版本**：`%LOCALAPPDATA%\Zh TikZ Editor\`（v1.3.1，新名称/新图标）；桌面/开始菜单快捷方式指向新 exe，IconLocation=`,0`
- **本机另有更早的旧安装**：`D:\TikZ Editor`（上游名、旧图标）仍在，按"不卸载其他软件"保留；其进程窗口标题为 `TikZ Editor`，勿与本 fork 混淆
- **产物（`artifacts/desktop/`，gitignored）**：
  - `Zh TikZ Editor_1.3.1_x64-setup.exe`（15,214,224 B）
  - `ZhTikZEditor-1.3.1-portable.exe`（29,215,744 B）
  - 上一版备份 `backup-v1.3.0/`（1.3.0 setup + portable）、更早 `backup-v4.1-old-name/`（旧名 setup/msi/portable）
  - 真实导出样例 `app-export-600dpi.png`（196,879 B）
- **用户配置备份**：`artifacts/backup/2026-12-07-pre-1.3.1/`（appdata / localappdata，377 文件）
- **保留物**：编译缓存 `apps/desktop/src-tauri/target/`、`node_modules/` 保留未清理；stash 保留未动
- **已知幽灵差异（勿提交、勿恢复）**：4 个 grammar + 2 个 generated-preview 文件；本轮提交均未包含
- 分支状态：`research`，本轮提交已推送；`.trae/` 未跟踪且不提交

## 阶段 4.2 收尾验收结果（2026-12-07，全部实测）

| 验收项 | 结果 | 证据 |
|---|---|---|
| 提交与推送 | ✅ | `46372de3 feat: rename to Zh TikZ Editor and replace app icons`（34 文件），`5dfeffa0..46372de3` 已推送 origin/research |
| NSIS 安装包 / 便携版构建 | ✅ | 产物见上；setup 与 portable 文件版本信息均为 `Zh TikZ Editor` 1.3.0 |
| 新版安装与名称 | ✅ | `%LOCALAPPDATA%\Zh TikZ Editor\`、桌面/开始菜单 `Zh TikZ Editor.lnk`、卸载键 `Zh TikZ Editor` 均正确创建 |
| 旧名静默迁移 | ❌ 安装器内未生效（阶段 4.3 已修复并实测） | 安装后旧目录/exe/快捷方式/卸载键残留，随后手动卸载完成清理。独立源码审查发现，旧安装器把带引号的路径写入 `InstallLocation`，迁移直接拼接后会在 `IfFileExists` 处跳过，且未检查卸载退出码。修复与复测见 §阶段 4.3 验收结果。 |
| 用户配置 / 最近文件 / 绘图文件 | ✅ | `recent-files.json` 与备份逐字节一致（4 条）；4 个文件均存在；标签页与画布正常恢复；localStorage 设置保留（中文、autoPaddingPt=3、workspace v4） |
| 窗口标题 / 任务栏 | ✅ | Win32 MainWindowTitle = `Zh TikZ Editor`，进程路径指向新目录 |
| 图标（exe/快捷方式/窗口） | ✅ | exe 图标为新个人图标；快捷方式指向新 exe 且 IconLocation 为 `,0`；窗口自定义标题栏左上角为新图标；任务栏无固定项 |
| About 对话框 | ⚠️ Windows 无入口 | 上游设计仅 Web 端模态与 macOS 原生面板；源码中 AboutModal 名称与图标已更新，Windows 桌面端无实际可打开项（未增改 UI） |
| 回退备份 | ✅ | 上一版安装包与用户配置备份见上 |
| 范围约束 | ✅ | 未构建 MSI、未全量测试、未重复安装卸载、未增功能 |

## 阶段 4.3 验收结果（2026-12-07，开发 + 安装 + 真实导出）

| 验收项 | 结果 | 证据 |
|---|---|---|
| 定位 | ✅ | 共享 PNG 导出入口 `renderPngExport` 未写入用户所选 DPI；Canvas 编码结果可能缺少分辨率信息或带默认分辨率，因此需插入或替换 `pHYs`，不能一概认为所有浏览器都不写该块 |
| 实现 | ✅ | 新增 `png-dpi-metadata.ts`，在 `toBlob` 后写入 `pHYs`（pixels-per-metre = `round(dpi/0.0254)`、单位=米、CRC32 正确）；已含 `pHYs` 则替换，非法输入降级 |
| 96 DPI | ✅ | ppm=3780，System.Drawing 读回 96.01 DPI |
| 300 DPI | ✅ | ppm=11811，System.Drawing 读回 300.00 DPI |
| 600 DPI | ✅ | ppm=23622，System.Drawing 读回 600.00 DPI |
| 1200 DPI | ✅ | ppm=47244，System.Drawing 读回 1200.00 DPI |
| 物理尺寸一致性（模拟） | ✅ | 独立审查补强测试，经共享导出函数及模拟 Canvas 生成 PNG，从 IHDR 和 pHYs 读回，96/300/600/1200 DPI 的宽高符合 viewBox/72 英寸及取整误差界限 |
| **真实 WebView2 导出（v1.3.1 安装版）** | ✅ | 菜单 → 导出 → PNG，DPI 设为 600，实际保存 `app-export-600dpi.png`：5036×1597 px；pHYs 长 9、ppmX=ppmY=23622、单位 1；CRC 实测 `0x14944341` 与计算值一致；System.Drawing 读回 **599.9988 DPI**；物理尺寸 21.32×6.76 cm，与源图范围 604.3×191.6 pt（=21.32×6.76 cm）一致 |
| **Word 实际插图效果** | ⚠️ 未验收 | 由用户人工插入 Word 确认，不得由本记录标记为通过 |
| 无回归 | ✅ | `test/png-export.spec.ts` + `export-cancellation/ownership/surface-lifecycle` 共 37 项通过；eslint、tsc 通过（本轮未重跑，沿用既有结果） |
| NSIS 旧名迁移 | ✅ | 先安装旧名 1.3.0（复现带引号 `InstallLocation`），再安装 1.3.1：旧目录/exe/快捷方式/卸载键全部移除，新名安装完整，`recent-files.json` 5 条保留 |
| 安装后配置保留 | ✅ | 界面仍为中文；LevelDB 中 `language=zh`、`uiFontSizePx=14`、`workspaceVersion=4`、`autoPaddingPt` 键存在；最近 5 条路径与备份一致 |
| 范围约束 | ✅ | 未改像素尺寸计算/Auto/留白/透明背景/渲染逻辑；未引入新依赖；未全量测试；未构建 MSI |

独立审查修复了异常块长度造成的越界或覆盖，以及编码完成后画布释放延迟。DPI 及画布生命周期两份测试共 30 项通过，改动文件 ESLint 与 tsc 主编译检查通过。

### （历史快照）阶段 4.3 独立审查交接结论（提交前）

> 以下为提交/构建前的审查记录，保留以说明决策依据。实际已于本轮完成提交（`33abf78e`）、1.3.1 构建、安装迁移与真实导出验证，结果以上文验收表为准。

- **TRAE 原实现**：正常导出路径的思路与换算、单位、CRC、共享入口接线正确；不是完全无缺陷。独立审查补齐块边界/结构检查，防止错误长度导致越界或覆盖相邻块，并把画布释放提前到元数据读取之前。
- **代码与测试范围**：修改 `packages/app/src/ui/export-commands.ts`；新增 `packages/app/src/ui/png-dpi-metadata.ts`、`test/png-export-dpi.spec.ts`。CRC 测试改用 Node zlib 独立校验；物理尺寸测试经过共享导出函数与模拟 Canvas，从返回 PNG 的 IHDR/pHYs 验证，替代仅公式推算。未修改现有生命周期测试文件。
- **已完成验证（沿用既有记录，本次未重跑）**：TRAE 初版 DPI 测试 16 项；PNG/取消/所有权/生命周期回归 37 项；独立审查后 DPI 测试 25 项 + 生命周期 5 项，共 30 项通过。两批含重叠测试，不应相加为独立用例总数。改动文件 ESLint、tsc 主编译通过；不等于完整 `npm run typecheck` 或全量测试通过。四个 1×1 样例的 System.Drawing DPI 读回正常，不证明真实插图效果。
- **当前 Git 清单**：已跟踪未暂存 3 个文件：`export-commands.ts`、`research/STATUS.md`、`research/fork-notes.md`；未跟踪：上述 2 个新增代码/测试文件，以及 `.trae/rules/git-commit-message.md`（工具规则占位文件，不属于本次功能，默认不纳入提交）。暂存区为空，stash 保留，验证 PNG 位于忽略的 `artifacts/`。
- **提交条件**：本阶段代码与针对性验证已具备提交准备条件；等待用户明确授权，届时仅纳入上述 3 个代码/测试文件和 2 份交接文档。本次收尾实际只编辑这 2 份文档。
- **构建条件**：可在用户授权后进入构建验证，但阶段 4.3 尚无构建成功证据。NSIS 迁移及品牌待办继续暂缓，不能把本次 PNG 审查视为安装器已通过；是否先处理须由用户确定。
- **安装条件与风险**：目前没有包含 4.3 的新安装包，不能宣称可直接安装验收完成。真实 WebView2 导出及 Word 插图物理尺寸需新构建后验证。元数据注入异常时仍回退原 PNG，导出可继续但所选 DPI 可能未写入；整数 ppm 与像素向上取整存在微小尺寸误差。依赖安全及其他历史待办未解决，也未扩大范围处理。

## 后续待办（暂不修复，按需处理）

> 本轮已解决（不再列为待办）：NSIS 旧名迁移（带引号 `InstallLocation`）、残余品牌文字（index.html / portable README / NSIS 文案）、版本统一 1.3.1。

| # | 待办 | 说明 | 触发时机 |
|---|---|---|---|
| 1 | 依赖安全问题 | jspdf（critical）、pdfjs-dist（high）、svgo（high）、mathlive（moderate）；受"不升级依赖"约束暂缓 | 正式发布前评估 |
| 2 | coordinate typing guard Windows 路径 bug | 1 行工具链修复（路径分隔符归一化），尚未实施 | 用户确认后 |
| 3 | Windows 无 About 入口 | 上游设计仅 Web 模态 + macOS 原生面板；如需 Windows 入口再实现 | 用户明确要求时 |
| 4 | `D:\TikZ Editor` 旧安装 | 更早上游名安装及其快捷方式；按"不卸载其他软件"保留 | 用户自行决定 |
| 5 | NSIS 自动更新勾选页 | updater 已禁用，但安装器仍显示该页；可在下次打包时跳过，非功能缺陷 | 下次打包时 |
| 6 | 便携版运行未验证（1.3.1） | 仅构建成功，未运行；数据目录行为待确认 | 用户需要时 |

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
6. **UIA 操作 WebView2 原生保存对话框**：文件名控件是 Pane（AutomationId 1001），不支持 `ValuePattern`；中文输入法下 `SendKeys` 会把数字/点号转为全角（`600.dpi` → `。`）。可靠做法：鼠标点击文件名框 → `Ctrl+A` → `Set-Clipboard` 写入完整路径 → `Ctrl+V` → `Enter`。长路径可直接粘贴，无需逐字符输入。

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

## 阶段 3 验收结果（2026-12-07，全部实测）

| 验收项 | 结果 | 证据 |
|---|---|---|
| Rust 编译 + NSIS 打包 | ✅ | `npm run build:desktop` exit 0；产物 14.2 MB 安装包 |
| NSIS 安装 / 开始菜单 / 文件名 | ✅ | 安装目录、快捷方式、卸载注册表均为 `Zhaoning TikZ Editor` |
| 卸载 | ✅ | 静默卸载后安装目录/快捷方式/卸载注册表项清除；**用户配置保留**；重装恢复正常 |
| 配置隔离 | ✅ | `%APPDATA%\com.zhaoning.tikzeditor\` 独立创建（recent-files.json 等）；与上游 `com.tikz.editor` 完全分离（本机无上游安装，未受影响） |
| .tikz 文件关联 + 双击打开 | ✅ | 注册表 `TikZ Source` → 本版 exe；双击后 single-instance 转发正常、文件进入 recent-files 并显示为选中标签页 |
| 更新器禁用 | ✅ | 文件菜单无"检查更新"；设置面板无"自动检查更新"；运行进程**零 TCP 连接**（无 tikz.dev 请求） |
| 中文界面（附加） | ✅ | UIA 实测：菜单栏/工具栏/dock 面板/设置面板全中文；界面语言=简体中文（系统探测生效）；Windows 桌面字号默认 12px 生效 |
| portable exe | ⚠️ 构建成功，运行验证待手动 | 构建 exit 0；验证命令被审批器拦截（技术错误），手动步骤见下 |

**重要修复（阶段 1 遗留 bug）**：安装后启动即 panic 101 `PluginInitialization("updater", "invalid type: null, expected struct Config")`——阶段 1 删除了 tauri.conf.json 的 `plugins.updater` 配置块但 lib.rs 仍注册插件。修复：删除 `lib.rs` 中 `tauri_plugin_updater::init()` 注册行（Cargo 依赖保留）。mock 测试无法覆盖真实 Rust 插件初始化，此项只有实际运行才能暴露。

**portable 手动验证步骤**（审批器拦截自动验证）：
1. 新建独立文件夹（如 `桌面\TikZPortable`），复制 `artifacts\desktop\ZhaoningTikZEditor-1.3.0-portable.exe` 进去
2. 双击运行，预期正常启动、中文界面
3. 预期 exe 旁自动生成 `tikz-editor-data` 便携数据目录

**本阶段环境经验（后续构建必读）**：
- Rust 工具链：官方源过慢，经 `RUSTUP_DIST_SERVER`/`RUSTUP_UPDATE_ROOT` 指向 **rsproxy.cn** 进程级环境变量完成安装（stable-msvc 1.100.1）；未改全局配置
- cargo 拉取：走系统代理 `HTTP(S)_PROXY=http://127.0.0.1:7896` + `CARGO_NET_GIT_FETCH_WITH_CLI=true`（git 依赖 fetch 必须）；全部进程级设置
- **Tauri 构建必须沙箱外执行**：需写 `%LOCALAPPDATA%\tauri`（资源下载/缓存），沙箱内必然失败
- **shell 进程树清理会杀掉 Start-Process 启动的应用**：验证桌面应用须用 `Invoke-CimMethod Win32_Process.Create`（WMI）启动以脱离进程树；此前误判为"应用自动退出"
- Computer Use 操作本应用：先 UIA 观察（截图易超时），菜单用同 Exec 内 observe→click；设置面板快捷键 `Ctrl+,` 最可靠
- 自动审批器存在偶发解析失败（`invalid character 'è'`），与命令内容无关；被拦时提供手动步骤，不绕过

## 遗留事项（阶段 3 收尾，用户确认）

- **便携版运行未验证**：构建成功但运行验证由用户后续手动完成（步骤见上）；`tikz-editor-data` 数据目录行为待确认
- **已知安全问题（未处理，发布前必办）**：fork-notes §6.1 记录的 4 项运行时依赖漏洞——jspdf（critical，PDF 导出）、pdfjs-dist（high）、svgo（high）、mathlive（moderate）；按约束当前不升级，正式发布前评估并补针对性回归
- 阶段 3 后暂停开发，后续按实际使用需求增量优化；不自动进入阶段 4

## 上游同步提醒

接线点清单与流程见 fork-notes.md §上游同步注意事项。合并后必跑：tsc 主编译 + lint 替代命令 + test:capabilities + 针对性测试。
