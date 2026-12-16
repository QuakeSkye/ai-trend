# 同一个编程助手，哪些请求可以交给小模型？

2026-12-02  · 高信号工程 · 工程实现 · 立即采用

[vLLM Semantic Router 团队](https://vllm.ai/blog/2026-12-02-v0.5-vllm-sr-ariadne-release)

Ariadne v0.5 能区分主任务、子任务、压缩上下文和辅助请求。路由规则可将起标题交给小模型，工具连续失败时再升级。

路由记录能帮助复盘选择。模型价格低并不保证整项任务便宜，尤其要检查压缩信息丢失造成的返工。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 同一场对话并不只有用户看到的那次提问

一个编程助手可能先生成标题，再规划任务、让子助手调查、压缩历史记录，最后汇总回答。每一步都调用模型时，客户端看到的是一次任务，账单里却是一串性质不同的请求。

### Ariadne 先判断，再执行规则

这版语义路由器把请求的性质转成可供决策的信号。模型擅长识别“这一轮像不像压缩上下文”，业务规则则决定达到什么条件才允许切换模型。这样就可以把判断请求类型和执行成本策略分开。文章还把相关的路由证据和运行记录集中到同一次任务下查看。

### 为什么起标题与压缩历史不能视为同一种小活

标题不理想通常只影响显示。若压缩历史漏掉用户说过的“只改本地”，下一轮即使使用更强的模型，也可能在错误的前提上继续执行。这是一个说明取舍的例子。压缩文本短，不代表它对最终结果影响小。

### 某一轮单价更便宜，不代表整项任务更便宜

小模型重试多次、最后升级、让用户返工，都会增加总成本。运行记录的用处在于把这些切换串起来，查看最先出现错误的环节，而不只看到最终回答来自哪个模型。

### 延伸理解

先把低影响的辅助任务分出去，再用同一组真实任务比较成功率、最慢一批用户的完成时间以及每次合格交付的成本。若省下的只是请求单价，服务并未真正受益。

## 原文全译（含图）

## vLLM Semantic Router v0.5 Ariadne：路由全球智慧

每一个回答都始于一个决策：由哪个模型来回答、它需要多深入地思考，以及它被允许执行哪些操作。v0.5 Ariadne 将这一决策交付给单一模型，直接由路由器（Router）本身提供服务，并记录每一条路由路径——从单个 Prompt 到编程 Agent（智能体）的第 100 次工具调用均不遗漏。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/hero.png)


提示：只需一分钟即可体验：`curl -fsSL https://vllm-sr.ai/install.sh | bash`，在仪表板（Dashboard）中完成设置，然后运行 `vllm-sr connect claude-code`。

在迷宫中，阿里阿德涅之线（Ariadne's thread）是指引你找到归途的线索。被路由的请求同样需要这样一条线索：Router 提出了什么问题、哪个模型做出了回答、消耗了多少成本，以及是否存在更优的替代路由路径。自 v0.4 版本以来，来自 137 位贡献者的 1,339 次提交汇聚成了推动这一目标的四大举措。


![Figure 1: Ariadne in four moves.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/moves.png)


> 图注：Figure 1: Ariadne in four moves.

重要提示：Ariadne 是一个包含破坏性变更（breaking release）的版本。请参阅“从 v0.4 升级”。

## 1. 适用于所有评判的单一决策模型

你只需写下一个问题。单一决策模型便会返回对应的概率，规则据此进行路由。无需训练分类器，无需收集样本库：同一个模型即可负责响应路由信号（routing signals）、安全防护规则（guards）以及评判指令（judges）。


![Figure 2: Write a question, get probabilities, route on them.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/decision-model.png)


> 图注：Figure 2: Write a question, get probabilities, route on them.

- 类型化问题（Typed questions）：单选（choice）、是/否（yes/no）、评分（score）、集合（set）和文本片段（span），外加针对图像和视频的边界框（box）与跟踪框（track）。当某个问题被分配给一个无法回答它的模型时，配置将无法加载。

- 阶梯式模型体系：默认的 vela3-fast 运行在 CPU 上；Vela 3.0、3.1、Decision 3.0、Vela 2.0 和 Decision 2.0 则增加了对评分、图像和视频的支持。System One Auto 允许先由小模型作答，再由大模型接管复杂难题。

- 基于 schema v0.5 的扁平化配置：平铺的 recipes（路由配方）、定义在 `providers.models[]` 上的模型基本属性（model facts），并且每种算法要么是选择器（selector），要么是执行器（executor）。`escalate`（升级策略）取代了旧版的 `confidence` 和 `cascade` 算法。

关于每种问题类型和模型的详细信息，请参阅 System One 概览。

## 2. 专为编程 Agent 打造的统一网关

