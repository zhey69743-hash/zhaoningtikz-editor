# zhaoningtikz-editor 开发状态快照（跨 AI 工具交接）

> 本文件是**当前状态快照**，供任意 AI 工具（Trae / Codex 等）快速接手。
> 历史决策与完整记录见 `research/fork-notes.md`；环境与协作规则见根 `AGENTS.md`。
> 每完成一个阶段更新本文件。

## 快照信息

- 更新时间：2026-12-07（阶段 4.3 独立审查完成，待确认提交/打包）
- 分支：`research`（origin = zhey69743-hash/zhaoningtikz-editor；upstream = DominikPeters/tikz-editor）
- 基准：上游 master `208bf5dd`，版本 1.3.0
- 已提交并推送：`17d9603d`（阶段 0）、`be982420`（阶段 1）、`01536090`（阶段 2）、`84db2cdb`（阶段 3）、`837c0600`（阶段 4.1）、`5dfeffa0`（阶段 4.1 文档）、`46372de3`（阶段 4.2 改名 + 图标）
- 基准标签：`research-v0.1.0`（个人科研使用基准版，指向阶段 4.2 收尾提交）
- 当前 HEAD 为 `4fc82ed0`（阶段 4.2 收尾文档），与本地 `origin/research` 及标签 `research-v0.1.0` 指向的提交一致；本次未 fetch，不代表远端实时状态

**当前状态：个人日常使用阶段，按需迭代。** 不主动增加功能或扩大开发范围。阶段 4.3（PNG 导出 DPI 元数据修复）的代码审查和针对性验证完成，尚未提交、构建或安装验收。本次仅整理交接文档，不重复测试，不打包；后续操作须用户明确要求。

## 当前进度

| 阶段 | 内容 | 状态 |
|---|---|---|
| 0 | 基线固化（检查、文档、审计） | 完成，已提交 |
| 1 | 应用身份（Zhaoning TikZ Editor / com.zhaoning.tikzeditor）+ 更新器禁用 | 完成，已提交 |
| 2 | 简体中文界面（自建 i18n，settings 加 language） | 完成，已提交；范围冻结，遗留项见 fork-notes §阶段 2 后续优化清单 |
| 3 | Windows 桌面构建与安装验证 | 完成，已提交（`84db2cdb`）并推送；验收结果见本文 §阶段 3 验收结果 |
| 4.1 | 科研绘图边界与留白优化（自动留白 18→3pt、可配置） | 完成，已提交（`837c0600`）并推送 |
| 4.2 | 应用更名为 **Zh TikZ Editor** + 个人专属图标 | 完成，已提交（`46372de3`）并推送；已打包安装，验收见 §阶段 4.2 收尾验收结果 |
| 4.3 | 修复 PNG 导出 DPI 元数据（写入 pHYs 分辨率） | 完成，待提交/打包；验收见 §阶段 4.3 验收结果 |
| — | **个人日常使用阶段（按需迭代）** | 基准标签 `research-v0.1.0`；待办见 §后续待办（暂不修复） |
| 4 | 科研绘图模板与默认样式 | 顺延，未开始（不主动启动） |
| 5 | 上游同步机制 | 顺延，未开始（不主动启动） |

> 路线图调整（用户指示）：阶段 2 后优先做 Windows 桌面端构建与安装验证（原阶段 4），原阶段 3 模板与阶段 5 上游同步顺延。实用优先、适度开发，不追求过度完善。

## 工作区状态（阶段 4.3 后）

