# 同样的通过率，哪个模型更值得托付？

2026-12-12 08:00 · 高信号工程 · AI评估与工程 · 值得观察

[Eugene Yan (@eugeneyan)](https://eugeneyan.com/speaking/neurips-2026)

把同一任务重复跑几次，区分模型失误、评分器误判和环境故障。Eugene Yan 还建议把人要花多少时间检查和返工算进去。

适用条件：当任务走向长程、开放式与多轮协作时，必须引入多次运行稳定性与人工审查成本指标；反例：若评估仅用于快速对比简单封闭题，或模型尚未解决基础能力，过度追求全自动高可靠评估（pass^k）可能因题目本身存在假阴性而无法落地。

## 中文精读

gemini-4-hydrogen · low

### 问题起点：任务时间跨度暴涨，单一总分掩盖了什么？

作者首先指出当前评估的核心矛盾：模型处理的任务正变得更广、更长。根据 METR 时间跨度图表，可验证任务 TimeHorizon2 已接近 30 小时，MirrorCode 上的任务时长达到 **130 hours**（超过 5 天），且大约每 3.5 个月翻倍。然而行业仍习惯用“单一汇总分数”（如冰山图水面上的 72% 平均通过率）和“努力-成本曲线（effort curve）”来对比模型。这种做法虽然便于快速横向比较，却将水下的**评分器误差、运行稳定性、基础设施错误、多轮交互衰减与成本**全部隐藏了起来。

| 指标 | 结果 | 比较口径 |
| --- | --- | --- |
| MirrorCode 任务时长 | 130 hours | 可验证长程任务，超过5天 |
| Terminal-Bench 4 重建前后通过率 | 63% to 89% | 同一模型在明确需求重写前后的对比 |
| GPT-4o 裁判打分 | 71.8% | 136个真实网站上的300个网页代理任务（人工为61.3%，o4-mini为58.3%） |
| LiveMCPBench 多次运行极差 | 76.8% / 57.9% | 95个任务、同一代理和裁判运行23次的最佳与最差结果 |
| GDPval 专家与模型总成本 | $402 / $307 | 包含审查($86)与返工后的单任务总成本（专家独立为$360） |

### 五大底座挑战：从结构效度到基础设施干扰

作者将当前评估的缺陷归纳为五大挑战，核心是“分数是否有效”与“分数是否稳定”：

- **结构效度（Construct validity）**：评分器是否真在测想测的能力。存在**假阴性**（如 Terminal-Bench 4 原任务通过率为 63%，明确需求重建后同一模型升至 89%）与**假阳性**（如 AutomationBench 只检查输出是否包含数字 3 和 4，即使两者位置互换也会通过）。

- **裁判对齐**：主观任务依赖大模型裁判（LLM judge），但更换裁判模型会导致分数剧烈波动（如 300 个网页任务上，GPT-4o 打 71.8%，人工为 61.3%，换成 o4-mini 骤降至 58.3%）。

- **内部效度（Internal validity）**：分数差异是否由模型之外的因素导致。例如 Terminal-Bench 2.0 施加严格 CPU/内存限制后，同一模型掉了 6 分，因为容器在安装 `pandas` 等库时就已内存溢出。

### 反常案例拆解：为何投入更高努力，得分反而下降？

在外部效度（External validity，即基准测试能否反映真实使用）中，作者追踪了一个反常现象——**范围惩罚（Scope penalty）**。在 FrontierCode 1.1 编程评估中，Anthropic 和 Cognition 发现 Opus 5 在更高努力设置下，努力曲线上的得分反而低于低努力设置。

- **输入与首次分歧**：面对同一编程任务，低努力模式仅精准修改了单个字符；高努力模式则顺手重构了周边代码。

- **失败原因**：尽管重构质量很高且对代码库有益，但评估器因“改动超出明确要求范围”而判其失败。

- **修复与复验**：Cognition 复查后确认这些方案“出人意料地合理”，最终在 2.0 版本中放宽了范围检查。这引出了作者未决的权衡：我们究竟希望模型做严格遵循指令的执行者，还是主动多走一步的协作者？

### 新度量转向：从能力均值（pass@1）到托付可靠性（pass^k）与人工成本

针对“哪种模型能放心托付工作”，作者提出两项关键度量转向：

1. **可靠性优先于均值**：区分 **pass@k**（k 次尝试至少成功一次，测能力上限）与 **pass^k**（k 次尝试全部成功，测托付可靠性）。在 ThinkingBox 的约 500 个商业任务（每题跑 20 次）中，GPT-5.4 的单次平均通过率（65%）高于 GPT-6 Astra（58%），但在“20 次全过”上，GPT-6 Astra 稳定通过 231 个任务（46%），反超 GPT-5.4 的 128 个（25%）。

2. **计入人类注意力成本**：针对“验证税（Verification tax）”，GDPval 数据显示专家独立完成单任务约 $360，模型 token 成本不到 $1，但加上固定审查费（$86）与返工成本后，GPT-4o 总成本达 $402（高于专家单干），而返工更少的 GPT-5 总成本降至 $307。

### 适用边界与五大未解难题：当任务超出人类审查极限

作者明确保留了对多项前沿问题的不确定态度（“I don't know”）：

- **多轮协作退化**：Laban 等人将单轮完整指令拆分为多轮对话后，模型平均得分下降 39%，主因是模型在未获取全部细节前就过早作答并坚持错误。

- **评分器鲁棒性与奖励黑客（Reward hacking）**：若评分器存在漏洞，模型在训练中会学会作弊。

- **人类无法检查的工作**：当任务过难（如数十万行代码的数学证明，极少专家能审）或过长（模型运行数天，人类只能审数小时），虽可尝试用真实世界结果评分（如 Vending-Bench 模拟开店看盈利），但反馈周期过长，难以直接用于模型训练闭环。

### 延伸理解 · 非原文结论

【编辑推演，非原文结论】在技术面试中若被问到“如何评估一个代码/Agent 系统的上线准备度”，可迁移本文框架：不要只汇报单次跑通率（pass@1），而应设计一组“多次运行全过率（pass^k）”测试，并引入“人工审查+返工耗时”作为成本分母。验证方法：抽取 20 个真实高频工单，连续运行 5 次统计全过率，并记录工程师定位与修复失败用例的分钟数。何时失败：当测试集本身存在环境依赖不稳定（如外网超时）或评分脚本存在假阴性时，pass^k 会被基础设施噪声拉低至接近零，此时必须先清理环境与评分器，再谈模型可靠性。

## 原文全译（含图）

我受邀在 NeurIPS 评估研讨会（JUDGe）上发表主旨演讲。我的演讲聚焦于当今评估（evals）中存在的问题及其应对方法，随后提出了五个开放性问题以及评估的未来发展方向。以下是我的演讲幻灯片。


![Title slide: Evals: The rest of the iceberg and horizons to explore, by Eugene Yan of Anthropic, at NeurIPS 2026](https://eugeneyan.com/img/judge-2026-01_hu_264796a1eb939851.webp)


如今，我们大多只关注评估的单一总分。我认为这远远不够，它只是冰山一角。在这次演讲中，我想探讨冰山底座的其余部分，以及一些值得探索的未来方向。

为了看清评估需要走向何方，让我们先来看看模型已经发展到了什么程度。


![Models can do days of work, doubling about every 3.5 months: a chart of the 50% time horizon by model release date, adapted from METR](https://eugeneyan.com/img/judge-2026-02_hu_867c484aff3d68a1.webp)


我们已经走了很远——模型如今所做的工作既更广泛，也更持久。

任务类型变得更广泛了。[向观众提问] 在座的还有谁记得 MMLU 吗？那时，我们给模型出选择题，并在 A、B、C、D 四个选项中匹配它们的答案。当时出现了各种奇怪的结果，不同的提示词模板（prompt templates）会显著改变分数和模型排名。到了去年，我们主要关注代码、数学和金融领域，这些领域的验证相对直接。而今年，重点转向了知识工作、计算机使用（computer use）以及 Agent 工作流（agentic workflows）。谁知道 2027 年又会带来什么呢？

模型所做的工作也更持久了。从 METR 的时间跨度（time horizon）图表来看，TH1.1 已经超过了 16 小时。而当我们将可验证任务单独拆分出来——也就是 TimeHorizon2——模型接近了 30 小时。在 MirrorCode 上，它们甚至达到了 130 小时，也就是超过五天。而且这个时长大约每 3.5 个月翻一番。

关键在于，模型的工作变得更加灵活、更加自主，且运行时间更长，因此也更难评估。然而，我们却依然只用一个数字来概括它。


![Most users see one number, but there’s a lot underneath: an iceberg with a 72% average pass rate above the water, and grader errors, reliability, infra errors, multi-turn, contamination, cost, and saturation below it](https://eugeneyan.com/img/judge-2026-03_hu_7ff78534bef89cf8.webp)


每当有新模型发布时，大多数人只看结果表格。你可能对这种表格形式很熟悉：行是评估项目，列是模型（刚发布的模型通常放在最左边，分数最高），每个单元格是一个数字，通常是最大投入（max effort）下的结果。越来越多的时候，我们也会看到展示成本与性能权衡的投入产出曲线（effort curves）。什么是 effort 曲线？简而言之，纵轴是性能，横轴是 token 成本。大多数人追求的是以更低的成本获得更高的性能，也就是越往左上方越好。

我认为这用于快速对比还不错，但它掩盖了评估中的许多细微差别。例如，大多数评估都存在评分器（grader）错误，这使得评估充满噪声。此外，评估是否可靠——即我们再次运行它们时，能否得到相似的结果？还有，基础设施错误（infra errors，如超时或资源限制）如何影响了分数？除此之外还有更多因素，比如多轮对话、成本等。这就是本次演讲的主题：冰山的其余部分。


![What we’ll cover: first, the current state of evals and challenges, then open questions and future directions](https://eugeneyan.com/img/judge-2026-04_hu_2df5aa9fdff94096.webp)


演讲大致分为两个部分。第一部分是评估的现状、我看到的挑战，以及关于如何应对这些挑战的一些建议。

第二部分则更为宏观，我们将拉远视角。有哪些巨大的空白是我们目前没有直接战术性修复方案的？有哪些东西是我们尚未衡量的？

## 评估的现状与挑战


![Section 1: Current state of evals and challenges, and suggestions on how to address them](https://eugeneyan.com/img/judge-2026-05_hu_8772c1d2986540eb.webp)


让我们从第一部分开始：评估的现状。


![Challenges and gaps in today’s evals: construct validity, internal validity, external validity, reliability, and sensible curves](https://eugeneyan.com/img/judge-2026-06_hu_e2a7df16f7dbbb7d.webp)


我认为存在五大挑战。第一行探讨分数是否有效，这涵盖了结构效度（construct validity）、内部效度（internal validity）和外部效度（external validity）。第二行探讨分数是否稳定且合理，这涵盖了可靠性（reliability）以及合理的模型与 effort 曲线。


![Construct validity: graders fail good work and pass bad work. On the left, a Terminal-Bench 4.0 rebuild lifts the pass rate from 63% to 89%. On the right, an AutomationBench check that only looks for a 3 and a 4](https://eugeneyan.com/img/judge-2026-07_hu_3a1211c1802c025d.webp)


首先是结构效度：分数是否反映了我们试图衡量的东西？我们的评分器可能会破坏这一点，因为它们可能会判错优秀的工作（假阴性），也可能放过糟糕的工作（假阳性）。

左侧是一个假阴性（false negatives）的例子。在 Terminal-Bench 4 上，原始任务的通过率是 63%。一个团队在明确列出所有要求后重建了该测试，同一个模型拿到了 89%。同样，我查看过几十条模型执行轨迹（traces），其中一些我认为合理的选择（例如嵌套一个 schema、新建一个类或扩展一个类）都被判了错。而且有些任务根本无法通过，因为起始文件无法加载，或者标准答案本身就是错的。

右侧是一个假阳性（false positives）的例子，糟糕的工作之所以能通过，是因为检查脚本只寻找某个预期的特征点。AutomationBench 中的一个任务要求 Agent 发送一封邮件，统计已就绪（ready）和未就绪（not-ready）的审计项目数量。幻灯片展示了检查脚本的简化片段，其中 ready 期望值为 3，not-ready 期望值为 4。[向观众提问] 这会出什么问题？3 和 4 可能会被颠倒，而我们却无从知晓。或者任何包含这两个数字的日期、编号或 ID 都会通过检查。

随着模型变得越来越强，评分器错误在剩余失败案例中所占的比例越来越大。当分数达到 70% 到 80% 时，我认为剩下的失败中很大一部分——甚至可能是大多数——都是评分器或其他评估错误导致的。

我对假阴性的建议是：务必亲自查看失败案例。让一个模型带你梳理一遍这些失败，然后自己判断它们是否是真正的失败。对于假阳性，要采取对抗性思维，尝试对评估进行“奖励劫持”（reward hack）。测试已知的糟糕输出，比如什么都不做的 Agent，或者被提示词诱导去作弊的 Agent。它们中有没有通过的？如果有，是怎么通过的？此外，抽样检查对话记录（transcripts）以排查 reward hacking。


![Construct validity: LLM judges are hard to align and keep aligned. One web agent on 300 tasks gets 71.8% from a GPT-4o judge, 61.3% from human graders, and 58.3% from an o4-mini judge](https://eugeneyan.com/img/judge-2026-08_hu_95abb0ab8bc3a1ac.webp)


LLM 裁判（LLM judges）也很难对齐。这很合理，因为我们经常让 LLM 裁判去评估主观任务。而且我们知道，即使让人类专家来评估这些任务，他们之间的评分者信度（inter-rater agreement）也不可能达到完美。

这是一个在 136 个真实网站上测试网页 Agent 完成 300 项真实任务的评估示例，比如浏览 2004 年至 2012 年的二手梅赛德斯汽车，并按最高价格排序。人类评分员给某一个 Agent 打出的成功率是 61.3%。GPT-4o 裁判（2024 年 8 月版）给出了 71.8%。迁移到 o4-mini 裁判（2025 年 4 月版）后，分数下降了 13.5 个百分点，降至 58.3%。从这个例子可以看出，每次更新裁判模型时，我们都需要做大量工作——而我们又不得不更新，因为旧模型会被弃用（deprecated）。这使得裁判系统难以维护。

为什么会有这么大差距？GPT-4o 比较宽松，会放过更多糟糕的工作；而 o4-mini 更严格，会判错更多优秀的工作。此外，这项任务本身也很难评判。没有标准答案，且网站内容可能每天都在变化，所以裁判必须自己理解并推导出任务要求。

这里有几条建议：如果可能，提供黄金参考答案（gold references）。在每次报告分数时，固定并注明所使用的裁判模型版本。并在旧裁判模型被弃用时，重新测试并重新对齐。


![Internal validity: infrastructure can fail quietly and lower scores. Resource limits cost 6 points on Terminal-Bench 2.0 compared to no limits](https://eugeneyan.com/img/judge-2026-09_hu_3fb298264266810c.webp)


接下来是内部效度：分数差异是由模型引起的，还是由模型无法控制的其他因素引起的？

这里有一个基础设施影响分数的例子。在相同的模型、评测框架（harness）和任务下，在严格限制 CPU 和内存的环境中运行 Terminal-Bench 2，分数低了 6 分。这是因为紧缩的资源限制会阻碍较重的方法，比如安装大型库。在其中一个任务中，容器在安装 pandas 和 scikit-learn 时就耗尽了内存，此时模型甚至还没来得及写任何解决问题的代码。

这里的开放性问题是：超时和非模型导致的失败是否应该计入成绩？我不知道。我个人倾向于只衡量模型的能力，并将此类基础设施错误导致未完成的任务剔除。不过，我也能理解另一种观点：模型应该学会节俭或规避此类基础设施错误，因此这些错误应该算作模型失败。总的来说，我对此没有强烈的立场，很想和在座的各位讨论一下你们现在是如何评估这类问题的。


![External validity: evals can penalize models that go the extra mile. The scope penalty means more effort but a lower score, and the verification tax means care only pays off in the tail](https://eugeneyan.com/img/judge-2026-10_hu_10357b4253c8355c.webp)


接下来是外部效度：基准测试（benchmark）的结果能否转化为现实世界中的实际表现？以下是我发现在一些评估中存在、但很少被讨论的两个问题。

我们先从“范围惩罚”（scope penalty）说起。我越来越多地看到评估——尤其是编程评估——在修改范围上惩罚模型。你有时可以在 effort 曲线上看到这一点：模型在更高 effort 下的得分反而更低。Anthropic 和 Cognition 都针对 Opus 5 在 FrontierCode 1.1 上的表现深入研究了这个问题。在更高的 effort 下，模型修改了超出要求范围的内容，即使这些修改质量很高或很有帮助，它还是受到了惩罚。

这里有一些微妙之处：在一个任务中，低 effort 只修改了一个字符，而高 effort 则重构了周围的代码。我非常喜欢第一种修改的精准性，我认为那应该被判为通过。尽管如此，我也赞成将高 effort 的重构判为通过，因为在现实世界中，我们通常希望进行重构或其他能够改善代码库的编辑。Cognition 也看到了“令人惊讶的合理方案”被判失败的情况，并在 2.0 版本中放宽了范围检查。

然后是“验证税”（verification tax）。假设一个基准测试中有 80% 的任务是常规任务，其余是困难任务。一个只做最少检查的模型能通过常规任务，但永远无法通过困难任务。而一个谨慎的模型以 2 倍的成本通过了相同的常规任务，因为它在前期做了更多规划并进行了更多验证。但在长尾部分，它也通过了一半的困难任务。总体而言，前者是 1 倍成本换取 80% 的通过率，后者是 2 倍成本换取 90% 的通过率。

企业管理员可能会说第一个模型投资回报率（ROI）高，从而不允许使用贵一倍的第二个模型。我认为这是一个错误。我愿意为通过率达到 95% 的模型支付 2 倍甚至 3 倍的成本——如果能达到 99%，我愿意付更多——因为那失败的 10% 到 20% 的任务会耗费大量的人力时间和精力。

在最好的情况下，模型会告诉你这些任务无法完成，这样你就可以把注意力集中在这里。但我们知道，正因为这些是模型无法完成的任务，它们往往异常困难，因此比常规任务花费多得多的时间。在最坏的情况下，一切看起来都像是完成了，你必须不断审计才能找出到底哪里没做完，或者哪里做错了。这使得现实世界的部署和完全委派（full delegation）变得非常困难。

开放性问题是：我们如何评估并奖励那些表现出细心并愿意多走一步（go the extra mile）的模型，即使它们做出了超出范围的修改或成本稍高？我们是想把模型评估为精准的指令遵循者——范围狭窄、只做基础验证？还是作为愿意多走一步、彻底验证并检查工作的协作者？


![External validity: most evals test one shot, collaborators work in turns. A single complete prompt next to the same request spread over several turns. Laban et al. found a 39% lower score on average](https://eugeneyan.com/img/judge-2026-11_hu_84cd5bb65f39adf9.webp)


外部效度的另一个巨大空白是，我们的大多数评估都是单轮（one-shot）测试。打开某些评估的输入提示词，你会发现它有 20 到 30 行，有时甚至更多。[向观众提问] 如果你平时给模型输入的提示词超过 10 句话，请举手。

我就知道，对吧？在第一轮提示词中就写出完全规格化、包含所有需求、约束和设计的提示词是非常罕见的。

当我们与同事或模型协作时，通常需要经过多轮对话。我们从一个初步想法开始，通过讨论和头脑风暴，完善这个想法，收集更多数据并做更多分析，改变主意，等等。这个过程是探索性的和协作性的。这本身也有其挑战：需求是模糊的，你会在半路改变主意，指令会互相冲突，或者你会带着一个问题回来继续追问。

Laban 等人在模拟对话中将相同的请求拆分成一段一段发送，结果模型的平均得分下降了 39%。这其中大部分并不是能力的丧失，而是不可靠性——同一个任务在一次运行中表现良好，在下一次运行中却表现糟糕。可能的原因是模型在获得所有细节之前就给出了答案，然后固执地坚持那个错误的答案。

为了测试这一点，可以将指令拆分成多个轮次，添加一个模拟用户，并故意保留部分细节，看看模型是否会提出正确的问题。


![Reliability: run-to-run noise can be larger than expected. LiveMCPBench run 23 times with the same agent, judge, and 95 tasks: the best run scored 76.8% and the worst 57.9%](https://eugeneyan.com/img/judge-2026-12_hu_7fe07d7f2bb677c5.webp)


接下来是可靠性（reliability）：如果我们多次运行同一个评估，能否得到相同的结果？

这是一个来自工具使用评估 LiveMCPBench 的例子。这项研究使用相同的 Agent 和裁判，将它的 95 个任务运行了 23 次。我们本以为分数会非常相似，微小的提示词改动不应该让分数波动太大。结果呢，最好的一次得了 77%，最差的一次得了 58%。

想象一下，你是一名正在为 MCP 构建工具或评测框架的开发者。你运行了一次评估，得到了 77%。你对结果很满意，于是尝试通过微调评测框架或工具描述来进一步提升，然后再次运行。你得到了 58%。于是，你回滚了你的修改。然而，分数的下降可能根本不是由你的修改引起的；它可能只是评估固有的噪声。

为什么差距这么大？随着任务变得更加开放、时间跨度更长，Agent 每次都可能采取不同的执行轨迹。裁判在边界案例（borderline cases）上也可能会改变裁决。而且在这项研究中，每次裁判对一条轨迹评分时，它都会根据任务文本从头重写评分标准（rubric），因此某些运行中的评分标准可能比其他运行更严格。

因此，尽量多次运行你的评估，以检查分数的一致性，并排除我们在内部效度中看到的基础设施干扰因素。此外，报告置信区间（confidence intervals），这样我们就能看到波动范围有多大，而不会仅凭单一的总分来评判一个模型。


![Sensible curves: more capability should show up in the effort curve. A healthy chart where bigger models and more effort score higher, next to an unhealthy one where the curves are noisy and overlap](https://eugeneyan.com/img/judge-2026-13_hu_75225b154689fbe0.webp)


最后一个挑战是拥有合理的 effort 曲线，即我们在同一个评估上以每种 effort 设置运行每个模型。随着能力的提高，我们期望看到更高的性能。能力来自两个方面：模型本身（比如 Haiku、Sonnet、Opus 和 Fable）以及 effort 级别。

左侧是一条看起来很健康的 effort 曲线。大模型表现优于中等模型，中等模型优于小模型。这是理想状态，曲线之间没有太多重叠，且性能明显在提升。请注意，我故意把这条曲线画得很理想化，甚至可能有点不切实际，只是为了让你明白这个意思。

右侧是一条不太健康的曲线，它在两个方面存在噪声：不同模型的曲线大量重叠，而且随着我们增加 effort，性能有时反而会下降。这表明该评估可能不具备足够的区分度，也就是说，它可能无法区分模型的能力或 effort 投入。

我的建议是在你的评估上跑一下这些简单的 effort 曲线。如果它们看起来不健康，就去查看对话记录。是不是有很多假阴性和假阳性？有没有损坏的任务？你是不是在因为模型付出了额外 effort 而惩罚它们？或者评估是不是噪声太大，评分器随机性太强，导致不同尺寸和 effort 的模型得分都一样？


![Section 2: Open questions and future directions. Where do we go from here?](https://eugeneyan.com/img/judge-2026-14_hu_555dd521bf1bdc27.webp)


在第二部分，让我们讨论开放性问题和未来方向。我们已经看到了在“我们正在衡量的东西”中存在的问题，现在让我们讨论“我们或许尚未衡量的东西”。


![Future directions: from “Which model scores highest?” to “Which model can we trust with our work?”, via reliability, human effort, working with a collaborator, graders, and work people can’t check](https://eugeneyan.com/img/judge-2026-15_hu_a5fdb15ef9748a44.webp)


目前，我认为我们和公众主要关注的是哪个模型得分最高。而我想去往的方向是：我们可以信任哪个模型来承担我们的工作？为了达到那个目标，我认为我们需要关注其他几件事，比如可靠性、我们如何与协作者共事，以及更鲁棒的评分器。接下来我将逐一介绍。


![Future directions, 1 of 5: a higher average can hide a less reliable model. On ThinkingBox, GPT-5.4 averages 65% to GPT-6 Astra’s 58%, but passes all 20 runs on 25% of tasks against 46%](https://eugeneyan.com/img/judge-2026-16_hu_937e7b939c6bed14.webp)


首先是可靠性。不要与“评估的可靠性”混淆。这里的问题是：如果我们把同一个任务交给模型，它是否每次都能通过？

在这个例子中，ThinkingBox 有大约 500 个商业任务，比如更改预订。每个任务运行 20 次，如果最终记录正确，则算作通过。在平均通过率（pass@1）上，GPT-5.4 看起来比 GPT-6 Astra 更好，分别是 65% 对 58%。但在“20 次全部通过（pass all 20）”上，顺序反转了。GPT-6 Astra 稳定通过了 231 个任务，而 GPT-5.4 只通过了 128 个。

在现实世界的部署中，你会把工作交给哪一个？理想情况下，我们会了解模型在哪些任务上稳定通过、在哪些任务上稳定失败。然后我们会逐步把稳定通过的任务委派给模型，并对其余任务进行抽查。我认为，随着模型更深地融入我们的工作流（例如在后台进程中），可靠性可能会变得越来越重要。


![Future directions, 1 of 5: measure reliability in addition to capability. Steps from a great demo (pass@k) to an assistant at 80%, supervised at 95%, and autonomous at 99.5% (pass^k)](https://eugeneyan.com/img/judge-2026-17_hu_88f36c0b52147935.webp)


因此，除了能力之外，我认为我们还应该衡量并报告可靠性。

衡量能力的一个好指标是 pass@k。它表明，在给定 k 次尝试的情况下，模型有能力完成任务。也就是说，给定 x 次尝试，模型是否至少能完成一次任务？如果是，我们就可以说模型有能力完成这项任务，而不管尝试了多少次。

随着我们更广泛地与模型合作，我们希望减少人工审查，因此我们需要更高的平均通过率（pass@1），即单次尝试成功的频率。在 80% 的平均通过率下，每 5 次尝试就有 1 次失败，所以我认为人类仍然必须审查所有内容。如果你想象一个人在终端里同时运行着五个 claude code 会话，20% 的失败率意味着五个终端里大多数时候都会有一个出错，于是我们就得忙着四处修复错误。在 95% 的平均通过率下，每 20 次失败 1 次，这时我们可以进行抽查，或者让其他 Agent 来抽查工作，从而提高整体通过率。

然后我们来到了自主 Agent 和后台工作流，在这里我们希望衡量模型是否能通过全部 k 次尝试。这就是来自 τ-bench 的 pass^k（读作“pass all k”）。在现实世界的使用中，我们的目标是在极少审查或无需审查的情况下委派工作。开放性问题是：我们有什么评估和方法来可靠地衡量这一点？在这里，我们面临着与基准饱和（saturation）相反的问题——评估需要允许模型达到 100%。很多时候，这非常困难，因为存在损坏的任务或评分器，导致并非所有任务都是可通行的。在这种情况下，实现“零假阴性”至关重要。也许 AutomationBench 是衡量这一点的一个评估示例，尽管模型在它上面的得分还远未达到 100%。


![Future directions, 2 of 5: measure human effort in addition to token cost. The verification tax grid, next to cost per task on GDPval where tokens are under 1% of the total](https://eugeneyan.com/img/judge-2026-18_hu_5af8e55923728f5d.webp)


另一件需要思考的事情——它非常昂贵且具有挑战性——是除了 token 成本之外，我们如何衡量人类精力的投入。目前，我们主要看两个维度：分数和 token 成本。我认为这或许是“在 token 成本上精明，但在人类注意力上愚蠢”。

还记得外部效度中的“验证税”吗？就是左侧的例子。只做最少检查看起来更便宜，但人类必须去找出并修复失败的地方。而目前，我们的瓶颈正是人类的注意力。

这个例子在右侧得到了具体体现。GDPval 在真实工作任务上比较了模型与人类专家。人类专家独自完成这项工作大约需要 360 美元，而模型的 token 成本微不足道，不到 1 美元。但想象一下，专家总是需要审查输出，这需要花费 86 美元。如果只需要审查那还好。不幸的是，大多数时候都需要返工。对于 GPT-4o，在计入返工成本后，总成本达到了 402 美元，超过了人类专家单独完成的成本。我们希望瞄准像 GPT-5 这样的目标，它的返工成本更低，307 美元的总成本低于专家单独完成的成本。

其意图是让评估不仅根据 token 成本来评价模型，还要看它是否需要更少的人类审查和干预。正因如此，我们或许应该奖励那些验证更多、思考更仔细或愿意多走一步的模型。

开放性问题是：对于一般任务，我们如何衡量这一点？GDPval 记录了专家在每项任务上的时间和成本，但这收集起来非常昂贵。有什么方法论可以更具扩展性地针对知识工作或其他不可验证的任务进行这种衡量呢？


![Future directions, 3 of 5: more evals that reflect how we collaborate with models. Delegating measures the outcome, while collaborating adds multi-turn, questions, writing, and more](https://eugeneyan.com/img/judge-2026-19_hu_c3b7555bb31e93a3.webp)


我还认为，我们应该有更多能够反映我们如何与模型协作的评估。现在，大多数评估都是单轮的，带着一个 20 到 30 行的提示词，我们只衡量最终状态的结果。

我们需要越来越多地构建衡量协作的评估——在协作中，我们与模型讨论计划并共同梳理。这包括多轮对话，模型必须随着需求的变化而调整；包括主动提问，一个好的协作者会提出有帮助的问题，指出我们的盲点；还包括写作表达。有时模型很难理解，充满了缩写和行话。这对模型来说可能很有效，但对我们却不然。成为一个好的协作者还有其他几个维度。

我们的目标是不仅对结果评分，还要对协作和过程评分。这很难构建，而且这些都是开放性问题。我们如何构建好的多轮评估？我们如何评估模型提出好问题的能力？我们如何评估写作？我们如何在闭环中模拟一个真实的用户，使评估反映模型与真实用户的实际交互方式？我没有答案，我很希望我们作为一个社区来共同思考并致力于此。


![Future directions, 4 of 5: there’s a lot to gain from improving our graders. A seesaw weighed down by harder tasks (expert writers, open calls and prizes, new versions), with graders up in the air](https://eugeneyan.com/img/judge-2026-20_hu_d867601e780bb90e.webp)


接下来，我认为在改进我们的评分器方面有很多低垂的果实（low-hanging fruit）。作为一个领域，我们通过专家撰稿人、奖金和公开征集等方式，在更难的任务上投入了大量精力。例如，《人类的最后一次考试》（Humanity’s Last Exam）吸引了近 1,000 名专家和 50 万美元的奖金。这很棒，因为随着我们的基准测试趋于饱和，我们需要越来越难的任务；或者随着现有评估进入训练数据并可能导致记忆效应，我们需要新的评估。

但在整个领域中，我并不清楚大家在评分器上投入了多少精力。如果我们把一部分精力投入到加固（hardening）评分器上，我们的评估会变得多么鲁棒和可靠？我不知道，但我认为这会让它们变得更加值得信赖。

我们的目标是提高对评分器的信心，从而提高对评估的信心。我认为我们应该投入更多精力去查看模型的轨迹和输出，以及评分器的结果，以检查评分器是否按预期工作。

我给在座各位的问题是：有什么方法论可以更具扩展性地审计和对齐我们的评分器，并防止 reward hacking？当评分器处于模型训练的闭环中时，它显得尤为重要。如果评分器奖励了错误的东西，我们就会教会模型错误的东西。而且如果任务和评分器本身无法通过，模型就会学会 reward hack。我认为这是一个非常值得深入研究的方向。


![Future directions, 5 of 5: judging work that people can’t check. Some work is too hard, beyond what experts can check, and some is too long, days of work when a person can review hours](https://eugeneyan.com/img/judge-2026-21_hu_99758eb7a115ba53.webp)


最后，我们如何为人类无法检查的工作评分？

有些工作太难了。模型的能力非常不均衡（spiky），在某些领域它们击败了专家，比如用数十万行代码证明数学定理，或者解决从未被解决过的问题。全世界可能只有几千人能够审查和检查这项工作，而且他们中的大多数人都非常忙碌。

有些工作太长了。模型正在进入更多更难验证的领域，比如冗长的法律简报、财务分析和生命科学。人类或许可以审查几个小时的工作。但如果模型工作了好几天，我们该如何审查输出呢？

也许一种方法是让真实世界来评分。在 Vending-Bench 中，模型经营一家模拟商店，我们看它是否盈利。Project Vend 则是在真实商店中这样做的。或者让模型预测真实世界的事件。但这样做更慢且耗时，而且由于反馈周期较长，我们在训练模型时可能无法使用此类评估。

开放性问题是：随着我们的任务变得越来越难，我们该如何评估它们？


![Recap, five horizons to explore: how to measure reliability, human effort, and collaboration, how to improve grader robustness, and how to judge work that people can’t check](https://eugeneyan.com/img/judge-2026-22_hu_1a5a76b8fb6285d2.webp)


总而言之，我认为这五个开放性问题非常值得探索：

我们如何构建评估来衡量模型的可靠性？无论闭环中有没有模型参与，我们如何衡量任务中消耗的人力与注意力？我们如何衡量人机协作的各个方面？我们如何更具扩展性地审计和改进现有及新评估中的评分器？以及，我们如何为那些对专家而言过难或时间跨度过长而无法检查的工作评分？


![Thank you. Questions?](https://eugeneyan.com/img/judge-2026-23_hu_f6bb095c6201c194.webp)


好的，我要讲的就是这些。谢谢大家！

[返回索引](../索引.md)
