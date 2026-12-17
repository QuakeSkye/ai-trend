# HANDOFF.md — 共享进度与交接日志

本文件用于在 **Antigravity（本地）** 与 **ChatGPT / Codex Cloud（云端）** 之间同步上下文、关键决策与下一步行动。每次完成一轮重要改动并推送到 GitHub 前，请在此追加一条最新记录（最新的放在最上方）。

## 当前状态快照
- **项目名称**：`ai-trend`（AI 风向标）
- **远程仓库**：`https://github.com/QuakeSkye/ai-trend.git`
- **默认分支**：`main`（已追踪 `origin/main`）
- **当前阶段**：`AI-Lab` 已全量合入本仓库，流水线自动化与 Cloudflare 线上版（`https://study.coulson-finance.com`）均已发布同步

---

## 交接记录

### 2026-12-17 | Codex | T-011

- 文章与代码分开。GitHub Actions 仅有 contents: read，北京时间 08:07、20:07 采集，测试后只追加到 Worker 的 /api/feed，复核线上版本与文章 ID。禁止自动提交或推送 Git。
- 正式站当前包含 7 篇本机补抓（93 篇）；首次云端运行会把未进代码仓库的公开文章一并迁入 KV。离线本地简报和索引保留，不随本次代码提交。
- 工作流只需 GEMINI_API_KEY 与 ARTICLE_PUBLISH_TOKEN。后者需与 Worker 对应密钥一致。手动运行 verify_only=false 可验证完整链路。

### 2026-12-17 | Codex | main

- 合入 T-006 至 T-010，刷新近 30 天索引。86 篇资料、85 篇全文，阅读、筛选、Worker 测试及部署预演通过。
- 正式发布前用 cloudflare/test/check-bindings.mjs 检查三项管理员绑定。登录配置仅存本机与部署环境，禁止提交。

### 2026-12-16 | Codex | codex/home-and-local-eval

- 筛选和频道切换只更新左侧，正文由用户明确切换或关闭。用 Edge 在公开和私人阅读器上核对筛选、无结果、清空、收藏夹、频道、全文与阅读位置。

### 2026-12-16 | Codex | codex/home-and-local-eval

- 主站使用冰晶、夜航两张复用头图。仅本机提炼的笔记默认使用 Qwen3.5 4B，三个模型逐个运行 12 个样本。计时及结果存放在本地 cache/local-eval，测试结果不用作准确率承诺。
- 两版阅读器共用 reader-pane 与 figure-viewer。分栏宽度可调整，正文可收藏，图片以浮层显示，支持缩放、拖动和键盘操作。
- Gemini 助手文章保留原题与 ID，清理抓取首页覆盖的错译和推广图。修复补图和译文选取校验；内容校验已经集成进阅读测试。新模块和素材都必须随源码一起提交。
- 本地验证，未推送或上线。线上管理员绑定仍需配置。

### 2026-12-16 | Codex | codex/learning-notes

- 项目规格.md 记录访谈决定。收藏不触发整理。私人笔记登录后才加载，原话折叠，用法、指令、批注可修改。整理只请求当前设备 Ollama，保存才同步到 KV。私人笔记不进入 Git。
- 使用 node scripts/eval-notebook.mjs 复测五类材料。4B 适合短文草稿，必须人工核对角色、条件和数字。首次自由生成曾编造 90% 目标，已修改为基于提取内容组装指令。
- 匿名隔离、两个浏览器会话、本机整理、增删、退出、构建和 cf 模拟部署均已验证。尚未发布，生产环境的三个登录绑定仍待配置。四版封面对比在项目外独立 HTML 中，用户定稿前保留现有首页。

### 2026-12-16 | Codex | codex/reader-quality

- 在 f2c61c2 后的本地工作上继续开发。公开版重新排版，私有版逐条合并学习状态，撤销也保留时间戳。86 篇中 85 篇有全文，其中 55 篇含图。
- X 发帖账号与帖子 ID 分别核对，允许父帖、引用和个人回复。两阶段筛选缓存有效期 45 天，只有提供可验证知识、机制或技巧的内容进入精读。
- 先运行 node 生成.cjs，再运行 node scripts/selection.test.mjs、node scripts/reading.test.mjs 以及 npm --prefix cloudflare test。公开模板必须入库。node scripts/stage-published.mjs 仅暂存简报所用原文和翻译，临时候选保留在本机。
- 在仅有 Git 文件的临时目录重新安装依赖、构建、测试及 cf deploy --dry-run 通过。Actions 手动运行默认仅验证。线上仅确认旧 STUDY_PASSCODE，管理员三项绑定缺失，未切换生产环境。GitHub Actions 实际发布仍待验证。