- **阶段 4.3 PNG 导出 DPI 元数据**：新增 `packages/app/src/ui/png-dpi-metadata.ts`（纯函数：`crc32` / `dpiToPixelsPerMeter` / `injectPngDpiChunk`）；在 `renderPngExport`（网页端/桌面端唯一 PNG 导出入口）的 `canvas.toBlob` 后写入 `pHYs` chunk（像素/米 = `round(dpi/0.0254)`，单位米，正确 CRC32）；已含 `pHYs` 则原地替换、非法输入降级返回原字节，不破坏导出。未改像素尺寸/Auto/留白/透明背景/渲染逻辑，未引入新依赖
- **验证产物**：`artifacts/png-dpi-verification/export-{96,300,600,1200}dpi.png` 是 1×1 像素的元数据样例，System.Drawing 读回约 96.01/300/600/1200 DPI。共享导出路径的物理尺寸另由 `test/png-export-dpi.spec.ts` 用实际返回的 PNG 字节验证。
- **阶段 4.2 改名**：应用显示名统一为 `Zh TikZ Editor`（窗口标题/菜单/工具栏/About/网页端/桌面端/发布元数据/测试断言）；identifier、仓库名、配置目录、版本号保持不变
- **图标**：`icons/icon.ico` 已替换为用户提供图标（7 帧：16/24/32/48/64/128/256，32bpp）；`icons/icon.png` 由 ico 的 256 帧无损提取（macOS About 面板用）；`icon.icns` 未动（macOS 仍为旧图标，本次仅 Windows 范围）
- **当前已安装版本**：`%LOCALAPPDATA%\Zh TikZ Editor\`（新名 v1.3.0，新图标）；旧名 `Zhaoning TikZ Editor` 安装已清除（见验收结果），用户配置与最近文件保留
- **本机另有更早的旧安装**：`D:\TikZ Editor`（上游名 v1.3.0、旧图标）仍在，桌面/开始菜单各有其快捷方式；它不是本阶段迁移目标，按"不强制删除旧版"保留，待用户确认后手动卸载
- **PNG 导出一致性已验证**（阶段 4.1）：PNG 直接用 `svgResult.viewBox`（含 padding），像素尺寸 = viewBox × dpi/72；144 DPI 下 3pt → 6px 白边，18pt → 36px；core 渲染实测 0/1/3/18pt 的 viewBox 严格线性（每边 padding 精确）
- **产物（`artifacts/desktop/`，gitignored）**：`Zh TikZ Editor_1.3.0_x64-setup.exe`（15,162,324 B）、`ZhTikZEditor-1.3.0-portable.exe`（29,215,232 B），版本信息 product/description 均为 `Zh TikZ Editor`；上一版备份 `artifacts/desktop/backup-v4.1-old-name/`（旧名 setup/msi/portable）
- **用户配置备份**：`artifacts/backup/2026-12-07-pre-rename/`（appdata / localappdata / 旧快捷方式）
- **阶段 4.2 收尾（历史）**：仅更新文档并创建基准标签；当时未修改业务代码、未重新编译打包、未执行额外测试、未准备内测发布包。现有安装包不含阶段 4.3 修复。
- **保留物**：最新安装包/便携版/上一版备份见上；编译缓存 `apps/desktop/src-tauri/target/`、`node_modules/` 保留未清理；本机原版 `D:\TikZ Editor` 按要求保留，不卸载其他软件
- **下次构建待修**：① 规范化旧安装路径、检查卸载结果，并在用户开始安装后执行迁移，详见下方待办；② 统一 WebView2 文档标题及便携版说明；③ NSIS 安装器仍显示自动更新选项，建议在个人 fork 禁用 updater 的状态下跳过该页。
- **已知幽灵差异（历史，勿提交、勿恢复）**：4 个 grammar + 2 个 generated-preview 文件；本次 Git 状态未出现这些文件
- stash：`stash@{0}` 空 stash，保留不动

## 阶段 4.2 收尾验收结果（2026-12-07，全部实测）

| 验收项 | 结果 | 证据 |
|---|---|---|
| 提交与推送 | ✅ | `46372de3 feat: rename to Zh TikZ Editor and replace app icons`（34 文件），`5dfeffa0..46372de3` 已推送 origin/research |
| NSIS 安装包 / 便携版构建 | ✅ | 产物见上；setup 与 portable 文件版本信息均为 `Zh TikZ Editor` 1.3.0 |
| 新版安装与名称 | ✅ | `%LOCALAPPDATA%\Zh TikZ Editor\`、桌面/开始菜单 `Zh TikZ Editor.lnk`、卸载键 `Zh TikZ Editor` 均正确创建 |
| 旧名静默迁移 | ❌ 安装器内未生效 | 安装后旧目录/exe/快捷方式/卸载键残留，随后手动卸载完成清理。独立源码审查发现，旧安装器把带引号的路径写入 `InstallLocation`，迁移直接拼接后会在 `IfFileExists` 处跳过，且未检查卸载退出码。 |
| 用户配置 / 最近文件 / 绘图文件 | ✅ | `recent-files.json` 与备份逐字节一致（4 条）；4 个文件均存在；标签页与画布正常恢复；localStorage 设置保留（中文、autoPaddingPt=3、workspace v4） |
| 窗口标题 / 任务栏 | ✅ | Win32 MainWindowTitle = `Zh TikZ Editor`，进程路径指向新目录 |
| 图标（exe/快捷方式/窗口） | ✅ | exe 图标为新个人图标；快捷方式指向新 exe 且 IconLocation 为 `,0`；窗口自定义标题栏左上角为新图标；任务栏无固定项 |
| About 对话框 | ⚠️ Windows 无入口 | 上游设计仅 Web 端模态与 macOS 原生面板；源码中 AboutModal 名称与图标已更新，Windows 桌面端无实际可打开项（未增改 UI） |
| 回退备份 | ✅ | 上一版安装包与用户配置备份见上 |
| 范围约束 | ✅ | 未构建 MSI、未全量测试、未重复安装卸载、未增功能 |

## 阶段 4.3 验证记录（2026-12-07，安装验收尚未完成）

| 验收项 | 结果 | 证据 |
|---|---|---|
| 定位 | ✅ | 共享 PNG 导出入口 `renderPngExport` 未写入用户所选 DPI；Canvas 编码结果可能缺少分辨率信息或带默认分辨率，因此需插入或替换 `pHYs`，不能一概认为所有浏览器都不写该块 |
| 实现 | ✅ | 新增 `png-dpi-metadata.ts`，在 `toBlob` 后写入 `pHYs`（pixels-per-metre = `round(dpi/0.0254)`、单位=米、CRC32 正确）；已含 `pHYs` 则替换，非法输入降级 |
| 96 DPI | ✅ | ppm=3780，System.Drawing 读回 96.01 DPI |
| 300 DPI | ✅ | ppm=11811，System.Drawing 读回 300.00 DPI |
| 600 DPI | ✅ | ppm=23622，System.Drawing 读回 600.00 DPI |
| 1200 DPI | ✅ | ppm=47244，System.Drawing 读回 1200.00 DPI |
| 物理尺寸一致性 | ✅ | 独立审查补强测试，经共享导出函数及模拟 Canvas 生成 PNG，从 IHDR 和 pHYs 读回，96/300/600/1200 DPI 的宽高符合 viewBox/72 英寸及取整误差界限。真实 WebView2 保存和 Word 插图尺寸留待新版安装后验证。 |
| 无回归 | ✅ | `test/png-export.spec.ts` + `export-cancellation/ownership/surface-lifecycle` 共 37 项通过；eslint、tsc 通过 |
| 范围约束 | ✅ | 未改像素尺寸计算/Auto/留白/透明背景/渲染逻辑；未引入新依赖；未全量测试；未提交/打包 |

独立审查修复了异常块长度造成的越界或覆盖，以及编码完成后画布释放延迟。DPI 及画布生命周期两份测试共 30 项通过，改动文件 ESLint 与 tsc 主编译检查通过。

### 阶段 4.3 独立审查交接结论

- **TRAE 原实现**：正常导出路径的思路与换算、单位、CRC、共享入口接线正确；不是完全无缺陷。独立审查补齐块边界/结构检查，防止错误长度导致越界或覆盖相邻块，并把画布释放提前到元数据读取之前。
- **代码与测试范围**：修改 `packages/app/src/ui/export-commands.ts`；新增 `packages/app/src/ui/png-dpi-metadata.ts`、`test/png-export-dpi.spec.ts`。CRC 测试改用 Node zlib 独立校验；物理尺寸测试经过共享导出函数与模拟 Canvas，从返回 PNG 的 IHDR/pHYs 验证，替代仅公式推算。未修改现有生命周期测试文件。
- **已完成验证（沿用既有记录，本次未重跑）**：TRAE 初版 DPI 测试 16 项；PNG/取消/所有权/生命周期回归 37 项；独立审查后 DPI 测试 25 项 + 生命周期 5 项，共 30 项通过。两批含重叠测试，不应相加为独立用例总数。改动文件 ESLint、tsc 主编译通过；不等于完整 `npm run typecheck` 或全量测试通过。四个 1×1 样例的 System.Drawing DPI 读回正常，不证明真实插图效果。
- **当前 Git 清单**：已跟踪未暂存 3 个文件：`export-commands.ts`、`research/STATUS.md`、`research/fork-notes.md`；未跟踪：上述 2 个新增代码/测试文件，以及 `.trae/rules/git-commit-message.md`（工具规则占位文件，不属于本次功能，默认不纳入提交）。暂存区为空，stash 保留，验证 PNG 位于忽略的 `artifacts/`。
- **提交条件**：本阶段代码与针对性验证已具备提交准备条件；等待用户明确授权，届时仅纳入上述 3 个代码/测试文件和 2 份交接文档。本次收尾实际只编辑这 2 份文档。
- **构建条件**：可在用户授权后进入构建验证，但阶段 4.3 尚无构建成功证据。NSIS 迁移及品牌待办继续暂缓，不能把本次 PNG 审查视为安装器已通过；是否先处理须由用户确定。
- **安装条件与风险**：目前没有包含 4.3 的新安装包，不能宣称可直接安装验收完成。真实 WebView2 导出及 Word 插图物理尺寸需新构建后验证。元数据注入异常时仍回退原 PNG，导出可继续但所选 DPI 可能未写入；整数 ppm 与像素向上取整存在微小尺寸误差。依赖安全及其他历史待办未解决，也未扩大范围处理。

## 后续待办（暂不修复，按需处理）

| # | 待办 | 说明 | 触发时机 |
|---|---|---|---|
| 1 | NSIS 旧名迁移失败 | 去掉 `InstallLocation` 路径的外层引号，保留无引号的末尾参数 `_?=$R8`。进入实际安装后才启动旧卸载器，检查启动错误、退出码和旧 exe，成功后才清理旧卸载器和空目录。参见 [NSIS 命令行规范](https://nsis.sourceforge.io/Docs/Chapter3.html)。 | 下次打包前修复 |
| 2 | 残余品牌文字 | 更新 `apps/desktop/index.html` 标题及 `scripts/portable-README.txt` 的名称与手动更新说明。NSIS 的更新选择页建议在 updater 禁用期间跳过，MSI 同类文案在下一次 MSI 打包时核对。 | 下次打包前修复 |
| 3 | 依赖安全问题 | jspdf（critical）、pdfjs-dist（high）、svgo（high）、mathlive（moderate）；受"不升级依赖"约束暂缓 | 正式发布前评估 |
| 4 | coordinate typing guard Windows 路径 bug | 1 行工具链修复（路径分隔符归一化），尚未实施 | 用户确认后 |
| 5 | Windows 无 About 入口 | 上游设计仅 Web 模态 + macOS 原生面板；如需 Windows 入口再实现 | 用户明确要求时 |
| 6 | `D:\TikZ Editor` 旧安装 | 更早上游名安装及其快捷方式；按"不卸载其他软件"保留 | 用户自行决定 |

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