编程 Agent 在单个任务中会发起数百次模型调用：包括主循环、子智能体（subagents）、上下文压缩（compactions）、标题生成和审批评审（approval reviews）。`vllm-sr connect` 只需一条命令即可将 Claude Code、Codex 或 Pi 接入 Router：它会自动配置网关、密钥、子智能体别名和上下文窗口，支持通过 `--dry-run` 预览所有更改，并可通过 `--undo` 进行回滚。`--check` 会驱动测试工具套件（harness）完整穿透网关执行一次，并汇报每个步骤的状态。


![Figure 3: One command per harness, checked end to end.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/connect.png)


> 图注：Figure 3: One command per harness, checked end to end.

- 支持使用个人登录凭证或 API 密钥。基于 Claude 登录认证的 Claude Code 以及基于 ChatGPT 登录认证的 Codex 均可通过该网关进行路由，并与配置了密钥的模型及本地模型共享同一个资源池。

- 支持跨 Agent 任务移交。`--delegate` 允许 Claude Code 将任务移交给 Codex，反之亦然，二者各自运行在独立的客户端中，彼此之间不传递任何凭据。

- 兼容更多接入套件（Harnesses）。Codex 应用程序、Codex 审批评审以及记忆模块同样可以接入，OpenCode 和 VS Code 扩展也使用相同的网关。

随后，Router 便能明确感知每次调用的发起方：智能体信号会标明测试套件名称，并且针对 Claude Code、Codex、OpenCode 和 OpenClaw，还会标明请求类别，例如 `main`（主流程）、`subagent`（子智能体）、`compaction`（压缩）或 `auxiliary`（辅助任务）。某个路由配方可以将压缩和会话标题生成任务分流给小模型，让每个子智能体绑定在各自专属的模型上，并在工具调用持续失败时触发升级（escalate）。


![Figure 4: One agent run, one tree.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/agent-run.png)


> 图注：Figure 4: One agent run, one tree.

vSR 插件还可以在 Claude Code 和 Codex CLI 内部运行决策模型，用以拦截高危命令并脱敏机密信息，此外监听器（listener）现在也可以直接向 vSR 传递自身专有的规则。关于所有配置选项，请参阅 Agent harness 指南。

## 3. 更轻量精简的技术栈

Router 现在能够自行提供 API 服务，并由单一内置运行时为其模型提供推理服务。Envoy 变为可选组件（`--gateway extproc`），Helm 和 Operator 默认也采用独立部署模式（standalone）。


![Figure 5: One container less, one runtime for the models.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/stack.png)


> 图注：Figure 5: One container less, one runtime for the models.

- 监听器成为真正的对外 API 暴露面：支持证书热重载的 TLS、在执行任何计算前校验客户端密钥、支持按监听器配置模型白名单、支持 API 路径前缀以及优雅停机排空（graceful drain）。

- 统一的运行时：每个 Router 镜像均内置 `vllm-srun`，负责驱动 Router 自行托管的模型，全面取代了 Candle、ONNX Runtime 和 OpenVINO 绑定。它支持在 CPU、AMD Instinct 以及 NVIDIA GPU 上运行，并支持 FP8、INT4 和 NVFP4 打包格式；支持华为昇腾（Ascend）NPU，但尚未完成完整验证。

- 引擎模式（Engine mode）：支持以独立模式为决策模型提供服务（`vllm-sr serve vllm-sr/vela3.1-fast --engine --platform cpu`），以便其他 Router 或应用程序进行远程调用。

详见网关模式。

## 4. 插件专职负责动作执行

信号负责回答，插件负责行动。原有的 15 种插件类型精简为 11 种，并新增了数据遮蔽（masking）功能：个人敏感数据在被提供商的模型读取前，会被替换为占位符。


![Figure 6: Fifteen plugin types become eleven.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/plugins.png)


> 图注：Figure 6: Fifteen plugin types become eleven.

- `context`：全权管理检索、记忆和压缩，将其控制在同一个 Token 预算内，并由同一个决策模型进行裁决。

- `response_guard`：根据所指定的信号对生成的回答进行校验，并会在流式回答全部接收完毕后才统一放行。

- `tools`：允许决策模型根据请求动态挑选所需的工具，同时保持工具原有的排列顺序，以确保 Prompt Cache（提示词缓存）命中生效。

- `masking`：当检测器缺失时直接拦截请求，从而避免未遮蔽的个人数据被直接发送出去。

## 5. 清晰可解释的成本计量

每条记录都会标明其实际成本、基准线成本以及节省金额。洞察分析（Insights）中的总量统计已扣除 Router 自身的调用开销，任何未统一定价的模型都不会被算作免费，并且支出预算按运行实例（run）和用户（user）分别进行约束管理。


![Figure 7: Cost, baseline and saving. Prices are illustrative.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/cost.png)


> 图注：Figure 7: Cost, baseline and saving. Prices are illustrative.

每条记录中都明确注明了基准线（默认采用该配方资源池中最昂贵的模型），Prompt Cache 的读取与写入费用严格按照供应商的计费标准计算，用户可以直接在终端通过 `vllm-sr usage` 查看 Router 处理的请求总量及节省的成本。