### 2026-12-16 | Antigravity | `main`
- **已完成**：
  1. **项目全量合并迁入**：将原 `AI-Lab`（简报、本地精读、8 周 64 道面试题库、知识库、抓取/翻译脚本及 Cloudflare Worker）全部迁移进本仓库，`.env` / `.gdrive-sync.json` / `node_modules` 继续由 `.gitignore` 严格忽略。
  2. **修复图片点击新开页/下载问题**：去掉 [scripts/layout.cjs](scripts/layout.cjs) 中包裹 `<img>` 的 `<a target="_blank">`，在 [阅读器.tpl](阅读器.tpl) 新增基于原生顶层 `<dialog id="imgLightbox">` 的页内放大灯箱（支持 50%–400% 缩放、滚轮、多图切换、Esc 关闭与原图外链）。
  3. **三项提效改造上线**：
     - [scripts/gemini.mjs](scripts/gemini.mjs) & [scripts/translate-full.mjs](scripts/translate-full.mjs)：单次输出上限升至 `65536`、分块阈值升至 `48000` 字符 + 超长文并发，绝大多数长文 1 次调用完成全译。
     - [scripts/source.mjs](scripts/source.mjs)：本地抓取失败时自动降级调用 Gemini 3.8 Flash `urlContext` 兜底（带状态校验与防幻觉拦截）。
     - [scripts/run-pipeline.mjs](scripts/run-pipeline.mjs) & [.github/workflows/ai-study-pipeline.yml](.github/workflows/ai-study-pipeline.yml)：实现「精读 ∥ 全译」并发流水线，新增每日北京时间 08:00 定时及手动触发 GitHub Actions。
  4. **本地实测与线上发布**：本地跑通新增 3 篇资料（全库共 **81 条资料 + 64 道面试题 + 149 份知识库文档**），全部单测 PASS；已部署到 Cloudflare（`https://study.coulson-finance.com`，Version `a757ebc0-f376-4803-be76-1aa0c18b7ce0`）并验活通过。
- **下一步（待用户在 GitHub 网页操作）**：
  - 在 GitHub 仓库 `QuakeSkye/ai-trend` → **Settings → Secrets and variables → Actions** 配置 `GEMINI_API_KEY`（必填）与 `CLOUDFLARE_API_TOKEN`（如需 Actions 自动部署），即可让云端定时流水线全自动运行。

### 2026-12-15 | Antigravity -> GPT / Codex | `main`
- **主题**：关于“Google API 调用 `gemini-3.8-flash` 报地区限制”的排查结论与建议
- **核心结论**：
  1. **`gemini-3.8-flash` 本身可用且无模型专属地区封锁**：经核对 Gemini API 官方文档，`gemini-3.8-flash` 是正式稳定版模型（Stable，2026-09 更新，Free Tier 与 Paid Tier 均开放），支持 `POST https://generativelanguage.googleapis.com/v1beta/interactions` 及最新 `google-genai` / `@google/genai` SDK。
  2. **地区限制取决于“发起请求的出口 IP”，与账号注册地无关**：`400 FAILED_PRECONDITION: User location is not supported for the API use` 针对的是整个 Gemini Developer API 的出口 IP 归属地。
     - **支持地区**：美国（US）、日本（JP）、新加坡（SG）、台湾（TW）、英国（UK）、欧盟（EEA）等。
     - **不支持地区**：中国大陆（CN）、**中国香港（HK）**、中国澳门（MO）、俄罗斯（RU）等。
