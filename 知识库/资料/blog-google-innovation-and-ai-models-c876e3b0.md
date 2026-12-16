# Google发布Gemini Decision 2：单步并发决策模型

2026-12-16 05:00 · 前沿视野 · 人工智能与模型架构 · 值得观察

[Google 全站 · 含最新 Gemini](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2)

Gemini Decision 2摒弃传统逐字生成的文本模型路线，转为在单次前向推理中对多模态输入返回多项分类与打分概率。该模型支持256K上下文且免收输出token费用，将端到端延迟压缩至120到170毫秒。

该模型仅适用于是非判断、多选题选择及量规打分等确定性评估场景；若任务需要生成长文本、开放式对话或自由代码，则不适用。

## 中文精读

gemini-3.8-flash · low

### 摆脱逐字生成：决策模型的单步推理机制

传统大语言生成模型依靠逐字生成文本来给出结论，不仅延迟高，且按输出标记收费，在面对大规模批处理或规则审核时效率低下。Gemini Decision 2专门针对决策场景设计，输入支持文本、图像、音频、视频或PDF等原生多模态数据及固定问题，直接通过单步推理返回每个候选项的概率分布或打分结果。用户可以在单次请求中针对同一份多模态输入并行提出数百个是非判断、多选题或量规评分问题，耗时仅需数十毫秒，从架构上消除了冗长文本解码带来的时间与算力浪费。

### 基准表现与性能跃升：低延迟与长上下文能力

在Artificial Analysis Decision Index基准测试中，Gemini Decision 2的分数较前代提升了13分，达到79分并列首位。模型将端到端API延迟控制在120至170毫秒之间，并在多步推理、256K长上下文评估、量规打分、多语言理解及原生多模态任务上取得了显著增长。对于拥有海量上下文的文档，系统单次请求即可容纳长达256K的合同、PDF或多轮对话历史，并支持在此基础上并行执行数十项合规性与规则审计，解决了以往长上下文推理极度缓慢的工程瓶颈。

### 多模态混合判断代码实战：单次调用完成三项分析

在工程实现上，开发者可通过SDK在一次API调用中针对同一个多媒体文件并行执行不同类型的裁决。例如传入一段视频URI（输入：包含火焰画面的低分辨率MP4视频），并在questions字典中同时定义三项判定：是非判断（has_fire）询问是否有火焰；多选分类（format）区分广告、教程或新闻；量规打分（action_intensity）依据画面运动激烈程度进行三档打分。模型在单次前向计算中决定各项概率，并直接输出结构化结果（输出：has_fire返回浮点概率，format返回类别字符串，action_intensity返回评分数值及置信度）。

### 工业级落地实例：从音视频路由到合同与推荐审核

材料给出了多个真实测试数据与业务场景：在合同审核中，模型在1秒内扫描了100份PDF协议，成功标记出97份已签署合同与3份未签署合同，并定位缺少供应商签名的文件；在客服场景下，音频分流器仅凭单次前向传递即可将语音分类至账单、IT、物流或销售部门，无需先运行语音转文字（STT）工具；在视频检测中，系统在9.7秒内完成2330次决策，精准检出10辆红色汽车。此外，YouTube推荐团队利用其校准概率获取内容质量信号，Google Shopping团队则用其综合10项以上偏好指标评估商品报价。

### 计费模式重构与生态接入：零输出成本的API策略

Gemini Decision 2的定价策略为每100万输入标记0.10美元，同时免收输出标记费用（0美元），且完全没有不确定的思考标记费用。由于单次请求中的共享输入无论附加多少个并行问题都仅计费一次，这使得高并发多项检查的边际成本大幅下降。目前Google AI Studio提供了免费测试层级，商业预览版也已同步上线。在生态整合方面，除官方SDK外，该接口已兼容OpenRouter、LangChain、LiteLLM及Pydantic AI等第三方框架，支持现有Decision 1用户无缝迁移。

### 延伸理解 · 非原文结论

这种将'分类与打分任务'从通用生成模型中剥离的思路，证明了在大模型落地阶段，专用判别式架构在延迟、确定性及算力成本控制上显著优于端到端文本生成。

## 原文全译（含图）

## Gemini Decision 2：前沿决策模型

2026 年 12 月 15 日

- x.com

- Facebook

- LinkedIn

- Mail

