# IBM 怎样让 AI 在交卷前发现自己只写了表头？

2026-12-15 05:49 · 高信号工程 · 模型与研究 · 值得观察

[IBM Research · Hugging Face](https://huggingface.co/blog/ibm-research/programmatic-inference)

让模型生成一张表，表有三行、每行不超 20 个英文单词、解释还必须正确。IBM 把这种混合要求拆成程序能查的格式条件和模型辅助判断的语义条件，分别验收。

研究的关键在如何训练模型写出有效检查。单纯加一句“请自查”没有复现同样的提升。

## 中文精读

Codex 对照原文整理

### 先看作者给的题，为什么一道小学题也能难倒模型

白天为什么能看见月亮？用户要三个原因，表格两列分别放原因和解释，每段解释不超过 20 个英文单词。回答可能在天文知识上完全正确，却写了四行；也可能交出只有两列标题的空表。前一种违背了交付条件，后一种连内容都没有。只看模型输出像不像表格，很难区分这些失败。

### 第一个决定，什么交给程序，什么交给模型

IBM 把方法称为程序化推理。一个经过训练的生成器先读任务，写出一段将要运行的程序。执行器负责生成表格。程序读回结果，按分隔符拆列、识别表头与数据行、检查列名、行数和字数。只要出现四行或某段超长，检查就能指出具体的失败条件。

即使所有格式都合格，三行也可能重复同一句话。于是还有另一条要求，交给语言模型判断解释是否真的回答了白天看见月亮的原因。两类检查可以挂在同一次生成调用上。这个例子并没有要求每一行都单独调一次模型。

### 失败以后，重试的单位是什么

如果检查失败，系统把不合格的信息反馈给对应的生成调用。其他已经成功的调用可以保留。这里有个容易误读的细节：如果整张表由同一次调用生成，重试的可能是整张表。所谓局部修复，并不保证只改出错的那个单元格。程序拆得多细，决定了失败后需要重做多少。执行轨迹会留下检查结果、重试和最终仍未满足的要求。

### 表 1 与表 3 在回答两个不同的问题

表 1 比较整套方法和直接回答。在七组指令遵循测试中，30 亿和 80 亿参数版本平均分别提高 4.7 和 5.3 分。这个结果包含了生成程序、执行和检查等多项变化，不能把全部涨幅归功于重试。

表 3 固定已有程序，比较怎样花额外的计算量。在 80 亿参数版本、全部十项测试的平均值上，局部修复与生成多个答案再择优都比不修复高 1.6 分。额外生成量却分别约为每题 175 和 631 个词元。词元是模型处理文本的小片段。若只看七项指令测试，两个方法分别提升 1.7 和 2.1 分，后者仍有优势。该表的采样设置也有区别，不能据此承诺实际请求一定更快。

### 作者为什么还要专门训练生成器

没有专门训练时，直接要求模型写程序，在不提供示例的条件下，两个尺寸约有 74% 和 68% 的程序无法运行。团队先用成对的任务与合格程序做示范，再把不同程序跑起来，比较能否执行、答案是否合格以及程序本身的质量，继续训练。只让原模型反省、再重写，结果没有达到同样水平。

### 原文里容易漏看的反例

表格问答测试中，80 亿参数版按答案完全一致来计分，得分从 0.1 变为 19.0；换成模型判断回答是否合格，却从 60.8 降到 58.4。两个评分器对答案格式的敏感度不同。格式更贴近标准答案，不能直接证明理解能力也同步提高。

### 延伸理解 · 用在早晚读

一条中文卡片有没有日期、证据片段是否出现在原文里，可以自动检查。“作者只是提出猜测，却被写成定论”就不能靠字数判断。把这两类检查分开，才能知道下一步该修抓取、修生成，还是回头读论文。

## 原文全译（含图）

## 程序化推理：将请求编译为可自我验证的程序

作者按姓氏首字母排序。

Granite 技术演示 · IBM Research ·

语言模型有时能准确理解请求的实质内容，却依然会遗漏某项可检查的硬性要求。例如，句子长度可能超出字数限制、列表项顺序颠倒，或者合计数值与表格中的数据不符。检测并纠正这类错误往往需要落到应用程序或 Agent 编排框架（Harness）的肩上，由它们负责检查返回的答案，并决定如何重试或修正。

在 IBM Research，我们构建了“程序化推理”（Programmatic Inference，简称 ProgInf）来解决这一问题（图 1）。它包含两部分：一个用于编写特定请求 Python 程序的“程序生成器”（Program Generator），以及一个用于响应程序中模型调用请求的“执行器”（Executor）。我们基于 Granite 4.1 演示了这一方法：生成器通过轻量级 LoRA 适配器训练而成，而执行器则使用未经微调适配或额外训练的 Granite 基座模型。

生成器使用开源 Python 库 Mellea [1] 编写程序，该库原生支持模型调用、检查与修复。这些程序将 Python 的计算能力和控制流与用于语言理解及推理的模型调用相结合。生成器能够学会识别请求中明示或暗示的要求，并将其表达为 Python 代码检查或模型判断逻辑。当某项检查失败时，程序可以在固定的重试配额内，结合反馈信息重试相关的模型调用。


![Animation. The task, a 12-day Italy trip plan in fewer than 14 sentences with a placeholder and two banned words, appears above the diagram. Top: direct inference sends the request through Granite 4.1 to an 18-sentence answer, and nothing checks the result. Bottom: with Programmatic Inference the Program Generator writes a Mellea program with three Python checks, the Executor runs it, the sentence check rejects a 15-sentence first try, the retry returns 10 sentences, and the answer returns with](https://huggingface.co/datasets/ibm-research/programmatic-inference-blog-assets/resolve/main/blog/programmatic-inference/figure-1-italy.gif)


图 1. 同一个请求的两种回答方式。上方：模型单次生成答案，结果未经任何检查。下方：ProgInf 编写带检查逻辑的程序，使用 Granite 基座模型运行，并对未通过检查的调用进行重试，此处将 15 句话缩减至 10 句话。整个过程仅需训练程序生成器。

ProgInf 是一套可应用于不同模型的训练与推理方案。我们使用 3B 和 8B 两种尺寸的 Granite 4.1 模型对其进行了演示。在 7 个指令遵循基准测试中，相比模型直接回答，ProgInf 让 3B 模型的平均得分提升了 4.7 分，8B 模型提升了 5.3 分。此外，搭载 ProgInf 的 3B 模型在指令遵循能力上达到了 8B 模型直接回答的水平（平均得分：42.1 vs. 41.0）。

ProgInf 为 AI 应用和 Agent 开发者带来了三大优势：

- 在推理期间完成需求检查：生成器从请求中提炼出检查条件并将其嵌入程序中，因此在端点返回答案之前，输出结果即可完成校验。

- 检查失败处的局部修复：反馈信息会引导受影响的模型调用进行针对性重试，同时保留整个程序架构以及其他调用已完成的工作成果。

- 可供审查的答案透明度：答案返回时附带了完整的程序和执行追踪记录（Trace），清晰展示了检查了哪些项、重试了哪些调用以及哪些检查仍未满足。

ProgInf 建立在先前的研究成果之上。诸如 PAL 和思维程序（Program of Thoughts）等推理方法利用模型生成的代码来计算答案；而 DSPy、LMQL 和 SGLang 等框架则允许开发者围绕模型调用构建程序结构。其他方法（包括 TICK、神经符号验证和 VeriMAP）通过生成检查清单、验证器或执行计划来检查和修正答案。ProgInf 则通过模型训练，将模型调用、生成的检查项以及局部修复融为一体，为每个请求动态生成一套完整的执行程序。

## 程序化推理的工作原理


![Animation: the Program Generator compiles a request into a program. The runtime executes the program, sends model calls to the Executor and applies the generated checks. When a check fails, the runtime retries the associated call with feedback.](https://huggingface.co/datasets/ibm-research/programmatic-inference-blog-assets/resolve/main/blog/programmatic-inference/figure-2-italy.gif)


图 2. 程序生成器将请求编译为包含模型调用和检查逻辑的程序。运行时环境使用执行器运行该程序，并在尝试配额内重试未通过检查的调用。

在服务端点，由 vLLM 托管的 Granite 基座模型同时承担两种角色：程序生成请求挂载 ProgInf LoRA 运行，而程序内部的模型调用则直接使用未加载适配器的基座模型。服务在受资源限制的沙箱中运行生成的 Python 代码，并提供 Mellea 会话及辅助函数。程序定义了调用、检查和修复策略；服务最终返回答案、代码以及执行追踪记录（图 2）。

### 实例演示

该任务选自 ManyIFEval：为金融从业人员规划一次为期 12 天的意大利之旅，途经罗马、佛罗伦萨和威尼斯，总长度少于 14 句话，包含至少一个带有方括号的占位符，且不得包含“front”或“suspect”这两个词。直接回答的 8B 模型生成了 18 句话的逐日行程，超出了句子数量限制。而在引入 ProgInf 后，8B 程序生成器针对这三条规则分别编写了 Python 检查函数。表 1 展示了两次尝试的过程；展开下方代码块可查看生成的完整程序。其中 `m.instruct()` 是 Mellea 的调用接口，负责向执行器发送 Prompt 并应用检查项。

```
import re

def validate_placeholders(text: str) -> tuple:
    if re.search(r"\[[^\]]*\]", text):
        return (True, "")
    return (False, "Missing placeholder like [address]")

def validate_sentence_count(text: str) -> tuple:
    # Count sentences by punctuation followed by end or capital letter
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z])", text.strip())
    if len(sentences) < 14:
        return (True, "")
    return (False, f"Found {len(sentences)} sentences, need fewer than 14")

def validate_no_forbidden(text: str) -> tuple:
    lowered = text.lower()
    if "front" not in lowered and "suspect" not in lowered:	  
        return (True, "")
    return (False, "Contains forbidden word")			  
requirements = [
    Requirement(
        "The response must contain at least one placeholder represented by square brackets, such as [address].",
        validation_fn=simple_validate(validate_placeholders),
    ),
    Requirement(
        "The response should contain less than 14 sentences.",
        validation_fn=simple_validate(validate_sentence_count),
    ),
    Requirement(
        "Do not include keywords ['front', 'suspect'] in the response.",
        validation_fn=simple_validate(validate_no_forbidden),
    ),
]

prompt = (
    "Plan a 12-day trip to Italy for professionals in finance, including Rome, Florence, and Venice.\n"
    "Your response should follow the instructions below:\n"
    "- The response must contain at least 1 placeholders represented by square brackets, such as [address].\n"
    "- Your response should contain less than 14 sentences.\n"
    "- Do not include keywords ['front', 'suspect'] in the response."
)

result = m.instruct(
    prompt,
    requirements=requirements,
    strategy=RepairTemplateStrategy(loop_budget=3, requirements=requirements),
                                 
).value
```

表 1. 生成行程调用时的两次尝试及触发重试的原因。

| 尝试次数 | 结果 |
| --- | --- |
| 1 | 拒绝：“检测到 15 句话，要求少于 14 句。” |
| 2 | 接受。三项检查全部通过；最终行程为 10 句话。 |

Mellea 带着解释上一次尝试为何失败的反馈重试了调用，同时保持程序主体及其检查逻辑不变。占位符检查和禁用词检查在两次尝试中均顺利通过；只有句子数量检查未通过。当所有检查全部通过或耗尽尝试配额（此处设置为 3 次）时循环终止，随后返回最佳尝试结果。本例仅包含单处模型调用点；而对于包含多个调用的程序，它可以完整保留其他步骤已完成的计算成果。

追踪记录会显示执行了哪些生成的检查项以及它们是否通过。但如果程序本身遗漏了某项需求或理解有误，追踪记录则无法察觉。若尝试配额耗尽，最终返回的答案可能依然存在未满足检查项的情况。

## 与直接推理的对比结果

我们将 Granite 4.1 各模型直接回答（单次常规模型调用，无程序、检查或修复）的表现，与搭载 ProgInf 的同款模型在 10 个基准测试上进行了对比：其中 7 个用于指令遵循评测，3 个为特定能力探测（FinanceReasoning、用于字符串操作的 CUTE 以及用于表格问答的 TreB）。我们独立于程序自身的检查逻辑，使用各基准测试的原生指标对最终答案进行评估。平均分计算中采用 TreB 的 LLM 评判得分，且仅计入一次 TreB 成绩（表 2）。[2]

表 2. Granite 4.1 各模型直接回答与使用 ProgInf 的得分对比。Δ 表示提升的分值。

| 基准测试 | 3B 直接回答 | 3B ProgInf | 3B Δ | 8B 直接回答 | 8B ProgInf | 8B Δ |
| --- | --- | --- | --- | --- | --- | --- |
| 指令遵循 |  |  |  |  |  |  |
| IFEval | 81.5 | 85.2 | +3.7 | 83.5 | 88.8 | +5.3 |
| IFBench | 31.7 | 41.4 | +9.7 | 29.7 | 39.7 | +10.0 |
| FollowBench | 40.6 | 48.2 | +7.6 | 50.0 | 54.9 | +4.9 |
| AgentIF | 18.3 | 21.1 | +2.8 | 20.7 | 23.7 | +3.0 |
| PLAIDEval | 5.0 | 6.2 | +1.2 | 7.0 | 8.2 | +1.2 |
| ManyIFEval | 47.0 | 54.9 | +7.9 | 55.6 | 63.0 | +7.4 |
| WildIFEval | 37.5 | 37.8 | +0.3 | 40.9 | 46.4 | +5.5 |
| 特定能力探测 |  |  |  |  |  |  |
| FinanceReasoning | 56.9 | 60.6 | +3.7 | 73.8 | 75.0 | +1.2 |
| CUTE | 62.5 | 69.6 | +7.1 | 61.9 | 75.5 | +13.6 |
| TreB，精确匹配 (Exact Match) | 13.4 | 18.5 | +5.1 | 0.1 | 19.0 | +18.9 |
| TreB，LLM 评判 (LLM Judge) | 47.3 | 47.0 | -0.3 | 60.8 | 58.4 | -2.4 |
| 平均分，指令遵循 (7 项) | 37.4 | 42.1 | +4.7 | 41.0 | 46.3 | +5.3 |
| 平均分，全部 10 项 | 42.8 | 47.2 | +4.4 | 48.4 | 53.4 | +5.0 |

PLAIDEval 是 IBM 构建的高难度指令遵循任务基准测试。

在 TreB 测试中，ProgInf 在 LLM 评判模式下略有落后（-0.3 与 -2.4），但在精确匹配模式下显著领先（+5.1 与 +18.9）。在全部 10 个基准测试中，配备 ProgInf 的 3B 模型得分为 47.2，距离 8B 模型直接回答的得分（48.4）仅差 1.2 分（图 3）。


![Average score across all 10 benchmarks](https://huggingface.co/datasets/ibm-research/programmatic-inference-blog-assets/resolve/main/blog/programmatic-inference/figure-3-overall-scores.png)


图 3. 3B 和 8B 模型在全部 10 个基准测试中的平均得分（得分越高越好）。

## 收益最显著的场景

对于那些堆叠了程序可检查要求的复杂请求，ProgInf 的提升效果最为显著：包括计数与长度要求、格式定义、特定关键词、多重并发约束以及通过示例展示的规则等。在计数和长度要求上，3B 模型的得分提升了 12.1 分，8B 模型提升了 10.9 分。图 4a 中的每个数据标签标明了归入该类别的任务数量，实心标记代表其 95% 置信区间排除零（具有统计学显著性）的得分增益。

在 8B 模型的 ManyIFEval 测试中，面对包含 5 到 6 条指令的请求，ProgInf 带来了 11.5 分的提升；在 7 到 8 条指令的请求上提升了 10.8 分；而在 9 到 10 条指令时增益收窄至 2.2 分（图 4b）。这些结果表明，它的优势不仅限于处理孤立的单个约束，更能有效应对多个要求必须同时满足的复合场景。在 8B 模型上，带有双重约束（Level 2）的 FollowBench 任务得分提高了 11.4 分，238 道高难度 FinanceReasoning 题目得分提升了 10.3 分，而在简单和中等难度题目上则表现持平。这高度契合了许多企业级业务请求的特征：固定格式、长度限制，并且同时附带多项细则。


![Figure 4. Panel (a): gains by requirement type at 3B and 8B, with 95% confidence intervals. Panel (b): ManyIFEval results by instruction count at 8B.](https://huggingface.co/datasets/ibm-research/programmatic-inference-blog-assets/resolve/main/blog/programmatic-inference/figure-4-requirements-and-difficulty-v2.png)


图 4. (a) 相比同一模型直接回答的得分增益（按需求类型分类，附带 95% 置信区间）。(b) 8B 模型在 ManyIFEval 上满足全部指令（需求）的请求比例，按指令数量分组（每组 200 个请求）。柱状图上方的标签显示提升的分值。

## 局部修复的贡献

为了单独评估局部修复（Local Repair）带来的效益，我们保持生成的程序结构不变。[3] 在执行器 Temperature 设为 0 的条件下，不带修复机制的程序使 3B 模型的指令遵循得分提升了 2.0 分，8B 模型提升了 1.9 分；而加入局部修复后，两者的得分又分别进一步提升了 2.3 分和 1.7 分。这些增益幅度与表 2 有所不同，因为表 2 中的测试使用的 Temperature 为 0.7。

局部修复能够以更少的额外生成 Token 消耗，取得与 Best-of-N 及拒绝采样（Rejection Sampling）相当的增益（表 3）。相比之下，重新运行或重新生成整个程序的效果则大打折扣。需要说明的是，Token 数量统计包含了基于模型的校验开销，计算的是相对于无修复执行所额外生成的 Token 数量。

| 方法 | 指令遵循 (7 项) | 全部 10 项 | 每任务额外 Token 消耗 |
| --- | --- | --- | --- |
| 局部修复（本文采用） | +2.3 / +1.7 | +1.6 / +1.6 | ~188 / ~175 |
| 拒绝采样 | +2.1 / +2.2 | +1.4 / +1.8 | ~319 / ~322 |
| Best-of-N | +2.7 / +2.1 | +1.9 / +1.6 | ~495 / ~631 |
| 重新运行整个程序 | +0.9 / +0.6 | +0.6 / +0.6 | ≈121 / ≈114 |
| 重新生成程序 | +0.8 / +0.5 | +0.4 / +1.1 | ≈460 / ≈380 |

表 3. 生成程序后消耗额外推理算力的五种方式。分值表示相较于“不修复”带来的提升点数（3B / 8B）。每个任务额外生成的 Token 数是全部十个基准测试相较于“不修复”的平均值。修复消融实验使用的执行器温度（temperature）为 0；采样对比方案使用的温度为 0.7 并取三个随机种子的平均值。

## 训练程序生成器（Program Generator）

我们对程序生成器进行训练，使其能够编写解答请求的 Mellea 程序。除程序格式之外，它还学会做出以下五项决策：

- 采用 Python 还是模型：哪些操作用 Python 计算和控制流来表达，哪些操作委托给模型调用。

- 检查哪些需求：如何识别请求中的约束条件，并将其表达为检查项（checks）。

- 如何进行检查：何时使用 Python 验证器，何时使用模型裁判（model judge）。

- 是否进行分解：何时使用单次带有检查的调用，何时使用由多个步骤组成的链式调用。

- 如何进行修复：如何为关联的调用附加重试策略，并利用失败反馈信息。

我们分两个阶段进行训练，且两个阶段均基于冻结的 Granite 底座模型。首先，监督微调（SFT）通过指令-程序对（3B 模型约 34,000 对，8B 模型约 24,000 对）来训练程序构建能力。这些数据对由 GPT-OSS-120B 生成，我们保留了其中能够成功执行且通过质量检查的程序。接着，我们使用群体相对策略优化（GRPO）来训练生成器，针对每条指令采样并执行多个程序。我们的奖励函数利用执行情况、输出质量和程序质量信号对程序进行成对比较。运行通过的程序胜过失败的程序。当通过状态打平时，只有在至少提升了一项信号且没有恶化任何其他信号的情况下，该程序才会胜出。


![Figure 5. Left: instruction-following scores with and without program training. Right: generated programs that fail to run.](https://huggingface.co/datasets/ibm-research/programmatic-inference-blog-assets/resolve/main/blog/programmatic-inference/figure-5-training.png)


图 5. 左图：同一 Granite 模型直接回答、未经训练编写程序（few-shot）以及作为训练后的 ProgInf 时，在指令遵循上的平均表现。右图：全部十个基准测试中，未经训练（zero-shot 与 few-shot）以及作为训练后的 ProgInf 时，生成的程序运行失败的比例，以百分比表示（越低越好）。未经训练的 Zero-shot 程序得分甚至更低，3B 模型为 7.2，8B 模型为 5.2。

训练使程序变得切实可用。未经训练的模型编写出的程序往往无法运行（Zero-shot 下 3B 模型失败率达 74%，8B 模型达 68%；见图 5 右侧），其得分也远低于直接回答（见图 5 左侧）。

我们还在相同的训练指令上测试了仅针对答案的微调、在没有程序训练的情况下提示基座模型编写程序，以及要求模型对其答案进行批评和修改。在我们的所有评测任务中，这些替代方案均未能复现 ProgInf 带来的指令遵循收益。一个将请求拆分为多个任务、检查合并后的答案并修改失败任务的 Agent，在 3B 模型上的表现低于直接推理，在 8B 模型上也仅与直接推理基本持平。具体方法和完整对比请参见我们的预印本论文。

## 立即体验

欢迎试用我们托管的技术演示 Demo。你可以尝试我们在案例中使用的意大利旅行请求，并查看生成的程序、检查项以及重试轨迹。每次运行生成的程序可能有所不同，因此其检查项和结果也会有所差异。我们非常期待看到社区利用 ProgInf 构建出的精彩应用！我们计划很快开源 ProgInf 适配器（adapter）、用于运行端点的工具包，以及与 Agent 框架的集成工具。

## 基于 IBM 已发布的开源成果构建

ProgInf 构建于 IBM 开源的 Granite 模型与 Mellea 代码库之上。

- Granite 4.1 模型：huggingface.co/ibm-granite

- 用于运行程序的 Mellea：Github

- Programmatic Inference（程序化推理）：预印本论文、Demo

- PLAIDEval：预印本论文、HuggingFace 数据集、Github

## 致谢

David Cox、Abraham Daniels、Nathan Fulton、Kristjan Greenewald、Luis Lastras、Jacob LoRocco、Heiko Ludwig、Tulio Coppola Paronetti、Bobby Wu

## 参考文献

[1] Mellea：一个用于编写生成式程序的代码库。IBM Research，开源。代码地址：github.com/generative-computing/mellea。文档地址：docs.mellea.ai。

[2] 我们对任务间的差异进行了成对检验，并报告了 95% 的 Bootstrap 置信区间。该区间反映的是跨任务的采样差异，而非多次运行之间的变化。我们的主要结果均采用 0.7 的执行器温度。训练集中未包含任何基准测试数据。

[3] 修复消融实验是在执行器温度为 0 的条件下运行的，因此绝对分数和收益与主表有所不同。采样对比方案使用的温度为 0.7 并取三个随机种子的平均值。Token 数量代表每个任务生成的 Token 数，而非延迟。

## 关联面试问题

[Q22 · ReAct 和 Plan-and-Execute（先规划后执行）两种 Agent 范式怎么选？](../面试/Q22.md)

[Q44 · 老板问“我们上个月 AI 接口多花了一倍的钱，到底花在哪了”，怎么用工程数据回答？](../面试/Q44.md)

[Q59 · 面试官深挖你引用的一篇前沿论文或官方技术博客时，如何讲清适用边界而不被反问倒？](../面试/Q59.md)

[返回索引](../索引.md)
