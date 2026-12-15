# ai-trend · AI 风向标

**AI 风向标** — 追踪前沿 AI 趋势、工具与工程实践的工作区，由 **Antigravity（本地）** 与 **ChatGPT / Codex Cloud（GitHub 云端）** 通过 Git 协同维护。

- **GitHub 仓库**：`https://github.com/QuakeSkye/ai-trend.git`

## 核心文件说明
- `AGENTS.md`：双方共同遵守的协作规则、分支策略与交接规范（Codex 与 Antigravity 均可直接读取）。
- `HANDOFF.md`：最新进度、架构决策与交接说明（每次推送前更新）。
- `TASKS.md`：并行任务看板与文件锁定表，防止双方同时改同一文件。

## 首次关联 GitHub 并推送

1. 配置本地 Git 提交者信息（如尚未配置）：
   ```powershell
   git config user.name "你的名字"
   git config user.email "你的GitHub邮箱"
   ```
2. 完成首次提交：
   ```powershell
   git commit -m "chore: initialize multi-agent workspace"
   ```
3. 关联远程仓库并推送：
   ```powershell
   git remote add origin https://github.com/QuakeSkye/ai-trend.git
   git push -u origin main
   ```
4. 在 ChatGPT / Codex 中连接该 GitHub 仓库，即可与本地 Antigravity 同步协作。

## 日常双端协作流程
- **本地（Antigravity）开始新任务前**：`git pull origin main`，切出 `agy/<任务名>` 分支并在 `TASKS.md` 登记；完成后更新 `HANDOFF.md` 并推送。
- **云端（ChatGPT / Codex）并行任务**：在 `codex/<任务名>` 分支或 PR 中开发并更新 `HANDOFF.md`；合并 PR 到 `main` 后，本地执行 `git pull origin main` 即可同步全部改动。