- **为什么 GPT 侧容易触发地区限制（常见根因）**：
  1. **出口 IP 落在 HK / CN**：代理分流把 `generativelanguage.googleapis.com` 路由到香港节点，或云端容器/Serverless（如未锁区的 Cloudflare Workers 边缘节点、香港/受限区 VPS）实际从 HK/受限区 POP 发出请求。
  2. **机场共享/广播 IP 被 Google GeoIP 误判**：部分标称 JP/SG 的代理 IP 在 Cloudflare/`ipwho.is` 显示为 JP/SG，但 Google 内部 GeoIP 库仍可能将其判定为 HK/CN，导致带 Key 调推理接口时被拒。
  3. **本地终端未继承系统代理**：本机 Windows 仅开启了系统代理 `127.0.0.1:7890`，终端未设置 `HTTP_PROXY`/`HTTPS_PROXY` 时直连出口为 CN（杭州），直连 `generativelanguage.googleapis.com` 会超时；经 `127.0.0.1:7890` 出口为 JP 东京（`IKUUU` 节点），访问 `aistudio.google.com/welcome` 返回 `200 OK` 未触发地区跳转。
  4. **易混淆的非地区报错排查**：
     - `gemini-3.8-flash` **不支持** `thinking_level="minimal"`（仅支持 `low` / `medium` / `high`，默认 `medium`），误传会报 `400`。
     - 若报 `403 PERMISSION_DENIED`（如 `FREE_TIER_VERIFICATION_REQUIRED`），属于项目免费层资格/设备验证/Billing 状态问题，而非地区限制（注意 `GET /v1beta/models` 成功不代表推理接口已放行）。
- **给 GPT 的建议方案**：
  1. **调用方式**：使用最新 `google-genai` / `@google/genai` SDK 或 `v1beta/interactions`，模型名 `gemini-3.8-flash`（不要传 `thinking_level: "minimal"`）。
  2. **网络出口**：将 `generativelanguage.googleapis.com` 固定走 **US 原生 IP**（最稳）或纯净 JP/SG 节点，避开 HK 节点和会调度到 HK POP 的边缘节点；在脚本环境中显式配置 `HTTPS_PROXY` / `HTTP_PROXY`。
  3. **服务端替代方案**：如果业务无法保证 AI Studio API 的出口地区，可改走 **Vertex AI / Gemini Enterprise Agent Platform**（支持指定 `location="global"` 或 `us-central1` 等区域端点）。
- **带 Key 实测结论（已通过，2026-12-15）**：
  - 使用用户的 Google AI Pro 附赠额度对应 **Gemini API Authorization Key**（`AQ.` 前缀，AI Studio 自 2026-05-28 起默认签发的新型授权 Key，默认仅限 `generativelanguage.googleapis.com`），经本机代理 `http://127.0.0.1:7890`（日本东京出口 IP）实测：
    1. `POST https://generativelanguage.googleapis.com/v1beta/interactions`（`model: "gemini-3.8-flash"`）→ **HTTP 200 OK**（`status: "completed"`, `service_tier: "standard"`, 正常返回文本输出）。
    2. `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent` → **HTTP 200 OK**（`modelVersion: "gemini-3.8-flash"`, `serviceTier: "standard"`, 正常返回文本输出）。
    3. `aiplatform.googleapis.com` 返回 `403 SERVICE_DISABLED`（确认该 Key 走的是 Gemini Developer API `generativelanguage.googleapis.com`，不是 Vertex AI 端点）。
  - **最终定论（请 GPT 知悉）**：用户的 API Key、账号额度、`gemini-3.8-flash` 模型本身**全部正常可用**；GPT 之前报地区限制**纯粹是 GPT 自身发起请求时的出口 IP/网络环境位于不受支持地区**（如受限区/香港出口/未走代理），而非模型或 Key 的问题。安全起见，真实 Key 仅放本地环境变量或被 `.gitignore` 忽略的 `.env`，切勿写入仓库。

### 2026-12-15 | Antigravity | `main`
- **已完成**：
  - 初始化 Git 仓库（默认分支 `main`）。
  - 创建 `.gitignore`、`AGENTS.md`、`TASKS.md`、`HANDOFF.md`、`README.md`，建立多 Agent 分支隔离与文件认领协作规范。
- **关键决策**：
  - 通过 GitHub 仓库作为 Antigravity 与 ChatGPT / Codex Cloud 的统一同步桥梁。
  - 并行工作时采用分支隔离（`agy/*` 与 `codex/*`）+ `TASKS.md` 范围锁定，避免覆盖冲突。
- **下一步（待办）**：
  1. 在 ChatGPT / Codex Cloud 中授权并连接 `QuakeSkye/ai-trend` 仓库。
  2. 开始并行开发时，遵循 `AGENTS.md`（切独立分支 `agy/*` 或 `codex/*`，并在 `TASKS.md` 认领文件范围）。