Gemini Decision 2 在 Artificial Analysis 决策基准指数（Decision Index）上位列前沿，提升了 13 分，并具备对文本、图像、音频、视频和 PDF 的原生支持能力。它比 Gemini Decision 1 更快，价格同样保持在每 100 万输入 Token 0.10 美元。现已在 Google AI Studio 和 Gemini for business 中推出。

Felix Yu

Google DeepMind 首席科学家（Principal Scientist）

Sarah McCarthy

Google DeepMind 产品经理（Product Manager）

- x.com

- Facebook

- LinkedIn

- Mail


![A blue background with text reading: "Gemini Decision 2"](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/gemini-decision-2__key-artlockup_.width-200.format-webp.webp)


我们正式发布 Gemini Decision 2，这是我们最新的决策模型，在原生多模态和长上下文任务中实现了更快的速度和更高的准确率。它允许你在数毫秒内对文本、图像、音频和视频进行评分以回答复杂问题，且完全没有输出 Token 费用。你今天即可在 Google AI Studio 中试用，或通过 Gemini for business 的公开预览版进行体验。

今天，我们正式发布最新决策模型 Gemini Decision 2。它在 Artificial Analysis 决策基准指数上位居前沿，提升了原生多模态与长上下文的准确率，且运行速度比 Gemini Decision 1 更快。你今天就可以通过 Google AI Studio 中的 Gemini Decisions API 以及 Gemini for business 的公开预览版进行调用，价格同样为每 100 万输入 Token 0.10 美元，输出 Token 为 0 美元。

与逐字生成文本的生成式模型不同，决策模型接收你的输入（文本、图像、音频、视频或 PDF）以及固定问题，并在单一步骤中直接返回每个选项的概率分数。你可以在数毫秒内针对单个共享输入提出数百个“是/否”（yes/no）、多选（multiple-choice）或量规评分（rubric-scoring）问题。自上个月我们推出 Gemini Decisions API 以来，Google 内部团队和外部开发者已通过该 API 完成了超过 300 亿次决策评分。

## 速度更快，准确度更高

Gemini Decision 2 以 79 分的成绩在 Artificial Analysis 决策基准指数上并列榜首。它还将端到端 API 延迟降低至 120-170 毫秒。在我们的各项评估中，它在多步推理、256K 长上下文评估、量规评分、多语言理解以及原生多模态任务上展现出最大的提升幅度。


![a benchmark table showing Gemini Decisions 2 Decisions API](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/gemini-decision-2__table__light_.width-2000.format-webp.webp)


## 实际应用中的改进

以下五个领域迎来了最显著的实用性飞跃：

- 长上下文文档与转录文本评估：更强大的推理能力使你能够在一个请求中，对包含高达 256K Token 的合同、PDF 和多轮 Agent 历史记录执行数十项合规性和量规检查。

- 图像与视频判定：更强大的视觉定位（visual grounding）和视频理解能力，使 Agent 能够在点击前验证屏幕状态，并直接对视频帧进行评分。

- 复杂、知识密集型任务：在 AA-Omniscience-Decision 和 MMLU-Pro 等基准测试上的更高得分，使其能够快速对技术内容进行打分评级并分流复杂查询。

- Agent 路由与工具选择：更出色的工具调用判断力，使 Agent 能够决定何时调用工具、何时将查询路由给更快的 Gemini 模型，或何时升级至更深度的推理。

- 上下文内重排与检索：更强大的重排准确率，使搜索和 RAG 流水线能够在单个请求中对候选文档或商品完成重新排序（Rerank）。

以下演示了如何在单次 API 调用中，针对视频同时完成“是/否”（noul）、多选（choice）和量规评分（score）问题的评估：

```
from google import genai


client = genai.Client(http_options={"api_version": "v1beta"})


result = client.decisions.create(
    model="gemini-decision-2",
    input=[
        {
            "type": "video",
            "uri": "https://storage.googleapis.com/generativeai-downloads/videos/ForBiggerBlazes.mp4",
            "mime_type": "video/mp4",
            "resolution": "low",
        },
    ],
    questions={
        "has_fire": {
            "type": "noul",
            "instructions": "Does the video show fire or flames?",
        },
        "format": {
            "type": "choice",
            "instructions": "Classify the video format.",
            "criteria": {
                "advertisement": "Product ad or commercial.",
                "tutorial": "How-to guide or walkthrough.",
                "news": "News report or interview.",
            },
        },
        "action_intensity": {
            "type": "score",
            "instructions": "Rate the visual action intensity of the clip.",
            "criteria": [
                "Calm scene with minimal motion.",
                "Moderate movement or cuts.",
                "Fast-paced action with dramatic effects.",
            ],
        },
    },
)


print("has_fire:", round(result.answers["has_fire"].noul, 2))
print("format:", result.answers["format"].choice)
intensity = result.answers["action_intensity"]
print(f"intensity={intensity.score:.2f} confidence={intensity.confidence:.2f}")
```

