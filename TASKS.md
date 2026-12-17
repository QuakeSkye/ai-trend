# TASKS.md — 任务分工与文件锁定表

并行工作前，请先在此登记正在处理的任务及涉及的目录/文件范围，避免 Antigravity 与 GPT / Codex 同时修改同一文件造成合并冲突。

## 状态说明
- `TODO`：待认领
- `IN_PROGRESS`：进行中（已锁定对应文件范围）
- `REVIEW`：已提交 PR / 等待合并
- `DONE`：已合并至 `main`

## 任务列表

| ID | 任务描述 | 负责方 | 分支 | 涉及目录/文件（锁定范围） | 状态 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T-001 | 初始化 Git 仓库与多 Agent 协作文档 | Antigravity | `main` | `.gitignore`, `AGENTS.md`, `HANDOFF.md`, `TASKS.md`, `README.md` | `DONE` |
| T-002 | 绑定 GitHub 远程仓库 `QuakeSkye/ai-trend` 并推送初始提交 | User / Antigravity | `main` | 仓库远程配置 | `DONE` |
| T-003 | 在 ChatGPT / Codex Cloud 中连接该 GitHub 仓库 | User | - | ChatGPT GitHub 连接器 | `TODO` |
| T-004 | 排查 Gemini 3.8 Flash API 地区限制原因并同步说明给 GPT | Antigravity | `main` | `HANDOFF.md`, `TASKS.md` | `DONE` |
| T-005 | 全量迁入 `AI-Lab`、修复图片页内放大灯箱并落地 65K/`url_context`/GitHub Actions + 发布 Cloudflare | Antigravity | `main` | 全仓库（含 `阅读器.tpl`, `scripts/`, `.github/workflows/`, `cloudflare/`） | `DONE` |
| T-006 | 公开阅读页、进度同步、筛选缓存与部署验证 | Codex | codex/reader-quality | 模板、scripts、cloudflare、工作流 | DONE |
| T-007 | 阅读体验、笔记与项目规格 | Codex | codex/learning-notes | 阅读器模板、生成、笔记、测试、文档 | DONE |
| T-008 | 主站明暗设计与本机模型对照 | Codex | codex/home-and-local-eval | 公开阅读器、生成、模型评测、笔记 | DONE |
| T-010 | 左侧筛选与右侧阅读独立 | Codex | codex/home-and-local-eval | 两模板、分屏、回归测试 | DONE |
| T-009 | 分屏、正文收藏、图片查看和正文去噪 | Codex | codex/home-and-local-eval | 两模板、生成、阅读脚本、抽取、缓存与测试 | DONE |
| T-011 | 补抓内容和定时任务修复 | Codex | codex/daily-recovery | 工作流、简报、归档、定时脚本 | DONE |
