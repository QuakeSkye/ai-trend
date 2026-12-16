# Cursor 和原来的 Grok Build，现在分别叫什么？

2026-11-30  · 前沿视野 · 新发布 · 值得观察

[Grok · Simon Willison 转引](https://grok.com/news/cursor-is-now-grok-build) · [对照资料](https://simonwillison.net/2026/Dec/1/josh-dunsterville/)

开发者 Josh Dunsterville 在社交平台上调侃这串改名。查回产品公告，原先的 Cursor 成了 Grok Build 桌面应用，原来的 Grok Build 终端界面则成了配套终端产品。

日期采用官方公告。十二月一日 Simon Willison 摘录了这条 X 发言，原帖未能直接打开。产品变化已按官方公告核实。

## 中文精读

Codex 对照原文整理

### 先把两条产品线按时间排开

公告中的桌面应用沿用了原来 Cursor 的编辑器体验、助手会话和第三方模型选择，使用 Grok Build 这个名字。此前已经叫 Grok Build 的终端界面，则作为配套终端工具继续存在。终端产品还引入了 Cursor 的执行框架。

### 为什么搜旧教程会走错

同一个词在改名前后可能指两种界面。公告还标明，12 月 7 日起使用新的提及名称。看教程时要核对发布日期、画面显示的是桌面编辑器还是终端、作者是在什么入口调用助手。

### 证据边界

产品公告能核对名称和功能变化。社交平台那句评论来自 Simon Willison 的摘引，仅用于说明为什么读者会感到混乱，不是产品行为的证据。

## 原文全译（含图）

Grok Build 新闻 2026 年 11 月 30 日 · 3 分钟阅读

## Cursor 现已更名为 Grok Build

SpaceXSI 与 Cursor 的代码产品在 Grok Build 品牌下完成整合。

今天，我们将 SpaceXSI 与 Cursor 的 AI 编程产品统一至同一个名称下：Grok Build。

Cursor 成为 Grok Build 桌面端应用，具备更强的性能以及助力团队协作的新特性。原有的 Grok Build TUI 则成为其配套的终端产品，现已内置 Cursor 的 Agent 运行架构（agent harness）并支持第三方模型。核心应用体验保持不变：IDE、您的 Agent 会话以及第三方模型均可照常使用。

今年 8 月，SpaceX 完成了对 Cursor 的收购，将 SpaceXSI 与 Cursor 团队汇聚于同一屋檐下。我们整合了产品和机器学习团队；作为一个整体团队，我们将品牌统一在 Grok 旗下：

- Grok：通用对话助手

- Grok Build：专为开发者和企业团队打造的编程应用

- Grok Bot：面向通用知识工作的 AI 协作队友

- Grok API：涵盖语音、图像等领域的产品接口

- Grok Origin：以 Agent 为核心（agent-first）的代码托管仓库

## 全新的 Grok Build

在此次发布中，我们彻底重写了 Agents Window（Agent 窗口）——这是在 Grok Build 中与 Agent 协同编码的核心交互界面。全新的 Agents Window 加载速度更快，内存占用更低，响应速度提升至原来的 3 倍。

在超长 Agent 对话之间进行切换，过去可能需要数秒时间，如今已能实现即时响应。

为达成这一目标，我们对应用进行了架构重构：将繁重的任务转移至独立的 Worker 线程中，从而彻底释放渲染线程，以最快速度响应用户操作。此外，Agents Window 不再基于 IDE 内部的 VS Code 底层机制构建，而是从底层彻底针对并行管理数十乃至数百个 Agent 的场景进行了全新设计。

Web 端的 Grok Build 现已迁移至与全新 Agents Window 相同的底层架构之上，因此无论在浏览器还是在桌面端，云端 Agent 和 Projects 都能提供完全一致的流畅体验。

我们正是使用 Grok Build Projects 完成了这次重写工作。由工程师、产品经理和设计师组成的小型团队在同一个团队项目中协作，跨团队成员共享上下文并实现多 Agent 协同。整个重写工作在数周内便宣告完成，而原计划则需要数月。

最近几周，我们还为 Grok Build 增添了诸多全新功能，包括：

- Projects（项目），针对多人协作进行了彻底重构。现在多名团队成员可以在共享空间内协同使用 Agent，借助共享上下文来交付复杂特性或完成代码迁移。

- Apps。将您构建的内容一键部署为托管应用，并通过 URL 直接分享。

- Agents SDK。基于驱动 Grok Build 的同一底层运行架构，构建专属的 Agent 与应用。

- 计算机使用（Computer Use），支持本地与云端。Grok Build Agent 能够在您的本地机器或云端虚拟机上操控桌面应用并验证 UI 工作。

- 基于 SSH 的 Agent 现已支持在合上笔记本电脑屏幕后继续保持在后台运行。

Grok Build 全新的 Agents Window 即日起开启公开测试（Open Beta），并将在未来数周内更广泛地铺开。

## Grok Build TUI

终端是许多使用 Agent 进行开发的工程师最青睐的工作阵地。全新的 Grok Build TUI 保留了深受开发者喜爱的原有 Grok Build TUI 界面，并在底层运行了全新改进版的 Cursor Agent 运行架构。来自 Cursor CLI 的用户将获得一系列全新能力，包括 Agent 间协同、工作流以及记忆功能。

### 本次更新包含的内容

- 第三方模型支持。直接在终端内使用来自 Anthropic、Google 的最新模型以及开源模型。

- 代码模式与工作流（Code mode and workflows）。自动拆解大型任务，将其分发至数百个 Agent 并行执行，验证工作成果，并将最终结论汇总为一份报告。

- 动态记忆（Dynamic memory）。Agent 会从您的历史会话中学习并沉淀知识，从而使每次会话都能无缝衔接上一次的工作进度。

- Agent 间通信（Agent-to-agent messaging）。单次会话中的子 Agent 之间可以直接沟通、相互协调并扫清阻塞；同时您也可以在任意层级介入并对任意 Agent 进行引导。

- 远程控制（Remote control）。在笔记本电脑上开启会话，随后即可通过 Grok Build 移动端应用继续进行掌控。命令执行、文件编辑和测试依然在您的本地机器上运行。

Grok Build TUI 可与其他编程 CLI 互操作。运行 `/import-claude` 即可一步迁移您的 Claude Code 设置，包括权限、环境变量、MCP 服务器以及 Hooks。运行 `/resume-claude` 或 `/resume-codex` 即可在 Grok Build 中无缝继续您之前的 Claude Code 或 Codex 会话。

## 12 月 7 日起，请使用 @Build 替代 @Cursor

如果您目前在 Slack、GitHub、Linear、Jira 或其他应用中通过 @Cursor 进行呼叫，请自 12 月 7 日起切换为 @Build。调用 agent 的命令行与 API 自动化流程将继续按原样正常工作。

## 展望未来

全新的 Grok Build 是我们打造过的最完整、最强大的编程工具集，它将最优秀的 Agent、桌面端应用、终端界面和前沿模型融为一体。展望 2027 年，我们计划上线额外的 10 GW 算力储备，并发射我们的首颗 Starmind 卫星，让天基计算成为现实。这意味着每一位使用 Grok Build 进行构建的开发者，都将拥有聪明得多的模型与能力更强的 Agent。

立即在桌面端或终端中体验全新的 Grok Build。欢迎参加 12 月 3 日的研讨会以了解更多详情。我们期待您的反馈。

体验全新的 Grok Build

[返回索引](../索引.md)
