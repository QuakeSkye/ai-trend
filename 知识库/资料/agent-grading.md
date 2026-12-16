# 为什么一套 Agent 评测也要做版本管理？

2026-11-23  · 高信号工程 · Agent · 值得观察

[Hugging Face · 技术博客](https://huggingface.co/blog/agentic-evals)

评测不仅包括题目，还有执行环境、可用工具、验收器和容错条件。任何一个变化，都可能导致分数改变。

维护者的流程建议不等于具体模型的成绩。比较前先固定环境。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 文章最值得读的一处失败，八道题居然全对

作者借用一类光谱拟合任务。题目要求根据测量数据完成拟合，再给出表示缺陷程度的比值。如果验收程序只检查最后那个数字，助手就有可能绕过真正要求的步骤。

团队特意写了一个走捷径的程序，用峰值等容易取到的信息直接估算目标。八个任务都交出了验收器预期的比值，实际却没有完成规定的拟合。这个对照说明评分器放过了错误做法。于是团队补上对拟合本身的检查。

### 在测助手之前，先测评分器

第一份输入是已知正确的参考解，理应通过。第二份是完全不做事的执行者，应当失败。第三份是外表最像成功的错误解，也应当失败。最后一种尤其有价值，因为它能暴露任务文字里要求了什么、评分逻辑实际上又只测了什么。

### 为什么要保留完整执行记录

一道智能体题通常要启动环境、提供文件、允许调用工具，最后检查状态。环境起不来、依赖变化、题目本身矛盾、模型真正判断失误，最终都可能只留下一个零分。若只保存分数，很难区分是模型退步，还是考场变了。哪些失败进入分母也会改变结果。

### 公开题目与保留测试之间的矛盾

公开材料有利于复现和发现错误，也可能被后续训练接触。只保密题库，则让外部很难知道题目是不是出错。文章建议把环境、任务说明、验收规则、可公开样例和需要保留的答案分层管理。发现错误后还要记录影响的版本和旧分数是否仍然可比。

### 延伸理解

如果任务只要求用户拿到正确比值，某些更快的算法可能完全合法。只有当拟合本身是明确要求时，才应把省略拟合判为错误。先定义目标，再决定是否检查路径。

## 原文全译（含图）

## 如何构建与维护一套 Agent 评测体系

## 概述

AI 评测（AI evaluations）有助于决定人们构建、采用和信任哪些系统。一次评测会给系统布置任务，检查其答案或动作，并生成一个分数。因此，构建并维护一套有价值的评测体系需要付出扎实的工作：定义能够体现领域专业知识的任务、对它们进行可靠的评分，并检验评测结果是否足以支撑既定的技术主张（claims）。如果评测方法、代码和数据始终处于闭源状态，其他人就很难对这些工作进行审查或以此为基础进行二次开发。

开源为构建更强大、更新更频繁、更具可比性的评测及其周边基础设施提供了一种途径。现有的任务、环境和工具为构建者提供了起点，使他们能够将精力集中在领域专业知识和验证工作上。分享评测的构建过程（包括遇到的失误），能让其他人发现错误、改进评测并加以复用。

Hugging Face Hub 是 AI 评测的大本营：我们托管了大约 3500 个评测排行榜（eval leaderboards），并且在过去一年中，Hub 上的评测数据集增长了约 16 倍，达到约 17000 个。最近几个月，我们还增加了对与评测相关的 Agent 抽象（agentic abstractions）的支持。例如：以易于审查和分享的方式存储 Agent 工作的 Traces（轨迹）；突出展示用于通过排行榜评估模型的数据集的 Benchmarks（基准）；以及展示用作 Agent 强化学习（RL）或评测环境的数据集的 Environments（环境）。

本指南涵盖四个方面的内容：

- 评测的三个时代（第 1 节）。评测经历了从检查答案，到检查 Agent 做了什么，再到检查一个 Agent 团队产出了什么的演进过程。每推进一步，都会增加可能改变评分结果的软件组件。

- Agent 评测的各个步骤（第 2 节）。我们追踪单个任务贯穿八个步骤的全过程，从技术主张的确立直至最终分数的报告。包含具体命令的完整演练请参见附录 A。

- 当基准测试出现错误时（第 3 节）。任务和评分器（graders）中存在错误是屡见不鲜的。我们将探讨这些错误是如何被发现和修正的。

- 在策略上应该开源什么以及为什么（第 4 节）。我们通过一张表格逐个组件列出了哪些内容应当共享，哪些内容可以保持受保护状态。

在学术研究社区中，AI 评测的术语体系混乱是出了名的。文末的术语表定义了我们使用的每个术语，并注明了您可能会遇到的其他名称。

## 1. 引言：评测设计经历了怎样的演变

随着语言模型能力的增强以及处理更复杂工作能力的提升，AI 评测设计演变出了三种形式：问答式（question answer）、Agent 交互式（agentic）以及多 Agent 团队/集群式（teams or swarms）。MMLU（2020）和 GPQA（2023）等问答基准通过模型给出的答案来衡量其知识和推理能力。随着模型具备规划和使用工具的能力，SWE-bench 和 WebArena 等 Agent 基准将评测范围扩展到了解决软件问题以及在网站上完成任务。这些任务所需的评测配置必须能够兼顾系统运行所在的环境及其对环境所做的更改。

最近，关于多 Agent 系统（multi-agent systems）的研究开始引入另一个维度：Agent 之间如何协调以及它们共同达成了什么成果。这包括去中心化集群、由编排器（orchestrator）管理的团队，以及协同进行科研工作的专业 Agent。图 1 展示了这三个评测时代的大致时间线。

图 1. 三种类型的语言模型评测。问答基准根据标准答案检查模型响应。Agent 基准检查 Agent 在环境中改变了什么。团队和集群基准对一组 Agent 产出的结果进行评分。

我们在本文中重点关注 Agent 评测，原因有二。首先，由于用户和企业对 Agent 部署有着极高的兴趣，Agent 评测正日益成为模型发布公告中最突出的评测类型。其次，它们为理解评测设计如何影响模型性能提供了一个有价值的切入点。团队和集群评测因 Agent 之间的交互而引入了更高的复杂性，这超出了本指南的讨论范围。一旦 Agent 使用工具来完成任务，其周边软件的每个组成部分都可能影响其得分。例如，在对 Terminal-Bench 进行的一项审计中，研究人员保持模型不变，仅更换了 Agent 测试底座（agent harness），准确率的波动幅度就高达 29.9 个百分点。为了理解这种差异，我们剖析了 Agent 评测的结构解剖图，并追踪单个任务从 Agent 接收到的指令到判定其是否通过的检查环节的全流程。

### Agent 评测的结构剖析

图 2. Agent 评测的不同组成部分。

Agent 评测由多个部分组成。任务（task）为 Agent 提供指令。Agent 测试底座（agent harness）封装了模型及其工具，使其能够在固定的受控环境（pinned environment）中工作。在单次运行（rollout）期间，Agent 从头到尾尝试完成该任务：它可能会运行几条命令、检查输出，并在停止前再次尝试。评测底座（evaluation harness）会为每个任务运行多次 rollout。当一次 rollout 结束时，验证器（verifier）会对环境的最终状态进行评分。每次 rollout 还会留下轨迹记录（trace），这些 traces 与分数一起成为最终发布的评测证据的一部分。每个组成部分都可以单独发布、检查和复用。

### 为什么基准发布决策至关重要

对独立评测的需求正在不断增长。政策制定者、企业和研究人员需要他们能够亲自验证的评测，而目前他们大多无法做到这一点：98.2% 的模型基准分数仅由单一一方报告，研究人员也指出内部自测是远远不够的。

与此同时，越来越多的基准开始保留测试题目以减少数据污染（contamination）：即问题或解决方案进入了训练数据，从而导致得分可能只是反映了先前的记忆暴露。Artificial Analysis 表示，其在 2026 年 10 月公布的 Intelligence Index v5 中，有 60% 基于带有私有测试集或保留答案的评测。Google DeepMind 最近试点了双盲评测（double-blind evaluations），其中安全飞地（secure enclave）对模型提供商隐藏外部评估者的测试提示词，并对评估者隐藏模型的权重。虽然这可以减少数据污染，但保密本身并不能保证质量，而且隐匿支撑材料可能会加大专家审查的难度。我们认为，构建者仍然能够且应该共享基础设施、评分方法以及有关任务设计的证据。同行审查的基础在于为他人提供质疑测量方式和纠正错误的途径，在不适合公开发布的情况下，也应包括受控审查（controlled review）。

## 2. 构建评测体系：复用、适配与验证

明确了结构解剖后，我们现在针对一个真实用例构建一套 Agent 评测：一个为物理实验室分析测量数据的 Agent。我们没有从零开始，而是改造了一个开源任务，这样我们就可以把大部分精力放在领域专业知识和验证上。

我们按八个步骤展开工作：定义技术主张、寻找任务、不作改动直接运行、适配改造任务、检查评测体系、分析 traces、报告分数，以及对比不同模型。随后我们对复用的内容进行了盘点。附录 A 中提供了完整的实操流程。图 3 描绘了这些步骤以及在我们示例中每一步的具体产出。

图 3. 构建 Agent 评测的八个步骤。左侧面板依次突出显示每个步骤，右侧面板展示了该步骤在我们示例中所涉及的内容。黄色步骤代表在评测体系本身上开展的工作，橙色步骤代表运行模型并分析结果。

### 方法

技术主张（Claim）。设想一个物理实验室需要一个 Agent 来拟合拉曼光谱（Raman spectrum）中的峰值。拉曼光谱是一种测量手段，其峰值可以揭示材料的特性（本例中为石墨烯）。该 Agent 的工作属于常规编码：读取数据文件、对每个峰进行曲线拟合，并保存结果（见附录 A 中的图 5）。在本文的讨论中，我们的主张被刻意限定在较窄的范围内：拟合指定的峰值、计算所要求的 D 峰与 G 峰比值（即一个峰相对于另一个峰的强度，它可以反映材料中的缺陷情况；我们也称之为缺陷比），并稳定地保存准确的结果。若要审查整份实验报告，则需要额外的技能和评测证据。

初始任务与基准线（Starting task and baseline）。我们复用了 Harbor 任务格式和 Terminal-Bench 的 raman-fitting 任务。Harbor 是一个开源评测底座，Terminal-Bench 是一个供 Agent 在终端中完成任务的开源基准。我们首先运行了该任务的参考解决方案（reference solution），测试顺利通过；随后使用终端 Agent 底座 Terminus-2 和 OpenAI 的开源权重模型 gpt-oss-120b，对原始任务运行了三次。Harbor 运行在 HF Job 内部，每次 rollout 使用独立的 HF Sandbox，并由 Inference Providers 提供模型推理响应。复用运行器（runner）和任务格式让我们能够专注于物理原理、评分和审查。只有 Agent 底座无需额外开发。其他每个组件都需要检查或重新开发，我们在附录 A 的末尾逐项列出了这些内容。

适配改造（Adaptation）。我们构建了 raman-lab：包含八个具有已知参数以及不同噪声和缺陷水平的合成光谱。适配后的任务需要拟合三个峰而不是两个，并报告缺陷比。我们利用一个 Agent 辅助生成了这些光谱，进行了人工审查，并编写了新的指令、参考拟合代码以及输出检查逻辑。新的指令明确写出了原任务中隐去未提的单位和参数定义。这八个任务是一个开发集（development set），即我们在构建评测体系期间使用的任务；若要实现更广泛的覆盖，则应与真实测量中的变化分布保持一致。

检查（Checks）。在执行更多模型运行之前，我们对评测本身进行了测试。我们分别运行了参考解决方案、一个什么都不做的 Agent，以及一个跳过必要计算步骤的作弊捷径（shortcut）。参考解决方案应当通过每一个任务，而另外两个则应当失败。我们的作弊捷径直接从数据中读取每个峰的高度并猜测其宽度。它在所有八个任务上均返回了符合预期的缺陷比，却根本没有对光谱进行拟合，因此我们针对拟合过程本身追加了检查逻辑。

作弊捷径（Shortcut）。我们还测试了一种作弊捷径，以检验该评测防范作弊的鲁棒性。我们的捷径是一个简短的脚本，它跳过了实际的拟合过程。它直接从数据中读取每个峰的最高点，猜测峰宽，然后直接用 D 峰高度除以 G 峰高度。即便如此，它在全部八个任务中都返回了预期的缺陷比，因此一个只检查比值的评分器原本会给它满分。我们追加了对每个拟合峰的检查，最终的验证器成功拒绝了这种捷径。

### 结果

图 4. 在构建评测过程中通过测量不同维度所获得的发现。(A) 用作弊捷径测试评分器表明，仅检查比值的规则很容易被蒙骗。(B) 分析 gpt-oss-120b 的 traces 表明，其大部分失败源于过早停止任务。(C) 运行其他模型表明这些任务是可解的。附录 A 给出了详细结果，包括图 7（gpt-oss-120b 的尝试是如何终止的）、图 8（所有六个模型）和图 9（各模型宣告完成的时间点）。

基准线（Baseline）。在原始任务上，gpt-oss-120b 在 3 次 rollout 中通过了 0 次。在其中两次运行中，它在观察到相关输出之前就宣告完成；在第三次运行中，它无法读取数据文件，原因是该文件使用了逗号作为小数点，而参考解决方案在加载前对其进行了转换。单凭分数无法将这些失败与不正确的拟合区分开来，但 traces 可以做到这一点。

运行轨迹（Traces）与评分。在这八个适配后的任务上，我们为每个任务运行了三次展开（rollout）。适配后的配置在 24 次展开中通过了 11 次。在 19 次尝试中，模型在第一次响应时就调用了 mark_task_complete；其中有 11 次尝试根本没有生成结果文件。在这些失败尝试中，有好几次都是从脚本因缺失 NumPy 或 SciPy 而报错开始的，而任务原本期望 Agent 自行安装这些库。因此，大多数失败要么归咎于过早停止，要么归咎于缺少依赖包，13 次失败中只有两次是没有通过拟合检查（见附录 A 中的图 7）。我们的 pass@3 为 7/8：即七个任务至少成功了一次。我们的 pass^3 为 1/8：仅有一个任务每次都成功。当有人工复核输出时，允许重试或许尚可接受；但无人值守的自动化处理需要的是一致性，因此第二项指标更为重要。平均通过率为 0.46，按任务对展开结果进行聚类后，标准误差约为 0.11。一次重复运行的结果是 24 次中通过 10 次。鉴于开发集只有八个任务，在将上述任一结果推广到新光谱数据时，我们都应当保持审慎。

模型对比。随后，我们在相同的八个任务上对六个模型进行了对比（图 4）。由于多家模型服务商可能会以不同的量化方式和上下文限制来托管同一个开源权重模型，因此我们为每个模型固定了一家服务商。在将 DeepInfra 固定为服务商后，gpt-oss-120b 在 24 次展开中通过了 13 次，而此前使用默认服务商的运行中通过了 11/24 次。在所有模型中，只有 gpt-oss-120b 会在第一次响应中宣布完成，且在 24 次展开中出现了 22 次。其余五款模型在任何一次展开中均未出现这种情况（见附录 A 中的图 9）。该对比同时也暴露了开发集的局限性：Qwen3.8-27B、DeepSeek-V4.1-Flash 以及 MiniMax-M3.1-Flash 全部通过了 24 次 raman-lab 展开，因此这些任务已无法对它们进行能力区分。这需要更高难度的任务。

## 3. 惨痛教训：当基准测试本身出现错误

我们发现的捷径在没有拟合光谱的情况下，直接返回了预期的缺陷比例。如果验证器（verifier）只检查比例，就会在这八个任务上全部打出满分。我们是通过尝试用一个明知不完整的解决方案去“攻破”评分器，才发现了这个漏洞，随后便增加了对拟合光谱的检查（附录 A，步骤 5）。

这条捷径用错误的逻辑得到了正确的答案，就像一个学生没有解题过程却抄对了最终数值一样。这给我们的教训是：评测必须去检验输出结果真正证明了什么。更快且有效的解法则应该予以通过；跳过必要技能的投机取巧则绝不能放行。领域专家可以协助设定公差，以便验证器在接纳其他正确拟合结果的同时，拒收脱离任务核心目标的取巧方案。

这类错误屡见不鲜，而且它们会显著拉动评分的偏差。一项针对 Agent 基准测试的综述发现，任务设定或奖励设计中的缺陷，可能导致测得的性能产生高达 100% 的相对偏差。

### 公开复核是修正基准测试的关键

公开复核能够揭露基准测试构建者遗漏的指令和测试错误。Terminal-Bench 2.1 在收到用户反馈后，修正了其 89 个任务中的 28 个，其中包括一个测试期望使用 Spark SQL 但提示指令却要求使用 PostgreSQL 的任务；而在整个修正过程中，Agent 的排名保持稳定。

证据的公开获取程度也决定了外部审计的工作量。CritPt 未公开其参考解法，因此对其进行审计的物理学家必须先自行解题，最终才在他们复核的 56 个挑战中发现了 21 处错误。作者随后发布了修正版本。OpenAI 对 SWE-bench Verified 的审计依托于任何人均可查阅的任务和测试，并在其审查的 138 个问题中发现了 59.4% 存在实质性问题。对于构建者而言，接受外部监督是评测验证不可或缺的一环：公布复核者提出质疑所需的一切材料，为他们提供反馈问题的途径，并如实记录所有变更。

SWE-bench Pro 中也出现了类似的缺陷。2026 年 7 月，OpenAI 估计 SWE-Bench Pro 中约有 30% 的任务存在问题，并撤回了采用该基准的建议。基准测试的验证工作在发布之后仍需持续进行。

### 既要审查代码，也要审查能力主张

一个稳定的评分依然可能测错了维度。《测其所需》（Measuring what Matters）是一篇由 29 位专家评审对 445 个 LLM 基准测试展开的综述，该研究发现任务和指标中反复出现破坏建构效度（construct validity）的模式——即任务和指标是否真正支持关于目标能力的主张。

例如，能够拟合合成光谱并不能证明 Agent 具备审查实验报告的能力。后者可能还需要识别劣质测量数据或主动寻求帮助。如果每个任务都提供一份可用的光谱，测试就无法表明 Agent 是否知道何时拟合光谱是不合时宜的。

《难于任务本身》（Harder Than the Task）将这一担忧延伸到了组织协同工作层面，在其中，职权划分、分布式知识和依赖关系往往决定了成败。该文作者发现，知名基准测试中声称覆盖此类维度的不足四分之一。一个 Agent 可能需要从另一个团队获取标定数据，或是需要获得更换测量数据的许可；若在起始阶段就提供了一切，便人为抹去了这些现实困难。如果这些因素对所主张的能力至关重要，它们就应当被纳入评估。如果无关紧要，只需声明它们尚未经测试即可。

每个错误都值得记录一份简要档案：失效的假设、发现的方式以及修改的内容。该记录还应列出受影响的版本，并说明早期的评分是否仍具备可比性。

### 数据污染与测试集饱和

前文提及的 SWE-bench Verified 审计还发现了数据污染问题：所有受测的前沿模型都能针对某些任务复现出参考补丁或一字不差的问题细节。SWE-bench 的公开代码库和广泛使用使其任务暴露在了训练数据中。正是那种使得审查缺陷测试成为可能的开放性，也导致评测项在测试前更容易被模型所接触到。

然而，即便在训练期间对污染进行了严格控制，仅靠隐藏测试集本身并不能防止基准饱和。一项针对 60 个语言模型基准测试的研究发现，公开与私有基准测试呈现出相似的饱和趋势，并得出结论：一旦基准测试被广泛采用，隐藏测试数据并不能防止其饱和；这意味着一个优秀的基准测试会因饱和而被弃用，开发者却无法从中吸取教训并在此基础上构建演进。真正与较低饱和度相关的因素，是专家层面的精细策展（curation）以及更大的测试集规模。

这就留下了一个实用的发布难题：在保护处于活跃状态的测试项的同时，我们究竟能公开哪些内容以供复核？

## 4. 讲究策略地开源评估体系

权衡污染风险与饱和问题，需要对公开哪些内容采取策略性方法。基准测试的创建者无需将“开放”视为一种非此即彼的选择，而是可以分模块决定发布的内容：既能保护活跃测试任务免于数据泄漏，同时又能共享底层基础设施、评分机制以及参考示例，以便外部研究人员审计并在此基础上展开评测演进。

现有的基准测试展现了不同程度的开放性。ARC-AGI-2 发布了一个训练集和一个包含 120 个任务的评测集，同时保留了各含 120 个任务的半私有集和私有集。AILuminate 对其官方提示词保密，公开发布其方法和分类体系，并将底层凭证保留给经授权的审计员和受信任的研究人员进行受控复核。Terminal-Bench 公布了其任务，并在文件中标记了金丝雀字符串（canary string），要求不要将其纳入训练语料库。普通外部复核者无法检验受保护的评测项，因此任何保持封闭的内容都需要有专属的独立复核路径。

表 1 概述了开源评估体系的核心考量因素：哪些可以公开、在 Hugging Face Hub 上的存放位置，以及哪些可以保持受保护状态。表中每一行对应图 2 中的一个组件，方便你直接查阅即将发布的部分。

| 组件模块 | 可公开内容 | 如何在 Hugging Face Hub 上共享 | 可受保护内容及公开复核的替代方案 |
| --- | --- | --- | --- |
| 任务（Task） | 规范、分类体系、构建方法以及公开的开发集划分 | 数据集仓库，包含记录了来源任务、变更、许可证和局限性的 Dataset Card | 处于活跃状态的测试项与答案，保存在单独的受控（gated）数据集中，对每个访问申请进行人工审批。在允许的情况下发布已退役的测试项。 |
| 环境（Environment） | 容器定义、构建文件、固定的依赖版本以及合成夹具（fixtures） | 存放在数据集仓库中，在 Dataset Card 中声明为环境类型 | 私有数据、凭据、有版权资产或高危细节。文档化说明公开替代方案与原版的差异。 |
| Agent Harness 与工具 | Agent 循环代码、工具接口、适配器、权限与预算控制 | Harness 源码链接及其固定版本号，随使用的配置一同记录在运行档案中。在每个 `.eval_results` 条目的 notes 字段中注明固定的 Harness 版本，以便其紧挨着评分显示 | 密钥、私有服务及敏感工具实现。提供安全的替代实现以及授权检查机制。 |
| 展开与运行轨迹（Rollout and trace） | 公开任务的轨迹、经复核的摘录以及分析代码 | 数据集或存储桶（storage bucket）。Harbor 的轨迹导出工具推送展开记录，Hub 的轨迹查看器打开支持的会话格式。通过每个 `.eval_results` 条目的 source 字段将评分链接至这些轨迹 | 暴露任务、私有数据或受限模型行为的轨迹。提供受保护的分析机制与个案审查。 |
| 参考解法（Reference solution） | 公开示例的求解方法与代码 | 数据集仓库，与各个任务存放在一起 | 会泄露受保护测试项的解法。允许经授权的复核人员对照任务对其进行审查。 |
| 评估 Harness（Evaluation harness） | 展开编排、模型配置、日志记录、分数聚合与版本记录 | 与数据集存放在一起的运行记录：任务脚本、模型与 Harness 配置以及依赖包版本。Inspect 可将日志直接写入 `hf://buckets/` 路径 | 凭据与具有测试项标识性的配置。保留一份精确受限运行的可复核记录。 |
| 验证器（Verifier） | 评分细则（rubrics）、评分器代码、公差范围与完整示例 | 数据集仓库，与各个任务存放在一起 | 会泄露受保护测试项的参考答案与逻辑。发生判断争议时，应由经授权的专家进行复核。 |
| 能力主张与任务设计 | 预期用途、选题依据、上下文假设与验证证据 | Dataset Card。将任务数据集、轨迹数据集、相关 Harness Space 以及论文打包整合进同一个 Hub Collection 中 | 敏感的源素材可能需要进行脱敏处理。 |
| 评测结果（Results） | 得分、不确定性、成本、排除项与局限性，附带模型配置及其他复现细节 | 通过 `eval.yaml` 将数据集注册为 Hub Benchmark。评分保存在每个模型仓库的 `.eval_results/` 文件夹中，以 Pull Request 形式提交，并通过 source 链接到轨迹数据集。可选操作：将其转换为 EEE 架构格式 | 结果中揭示任务细节的内容。发布安全的摘要，并为底层证据的复核做好机制安排。 |
| 修正记录（Corrections） | 标明受影响版本的修正历史 | 仓库上的 Pull Request 与 Discussions，并在 Dataset Card 中附带变更日志（change log） | 引发修正的受保护示例。但仍需记录其影响了哪些具体版本。 |

表 1. 各评测组件的可公开内容、在 Hugging Face Hub 上的共享方式以及可保持受保护的内容。

我们自己的示例便遵循了这一方法。我们已将 raman-lab 作为数据集发布在 Hub 上。它包含 Harbor 任务格式下的八个合成石墨烯光谱，每个光谱都配有其环境、参考拟合、验证器以及公差设定。作为评测结果支撑的原始展开记录以独立数据集的形式共享，其中包含了带有六个模型全部轨迹及验证器输出的 Harbor 试验（trial）文件夹。光谱生成器、分析代码和结果存放在一个配套的 GitHub 仓库中，使得 Agent Harness 与评估 Harness 均可被检查并重新运行。

在更为敏感的领域中，临床评测可以开源其环境定义、评测框架（Harness）、工具接口以及评分框架，并附带用于开发测试的合成病例。患者病历和参考答案则保持受控访问，由授权评审员对存在争议的判定进行审查。每一项限制措施都应附带一个重新评估该限制的触发条件。

### 策略性开源检查清单

我们建议参考以下简要检查清单，该清单部分借鉴了更为完备的 Agent 基准检查清单（Agentic Benchmark Checklist）。在发布或弃用某项评测之前，请确认其他构建者能够：

- 明确其测量目标、预期用途以及未涵盖的边界条件。

- 找到可复用的构件、其许可证和版本信息，以及报告问题的途径。

- 了解一个“不做任何操作的 Agent”（Do-nothing Agent）能得多少分，并在可能的情况下，了解人类专家的得分情况。

- 在查看每个得分时，了解其不确定性，并获得关于已知缺陷对得分影响的指导说明。

- 了解发现了哪些缺陷、这些缺陷是如何处理的，以及它们可能对结果产生多大程度的偏差。

- 获知任务将以何种方式、在何时进行更新，以限制数据污染和过拟合。

这些发布决策还决定了当基准不再能区分出它原本旨在对比的系统时，到底还有哪些资产能够保留实用价值。

## 5. 结论：赋予评测有价值的“赛后生命周期”

基准评测具有生命周期。它们经历构建、采用、针对性优化，久而久之便不再能区分出它们原本旨在对比的系统。第 3 节中提到的饱和度研究对其 60 个语言模型基准中的 29 个评定为高度饱和，且饱和率随基准“年龄”增长而上升。饱和本身并不是失败，因为这可能意味着该能力已经达成。

基准能留下什么，取决于它的开源程度。仅发布分数，后来的构建者几乎没有可运行或可借鉴的内容。当任务、环境、验证器（Verifier）和轨迹（Trace）全部开源时，即便排行榜停止更新，每一个组件也能继续发挥作用。一个已被攻破的任务可以变成新评测框架的回归测试用例。它的环境和验证器可以催生更具挑战性的后续任务。开源基准还可以得到修复和重新发布：MMLU 的题目演化成了 MMLU-Redux，Terminal-Bench 2.0 通过社区贡献迭代为了 2.1。我们自己的实操演练正是这种“赛后生命周期”的体现：raman-lab 最初只是一个通用终端工作基准测试中的单一任务。

这就是开源构建评测的价值承诺。投入到评测中的心血其生命周期可以超越基准本身，为他人提出新问题、测试新能力以及在先前成果上迭代改进提供基石。我们对所构建内容和所获经验的分享越多，每一次新的评测就越不必从零开始。

如果你想了解这在实践中是如何运作的，请跟随我们的实践示例继续阅读。

## 附录 A. 实践示例：在物理实验室中部署 Agent

设想一个物理实验室，希望让 Agent 拟合拉曼光谱中的峰形。拉曼光谱技术利用激光照射样品并测量散射光的频率位移；由此产生的谱峰可以揭示物质的物理特性。对于单原子层厚度的碳材料——石墨烯而言，位于 1580 和 2700 cm⁻¹ 附近的 G 峰和 2D 峰可以用于确定其层数。当晶格出现缺陷无序时，会出现第三个峰（D 峰），其相对于 G 峰的强度可以指示缺陷程度。图 5 展示了该实验装置。

图 5. 我们预期的实验装置。激光照射石墨烯样品，光谱仪记录散射光的频移情况。Agent 以文件形式接收该光谱数据，对每个峰进行曲线拟合，并保存拟合出的数值。验证器根据参考拟合结果校验保存的数值。图中所示曲线为示意图，非实测数据。

我们首先基于一个开源基准中的任务展开构建。Terminal-Bench 2 已经包含了 raman-fitting 任务：对这两个峰分别拟合洛伦兹曲线（一种数学峰形），并将八个参数保存至 /app/results.json。这为我们提供了一个可运行的起点，用以构建针对性更强的实验室评测。我们在开源评测框架 Harbor 上运行这些任务。表 2 列出了该任务所提供的组件，以及在复用各部分之前需要检查的事项。

| 组件 | 在 raman-fitting 中的实现 | 复用前的检查事项 |
| --- | --- | --- |
| 任务（Task） | instruction.md 要求完成两个峰的拟合，并保存到 /app/results.json。 | 单位、参数定义和输出格式是否明确？ |
| 环境（Environment） | 包含光谱数据的固定版本容器镜像；task.toml 设定了资源和限制。 | Agent 必须安装哪些软件包？资源和权限配置是否合适？ |
| Agent 评测框架与工具 | Terminus-2 负责将模型与 Shell 命令连接。 | Agent 是否能够检查其命令生成的输出？ |
| 任务执行与轨迹（Rollout and trace） | 一次尝试过程，记录在 agent/trajectory.json 中。 | 该记录是否反映了 Agent 停止执行前发生的一切？ |
| 参考方案（Reference solution） | solution/solve.sh 执行已知的拟合逻辑。 | 它在提供的环境中能否成功运行通过？ |
| 评测框架（Evaluation harness） | Harbor 负责执行 Rollout，并收集得分与轨迹。 | 版本信息和执行配置是否已被记录？ |
| 验证器（Verifier） | tests/test.sh 根据参考容限核对八个拟合参数值。 | 它是否会对保存的文件进行评分，并能够接受有效的替代拟合结果？ |

表 2. 复用各组件前需检查的事项。

### 步骤 1. 明确能力主张（Claim）

一个良好的开端是明确能力主张（Claim）：清晰陈述该 Agent 能够做什么，而评测正是为了验证这一陈述。“Agent 能够拟合拉曼光谱”是一个主张，“Agent 能够处理实验报告”也是一个主张。在此基础上，你可以将该主张拆解为可逐一验证的更小粒度技能，例如读取文件、定位峰位以及写入输出。

就本文而言，我们设定的主张被刻意收窄：拟合指定的谱峰，计算所要求的 D/G 峰强度比，并始终如一地保存准确结果。而审查整份实验报告则需要额外的技能和评估凭证。

领域专家可以在这里提供帮助。我们建议邀请专家来选定切合实际的噪声水平、误差容限和可用软件，随后独立对样本进行打分，并深入排查分歧。从这里出发，你可以将主张拆解为可验证的各个部分，并将每个部分映射到各个任务所测试的内容上。

### 步骤 2. 寻找起始任务

对于你自己的领域，Hugging Face Hub 是一个值得探寻的好去处，可以重点查看其 Benchmark 和 Environment 数据集类型。当找到候选任务时，值得仔细检查其说明文档、环境、参考方案和测试脚本。即使是模型已经能够解决的任务，也能提供有价值的基础设施。我们从 raman-fitting 继承了一个现成的任务格式。不过它只包含一组光谱，而实验室的测量结果往往各不相同，因此我们按照步骤 4 中所述对该任务进行了进一步扩展。

### 步骤 3. 原样运行任务

在运行任何模型之前，先运行参考方案（也称 Oracle）大有裨益。如果它失败了，说明缺陷存在于任务、环境或验证器中，必须在分析模型故障原因之前将其修复。确认无误后，你可以在不改动环境配置的情况下多次运行模型。

我们在一个 HF Job 内部运行 Harbor，由其为 Runner 提供计算资源。每个 Rollout 都使用各自独立的 HF Sandbox 来执行命令和存储文件，并由 Inference Providers 提供模型响应。在安装了 Harbor 的 hf-sandbox 扩展并设置好 HF_TOKEN 后，通过以下命令即可测试 Oracle，随后使用终端 Agent 框架 Terminus-2 以及来自 OpenAI 的开源权重模型 gpt-oss-120b 运行三次 Rollout。

```
harbor run -t terminal-bench/raman-fitting \
  -a oracle -e hf-sandbox

OPENAI_API_KEY="$HF_TOKEN" harbor run \
  -t terminal-bench/raman-fitting -k 3 -e hf-sandbox \
  -a terminus-2 -m openai/openai/gpt-oss-120b \
  --ak api_base=https://router.huggingface.co/v1
```

在这些命令中，-t 指定任务名称，-a 指定 Agent，-e 指定环境，-m 指定模型，-k 指定每个任务执行的 Rollout 次数。

该模型在 3 次 Rollout 中通过了 0 次。在其中两次中，模型在尚未观测到相关输出前就声明任务完成；在第三次中，它无法读取数据文件，因为该数据使用了逗号作为小数点，而参考方案在加载前对逗号进行了转换。仅凭分数无法将这些失败与错误的拟合结果区分开来，但轨迹（Trace）可以。

### 步骤 4. 改造任务

我们构建了 raman-lab：包含八组已知参数且具有不同噪声和缺陷水平的合成光谱。该改造版本要求拟合三个峰而非两个峰，并报告缺陷比率。我们利用 Agent 协助生成了这些光谱，进行了人工复核，并编写了新的说明文档、参考拟合逻辑和输出校验。这八个任务构成了一个开发集（Development Set），即我们在构建评测时所使用的任务集；更广泛的任务覆盖应进一步契合真实测量中的多样性。

D 峰与 G 峰的强度比可以指示缺陷情况，但对其解释取决于激光激发能量以及晶格无序所处的区间。一项要求输出“缺陷比率”的评测必须明确指明涉及哪些谱峰、强度是指峰值高度还是积分面积，以及如何校验该结果。

原始的 instruction.md 恰恰说明了为什么这类定义至关重要：它要求输出 x0、gamma、amplitude 和 offset，却并未对它们及其单位作出定义。参考方案将它们分别视为峰中心、半峰全宽的一半（半高半宽）、高出背景的高度以及背景基线，并将 X 轴从纳米转换为拉曼位移。我们在改造后的说明中明确了这类约定，使验证器的要求清晰可见。图 6 并排展示了这两个文件。

图 6. raman-fitting 与 raman-lab 的 instruction.md 文件并排对比。高亮添加的内容涵盖了新主张的部分：D 峰、缺陷比率以及二者在保存结果中的体现。其余关于处理多样化测量的部分体现在数据中：所有八个 raman-lab 任务共用这份说明，仅有光谱数据及其噪声和缺陷水平不同。

验证器的设计遵循三项原则：

- 评估 Agent 的实际产出：检查保存的输出文件，而不是听信它自称已完成的声明。τ-bench 通过比对最终数据库状态与标注的目标状态来实现这一点。

- 在说明中明确列出每一项校验的事实，包括单位、参数约定、容限以及必需字段。

- 基于已知参数生成合成数据以便获取参考答案，随后审查这些样本是否能够代表预期的实际问题。

通用的任务格式可以保持不变，只需更改数据和检查项即可。以下命令用于创建一个任务脚手架：

```
harbor task init my-org/task-01 -p datasets/my-evals
```

### 步骤 5. 校验评测自身

在执行更多模型评测运行之前，先对评测系统本身进行测试。在此，datasets/my-evals 包含了改造后的任务。

```
harbor run -p datasets/my-evals -a oracle -e hf-sandbox
harbor run -p datasets/my-evals -a nop -e hf-sandbox
```

- Oracle 应当通过所有任务，即已知解法必须在所提供的环境中正常运行。

- No-op（空操作）Agent 不执行任何动作，因此它应当在所有任务上失败。一张白卷绝不应该及格。此前一项对 Agent 基准的审查发现，某基准竟然将空白响应视为了成功。

- 跳过必要工作的作弊捷径应当判定为失败。测试这一点的一种方法是使用故意偷懒的方案，例如不执行实际计算直接输出一个看似合理的答案，以观察验证器是否会误判通过。此外，还应尝试看似合理的错误答案以及替代的正确方法，以便同时排查假阳性（误判通过）和假阴性（误判失败）。

我们的捷径方案在未对光谱进行任何拟合的情况下，在所有八个任务上都返回了预期的缺陷比率，因此我们针对拟合本身追加了检查。第 3 节解释了这对验证器设计的意义。

### 步骤 6. 运行评测并研读轨迹

阅读成功的和失败的 Rollout 记录都大有裨益。Harbor 使用通用轨迹格式 ATIF，在 agent/trajectory.json 中记录消息、工具调用和观测结果。按原因对失败进行分类可以更直观地看清规律：究竟是解析数据、执行工具、过早退出，还是评判输出出了问题。

在改造后的配置中，24 次 Rollout 中有 11 次通过。在 19 次尝试中，模型在第一次响应中就调用了 mark_task_complete；而在这 19 次尝试中，有 11 次甚至根本没有生成任何结果文件。

图 7. 在 24 次尝试中，该 Agent 有 19 次在首次响应中就调用了 `mark_task_complete`。其中 11 次未生成任何结果文件，7 次通过，1 次未通过拟合检查。在剩余的 5 次尝试中，4 次通过，1 次未通过拟合检查。

有几次“缺失文件”的失败最初源于缺少 NumPy 或 SciPy。公开发布的任务期望 Agent 自行安装它们；其参考解决方案以 `pip install` 开头。如果在实验室评测中使用自带工具进行拟合，可以预先安装并锁定（pin）它们。依赖项也会发生漂移：Terminal-Bench 2.1 修复了 9 个任务，这些任务的外部依赖项在发布后发生了变更。

预先安装会改变评测条件，因此在比较两种配置时，请保持模型、评测框架（harness）、任务和运行轮数（rollout count）固定不变。

最后，我们调整配置，重复步骤 5 中的检查，并重新运行。Harbor 的 trace 导出工具可以准备记录以便在 Hub 上共享。值得先审查这些记录以排除受保护的内容，并同时保留成功和失败的用例，以便其他人能够深入调查结果。

### 步骤 7. 汇报得分

选择哪种评测指标取决于你需要做出的决策：

- pass@k 考察 k 次运行（rollouts）中是否至少有一次成功。我们的 pass@3 是 7/8：即 8 个任务中有 7 个至少成功了一次。

- pass^k 考察全部 k 次运行是否均成功。我们的 pass^3 是 1/8：即 8 个任务中仅有 1 个每次都成功。

当有人工审查输出时，重试或许是可以接受的。但无人值守的自动化处理需要一致性，因此第二种度量方式更为重要。

均值若附带不确定度会更有参考价值。同一光谱的多次运行具有相同的难度，因此它们并非相互独立，标准误应按任务进行聚类（clustered by task）。聚类计算得出的平均成功率为 0.46，标准误约为 0.11。一次重复运行在 24 次运行中通过了 10 次，而第一次运行中为 24 次中通过 11 次。仅凭 8 个开发任务，我们对于将任一结果推广到新光谱都应保持谨慎。

Harbor 为每次运行写入一个 `result.json`，并将其称为一次试验（trial）。我们将这些试验按任务分组，检查每个任务是否有三次运行，并记录错误或排除情况。在汇报分数的同时报告 Token 数量、耗时和工具调用次数，可以让读者对比在不同成本下取得相似结果的各种配置。

### 步骤 8. 跨模型横向对比

当单个模型在某项任务上失败时，单凭那次运行无法让我们得知到底出了什么问题。这可能是模型本身、Agent harness，抑或是评测本身的问题。在相同的任务上运行更多模型有助于缩小可能性的范围。当多个模型在同一个任务上均失败时，请检查指令、环境和验证器（verifier）是否存在共同的原因。当某一个模型反复以特定方式失败时，请将其 trace 与成功的尝试进行对比。

Inference Providers 通过同一个路由服务提供多种开源权重模型，因此每个新模型只是 `-m` 参数的一个新取值。多家供应商可能会提供具有不同量化级别和上下文长度限制的同一模型，因此使用诸如 `:deepinfra` 之类的后缀固定一家供应商并在得分旁加以记录会很有帮助。

```
OPENAI_API_KEY="$HF_TOKEN" harbor run -p datasets/my-evals -k 3 \
  -e hf-sandbox -a terminus-2 -m openai/Qwen/Qwen3.8-27B:deepinfra \
  --ak api_base=https://router.huggingface.co/v1
```

图 8 展示了每个模型的 raman-lab 结果。

图 8. 各模型的 raman-lab 结果，包含 pass@3、pass^3 以及带有聚类标准误的平均通过率。选择一个方块即可检查对应的运行（rollout）。

横向对比使 gpt-oss-120b 中的一个模式变得更加清晰：它经常在看到命令输出之前就宣布完成。在固定使用 DeepInfra 作为供应商的这次独立运行中，它在 24 次运行中有 22 次在首次响应中就调用了 `mark_task_complete`，而其他五个模型均未出现这种情况（图 9）。步骤 6 中的运行使用了路由服务的默认供应商，记录了 24 次中出现 19 次此类过早完成的情况。它在 24 次运行中通过了 11 次，而在 DeepInfra 运行中则为 24 次中通过 13 次。这两种统计均使用相同的测试标准：模型是否在其首次响应中调用了 `mark_task_complete`。

图 9. 按 Agent 宣布完成的时机划分的 raman-lab 运行结果。左图：Agent 先观察了命令输出。右图：Agent 在其首次响应中就调用了 `mark_task_complete`。

该对比还展示了开发集的局限性。Qwen3.8-27B、DeepSeek-V4.1-Flash 和 MiniMax-M3.1-Flash 在全部 24 次 raman-lab 运行中均通过，因此这些任务无法对它们进行优劣排序。这需要更困难的任务。

按路由服务的标价计算，所有六个模型的推理成本均低于 5 美元。在 raman-lab 的单次运行中，gpt-oss-120b 的 Token 消耗中位数约为 6,000，而 MiniMax-M3.1-Flash 约为 90,000。配套代码仓库中包含了这些 trace、每次运行的结果以及用于添加其他模型的脚本。

### 我们如何复用现有的开源组件

复用运行器（runner）和任务格式使我们能够专注于物理原理、评分逻辑和审查工作。我们之所以能够复用它们，是因为 Harbor 和 Terminal-Bench 公开了它们的代码和任务。

任务（Task）：我们复用了 Harbor 的任务格式和 Terminal-Bench 的拉曼拟合（raman-fitting）任务。新的工作包括更严格的评测主张定义、技能覆盖范围以及针对 raman-lab 的具体指令。

任务数据（Task data）：原始光谱作为初始示例。我们构建了一个包含已知参数的 8 个光谱的生成器，并进行了人工审查。

环境（Environment）：Harbor 的环境支持功能和 HF Sandbox 运行了这些任务。我们检查了依赖包需求并诊断了缺失的依赖。

Agent harness 与工具（Agent harness and tools）：具有 Shell 访问权限的 Terminus-2，并搭配 Inference Providers 获取模型响应。这部分无需新的开发工作。

运行与轨迹（Rollout and trace）：Harbor 的运行记录机制和 ATIF 捕获了每次运行。我们审查了成功与失败的用例，并按原因进行了归类。

参考解决方案（Reference solution）：我们沿用了运行 `solution/solve.sh` 的惯例，并为每个新任务编写了参考拟合方案。

评测框架（Evaluation harness）：Harbor 在 HF Job 中运行。我们配置了该运行过程并按任务对结果进行了分组。

验证器（Verifier）：我们复用了 `tests/test.sh` 入口点及其将分数写入文件的方式。新的工作是添加拟合及比值检查，并补充针对投机取巧走捷径（shortcuts）和错误输出的测试。

## 参考文献

- Akhtar, M., Reuel, A., Soni, P., et al. (2026). When AI Benchmarks Plateau: A Systematic Study of Benchmark Saturation. arXiv:2602.16763. https://huggingface.co/papers/2602.16763

- Ansari, A., Sun, H., Liu, A. Z., et al. (2026). How Good Are Frontier Models at Physics? Expert Re-Grading Reveals Broken Evaluations and Near-Saturation of Leading Benchmarks. arXiv:2609.13009. https://arxiv.org/abs/2609.13009

- Anthropic. (2026). Demystifying evals for AI agents. Anthropic Engineering, January 2026. https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents

- ARC Prize Foundation. (n.d.). ARC-AGI-2. https://arcprize.org/arc-agi/2

- Artificial Analysis. (2026). Announcing Artificial Analysis Intelligence Index v5. Post on X, October 2026. https://x.com/ArtificialAnlys/status/2115265133467635877

- Barres, V., Barton, A., Foss, N. J., & Nielsen, H. M. (2026). Harder Than the Task: From Technical to Organizational Difficulty in AI Benchmarking. arXiv:2611.03494. https://arxiv.org/abs/2611.03494

- Bean, A. M., Kearns, R. O., Romanou, A., et al. (2025). Measuring what Matters: Construct Validity in Large Language Model Benchmarks. arXiv:2511.04703. https://huggingface.co/papers/2511.04703

- Buchanan, E. K., Linderman, S., & Ré, C. (2026). Benchmarks as Software: A Case Study on Terminal-Bench. ICML 2026. https://icml.cc/virtual/2026/82793

- Cançado, L. G., Jorio, A., Ferreira, E. H., et al. (2011). Quantifying defects in graphene via Raman spectroscopy at different excitation energies. Nano Letters, 11(8), 3190–3196. https://pubmed.ncbi.nlm.nih.gov/21696186/

- Chen, M., Tworek, J., Jun, H., et al. (2021). Evaluating Large Language Models Trained on Code. arXiv:2107.03374. https://huggingface.co/papers/2107.03374

- Ferrari, A. C., & Basko, D. M. (2013). Raman spectroscopy as a versatile tool for studying the properties of graphene. Nature Nanotechnology, 8, 235–246. https://arxiv.org/abs/1306.5856

- Ferrari, A. C., Meyer, J. C., Scardaci, V., et al. (2006). Raman spectrum of graphene and graphene layers. Physical Review Letters, 97, 187401. https://arxiv.org/abs/cond-mat/0606284

- Gema, A. P., Leang, J. O. J., Hong, G., et al. (2024). Are We Done with MMLU? arXiv:2406.04127. https://huggingface.co/papers/2406.04127

- Ghosh, A., Reuel, A., Chim, J., et al. (2026). Evaluation Cards: An Interpretive Layer for AI Evaluation Reporting. arXiv:2606.09809. https://huggingface.co/papers/2606.09809

- Harbor Framework. (n.d.). Harbor documentation. https://docs.harborframework.com/

- Isaac, W., Messing, S., & Lum, K. (2026). Piloting the world's first double-blind AI evaluations. Google DeepMind, August 2026. https://deepmind.google/blog/piloting-the-worlds-first-double-blind-ai-evaluations/

- Longpre, S., Klyman, K., Appel, R. E., et al. (2025). In-House Evaluation Is Not Enough: Towards Robust Third-Party Flaw Disclosure for General-Purpose AI. arXiv:2503.16861. https://huggingface.co/papers/2503.16861

- Miller, E. (2024). Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations. arXiv:2411.00640. https://huggingface.co/papers/2411.00640

- MLCommons. (n.d.). AILuminate: frequently asked questions. https://mlcommons.org/ailuminate/faq/

- OpenAI. (2026). Why we no longer evaluate SWE-bench Verified. February 2026. https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/

- OpenAI. (2026). Separating signal from noise in coding evaluations. July 2026. https://openai.com/index/separating-signal-from-noise-coding-evaluations/

- Paniego, S., & Gosthipaty, A. R. (2026). Harness, Scaffold, and the AI Agent Terms Worth Getting Right. Hugging Face blog, May 2026. https://huggingface.co/blog/agent-glossary

- Skarlinski, M., Laurent, J., Bou, A., & White, A. (2025). About 30% of Humanity's Last Exam chemistry/biology answers are likely wrong. FutureHouse, July 2025. https://www.futurehouse.org/research/hle-exam

- Terminal-Bench. (2026). Terminal-Bench 2.1. Release notes, May 2026. https://www.tbench.ai/news/terminal-bench-2-1

- Wei, K. (2026). A primer on AI evaluations for policymakers: Part I. Matters of Scale, November 2026. https://ai.scal.ing/p/evals-intro-1

- XLANG Lab. (2025). Introducing OSWorld-Verified. July 2025. https://xlang.ai/blog/osworld-verified

- Yao, S., Shinn, N., Razavi, P., & Narasimhan, K. (2024). τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains. arXiv:2406.12045. https://huggingface.co/papers/2406.12045

- Zhu, Y., Jin, T., Pruksachatkun, Y., et al. (2025). Establishing Best Practices for Building Rigorous Agentic Benchmarks. arXiv:2507.02825. https://huggingface.co/papers/2507.02825

## 术语表

Agent harness（Agent 评测框架）：包裹在模型外层的软件，用于将模型的响应转化为具体动作（例如 Shell 命令）。在本文中，Terminus-2 即充当 Agent harness。

Agentic evaluation（Agent 评测）：一种不仅评估 Agent 返回的文本，还对 Agent 在环境中做出的实际更改进行打分的评测方法。

ATIF（Agent 轨迹交换格式）：Agent Trajectory Interchange Format，一种用于记录 Agent 消息、工具调用和观察结果的通用共享格式。

Canary string（金丝雀字符串）：基准测试文件中的唯一标识符，使模型训练者能够在训练数据中发现并排除这些测试数据。

Clustered standard error（聚类标准误）：一种将同一任务的多次运行视为相关的标准误计算方式，与将每次运行视为独立相比，能提供更宽松、更真实的误差范围。

Container image（容器镜像）：操作系统、文件和软件的固定打包集合，以确保每次运行均从完全相同的环境开始。

Contamination（数据污染）：测试题目或解决方案出现在训练数据中，导致得分反映的可能是记忆而非实际能力。

Context limit（上下文限制）：模型在单次请求中所能读取的最大文本量（以 Token 计算）。

D、G 与 2D 峰：石墨烯拉曼光谱中的特征峰。G 峰和 2D 峰指示层数，而当碳晶格存在缺陷时会出现 D 峰。

缺陷比（Defect ratio）：D 峰强度除以 G 峰强度，用于表征石墨烯中的缺陷程度。亦称为 D/G 比。

开发集（Development set）：在构建和调试评测基准时使用的任务集合，与用于最终打分的保留测试集（held-back test set）相对。

环境（Environment）：Agent 在执行任务期间所处的软件、文件和资源上下文。

评测框架（Evaluation harness）：负责运行任务、重复 rollout 试验、收集轨迹（trace）以及汇总分数的软件系统。在本文中，Harbor 即为所使用的评测框架。

门控数据集（Gated dataset）：一种 Hugging Face 数据集，只有在所有者批准访问请求后方可下载。

Harbor：一款用于 Agent 任务的开源评测框架。

HF Job：Hugging Face 上的计算资源，用于运行脚本。在本文中它用于运行 Harbor。

HF Sandbox：Hugging Face 的隔离沙箱环境，单次 rollout 会在其中运行命令并存储文件。

保留测试集（Held-out test set）：保持私有状态的测试用例，以防止模型在这些数据上进行训练或微调。

Inference Providers：Hugging Face 的一项服务，可通过统一的 API（称为 router）将模型请求路由至第三方服务商。

洛伦兹函数（Lorentzian）：一种数学曲线，常用于对光谱峰的形状进行建模。

空操作 Agent（No-op agent）：不执行任何操作的 Agent。一个设计健全的评测应当为其打出零分。

开放权重模型（Open-weight model）：已公开发布训练好的参数、允许任何人下载并运行的模型。

Oracle（基准验证解）：运行参考解答（reference solution）的 Agent，用于验证每个任务在所提供的环境中确实是可解的。

pass@k：在 k 次 rollout 试验中，至少有一次成功的任务比例。

pass^k：在 k 次 rollout 试验中，全部成功的任务比例。

版本锁定（Pinning）：固定软件、镜像或模型服务商的确切版本，以确保运行过程完全可复现。

量化（Quantization）：以较低的数值精度存储模型权重，从而实现更快、更低成本的运行，但这可能会轻微改变输出结果。

拉曼位移（Raman shift）：激光与样品散射光之间的频率差，单位为 cm⁻¹。

拉曼光谱学（Raman spectroscopy）：一种通过激光照射样品并测量散射光的频移来识别材料特性的技术。

参考解答（Reference solution）：一种已知正确的任务完成路径，与任务共同存储。

Rollout（单次运行试验）：Agent 在单个任务上的一次完整尝试过程。Harbor 将其称为 trial。

运行记录（Run record）：评测得分背后的运行过程记录：包括确切的任务、环境、模型配置以及代码版本。

饱和（Saturation）：指基准测试中大多数模型都达到了顶峰分数的临界点，此时该基准已无法有效区分各模型的优劣。

合成数据（Synthetic data）：根据已知参数生成的数据，因此其正确答案事先已知。

Terminal-Bench：一个由 Agent 在计算机终端中完成各项任务的开源基准测试。

Terminus-2：本文中使用的终端 Agent 框架。它负责将模型与 Shell 命令连接起来。

Token：模型读取和写入的文本基本单位，大致相当于一个短词或单词的一部分。

轨迹（Trace）：单次 rollout 试验的完整记录：包括模型的消息交互、工具调用以及每条命令返回的结果。亦称为 trajectory。

验证器（Verifier）：用于对单次 rollout 试验进行评分的代码，通过检查保存的输出或环境的最终状态来完成判定。

## 关联面试问题

[Q25 · 助手回答“任务已完成”，怎么科学验收？pass@k 和 pass^k 在评估 Agent 时有什么区别？](../面试/Q25.md)

[Q42 · 用 AI 重构或迁移一个老 Java 接口（如切分微服务或改写底层框架），怎么验证行为完全等价？](../面试/Q42.md)

[Q62 · 【白板系统设计】设计一个接入公司内部多个系统（查订单、退改签、发工单）的客服 Agent](../面试/Q62.md)

[返回索引](../索引.md)
