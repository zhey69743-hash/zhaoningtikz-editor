# zhaoningtikz-editor 开发状态快照（跨 AI 工具交接）

> 本文件是**当前状态快照**，供任意 AI 工具（Trae / Codex 等）快速接手。
> 历史决策与完整记录见 `research/fork-notes.md`；环境与协作规则见根 `AGENTS.md`。
> 每完成一个阶段更新本文件。

## 快照信息

- 更新时间：2026-12-07（阶段 4.2 改名 Zh TikZ Editor + 图标替换完成，待打包）
- 分支：`research`（origin = zhey69743-hash/zhaoningtikz-editor；upstream = DominikPeters/tikz-editor）
- 基准：上游 master `208bf5dd`，版本 1.3.0
- 已提交并推送：`17d9603d`（阶段 0）、`be982420`（阶段 1）、`01536090`（阶段 2）、`84db2cdb`（阶段 3）、`837c0600`（阶段 4.1）、`5dfeffa0`（阶段 4.1 文档）
- 当前 HEAD 与 origin/research 同步

## 当前进度

| 阶段 | 内容 | 状态 |
|---|---|---|
| 0 | 基线固化（检查、文档、审计） | 完成，已提交 |
| 1 | 应用身份（Zhaoning TikZ Editor / com.zhaoning.tikzeditor）+ 更新器禁用 | 完成，已提交 |
| 2 | 简体中文界面（自建 i18n，settings 加 language） | 完成，已提交；范围冻结，遗留项见 fork-notes §阶段 2 后续优化清单 |
| 3 | Windows 桌面构建与安装验证 | 完成，已提交（`84db2cdb`）并推送；验收结果见本文 §阶段 3 验收结果 |
| 4.1 | 科研绘图边界与留白优化（自动留白 18→3pt、可配置） | 完成，已提交（`837c0600`）并推送 |
| 4.2 | 应用更名为 **Zh TikZ Editor** + 个人专属图标 | 完成，待提交；待下次打包验证 |
| 4 | 科研绘图模板与默认样式 | 顺延，未开始 |
| 5 | 上游同步机制 | 顺延，未开始 |

> 路线图调整（用户指示）：阶段 2 后优先做 Windows 桌面端构建与安装验证（原阶段 4），原阶段 3 模板与阶段 5 上游同步顺延。实用优先、适度开发，不追求过度完善。

## 工作区状态（阶段 4.2 后，未提交）

- **阶段 4.2 改名**：应用显示名统一为 `Zh TikZ Editor`（窗口标题/菜单/工具栏/About/网页端/桌面端/发布元数据/测试断言）；identifier、仓库名、配置目录、版本号保持不变
- **图标**：`icons/icon.ico` 已替换为用户提供图标（7 帧：16/24/32/48/64/128/256，32bpp）；`icons/icon.png` 由 ico 的 256 帧无损提取（About 面板用）；`icon.icns` 未动（macOS 仍为旧图标，本次仅 Windows 范围）
- **NSIS 旧名迁移**：`windows/installer.nsi` `.onInit` 增加检测——若存在旧名安装（注册表 Uninstall\Zhaoning TikZ Editor 或 `%LOCALAPPDATA%\Zhaoning TikZ Editor\uninstall.exe`），静默卸载并清理旧快捷方式/卸载键，避免重复安装；配置目录 `com.zhaoning.tikzeditor` 不受卸载影响
- **待打包验证**（下次构建时）：安装包/快捷方式名称为 `Zh TikZ Editor`、旧名版本被静默移除、配置与最近文件保留、图标在快捷方式/任务栏/窗口/安装包一致
- **当前已安装版本**仍是旧名 `%LOCALAPPDATA%\Zhaoning TikZ Editor\`（未重新打包，属预期）
- **PNG 导出一致性已验证**（阶段 4.1）：PNG 直接用 `svgResult.viewBox`（含 padding），像素尺寸 = viewBox × dpi/72；144 DPI 下 3pt → 6px 白边，18pt → 36px；core 渲染实测 0/1/3/18pt 的 viewBox 严格线性（每边 padding 精确）
- **产物（`artifacts/desktop/`，gitignored）**：`Zhaoning TikZ Editor_1.3.0_x64-setup.exe` + `.msi`（阶段 4.1 构建，旧名）；便携版为阶段 3 构建。均待下次打包后被新名产物取代
- **已知幽灵差异（勿提交、勿恢复）**：4 个 grammar + 2 个 generated-preview 文件（纯 autocrlf 行尾，零内容差异）
- stash：`stash@{0}` 空 stash，保留不动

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