## 6. 为每一次路由提供可溯源的证据

实时线上回答永远保持原样。系统默认保留路由记录，Shadow Dispatch（影子调度）会尝试其他候选路由，而 recipe-lab 则会在人工上线前对配方的变更效果进行量化评估。


![Figure 8: From a request to a measured recipe change.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/evidence.png)


> 图注：Figure 8: From a request to a measured recipe change.

- 路由记录仅保存路由元数据，除非显式开启捕获模式，否则绝不记录 Prompt 文本；搭配持久化存储后，数据可在服务重启后依然留存。

- 影子调度会在所有候选路由之间共享同一个截止时间（deadline）、支出上限和 Token 阈值。

- recipe-lab 负责对错误路由进行归因分析，提出配方修改建议，并在 sr-bench 基准测试上进行验证。超时的测试用例将被标记为未得出结论（inconclusive），绝不会判定为通过。

## 7. 围绕运行流程构建的全新仪表板

仪表板（Dashboard）已全面重构：新增侧边栏、⌘K 命令菜单、浅色与深色主题，并将“请求”（Requests）展示为会话树形式，配以记录每次 Agent 完整运行过程的时间线（Timeline）。


![Figure 9: One Claude Code run on the new Timeline: the main agent, three subagents, a compaction and five model switches.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/dashboard.png)


> 图注：Figure 9: One Claude Code run on the new Timeline: the main agent, three subagents, a compaction and five model switches.

Ariadne 中的其他新增特性：

- 隐私安全：PII（个人身份信息）规则可以读取工具的执行结果，防护判决（guard verdicts）可以在不同的 Router 副本之间共享，越狱检测和 PII 规则默认采用故障闭锁（fail closed，遇错即拦截）机制。

- API 支持：图像和语音请求与文本采用相同的路由方式；加密的 Responses 推理内容仅会回传给 OpenAI 托管的模型；如果跨协议转发会导致请求字段丢失，系统将直接拒绝该请求，除非显式配置允许。

- Recipes 体系：新增以用例为先的配方专页，列出了所有官方维护的配方，并附带用于验证和服务启动的命令。

## 从 v0.4 升级

运行一次 `vllm-sr config migrate`，然后按顺序核对 6 个检查项。


![Figure 10: One migrate, then six things to check.](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/upgrade.png)


> 图注：Figure 10: One migrate, then six things to check.

需要读取客户端身份信息的配置需在 extproc 模式下运行（在执行 migrate、validate 和 serve 时设置 `VLLM_SR_GATEWAY=extproc`）；对于某些无法自动重写的废弃格式（例如 `image_gen` 插件），migrate 命令会拒绝转换该文件，并附带替代写法的指引说明。迁移指南中完整列出了所有移除的格式及其重写方案。

## 致谢

本次发布包含来自 137 位贡献者的 1,339 次代码提交，其中有 89 位是首次参与贡献。热烈欢迎我们的新维护者 Wilson Wu、Park Soobin、Theo Hsiung 和 Ádám Kovács，并衷心感谢所有参与编写代码、审查变更、训练模型以及测试此版本的贡献者。

下一步，我们将借助这条“阿里阿德涅之线”进一步降低路由成本并提供数据证明：在真实 Agent 会话中度量 KV Cache 的复用率、引入单副本级别的缓存状态以优化负载均衡和模型选择、在更多硬件平台上实现更快的决策速度、推出下一代 Vela 模型，以及支持配方变更的离线重放。欢迎加入工作组。

## Semantic Router 实验室

vLLM Semantic Router 背后的团队于 2026 年 11 月 26 日正式成立了 Semantic Router Labs：这是一个以“将每个思维引向正确的头脑”为使命的开放研究实验室，由 AMD 领衔支持，创始成员来自 CPIL、KR Labs、SyDIL、MBZUAI、斯坦福大学、麦吉尔大学、Mila 实验室以及 UTS College。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-02-v0.5-vllm-sr-ariadne-release/srlabs.png)


实验室立足于该项目在第一年取得的坚实成果：超过 6,500 颗 GitHub Star、300 位贡献者、200 万次下载、125 个开源模型和 20 篇学术论文。欢迎阅读我们在 X 和 LinkedIn 上的发布公告。

关注我们：semantic-router.org · X @SemanticRouter · LinkedIn Semantic Router Labs · GitHub semantic-router · 阅读我们的使命宣言

欢迎体验 Ariadne：追踪每一条路由足迹。

## 关联面试问题

[Q10 · 如何给系统做大模型和小模型的分级路由？便宜模型先答失败再升级一定省钱吗？](../面试/Q10.md)

[Q39 · 多租户 AI 服务怎么做限流？为什么只按 QPS（每秒请求数）限流会失效？](../面试/Q39.md)

[返回索引](../索引.md)
