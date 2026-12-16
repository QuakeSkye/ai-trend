# 让 AI 连续干几小时，先划清哪些决定不能替你做

2026-12-15 00:01 · 前沿视野 · 高手用法 · 立即采用

[How I AI · Claire Vo](https://www.lennysnewsletter.com/p/how-i-ai-gpt-63-astra-review-how)

Claire Vo 分享了 72 小时使用 Astra 的体验。她认为目标明确的执行任务很合适，但在长时间自主工作时，模型有时过快选定方向，遗漏产品层面的考虑。

这是个人经验，不能拿她一次调动 70 个助手的规模当效率指标。真正能带走的是把选择方向和执行方案分开，明确允许 AI 自己决定的范围。

## 中文精读

Codex 对照原文整理

### 原链接其实介绍两期访谈

第一期谈 Claire Vo 连续 72 小时把 Astra 和长时间任务模式用于真实工作，第二期谈 Metaview 怎样在公司内部推广 AI。前者是个人使用观察，后者关注组织里有多少人反复使用。它们回答的是两个问题。

### 长时间执行什么时候值得开

Claire 提到多小时的代码整理、复现问题、检查预览环境和逐帧查看视频。它们都有可以反复检查的目标。她也指出，遇到简短任务，模型继续工作的倾向反而会增加等待。她观察到模型能很快推进已确定的做法，但有时候过早接受一个产品方向，没有把其他选择考虑清楚。

### 为什么需要中间证据

相比只问“做好了吗”，让助手在实际预览环境走一遍流程，会产生能被重新检查的结果。这一点能迁移到普通用户的工作中。比如制作一份活动报名表，标题写完不代表流程通了，还要看一次虚构的报名能否完整走完。报名表是延伸例子。

### 另一组数字的含义

Metaview 这期谈的是每周使用 AI 的员工占比。文中给出的具体数约 88%，标题用接近 90% 概括。它说明工具进入了多少人的工作习惯，不能等价成公司产出增长 90%。这也是个人体验、组织覆盖率与实际收益必须分开读的原因。

## 原文全译（含图）

## 🎙️ How I AI：GPT-6.3 Astra 深度测评 + Metaview 全员 AI 使用率如何达到 90%

### 来自 Lenny’s Podcast Network 旗下《How I AI》的本周精选内容


![原文配图](https://www.lennysnewsletter.com/p/fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F361d81ef-7faf-4d8e-8028-5d5e03432a9a_2329x551.png)


### 我曾极度讨厌 GPT-6.2，但 GPT-6.3 Astra 让我彻底改观

即刻收听：YouTube • Spotify • Apple Podcasts


![原文配图](https://www.lennysnewsletter.com/p/fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F69ee0268-01d6-411c-ab41-5f168a77583c_1600x114.png)


本期赞助商：

WorkOS——提供 SSO、SCIM、RBAC 等企业级能力，让你的应用迅速满足企业级交付标准

Vanta——实现合规自动化，化繁为简保障系统安全

在这一期单人播客中，Claire 让 GPT-6.3 Astra 和 Codex 持久模式（Persistent Mode）连续进行了 72 小时的真实实战演练——从调用 70 个子代理（subagent）连夜清理代码，到前端自动化测试、财务核算、股票分析研究，再到 3D 动画场景渲染。她深入分享了 Astra 在哪些场景下开拓了全新的创意空间，在哪些地方容易“翻车”，以及为什么她最终又回归了 Codex。

#### 核心要点提炼：

Codex 持久模式（Persistent Mode）解决了 GPT-6.2 最令人崩溃的痛点之一。Claire 此前对 GPT-6.2 最主要的抱怨就是它放弃得太早。而持久模式赋予了 Codex 连续工作数小时乃至跨夜处理任务的时间跨度；再结合 GPT-6.3 Astra 更高的 Token 使用效率，使得她能在睡前放心甩给它规模庞大得多的复杂问题。

AI 如今能够系统性清理快速原型开发阶段遗留的技术债务。在 ChatPRD、cxo.dev 和 JibJob 这几个项目中，Claire 累计删除了近 25 万行代码，涵盖测试、文档、第三方库以及废弃的 UI 组件。在一次通宵运行中，70 个子代理（subagent）累计删除了 117,000 行代码、新增 64,000 行代码、集中统一了重复逻辑，并保证了 8,000 个测试用例全部绿灯通过。

GPT-6.3 Astra 是一位顶尖的工程师，却是一位糟糕的产品战略家。Claire 发现，它的高效有时候是以牺牲思考的完整性为代价的，在长周期的自主运行任务中尤为明显。她放心地让 Astra 执行定义明确的系统设计规范（Specification），但绝不会让它来决定该做什么产品。

对于简单任务必须关闭持久模式，而当它开启时，侧边对话（side chats）至关重要。持久模式在复现 Bug、代码审查（Code Review）以及逐帧视频审查中极其好用，但面对简单需求时极易过度设计和用力过猛。在超长上下文线程中，侧边对话让 Claire 能够在不触发上下文压缩（Context Compaction）导致历史丢失的前提下，随时提问或构建新的 Skill。

持久模式与 Computer Use（计算机操作能力）相结合，构成了极其强大的 QA 质检闭环。在审查一次大规模的 ChatPRD 重构清理时，Claire 让 Codex 去对预览环境进行实操测试。它花了近两个小时自主穿透测试整个应用、校验前端界面、搜寻 Bug，并最终验证确认首个 Pull Request 安全无误、可以合并。

绘画风格的 3D 场景与动画短片现在基本可以用纯代码构建。Claire 利用 Blender 的 Grease Pencil 和一个定制的 C++ CPU 渲染器，推动 Astra 超越了生成老套太空射击或赛车游戏的局限。该模型目前在人体解剖结构上仍有欠缺，但只要某种视觉风格被沉淀并编码为一项 Skill，就能在后续的新创意中反复复用。

最大的创意瓶颈往往不在于模型智能，而在于人类的表达词汇量。几句关于定制 CPU 渲染器的生僻术语，生成出的效果就与 Claire 平时常规的 Blender 提示词有了天壤之别。此外，高频使用也暴露了 Astra 固有的创作成瘾倾向，例如总喜欢用“Every…”开篇、毫无征兆地画出章鱼和灯塔，以及使用过大尺寸的首字母大写。

GPT-6.3 Astra 是 Claire 眼中“充满乐趣”的模型，是一次名副其实的创意大爆发。虽然在特定动画生成上她仍会使用 Claude Code，在短视频剪辑时会配合使用 Gemini 与 Antigravity，但 Astra 真正填补了人们脑中所构想的各类游戏、电影与软件，与他们实际动手能开发出来的成果之间的鸿沟。

#### 本期节目包含的详细工作流拆解：

↳ 使用 AI Agent 针对预览部署环境实现前端自动化 QA 测试：https://www.chatprd.ai/how-i-ai/workflows/automate-front-end-qa-testing-for-a-preview-deployment-using-an-ai-agent↳ 利用 AI 与 Blender 构建可交互的绘画风动画：https://www.chatprd.ai/how-i-ai/workflows/create-interactive-painterly-animations-using-ai-and-blender

### Metaview 如何在全公司实现 90% 的 AI 使用率 | Nick Mayhew

即刻收听：YouTube • Spotify • Apple Podcasts


![原文配图](https://www.lennysnewsletter.com/p/fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Ffd31ad2c-9e0d-494e-8044-6f55702ec08e_1600x114.png)


本期赞助商：

WorkOS——提供 SSO、SCIM、RBAC 等企业级能力，让你的应用迅速满足企业级交付标准

Auros——AI 背后的全球化专业人才协作网络

Metaview 在不到一年的时间内，将全公司的 AI 每周活跃使用率从不足 20% 提升到了接近 90%。本期节目中，产品团队成员 Nick Mayhew 详细剖析了公司的运营与财务团队如何借助 Claude Code 和 MCP（Model Context Protocol）将一份普通的电子表格改造成实时的分析系统，随后演示了 Metaview 内部的 Slack 代码 Agent——Rook，该系统已辅助合并了超过 1,600 个 PR。他还分享了在搭建这些系统的过程中，Metaview 在落地实践、Agent 设计以及成本控制方面总结出的宝贵经验。

#### 核心要点提炼：

真正有价值的指标不是有多少人开通了 AI 账号，而是他们用 AI 做了什么。Nick 设计的监控系统按人员、部门、产品和工具追踪实际使用情况，揭示出了单纯统计授权报表根本看不到的深层模式——该系统甚至捕捉到了英国的销售代表（SDR）也在自主提交并交付代码。

非技术人员对数据的理解远比他们自己以为的要深刻。Metaview 的运营和财务团队在完全没有 SQL 背景的情况下，依靠 Claude Code 构建起了整个数据分析仓库。日常搭建财务模型的人本就理解何为清晰的 Schema 和单一事实来源（Source of Truth），Claude Code 只是为他们释放这套知识体系提供了一个崭新的交互界面。

当关键上下文仅隐匿于单个人的大脑中时，电子表格就注定会失控失效。Metaview 彻底淘汰了那张充斥着未标注补丁和连表操作的核心总表，替换为通过 MCP 协议互联的统一数据库。现在任何人都能直接提问并获取答案，不再依赖某一个专职的数据专家。

底层模型的迭代升级会带来使用率的突然爆发。在 Opus 5.5 发布后，由于 Agent 的能力瞬间迈上了新台阶，Metaview 的系统调用量出现了断崖式激增。Nick 由此总结出的一条核心法则是：切忌在 Agent 外围系统做过度工程化设计，应顺势让基础模型的演进红利去不断放大前期基建的投资回报。

构建内部代码 Agent 的过程，本身就是一场绝佳的产品教育演练。Metaview 的 Slack Agent——Rook，已经在 3,500 次 Session 中协助合并了超过 1,600 个 PR。Nick 在这一过程中沉淀的工程与设计经验，正反哺并塑造着 Metaview 如今对外售卖给客户的招聘 Agent 产品。

2027 年可能会成为 Agent 成本优化的关键之年。Nick 预计，各家企业都会先无脑接入最前沿的 Frontier 模型，等到账单寄来时，再开始将相对简单的任务重定向路由给成本更低的轻量模型。Metaview 目前已经开始评估模型选择的控制权限归属，以及是否应当允许员工自主设定个人的支出消费上限。

超高的普及率让剩下的未采用者变得清晰可见。Metaview 目前的每周 AI 使用率已达 88%，剩下的 12% 绝大多数是处于休假状态的人员。通过追踪细粒度使用情况，团队能够清楚识别出谁真正从中获取了价值，以及谁需要何种形式的针对性技术辅导。

Agent 扫清了阻碍人们投入所热爱事务的阻力。Nick 现在的写作产出大幅增加，因为 Opus 5.5 消除了面对空白页面时的畏难情绪；他在弹钢琴上也投入了更多时间，因为找乐谱这种繁琐杂务被 AI 导购 Agent 全盘接管。只要剥离掉一件事开展之前最令人厌烦的前置步骤，人们就会自然而然地多去做这件事。

#### 本期节目包含的详细工作流拆解：

↳ 使用自定义 Claude 连接器（Connector）查询公司内部的 AI 使用落地数据：https://www.chatprd.ai/how-i-ai/workflows/query-your-company-s-ai-adoption-data-using-a-custom-claude-connector↳ 利用 Slack Agent 实现全自动化会议前置准备：https://www.chatprd.ai/how-i-ai/workflows/use-a-slack-agent-for-automated-meeting-preparation

如果你喜欢这些内容，欢迎直接回复邮件，告诉我你还想深入了解哪些话题：AI 工程化工作流、团队招聘、增长策略、产品战略——任何方向均可。

下周见，  
Lenny

又及：想在每期新节目发布的第一时间收听？记得在各大常用的播客客户端上点击“关注（Follow）”。

## 可复制指令

目标和优先级按我的原话执行。格式、顺序和重复劳动自行决定。若涉及改变目标、删减关键功能、对外承诺或额外费用，先汇总选项与推荐理由，暂停相关步骤，继续其他独立工作。

## 关联面试问题

[Q24 · 涉及转账、删库、发邮件等高风险操作，Agent 的 HITL（人机协同确认）怎么设计？](../面试/Q24.md)

[返回索引](../索引.md)