观看 Gemini Decision 2 的实际应用演示：

Gemini Decision 2 在不到 1 秒的时间内扫描 100 份 PDF 协议，标记出 97 份已签署和 3 份未签署的合同，并下钻深入每个被标记的文件，高亮标出缺失的供应商签名。

呼叫路由系统（Call Router）在单次前向传播中，直接使用 Gemini Decision 2 对账单、IT、物流和销售等业务的来电客服音频进行分类并路由转接，无需单独的语音转文字（STT）步骤。

Gemini Decision 2 并行评估 10 项“是/否”检查以寻找视频中的红车，在 9.7 秒内完成了 2,330 次决策评分，准确统计出通过的全部 10/10 辆红车。

Gemini Decision 2 评估四个多模态场景，并行执行“是/否”、4 选 1 和量规检查，以触发下游的工具调用。

## Google 内部团队如何利用 Gemini Decision 2 进行构建

Google 内部的多个团队正纷纷采用 Gemini Decision 2，以在大规模生产系统中替代定制分类器以及耗时较长的生成式检查：

- YouTube 推荐的内容质量评估：YouTube 使用 Decisions API 为其推荐系统大规模评估内容质量信号。经过校准的概率分布为 YouTube 提供了比生成式调用更快、更准确的质量信号。

- 在 Shopping 中精选更优优惠：Google Shopping 检索团队利用 Decisions API，优先选择可靠且价格具有竞争力的优惠，淘汰运费过高或总价偏高的商品条目。它将包含 10 多项质量偏好的冗长指令转化为一个决策：该优惠对买家而言是否优质？

- 早期采用者如何使用 Gemini Decision 2

通过 Google AI Studio 的 Gemini API 抢先体验计划（Early Access Program）和 Gemini for business，多个团队已经在生产工作流中使用 Gemini Decision 2：

- 分拣冗长且内容混杂的文档：团队能够跨聊天会话、电子邮件、智能手机照片和多页 PDF，一次性并行执行多项策略与分诊检查。更加可靠的置信度评分可自动排除明显不匹配的内容，减少人工复核的工作量。

- 审查通话录音：运营团队直接基于音频录音对客户通话进行评分。他们可以在单一步骤中同时完成质量检查、合规标记和通话路由，无需预先运行独立的语音转文本系统。

- 视觉检查与严重级别评定：工程团队通过检查图像和视频来评定问题的严重程度，从而降低误报率。

## 立即开始构建

Gemini Decision 2 的价格为每 100 万输入 Token 0.10 美元，输出 Token 为 0 美元，同时在 Google AI Studio 中提供用于原型开发的免费层额度。无论你评估多少个问题，每个请求中你的共享输入仅计费一次，完全没有输出 Token 费用，也不会产生浮动的思考 Token（thinking-token）账单。

- 初次使用 Gemini Decision：在 Google AI Studio 中获取 API 密钥，在 Decisions API Playground 中测试你的提示词，并参阅 Decisions API 文档中的 Python、JavaScript 和 REST 指南。

- 现有 Gemini Decision 用户：将你的模型代码更新为 gemini-decision-2，并按照迁移指南操作。

- 企业团队：通过 Google Cloud 上的 Gemini Decisions API，在 Gemini for business 的公开预览版中试用 Gemini Decision 2。

- 使用第三方框架的开发者：Gemini Decision 2 除了支持 google-genai SDK 之外，还兼容 OpenRouter、LangChain、Vercel、LiteLLM、Pydantic AI、Pipecat、LiveKit 和 OpenCode。

## 在收件箱中获取来自 Google 的最新动态

订阅我们的简报，了解产品更新、活动信息、特别优惠等内容。

完成。还差最后一步。

请检查你的收件箱以确认订阅。

你也可以使用 订阅。

你的信息将根据 Google 的隐私政策进行使用。你可以随时退订。

[返回索引](../索引.md)
