# HANDOFF.md — 共享进度与交接日志

本文件用于在 **Antigravity（本地）** 与 **ChatGPT / Codex Cloud（云端）** 之间同步上下文、关键决策与下一步行动。每次完成一轮重要改动并推送到 GitHub 前，请在此追加一条最新记录（最新的放在最上方）。

## 当前状态快照
- **项目名称**：`ai-trend`（AI 风向标）
- **远程仓库**：`https://github.com/QuakeSkye/ai-trend.git`
- **默认分支**：`main`（已追踪 `origin/main`）
- **当前阶段**：首次提交已推送至 GitHub，等待在 ChatGPT / Codex Cloud 连接该仓库开始并行协作

---

## 交接记录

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
