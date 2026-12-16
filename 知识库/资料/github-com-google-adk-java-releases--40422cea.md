# ADK 1.16.0 发布：强化工作流状态校验与实时流连接

2026-12-01 00:43 · 高信号工程 · 软件更新 · 值得观察

[Google ADK Java · Releases](https://github.com/google/adk-java/releases/tag/v1.16.0)

本版本为工作流节点引入了严格的运行时 Schema 校验与隔离作用域，系统性地封堵了状态污染及类型解析漏洞。同时，更新重点重构了实时连接机制，修复了模型流式调用拼装及跨语言互操作中的多处连接悬挂与重复执行缺陷。

MCP SDK 版本已回退至 2.0.0，升级时需留意依赖版本兼容性；模型参数流式拼接逻辑已重构，需验证流式工具调用的边界表现。

## 中文精读

gemini-3.8-flash · low

### 强化工作流节点隔离与状态校验

在此版本前，工作流节点可能因缺乏严格校验而写入不合规的状态字段，且子智能体之间的上下文容易相互干扰。新版本引入了节点隔离作用域（isolation scopes），将每个智能体的历史记录限制在独立作用域内，并在运行时全面校验节点输入输出、FunctionNode 生成状态以及事件增量，拒绝非法键名并统一原始类型的严格读取。

### 重构实时连接与跨语言调用架构

为解决实时运行中连接可能悬挂、泄漏以及模型流式消息解析错误的问题，更新增加了在 Java 模型上安全关闭 Kotlin LiveConnection 的逻辑，避免无响应挂起；同时修复了流式函数调用分块拼装算法，确保重复的流式调用只执行一次，并将流式字符串参数合并操作优化为单次执行以提升性能。

### 细化智能体交接与任务等待控制

针对复杂协作流，版本新增了 CHAT 与 TASK 模式，支持将单轮子智能体作为工具调用，并规范了父子智能体与同级移交（handoff）时的节点流转。修复了在子智能体持久化完成前过早启动下一节点、长耗时调用未回复时未正确挂起、以及等待任务期间启动其他节点等调度边界错误。

## 原文全译（含图）

## 1.16.0 (2026-11-30)

### 新特性 (Features)

- dev: 将内置的开发 UI（Development UI）更新至 adk-web 1.0.7 (cb0c9b0)

- dev: 在 /dev/apps 路径下提供开发端点服务 (6b1fba6)

- 为省略的属性自动填充 Schema 默认值 (d9e5f86)

- live: 当模型调用 task_completed 时结束 SequentialAgent 的执行步骤 (2fb4841)

- live: 在实时运行（live runs）中执行模型调用前（before-model）与模型调用后（after-model）的回调 (53e15db)

- tokt: 构建 ADK Java 模型连接所需的实时请求（live request） (cdaa3e8)

- tokt: 关闭并取消 Java 模型的实时连接，避免挂起或资源泄漏 (548d0a1)

- tokt: 在 Kotlin 引擎互操作层映射 RunConfig 的 toolExecutionMode (c7d7685)

- tokt: 在 ADK Java 模型上打开 Kotlin LiveConnection (deb8001)

- workflow: 为工作流节点添加隔离作用域（isolation scopes） (524312e)

- workflow: 新增 CHAT Agent 模式 (d2eb12f)

- workflow: 新增 TASK Agent 模式 (43d5bfa)

- workflow: 支持将 SINGLE_TURN（单轮）子 Agent 作为工具调用 (55673d2)

- workflow: 基于状态 Schema（state schema）校验 FunctionNode 节点体发出的状态 (e0d6c2a)

- workflow: 基于输出 Schema 校验工作流的输出内容 (a04a400)

- workflow: 基于 stateSchema 校验发出的事件以及工具节点的状态增量（state deltas） (006e5d5)

- workflow: 校验 FunctionNode 构建器 Schema 及动态子节点输入 (e97c0b4)

- workflow: 基于状态 Schema 校验节点 Context.state() 的写入操作 (13cc923)

- workflow: 在运行时基于对应 Schema 校验节点的输入与输出 (bb8d31a)

- workflow: 使用用户回复继续执行处于等待状态的任务 (75d8990)

- workflow: 将任务委派给 TASK 子 Agent (f4c3d02)

- workflow: 沿用父级与对等移交（handoffs）作为工作流节点 (f81468c)

- workflow: 将每个 Agent 的历史记录保留在其各自的隔离作用域内 (8eb4d8f)

- workflow: 支持在类型化 FunctionNode 端口上读取用户消息 (7873fab)

- workflow: 在 FunctionNode 端口中严格读取数值、布尔值、字符及枚举类型 (3cabda8)

- workflow: 像处理原始类型一样读取 OptionalInt、OptionalLong 和 OptionalDouble 字段 (677e87a)

- workflow: 当 Agent 作为节点运行时，拒绝无法作为节点名称的 Agent 名称 (b51541a)

- workflow: 在 genai 和事件 FunctionNode 端口中拒绝未知键 (4b6a0e0)

- workflow: 恢复处于暂停状态的对等和父级移交目标 (6f6204d)

- workflow: 将子 Agent 移交作为独立的工作流节点运行 (9f0bdf7)

- workflow: 当任务节点处于等待状态时，不启动其他任何节点 (71b7b75)

### 缺陷修复 (Bug Fixes)

- a2a: 保留仅报告错误代码的消息回复 (c34785c)

- a2a: 在 ADK Python 写入元数据的位置读取 ADK 元数据 (6462197)

- agents: 仅在上一子 Agent 完成持久化后，才启动下一个子 Agent (748a8fc)

- dev: 在失败的 /run_sse 流末尾发送错误事件以结束流 (3aee8ad)

- dev: 通过事件 ID（event id）查找工具响应追踪信息（tool-response traces） (c817b1f)

- flows: 在流式回复的分块（chunks）之间保持统一的事件 ID (0a1b0ac)

- flows: 在确认恢复（confirmation resume）解析工具时传入 ReadonlyContext (523e6d3)

- live: 按每次发话（per utterance）聚合输入与输出的转录内容 (baff0dd)

- live: 将接地元数据（grounding metadata）携带到实时响应中 (5a0da74)

- live: 当模型流结束时关闭连接 (a854669)

- live: 当工具设置 endOfAgent 时保持实时调用连接不中断 (67bd999)

- live: 将未发送的请求保持在队列中，且仅将其复制给正在运行的工具 (c736e2b)

- live: 向实时连接传递内置工具与安全设置 (ebbbdc5)

- live: 将实时运行期间发送的用户内容保存至会话中 (8e612c6)

- live: 在 Agent 转移后，每个工具执行结果仅发送一次 (2292891)

- live: 针对 Gemini 3.x Live 模型使用专用的音频与视频字段 (f1cc889)

- models: 基于完整的数据流构建单个最终流式响应 (d9095f5)

- models: 修复流式函数调用分块（streamed function call chunks）的组装方式 (d30bca4)

- models: 将流式函数调用保持在其起始位置 (5f3f599)

- models: 重复的流式函数调用仅执行一次 (6ffa1f0)

- 在 MCP 工具中保留显式的 null 参数 (562e43d)

- 防止 ComputerUseToolset 将每个计算机操作重复注册两次 (a25c306)

- runner: 将 beforeRun 提前退出事件路由至 onEvent 回调并进行持久化 (aa183f8)

- runner: 在 runLive 中执行插件的 beforeRun、onEvent 和 afterRun 回调 (78500b7)

- sessions: 允许调用方忽略 State.compute 并直接合并结果 (77b32c3)

- summarizer: 当摘要不可用时跳过压缩（compaction）操作 (6c3381f)

- workflow: 统一恢复应答、并行节点及 anyOf Schema 中带引号枚举的处理方式 (99ca4f2)

- workflow: 当 FunctionTool 请求确认时，结束当前 Agent 节点的轮次（turn） (2e5859d)

- workflow: 当已确认的工具执行失败时，使该 Agent 节点标记为失败 (b7dc204)

- workflow: 在恢复执行后保持节点的输出仍然为消息格式 (8dbdaac)

- workflow: 针对未应答的长耗时调用保持 Agent 节点处于等待状态 (a03b3bf)

- workflow: 保持传递给 rootNode 的 Agent 作为应用的主根节点（root node） (38dadb1)

- workflow: 允许类型接收自身的输出，包括其写入但从未读取的键 (e075cdf)

- workflow: 将节点状态的 Map 视图设为只读，调用 clear() 时抛出异常 (b2572c1)

- workflow: 在同样携带内容的事件上保留消息输出 (ba9826c)

- workflow: 按照 ADK Kotlin 的方式读取消息 JSON 中的数值 (86296cb)

- workflow: 按照响应 Schema 的解析方式读取 RequestInput 应答 (1a5e831)

- workflow: 当失败的 LlmAgent 节点重试时重新运行模型 (d910c57)

- workflow: 恢复在子 Agent 移交后暂停的 Agent 节点 (f94b028)

- workflow: 在节点尝试（node attempt）结束前停止其正在进行的工作 (9c53730)

- workflow: 统一节点 Schema 校验并修复 Map 中消息的处理逻辑 (0fd7201)

### 性能优化 (Performance Improvements)

- models: 对流式字符串参数仅执行一次拼接操作 (a2c45f3)

### 代码回滚 (Reverts)

- 回滚 MCP SDK 版本升级：从 2.1.0 恢复至 2.0.0 (dde4b23)

### 文档 (Documentation)

- examples: 在首个工作流节点中支持以 String 格式接收用户消息 (1bb1a7f)

- examples: 新增将单轮子 Agent 作为工具调用的示例 (e8d177e)

- examples: 新增运行 Task Agent 的示例 (6a98dc6)

- examples: 新增从函数节点请求人工介入输入（human input）的示例 (7b545e1)

- examples: 新增使用 emit 从函数节点发送消息的示例 (80075e5)

- examples: 新增使用函数节点处理状态（state）、路由（route）和门控（gate）步骤的示例 (26ed2c3)

[返回索引](../索引.md)
