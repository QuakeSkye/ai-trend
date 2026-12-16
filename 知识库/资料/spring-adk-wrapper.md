# 给模型加个故障切换层，为什么调用工具时才报类型错误？

2026-12-14  · 高信号工程 · 避坑 · 立即采用

[Google ADK Java · GitHub](https://github.com/google/adk-java/releases/tag/v2.0.0) · [对照资料](https://github.com/google/adk-java/issues/1731)

一位开发者给模型套上故障切换逻辑，普通请求能走通，带工具的备用路径却在第一次调用时失败。Google 的 Java 开发套件在新版里给这类配置加了警告。

日期取自 GitHub 发布页。原问题于十月三十日提交，十二月发布说明写的是增加警告，不能据此认定所有包装类都会自动修复。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 先分清两个来源

主链接是 Google ADK Java 2.0 的整份版本说明。与这条问题直接有关的是其中针对 Spring AI 默认选项增加警告的一项改动。下方对照来源才是开发者提交的具体故障记录。它们分别说明后续做了什么，以及最初怎样出错。

### 为什么普通聊天一直正常

开发者给模型加了一个外层包装，用于在主模型不可用时切到备用路径。包装对象把实际的对话请求交给底层模型，但漏掉了一个不直接生成回答的方法 getOptions()，即读取默认调用选项。由于接口已有默认实现，编译器不要求每个包装类都重新实现它。

### 调用工具时发生了什么

工具调用还需要知道模型接受怎样的配置。外层对象没有把底层模型的默认设置正确交出来，框架只能沿用通用配置。下游却按特定厂商的选项类型去处理，直到备用路径真的接到带工具的请求，运行时类型问题才暴露。

### 为什么增加警告不等于完成修复

新版能在默认选项不符合工具调用预期时给开发者提醒。框架无法替每个自定义包装类决定如何转发全部配置。是否修好，仍要看包装之后拿到的选项，以及实际切换到备用路径能否正确执行。

### 延伸理解

可把测试拆成主模型和备用模型两列、纯文本和工具调用两行。仅验证主模型能聊天只覆盖其中一个格子。把其他三格补齐，就能解释为什么“已经做了降级”不等于“每条关键路径都能降级”。

## 原文全译（含图）

## 2.0.0 (2026-12-11)

ADK Java 2.0 带来了对图工作流（Graph Workflows）的支持，可将 Agent、工具和自定义代码连接起来，它基于与 ADK Java 1.x 相同的 RxJava 技术栈构建。工作流通过相同的 Runner 运行，`runAsync` 依然返回 `Flowable<Event>`，并且现有的 Agent 和工具均可作为节点工作。基于 1.x 构建的应用可以继续运行，除非它们依赖了此版本出于安全性考虑而收紧的默认设置（详见下文的“从 1.x 迁移到 2.x”）。

### 图工作流

- 将 Agent 和代码组合为图：使用 `Workflow.builder().edges(g -> g.fromStart().chain(...))` 连接 `LlmAgent` 实例、类型化 Java 函数（`FunctionNodes.of(...)`）、工具（`ToolNodes.asNode(tool)`）以及嵌套工作流，并将每个节点的输出作为下一个节点的输入传递。

- 路由、并行分支与循环：节点通过调用 `ctx.routes(...)` 来选择下一个分支，并通过 `route(r -> r.on("billing").then(billing))` 将每个路由映射到对应的边。`ClassifierNode` 允许分类器（例如 LLM）选择路由。并行分支在 `JoinNode` 处汇合，边可以回环，节点还可以通过代码调用 `Context.runNode` 来运行其他节点。

- Agent 执行模式：`LlmAgent.Builder.mode(...)` 控制 Agent 作为节点或子 Agent 时的运行方式：回答一次（`AgentMode.SINGLE_TURN`）、处理委派的任务直至调用 `finish_task`（`TASK`），或与用户进行对话（`CHAT`）。未设置模式的 Agent 节点将以 `SINGLE_TURN` 运行；当其拥有父节点或子 Agent 时，则以 `CHAT` 运行。

- 重试、超时与用户输入：`NodeConfig` 可以在任何节点上设置超时以及指数退避的 `RetryConfig`，对于 `LlmAgent` 节点可通过 `LlmAgent.Builder.nodeConfig(...)` 进行设置。调用 `FunctionNodes.requestInput(...)` 会暂停节点，直到用户响应；随后工作流会从该节点恢复执行，并从会话事件中重建其执行进度。

- 可视化与链路追踪：Dev UI 可渲染工作流图。OpenTelemetry 将工作流追踪为 `invoke_workflow` span，将节点追踪为 `invoke_node` span，并将每次模型调用追踪为 `generate_content` span。

- 示例与文档：参见工作流示例以及图工作流指南。

### 接入工作流

工作流与 Agent 运行在相同的 App、Runner 和 Web 服务器上。将工作流作为 `rootNode`（而非 `rootAgent`）传递给 App：

```java
// Agent-rooted app, unchanged from 1.x.
App agentApp = App.builder().name("assistant").rootAgent(assistant).build();

// Workflow-rooted app: pass the workflow as rootNode.
Workflow pipeline =
    Workflow.builder()
        .name("pipeline")
        // Nodes can be LlmAgents, FunctionNodes, tools via ToolNodes.asNode(), or nested workflows.
        .edges(g -> g.fromStart().chain(triageAgent, lookupOrder, replyAgent))
        .build();
App workflowApp = App.builder().name("pipeline").rootNode(pipeline).build();

// Both run the same way: via runAsync or the web server.
Runner runner = Runner.builder().app(workflowApp).build();
```

你也可以将 `LlmAgent` 作为根节点传递（`App.builder().name("assistant").rootNode(assistant).build()`）。任何显式设置了模式的 Agent 树都必须以此方式作为根节点。

### 从 1.x 迁移到 2.x

以 Agent 为根的应用无需修改代码，除非依赖了以下默认设置之一。围绕根 Agent 及其子 Agent 构建的代码（例如 `App.builder().name(...).rootAgent(agent)` 或 `new InMemoryRunner(agent)`）在 2.0 上可完全保持原样运行。仅当以下项对你的代码产生影响时才需要更新（完整细节请参阅下方的“⚠ BREAKING CHANGES”和“Bug Fixes”）：

- 来自调用方和远程 Agent 的文件 URI 默认不再传递给模型：调用方新消息中、实时内容（Live Content）中或来自 A2A（Agent-to-Agent）对等端带有 URI 的文件部分现在会变成文本占位符，而对会话自身工件（Artifacts）的引用仍然允许。如需允许可信位置，请在 `App.Builder`、`Runner.Builder`、`AgentExecutorConfig.Builder` 或 `RemoteA2AAgent.Builder` 上调用 `fileUriPolicy(FileUriPolicy.allowPrefixes("gs://my-bucket/"))`。使用 `FileUriPolicy.allowStandardUris()` 可以恢复之前针对 `gs`、`http` 和 `https` URI 以及 Gemini Files API 名称的行为。

- ContainerCodeExecutor 在严格沙箱中运行：每次执行都使用全新且加固的容器，不具备网络访问权限，拥有只读根文件系统，并受到资源限制。调用 `setNetworkEnabled(true)` 可启用网络，调用 `setStrictSandbox(false)` 可恢复共享且无限制的容器。

- YAML 中的 config_path 必须保留在 Agent 目录内：ADK 现在会拒绝绝对路径、逃逸出父目录的相对路径以及解析到父目录之外的符号链接。请使用相对于父配置的相对路径。

- Dev Server 默认值变更：`adk.agents.confine-to-source-dir` 现在默认设为 `true`，因此 `CompiledAgentLoader` 会跳过 `source-dir` 之外的 class 目录（设为 `false` 可退出该限制）。HTTP 客户端无法再设置 `app:` 或 `user:` 状态；请改为从 Agent、工具或回调代码中设置这些状态。

### 会话存储升级

我们建议将每个事件以 JSON 形式存储：保存 `Event.toJson()` 并通过 `Event.fromJson(...)` 进行恢复。内置的 `VertexAiSessionService` 和 `FirestoreSessionService` 会将整个事件存储为 JSON，因此无需升级，`InMemorySessionService` 同样无需升级。将事件保存为 JSON 的自定义存储也无需升级：工作流和断点恢复所使用的字段本就是该 JSON 的一部分，并且能原样来回往返。

具有自定义 Schema 的存储仅在需要支持工作流或断点恢复时才需要变更。如果你的 `BaseSessionService` 逐个将事件字段复制到列或固定记录中，则只有在应用运行工作流（`App.Builder.rootNode(...)`）或可恢复调用（`ResumabilityConfig`）时才需要以下字段；其他应用不会回读这些字段。若要支持这两者，可以切换为将整个事件存储为 JSON（推荐做法），或者按照 `Event.toJson()` 写入的相同 JSON 名称和结构来持久化以下字段。如果缺少这些字段，工作流在不同轮次间会丢失节点输出和路由决策，且暂停的工作流将从头重新开始而不是恢复执行。

工作流与节点（运行工作流所必需）：

| 字段 | JSON（由 Event.toJson() 写入） | 建议列类型 | 说明 |
| --- | --- | --- | --- |
| Event.output() | output: any JSON value | JSON，可为空 | 节点传递给其后续节点的值，与内容（content）分离。 |
| Event.nodeInfo() | nodeInfo: object with path (string), outputFor (string list, omitted when empty), and messageAsOutput (boolean, omitted when false) | JSON，可为空 | 是哪一次节点运行触发了该事件（例如 `wf@1/a@1`），以及哪些祖先节点将该输出作为自己的输出使用。 |
| Event.isolationScope() | isolationScope: string | Text，可为空 | 事件所属的隔离会话（例如委派任务）。请将其视为不透明值（Opaque Value）。 |
| EventActions.route() | actions.route: list of strings, integers, or booleans | JSON，可为空 | 节点所选择的路由。空列表代表“不沿用任何路由”的明确决策，与值不存在（Absent）截然不同。 |

断点恢复（仅在 ResumabilityConfig 将调用标记为可恢复时必需）：

| 字段 | JSON（由 Event.toJson() 写入） | 建议列类型 | 说明 |
| --- | --- | --- | --- |
| EventActions.agentState() | actions.agentState: JSON object | JSON，可为空 | Agent 或工作流的检查点（Checkpoint）进度。空对象代表检查点，与值不存在截然不同。 |
| EventActions.endOfAgent() | actions.endOfAgent: boolean, omitted when false | Boolean，默认 false | 标记 Agent 或工作流已结束。 |

如果你的 Schema 已经将 actions 存储为单个 JSON 列（例如 `event.actions().toJson()`），则该列已包含 `route`、`agentState` 和 `endOfAgent`。对于 JSON 列，ADK Python 的数据库 Schema 在 PostgreSQL 上使用 JSON（而非 JSONB，因为后者会重新排列键的顺序并重写某些浮点数），在 MySQL 和 MariaDB 上使用 LONGTEXT，在其他数据库上则使用保存 JSON 的 TEXT。请原样存储 JSON 值：保持整数为整数（读回为 `3.0` 的整数路由将解析失败），并保持空列表和空对象与值不存在的状态相互区分。

### 1.x 支持

我们期望 1.x 用户升级到 2.0。破坏性变更仅限于上述项目：收紧了文件 URI、代码执行、Agent 配置和 Dev Server 的安全默认设置。仅当针对特定 Bug 提出请求时，我们才会将修复合并到 1.x 分支中。如需请求修复，请提交一个 Issue 说明该 Bug 及受影响的 1.x 版本。

#### ⚠ 破坏性变更 (BREAKING CHANGES)

- codeexecutors: `ContainerCodeExecutor` 现在默认在全新的加固容器中运行每次执行（无网络、带有 64 MiB `/tmp` 的只读 rootfs、512 MiB 内存、128 个 PID、60 秒超时、丢弃所有 Linux Capabilities）。调用 `setNetworkEnabled(true)` 可允许网络访问，调用 `setStrictSandbox(false)` 可恢复以前共享且不受限制的容器。

- agents: YAML Agent 配置（`AgentTool` 和 `sub_agents`）中的 `config_path` 现在会拒绝绝对路径（包括 Agent 目录内部的绝对路径）、逃逸出父目录的相对路径，以及目标解析到父目录外部的符号链接（例如 Bazel runfiles 目录树）。此前，目录内的绝对路径和逃逸的符号链接加载时不会触发弃用警告。目录内的符号链接配置文件现在也会从符号链接目标的规范目录解析嵌套的相对 `config_path` 值。迁移指南：将绝对 `config_path` 值替换为相对于父配置的相对路径，并将引用的 YAML 文件（和符号链接目标）保留在 Agent 目录内，而不是通过符号链接指向外部。

- dev: `adk.agents.confine-to-source-dir` 现在默认设为 `true`，因此 `CompiledAgentLoader` 会跳过真实路径在 `source-dir` 外部的已编译 class 目录（包括符号链接和外部构建输出目录 build-output-dirs）。设置 `adk.agents.confine-to-source-dir=false` 可退出该限制。

#### 新功能 (Features)

- a2a: 添加文件 URI 传递至模型的控制策略 (f876bbf)

- a2a: 允许指向会话自身工件的文件 URI (1af9718)

- a2a: 允许 Agent 自行选择哪些文件 URI 可以传递至模型 (4c7ff26)

- codeexecutors: 默认启用 `ContainerCodeExecutor` 严格沙箱 (7225159)

- dev: 默认将 `CompiledAgentLoader` 限制在 `source-dir` 内 (e84e8cc)

- 允许文件 URI 策略信任应用自有的 URI Scheme (e163eba)

- 允许 Runner 子类设置文件 URI 策略 (b0d2b76)

- models: 在发送给 Google API 的跟踪请求头中标记宿主运行时 (13ce6e3)

- 支持 Gemini 3.x Computer Use 动作和安全确认 (5038674)

- telemetry: 在 `generate_content` span 中追踪每次模型调用 (7a89f3f)

- tokt: 升级至 ADK Kotlin 2.0.0 并映射代码执行与响应调度 (8277bea)

- 升级 google-genai 至 2.7.0 (daa5eba)

- workflow: 按隔离作用域压缩历史记录 (012c1f8)

- workflow: 将没有设置模式的 LlmAgent 节点默认设为单轮（single-turn）或对话（chat）(d178488)

- workflow: 允许委派方在任务交接后继续执行 (7a24630)

- workflow: 允许 LlmAgent 节点设置重试策略和超时 (4209d9d)

- workflow: 将工作流、节点和 Agent 模式相关的 API 标记为稳定版 (777f98e)

- workflow: 通过委派任务的 Agent 来恢复根 Agent 下暂停的任务 (055eeea)

- workflow: 在任务完成响应后，与任务委派并行运行转移 (14cb410)

- workflow: 将在 AgentTool 中带有模式的 Agent 树作为工作流节点运行 (0434e4b)

- workflow: 将作为应用根节点传入的 LlmAgent 作为工作流节点运行 (76be580)

- workflow: 将任务根节点的运行范围限定在其任务内 (d455a4b)

- workflow: 将工作流和节点追踪为 `invoke_workflow` 和 `invoke_node` span (dc74171)

#### 问题修复 (Bug Fixes)

- a2a: 在仅更新状态的回调执行后调用远程 Agent (7e0aec9)

- a2a: 在类型化数据部分携带思维签名（Thought Signatures）(edfe4bd)

- a2a: 转换服务端工具调用与响应部分 (e8a88b1)

- a2a: 避免 A2A 数据泄露到 PartConverter 异常中 (74aec1e)

- a2a: 当没有部件能被转换时，保留更新操作的错误码 (e7b7439)

- a2a: 避免对等端字节数据输出到丢弃元数据的调试日志中 (b0403d7)

- a2a: 在合并后的事件上保留流式分块的元数据 (0239ff0)

- a2a：JSON 解析或序列化失败时仅记录异常类型 (7340495)

- a2a：在收到文本回复时恢复已暂停的远程任务 (0a0c617)

- a2a：继续发送从对等节点读取的 parts (5fe2bfb)

- a2a：默认停止将调用方指定的文件 URI 传递给模型 (5a246ce)

- agents：阻止 config_path 解析中的路径遍历 (280ae21)

- agents：在 node agent 的 transfer_to_agent 中列出流转目标 (91214e3)

- artifacts：确保 InMemoryArtifactService 在并发访问下的线程安全 (cc2afc0)

- 在调用方文件 URI 到达模型前，依据策略进行检查 (84bf62e)

- 依据文件 URI 策略检查实时内容和历史记录 (e893db0)

- core：深度合并状态增量（state deltas）时保留嵌套的 null 值 (3501200)

- dev：避免将调用方状态混入应用级（app-scoped）和用户级（user-scoped）状态 (da1c35d)

- dev：在会话追踪（session trace）视图中显示未调用模型的运行记录 (a1ad163)

- live：在使用调用方提供的客户端建立连接时发送追踪请求头 (c18808c)

- models：以一个最终响应结束流式 Chat Completions 轮次 (5753fed)

- models：在 getenv 被拒绝时保持追踪请求头正常工作 (6cf13c8)

- models：在 Vertex AI 请求中移除 part 元数据 (844d724)

- models：在 Spring AI 中使用共享的 StreamingResponseAggregator (0545e27)

- plugins：在实时运行和短路运行中关闭 BigQuery llm_request spans (75d4c62)

- plugins：防止 BigQuery 模型错误出现自循环，并保留 0ms 延迟 (036cdce)

- runner：将下一轮次路由至尚未回复的流转目标 (6c60422)

- skills：将 YAML 和 UTF-8 技能资源视为文本处理 (4157f4a)

- spring-ai：当 ChatModel 的默认选项不是 ToolCallingChatOptions 时发出警告 (805b4bd)，关闭 #1731

- telemetry：将失败 span 的 ERROR 状态描述为类名和错误消息 (81bf7b8)

- telemetry：与 Python 的 schema v1 span 属性保持一致 (bf83902)

- tokt：在 Kotlin 请求中保留 Java 添加的工具 (59f5891)

- tools：在 AgentTool 的结果中包含代码和代码输出 (c35ee94)

- tools：允许 set_model_response 对枚举范围外的值进行重试 (015d2c8)

- tools：从运行记录的最后内容与错误中读取 AgentTool 的结果 (1d60d33)

- tools：从 AgentTool 返回子 Agent 的错误消息 (9153d34)

- workflow：不再等待由 Agent 节点自身工具已应答的调用 (4fa69e9)

- workflow：在模型 Agent 的历史记录中保留早期调用的应答 (05fb3ba)

- workflow：为在节点内运行的 Agent 保留该节点的分支 (1d852e5)

- workflow：允许回复加入任何等待用户的限域运行（scoped run） (fda71a2)

- workflow：在委托方的调用保持开启时，将回复传递给任务 (b6ab6b4)

- workflow：将消息 JSON 中的较小整数读取为 Integer (1e3840a)

- workflow：拒绝将 INTEGER 输出连接到 NUMBER 输入 (91eeda3)

- workflow：在嵌套工作流中运行聊天（chat）和任务（task）Agent (06c871a)

- workflow：仅在任务的应答存储完成后才启动下一轮委托 (15f6046)

- workflow：停止在每次恢复执行时重新运行已完成的 waitForOutput 节点 (218b66d)

#### 文档

- examples：在 Vertex AI 上使用 gemini-4-hydrogen 运行 Gemini 示例 (ee60bcc)

## 关联面试问题

[Q29 · 为什么主模型切到备用模型后普通聊天正常，一调工具或传音频就抛异常？](../面试/Q29.md)

[Q34 · Java 对接多个大模型供应商时，超时、重试和异常分类该怎么设计？](../面试/Q34.md)

[Q40 · 上游大模型接口挂了或限流了，Java 后端如何做熔断降级和优雅兜底？](../面试/Q40.md)

[返回索引](../索引.md)
