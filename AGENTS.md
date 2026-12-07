# tikz-editor

WYSIWYG TikZ editor with a parser -> semantic scene graph -> SVG pipeline.

## Project Map
- `packages/core`: TikZ parser, AST, semantic evaluator, edit actions, capability matrix, SVG/render pipeline.
- `packages/app`: shared React editor UI, state, menus, platform abstractions, workspace/file sync.
- `apps/web`: browser shell for `@tikz-editor/app`, web platform adapter, Playwright e2e/profiling.
- `apps/desktop`: Tauri shell for `@tikz-editor/app`; local Tauri docs are in `tauri-docs/`.
- `apps/landing`: landing/marketing site.
- `pgf-docs`, `pgf-src`: untracked local PGF manual/source references for renderer behavior. Reference this frequently to make sure that app behavior conforms to PGF; do not guess about TikZ semantics.
- `pgfplots-docs`: untracked copy of the pgfplots manual sources (documentation only). pgfplots is GPL, so its support here is implemented from the manual and from TeX output only; see `design/pgfplots.md`. Do not open pgfplots implementation source (`*.code.tex`, `pgfplots*.sty`, its Lua files) anywhere on disk, including the TeX Live tree, and do not dump its macro definitions through `\meaning`, `\show` or TeX tracing. Do not commit manual examples as fixtures. PGF source in `pgf-src` remains fair game, and so are tikz-cd, tcolorbox and circuitikz (LPPL).

## Core Pipeline
- Parser: `packages/core/src/parser`
- Semantic evaluator: `packages/core/src/semantic`
- SVG backend: `packages/core/src/svg`
- End-to-end render API: `packages/core/src/render`

## Capabilities
Update these together when feature support changes:
`packages/core/src/capabilities/feature-ids.ts`,
`matrix.ts`, `registries.ts`.
Capability drift is guarded by `test/capabilities.spec.ts`.

## Common Commands
- `npm run typecheck`
- `npm run lint:prod`
- `npm test`
- `npm run test:capabilities`
- `npm run test:corpus`
- `npm run test:e2e`
- `npm run test:desktop:e2e`
- `npm run build`
- `npm run build:landing`
- `npm run build:desktop`

Use `npm run lint:prod` as the production lint gate. `npm run lint` is a noisy full-repo audit. Vitest does not support `--runInBand` here.

## Renderer Comparison
Use `npm run compare:renderers -- --input path/to/snippet.tex` for focused TeX-vs-editor checks. Use `npm run compare:pgf-docs -- --source-file ...` for PGF manual snippet galleries.

When fixing a bug, add a regression test where practical. For renderer changes,
compare against TeX and explain any changes to comparison tolerances. Report
which checks ran and any failures or incomplete checks.

Keep generated test and benchmark reports in the ignored `artifacts/` directory.
Run at most two heavy validation jobs at once, and finish builds before starting
comparison renderers.

## Profiling Scripts
Performance profiling scripts live in `apps/web/profiling/`, e.g.
```
npx playwright test --config profiling/playwright.config.ts profiling/profile-paper-drag.spec.ts
etc.
```

Set `TIKZ_PROFILE_VERBOSE=1` for verbose logging. Output `.cpuprofile` and `-report.json` files go to `apps/web/profiling/traces/`; use `scripts/analyze-cpuprofile.mjs` for analysis.

# My approach to git

I sometimes keep "dirty" files in the work tree, especially when they are draft changes, before committing them. Typically the request I make will not touch the same files. So you don't have to worry about changes already in the repo, and certainly there is no need to stop your work once you see such files, because the presence of these files is expected.

# Fork customization (zhaoningtikz-editor)

This working tree is the **zhaoningtikz-editor** personal fork of DominikPeters/tikz-editor
(rebranded "Zh TikZ Editor", identifier `com.zhaoning.tikzeditor`, upstream updater
disabled). It keeps the upstream architecture and MIT license; Dominik Peters remains the
author of the original work, `zhaoning` is the fork maintainer.

- **Start every session by reading `research/STATUS.md`** — current phase, workspace state,
  and Windows environment caveats. Full history and decisions live in `research/fork-notes.md`.
- **Current phase (2026-12-07)**: personal daily-use baseline tagged `research-v0.1.1`
  (version 1.3.1; `research-v0.1.0` is kept as the previous baseline). Work only from real
  user needs with minimal incremental changes; do not proactively add features or expand
  scope. Remaining follow-ups (dependency security, Windows coordinate guard, optional NSIS
  update page, portable runtime) are listed in `research/STATUS.md` §后续待办（暂不修复） and
  stay unfixed unless the user asks.
- **NSIS migration caveat**: installers built before 1.3.1 wrote a quoted `InstallLocation`
  registry value; `windows/installer.nsi` now strips outer quotes and verifies the legacy
  uninstaller removed the old executable before deleting shortcuts/uninstall keys. Keep that
  behavior when editing the NSIS template.
- **Windows caveats**: several npm scripts (single-quoted globs) and the coordinate typing
  guard fail on Windows; use the compatible verification commands in STATUS.md instead of
  treating those failures as regressions. `core.autocrlf=true` produces zero-content
  "phantom" diffs in generated grammar files — never commit or revert them.
- **Testing is incremental by policy**: run targeted vitest files for the code you touched;
  never default to the full suite, never run multiple build/test jobs in parallel (32GB RAM).
- **Hard constraints**: no dependency upgrades (including `npm audit fix`), no commit/push
  without explicit user approval, do not touch `.gitignore`, do not remove the stash, keep
  the upstream attribution (see AboutModal.tsx and `lib.rs` About panel).
- Four grammar files (`packages/lezer-*/src/grammar/tikz-parser*.ts`, `tex-parser*.ts`)
  may show line-ending-only modifications; they are expected and must stay out of commits.

