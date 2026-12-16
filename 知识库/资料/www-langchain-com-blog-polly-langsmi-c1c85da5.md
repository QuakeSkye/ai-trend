# LangSmith 全面开放 AI 调试助手 Polly 的全局访问与操作能力

2026-12-15 07:07 · 高信号工程 · 人工智能开发工具 · 值得观察

[LangChain · Blog](https://www.langchain.com/blog/polly-langsmith-ga)

针对智能体调试中调用链深、提示词杂且上下文深埋的问题，LangSmith 将助手 Polly 从局部视图扩展为全局常驻工具。Polly 具备跨页面记忆与直接执行操作的能力，覆盖分析用户情绪、编写评估器及对比实验全流程。

使用前提是在工作区密钥中配置模型供应商的 API 密钥，且新用户须先完成追踪（tracing）接入使数据流入系统；Polly 仅加速流程，不替代工程判断。

## 中文精读

gemini-3.8-flash · low

### 痛点根源与全局常驻改造

调试智能体（Agent）极为困难，其执行追踪（Trace）往往深达数百步，提示词成千上万行，导致错误上下文被淹没。Polly 最初仅存在于追踪页或演练场等少数角落。此次更新将其拓展至所有页面右下角，并加入跨页面记忆能力，用户在追踪、实验与数据集之间切换时上下文不会丢失。

### 从被动问答升级为主动执行

Polly 不再仅限于回答问题，而是能够直接执行多项工程操作。它可以直接修改提示词、将运行失败的样本抽取并创建为数据集、筛选项目视图、编写评估器代码，以及对比不同实验的指标表现，相当于充当随身协助的工程师。

### 覆盖长对话分析、评估器编写与决策对比

在多轮对话视图中，Polly 能纵观全局回答用户情绪、遇到的具体问题及是否解决，免去逐条人工通读；在评估器面板，它可直接生成检测幻觉的代码并迭代边缘用例；在评估结束后，它能基于实际运行数据对比不同实验，协助判断模型或架构调整的有效性。

## 原文全译（含图）

## Polly 现已在 LangSmith 的各个工作场景中全面开放（GA）

注：截至 2026 年 12 月，Polly 现已成为 LangSmith Engine 的一部分

调试 Agent 与调试你以往构建的任何系统都截然不同。链路追踪（Trace）可能深达数百步，Prompt 绵延数千行；而一旦出错，导致问题的上下文往往深埋在某个隐秘的环节之中。

我们打造 Polly 的初衷，就是为了让它成为一个能够通读 300 步 Trace、精准定位故障并清晰还原事发现场的 AI 助手。今天，Polly 正式面向所有 LangSmith 用户全面开放（GA）。

## 带来了哪些改变

此前，Polly 仅存在于 LangSmith 的少数几个位置（Trace 页面、Thread 视图以及 Playground）。如今，我们全面拓展了 Polly 的能力覆盖范围与操作界面。

以下是今日呈现的全新变化：

- Polly 贯穿 LangSmith 的所有页面。无论是在 Tracing 项目、Runs、Threads、Experiments、Datasets、Annotation Queues、Evaluators 还是 Playground 中——Polly 都会在每个页面或工作流的右下角随时待命。

- Polly 具备跨会话记忆能力。开始调试一条 Trace，切换到 Experiments 对比多轮运行结果，再切回来，Polly 依然清楚你刚才在处理什么。这种跨页面跳转的上下文持久化机制，大幅减少了在不同视图之间切换时的阻碍。

- Polly 具备主动执行操作的能力。除了回答疑问，Polly 还可以更新你的 Prompt、从失败的运行记录中创建数据集、筛选项目视图、编写评估器（Evaluator）代码以及对比实验。因此，Polly 就像是你团队中一位随时能够提供实操援助的工程师伙伴。

## Polly 的核心优势场景

### 顺藤摸瓜，全流程跟进问题

最棘手的调试难题往往不会局限在单一页面中。你可能从某条 Trace 开始排查，接着意识到需要与另一个实验进行对比，随后将一个样本抽提到数据集中，最后再去修正 Prompt。现在，Polly 能够全程跟进这一整套工作流，且在此过程中始终保持上下文完好无损。

在 Thread 视图中，Polly 在分析经历多轮往返交互的 Thread（即用户与你的 Agent 之间的完整会话）时同样极为强大。你无需亲自逐条阅读每一条消息，只需向它提问：

- “用户看起来感到沮丧吗？”

- “用户遇到了哪些具体问题？”

- “用户的问题是否得到了解决？”

- “该会话线程的核心议题是什么？”


![Using Polly to understand user sentiment in a thread](https://cdn.prod.website-files.com/65c81e88c254bb0f97633a71/69cb92c5b9745cbd111603e5_data-src-image-189bc895-c024-4ff3-86a2-7c9ec1ff9de6.png)


> 图注：使用 Polly 分析 Thread 中的用户情绪

Polly 结合完整的对话上下文给出回答，能够帮助你迅速洞察用户情绪、对话结果以及交互模式。

更快速、更出色地编写评估器

Polly 现在可以在 Evaluators 面板中直接协助你编写和优化评估逻辑。你可以让 Polly 编写一个用于检测幻觉（Hallucination）的评估器、提升现有评估器的准确率，或是添加针对边界情况（Edge Cases）的处理逻辑。它不仅能生成代码，还能阐明其检测逻辑，并与你协同迭代。这使你能够将更少的时间耗费在脚手架代码上，将更多精力聚焦于评估器真正需要捕捉的核心问题。


![Using Polly to write and improve an evaluator](https://cdn.prod.website-files.com/65c81e88c254bb0f97633a71/69cb92c5b9745cbd111603e8_data-src-image-7d448aab-cb92-4659-86b5-7eca1022502e.png)


> 图注：使用 Polly 编写并改进评估器

将实验结果转化为明确的决策依据

在执行完一次评估（Eval）后，询问 Polly 哪个实验表现最优，它将基于你的真实数据给出极具参考价值的建议。你也可以要求 Polly 直接对比两次运行记录。这能帮助你明确判断究竟哪次 Prompt 调整、哪个模型或架构改动真正带来了实质性提升，而无需手动逐项解析每份结果。


![Using Polly to compare the results of different experiments](https://cdn.prod.website-files.com/65c81e88c254bb0f97633a71/69cb92c5b9745cbd111603f0_data-src-image-0f058228-52b6-4a19-91cb-49d292f0d3fd.png)


> 图注：使用 Polly 对比不同实验的结果

## 我们是如何打造 Polly 的

在构建 Polly 之前，我们投入了大量时间与在 LangSmith 上构建生产级 Agent 的团队并肩协作。反复出现的故障模式如出一辙：Trace 过于冗长难以通篇审阅，Prompt 错综复杂难以逻辑推导，对话链路过长难以持续追踪。

Polly 并非要取代工程师的技术判断，而是接管那些拖慢你效率的繁琐环节。Polly 能够理解你当前所关注的内容，据此采取行动，并在整个调试会话期间始终与你步调一致。

## 立即体验

如果你已经是 LangSmith 用户，Polly 已在右下角静候调用。你可以在任意页面使用快捷键 Cmd+I（Mac）或 Ctrl+I（Windows/Linux）唤起 Polly。

要开始与 Polly 对话，只需在工作区机密变量（Workspace Secret）中添加你所选模型提供商的 API 密钥，整个过程仅需 2 分钟。具体操作可参阅我们的官方文档。

如果你是 LangSmith 的新用户，首先需要配置 Tracing。一旦数据流入 LangSmith，Polly 即可开始协助你洞察系统运行状态并指导如何进行优化。

### 相关推荐

#### 借助 Deep Agents、LangSmith 与开源权重模型加速科学探索

#### 在第二代前沿智能（Second Frontier of Intelligence）之上构建系统的真实要义

#### LangSmith Managed Agents 正式发布

### 洞察你的 Agent 究竟在如何运行

LangSmith 作为我们的 Agent 工程化平台，致力于协助开发者调试 Agent 的每一次决策、评估迭代变更，并实现一键部署。

[返回索引](../索引.md)
