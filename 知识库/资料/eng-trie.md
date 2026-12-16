# 让模型推荐商品，如何保证它只输出目录里存在的编号？

2026-12-11  · 高信号工程 · 工程实现 · 立即采用

[NVIDIA、SGLang 团队](https://www.lmsys.org/blog/2026-12-11-sglang-generative-retrieval)

把有效商品编号组织成前缀树，生成每一位时只允许走向有效分支。多条候选路径共享查询上下文。

LinkedIn 两项负载在单张 H200 回放，容量分别由 3 升至 28 QPS、6 升至 24 QPS。不能套用到普通聊天。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 这个“推荐”任务有什么特别之处

一般搜索先从目录取出商品，再对候选打分。生成式检索让模型直接写出候选编号。这样做有个新问题：即使编号看起来符合格式，它也可能根本不在目录里。等写完再查，一批高分候选可能都白算了。

### 沿着合法编号一步步走

假设只有 127、129、345 三个编号。把它们按开头排成一棵树，第一步只能从 1 和 3 开始，选到 12 后只允许继续到 7 或 9。这个例子把模型生成的单位简化成数字，实际系统操作的是词元。每一步都知道还剩哪些合法路径，就没有必要让所有不可能出现的编号参与竞争。

### 为什么要改动推理引擎

用外部程序在模型算完全部分数后再排除非法选项，也能约束结果，但前面的计算开销已经付了。文中的 Trie-Head 把目录树的限制移到模型输出环节，在设备上处理可选分支，减少每步交给外部程序的工作。

### 一次保留许多候选时，什么地方又重复了

为了生成多个可能的结果，系统会同时保留多条尚未完成的路径，这叫束搜索。它们的尾部不同，看到的用户请求却完全相同。如果每条路径都独立读一遍输入对应的历史数据，就会反复搬运相同内容。团队让多条路径分组，共用一次读取的输入信息。

### 标题中的 4 至 9 倍指什么

在单张 H200 上回放 LinkedIn 两类负载，能够承受的每秒请求数分别由 3 升到 28、由 6 升到 24。测试还设有延迟和完成率要求。这里比较的是给定服务质量下能接住多少请求。它没有证明每个用户都少等了九成时间，也没有证明推荐更准。编号存在、商品相关、服务够快，需要分别测量。

## 原文全译（含图）

## SGLang 中的生成式检索：生产级受限集束搜索（Constrained Beam Search）

- 核心亮点

- 什么是生成式检索？

- 论文案例研究：LinkedIn 的生成式检索实践

- 为什么选择 SGLang 进行生成式检索

- 评测结果：在相同延迟下承载 4–9 倍负载

- 这对成本意味着什么

- 跨四款 GPU 的 OneRec 延迟表现

- 宽集束路径的工作原理

- 集束组（Beam groups）：将集束搜索作为请求参数

- Trie-Head：将目录内嵌至模型之中

- 共享上下文注意力（Shared-context attention）：Prompt 只读取一次

- 降低集束解码的启动开销

- 正确性与局限性

- 快速上手

- 历时一年的上游开源历程

- 后续演进与如何参与贡献

- 致谢

- 基准测试设置

- 参考文献

## 核心亮点

随着 SGLang v1.0.0 的发布，开发者现在可以直接在 SGLang 中部署面向搜索和推荐的生成式检索（GR, Generative Retrieval）模型，所使用的推理引擎与他们平时用于对话（Chat）和打分（Scoring）的完全一致。这些模型不再是生成文本，而是生成由目录中真实有效条目组成的排序列表，覆盖范围包括商品、视频、招聘职位以及候选人档案等。

通过对超大集束宽度（Wide Beam）、目录受限集束搜索的原生支持，SGLang 让这类工作负载在无需专门定制推理引擎的前提下，即可实现生产级规模的服务部署。主要改进包括：

- 在相同延迟下，单 GPU 吞吐负载提升 4–9 倍。例如，在 LinkedIn 的资格检索任务中，单张 NVIDIA H200 GPU 的 QPS 从 3 提升到了 28；在招聘助手（Hiring Assistant）人才搜寻任务中，QPS 从 6 提升到了 24 [1]。这意味着仅需原先 11% 到 25% 的推理 GPU 即可承载相同负载。

- 集束搜索（Beam search）现已成为请求级参数。用户可以在 SGLang 的原生 HTTP 和 Python API 中轻松设置 `beam_width`，它能与常规的对话和打分流量并发运行。此处的目录约束只需在模型随附文件中增加一个文件即可。

- 将目录内嵌至模型中。Trie-Head [1] 是一种模型原生输出头（Output Head），它能在保持全词表打分的同时，将解码严格限制在有效的目录 ID 范围内，既不需要 Python 回调函数，也无需重新训练模型。

- 共享上下文注意力（Shared-context attention）[1]：在多达 128 个集束（Beams）构成的单个分块（Tile）中，仅对请求的 Prompt 进行一次读取，而非每个集束都重复读取一次。

- 降低集束解码的启动开销。NVIDIA 的无同步启动（Sync-free launch）在 NVIDIA RTX PRO 6000 Blackwell 上将平均延迟降低了 12.2% 到 22.5%（并发在途请求量为 1 到 4 个）；即将于下个版本引入的 Beam CUDA Graph 在 NVIDIA B300 上实现了最高 66.9% 的延迟降幅（0.6B 模型，单请求在途），且产出结果与 Eager 解码完全位对齐（Bit-identical）。在另一项没有目录约束的 OneRec-1.7B 基准测试中，基于全批次（Whole-batch）P99 延迟测算，审查中的 SGLang 构建版本相比早先公布的 SGLang 结果，在 L20 上实现了 1.7–5.7 倍的加速，在 H20 上实现了 1.9–4.7 倍的加速。

## 什么是生成式检索？

生成式检索（GR）利用语言模型直接生成目录条目的对应 ID。只要应用场景需要输出一份包含有效候选条目的候选池（Shortlist），该技术就能适用——无论是在招聘搜索中推荐候选人、在信息流中推荐视频或文章、在竞价系统中挑选广告候选条目、在电商应用中推荐商品，还是为求职者匹配职位。

想象这样一个场景：招聘人员输入了他们的筛选意图——一位深谙分布式系统、拥有 Kubernetes 实操经验且倾向于常驻奥斯汀的资深后端工程师。在搜索框后方，模型需要在不到一秒的时间内将该意图转化为包含上千名值得查看的候选人池，并且其中的每一位候选人都必须是目录中真实存在的有效成员。

此时，部分工程师会将 Kubernetes 直接写在技能列表中，而另一些人则会描述他们搭建和维护过的集群。GR 会生成并补充另一个候选人来源。随后，系统将布尔检索与语义检索的结果合并，在呈递给招聘人员前进行初排与重排。

从技术角度来看，运行向量检索的常见方法是通过双塔模型（Two-tower model）。其中一个编码器（Encoder）会预先将用户档案转换为向量；当招聘人员搜索时，近似最近邻（ANN）索引会检索相近向量并返回其对应的条目 ID，以便系统调取对应的档案。在此方案中，每份档案仅获得一个综合相似度得分，因此一位具备深厚 Kubernetes 经验的资深工程师即使人不在奥斯汀，也可能拿到高分。

生成式检索则会为目录中的每个条目分配一个语义 ID（Semantic ID, 简称 SID）。它是由一小串代码组成的简短序列，例如 `(17, 4, 9)`，每个代码均取自较小的码本（Codebook）。相关联的条目共享前缀，模型会根据整个请求的上下文，一次解码生成一个代码来构建 ID。需要注意的是，GR 在此仅作为补充的候选来源，最终呈现给用户的内容仍由下游重排和人工把关共同决定。

部署 GR 服务面临两大难点 [1]。首先，绝大多数 SID 代码的排列组合是无意义的，因此最终构成前缀树（Trie）的有效 ID 必须严格约束解码范围，确保输出精确合规的条目。其次，候选池通常需要大量的 ID，因此推理引擎必须运行集束搜索，以便在每一步中保留得分最高的 B 个候选部分 ID。在论文研究的两个 LinkedIn 实际工作负载中，B 分别被设置为 1,800 和 2,000 [1]。


![Generative retrieval in one picture: a hiring-intent request goes through a GR decoder model, and a beam of width 4 expands through a three-level SID trie, pruning prefixes with no catalog entry and resolving finished SIDs to catalog entries](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig1-gr-overview.png)


图 1. 集束前沿沿着三层 SID 前缀树展开，如论文所述的三步前缀树受限集束搜索所示。没有对应目录条目的前缀会被直接剪枝，完成生成的完整 SID 将解析为具体条目。解码虽然仅有三步之深，但宽度极大，并且每一步都会校验有效性。

与对话场景不同，GR 请求的所有集束完全共享同一个 Prompt，解码通常仅有三步，但候选序列却多达数千个。该论文指出了两项主要成本开销 [1]：首先，模型需要为每个集束对全词表计算打分，随后约束校验逻辑又会丢弃绝大部分分数；其次，尽管各个集束之间往往只差一两个 Token，但每个集束却都要重新读取一遍相同的 Prompt。SGLang 的 GR 技术栈彻底消除了这两项开销。

### 论文案例研究：LinkedIn 的生成式检索实践

该论文评估了源自 LinkedIn 生产环境的两种工作负载，它们在目录、输入和部署目标上均有不同 [1]：

| 工作负载 | 模型输入 | SID 指代的实体 | 部署目标 |
| --- | --- | --- | --- |
| LinkedIn 招聘助手（Hiring Assistant）人才搜寻 | 招聘人员的用人意向（可能涵盖职位、技能、经验与地点，并在校准过程中不断精化） | 平台会员（稀疏前缀树，每个码本包含 8,192 个代码） | 在线服务；高负载下的 p95 延迟 |
| 资格检索平台（Qualification Retrieval Platform） | 会员个人主页档案（平均约 1,653 个 Token） | 资质项：技能、工作经历、教育背景、资格认证（稠密前缀树，包含 256 个代码） | 针对全目录进行打标的吞吐量 |

在这两个负载中，每个 SID 均由来自 3 个码本的 3 个代码组成，而只有极少数的三元代码组合能对应到真实的条目 [1]。根据论文描述，将生成的 SID 映射到会员记录的操作是在一个独立的、具备访问权限控制的服务中完成的，解析出的候选人会与原有的布尔和语义搜寻结果汇合，再交付下游排序与招聘人员审查。论文同时指出，预测出的资格标签不会被单独用于针对会员做出决策。

这种处理模式的应用场景远不止招聘：为新闻或流媒体信息流检索文章和视频、为竞价系统挑选广告候选、在电商商城中检索商品、为求职者推荐职位等均可适用。TIGER [6] 首次将基于 SID 的检索引入了推荐领域，而业界诸如 OneRec [5] 等生成式推荐系统也是使用集束搜索来解码语义 ID。只需替换底层的目录、码本和前缀树，整套部署路径完全通用。

## 为什么选择 SGLang 进行生成式检索

引入 GR 的团队通常最终要么维护代码分支（Fork），要么针对特定模型构建专用引擎。我们希望实现截然相反的目标：让 GR 成为各团队已经在运行的通用服务器上的一个原生普通特性。

使用极其简便。在原生的 `/generate` HTTP API 或 Python `sgl.Engine` 中，集束搜索只是一个采样参数（`beam_width`）；目录约束只需额外提供一个前缀树文件和一个配置开关。排序后的 ID 以及每个序列的得分会直接在 `meta_info.beam_results` 中返回。

灵活性与可扩展性兼备。任何词表中包含 SID Token 的 Hugging Face 因果语言模型（Causal LM）均可直接使用。前缀树是可选的，集束宽度按每个请求独立配置（已测试高达 5,000 个集束），集束、对话和打分请求可以在同一台服务器中共存。目录是一个随模型附带的标准化张量（Tensor）文件，极速路径由开关控制；如果遇到前缀树无法表达的约束，依然可以使用自定义 Logit 处理器（Custom Logit Processor, CLP）。

此外，它性能卓越，并且已直接集成进 SGLang 主线。你可以在单卡 GPU 上获得数倍的承载负载（见下方评测结果），同时默认保留全词表打分。集束搜索、Trie-Head 以及共享上下文注意力均原生发布在 SGLang v1.0.0 中，而非维护在 Fork 中，因此 GR 用户能够第一时间享受到后续每个版本的更新、硬件适配支持和持续集成（CI）保障。

业务落地路径多元。你可以将 SGLang 作为专用检索服务并调用 `/generate`；也可以保留现有的对话或排序推理引擎，把 SGLang 作为检索 Sidecar 并行部署——由于 GR 输出的是 ID 列表，下游无需任何改动。离线批处理作业（如资质打标）可直接调用 `sgl.Engine`。如果你同时运行 LLM 重排器，可以直接通过 SGLang 的 Score API 提供服务。我们之前与 LinkedIn 联合撰写的技术文章展示了如何将其应用于类 JEV 的决策模型 [2]。

## 评测结果：在相同延迟下承载 4–9 倍负载

Trie-Head 论文 [1] 在单张 H200 上复现了 LinkedIn 的两种工作负载，对比基线为采用 Python 自定义 Logit 处理器（CLP，通常用于约束解码）的 SGLang 0.5.19 集束搜索。所用模型与权重完全一致。容量（Capacity）定义为：在平均单次运行 p95 延迟保持在 1.2 秒以内、且至少 98% 的请求成功完成的约束下，所能承载的最大请求负载（Offered Load）。这些数据基于论文构建的 Trie-Head 与共享上下文注意力版本测得，尚未包含后来合入的 NVIDIA 无同步启动和 NVIDIA CUDA™ Graph 优化。


![LinkedIn workloads on one H200: closed-loop throughput at concurrency 1 to 32 and open-loop p95 latency against offered load, for qualification retrieval and Hiring Assistant sourcing, comparing SGLang 0.5.19 beam search plus a Python CLP with Trie-Head plus shared-context attention](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig2-linkedin-capacity.png)


图 2. 论文中源自 LinkedIn 生产环境的压测复现。左图：并发数为 1 至 32 时完成的 QPS。右图：平均单次运行 p95 延迟随请求负载的变化曲线（对数坐标轴）；当 p95 保持在 1.2 秒以内且至少 98% 的请求顺利完成时视为达标。图中圆圈标出了满足指标的最大承载负载。其中 B 代表集束宽度；C 代表每个码本的代码数。核心结论：在指标达标范围内，容量从 3 提升到 28 QPS（资格检索平台），以及从 6 提升到 24 QPS（LinkedIn 招聘助手）。

论文指出，下文阐述的两项机制能产生协同效应。在资格检索平台上，并发为 4 时，仅使用 Trie-Head 可带来 1.21 倍的闭环吞吐提升，仅使用共享上下文注意力可带来 2.52 倍提升，两者兼备则达到 4.23 倍。在 LinkedIn 招聘助手上，并发为 8 时，二者分别单独带来 1.50 倍提升，联合使用则达到 2.37 倍。论文补充说明这些行数据来自不同构建版本，因此并非在同一构建下进行的消融实验。

### 这对成本意味着什么

在固定延迟目标下的承载容量直接对应所需的 GPU 数量。承载相同的 LinkedIn 招聘助手负载，仅需约 25% 的推理 GPU；而对于资格检索平台，仅需约 11%。对于离线打标任务，将论文中资格检索平台的闭环性能提升（3.63–5.57 倍）进行倒数折算 [1]，可将推理所需的 GPU 工时削减至基准的 18–28%。这些是推算出的纯推理层面预估，并非实际测得的整体节省数据：正如前文所述，Token 化、标识符解析以及其他 CPU 侧工作负载并不会随 GPU 推理时间等比缩减 [1]。

### 跨四款 GPU 的 OneRec 延迟表现

性能加速在开源公开模型上也同样得到了验证。针对 OneRec-1.7B [5]（不施加目录约束），我们在 NVIDIA H20、RTX PRO 6000 Blackwell、A100 和 L20 GPU 上，基于 1,024 输入 Token、128 或 256 集束宽度，以及 1、4 或 8 的批大小（Batch size），将较早前公开报道的 SGLang 延迟与当前 SGLang 加上正在审查中的无前缀树选择分支（Trie-free selection branch）的运行结果进行了对比。此处指标为全批次 P99 延迟，而非上文的生产级 p95，且不同版本间的构建和部分参数设置存在差异，因此应将其视作一次端到端的系统升级效果，而非针对单项优化的独立度量。


![OneRec-1.7B whole-batch P99 latency, old versus new SGLang, on H20, RTX PRO 6000, A100 and L20 at batch sizes 1, 4 and 8 with 128 or 256 beams](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig3-onerec-latency.png)


图 3. 对应相同 GPU、批大小和集束宽度下的全批次 P99 延迟对比；橙色代表旧版，蓝色代表新版，各图表坐标轴独立缩放。由于构建版本和部分设置存在差异，此图代表端到端对比，而非同版本消融实验。核心结论：在全部 24 组对比中，新版 SGLang 实现了 1.43–6.58 倍的加速。

## 宽集束路径的工作原理

之所以能大幅降低超大受限集束搜索的计算开销，主要归功于三项核心改造：

- 集束组（Beam groups），它让集束搜索能够作为普通请求直接运行在 SGLang 内部，

- **Trie-Head**：将商品目录移入模型内部，从而使每一步解码仅对有效条目进行打分，而非对全量词表打分；以及

- **共享上下文注意力（Shared-context attention）** [1]：每个 beam 块（tile of beams）仅读取一次共享 prompt，而非每个 beam 读取一次。

NVIDIA 随后在运行时方面的优化工作则进一步保持了 GPU 的充分利用。

### Beam 组：将束搜索作为请求级参数

我们的首要工作是让束搜索（Beam Search）成为 SGLang 的常规组成部分，而非一种特殊模式。`beam_width` 可以由请求直接设置，而 `n` 参数则控制返回的序列数量。在系统内部，该请求会转化为一个“beam 组”（beam group）：其各行共享 prompt 的 KV Cache（键值缓存），而非进行复制，并由一个协调器在所有候选分支中挑选出下一个前沿分支。此处的 beam 组与所有其他常规请求共存于相同的连续批处理（Continuous Batching）和内存池中，因此每个请求都可以独立更改束宽，无需重启服务。论文 [1] 详细介绍了这种包含私有 beam 尾部的共享 prompt 机制，以及在共享调度和内存机制下支持请求级动态宽度的实现方式。调度器会精确预留一个组所需的解码槽位（Decode Slots），且绝不会抢占该组的部分成员。


![Mixed-width continuous batching: requests with 16, 64, 256 and 2,000 beams and three chat requests run in one decode batch, each beam group pointing at one shared prompt KV block, and the all-beam decode step replays the next captured CUDA graph size](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig4-mixed-width-batching.png)


图 4. 准入调度后，束宽分别为 16、64、256 和 2,000 的束搜索请求与聊天（Chat）请求共同运行在同一个解码批次中；每个 beam 组的行都指向同一个共享 prompt KV 块，并且在混合宽度重放（Review 审核中）机制下，一步 beam 行仅需重放下一个捕获的 CUDA Graph 尺寸，其余部分进行填充（Padding）。核心结论：单一服务与单一内存池即可同时承载任意束宽的请求与常规流量。

### Trie-Head：将目录内置于模型中

约束解码的常规方法是通过受约束的 Logit 处理器（CLP），即一个 Python 回调函数，它在字典树（Trie）中查找每个部分 ID 并对其他所有 token 进行掩码遮蔽（Masking）。在 2,000 个 beam 的宽度下，它恰好位于执行循环中最热的核心路径上。LM Head 必须为每个 beam 上的每个词表 token 进行打分，Python 代码构建一个全词表范围的掩码，随后整个流程在此基础上执行筛选。

论文 [1] 中提出的 Trie-Head 将这一约束移入了模型的输出路径中，构成了替换 Python 回调函数的模型原生输出头。字典树作为小型张量文件与模型一同分发，SGLang 在加载时对其进行验证并常驻 GPU 显存。每一步解码仅投射当前激活的码本（包含数百到数千个 token，而非完整词表），并在设备端直接校验合法的子节点。

这里较为精妙之处在于打分机制。由于各个 beam 之间需要竞争保留槽位，因此每个 beam 仍必须在全词表范围内进行归一化（Normalize）。Trie-Head 通过分块（Chunk）流式处理 LM Head 计算该归一化因子，随算随弃，从而使每个合法 token 都能保留其全词表下的真实得分——与密集解码（Dense Decoding）计算得出的分值完全相同，且无需重新训练。此外，由于语义 ID（SID）的解码步骤中不存在终止符（Stop Token），因此它每步只需保留 B 个候选序列（B 即 beam 宽度），而非 2B 个。


![Trie-Head data flow on the GPU: hidden states go through an active-codebook head and a streamed full-vocabulary normalizer, then GPU trie membership and per-request top-B selection, with no Python on the decode path](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig5-trie-head.png)


图 5. 引入 Trie-Head 之后：每一步仅投射激活的码本，流式计算全词表归一化因子，并在 GPU 上直接校验字典树，从而取代了基线方案中针对全词表密集打分、Python 回调以及 Top-2B 选择的逻辑。核心结论：保留的打分结果从 N × V 缩减至 N × C，Python 代码彻底移出了解码循环，且模型的打分结果保持完全不变。

### 共享上下文注意力：单次读取 Prompt

正如论文 [1] 所述，在第一步解码完成后，请求的所有 beam 都关注同一个 prompt，彼此之间仅相差 1 到 2 个 token 的尾部。常规的解码注意力机制将每个 beam 视为独立序列，导致每个 beam 都要读取一次 prompt。

共享上下文注意力机制 [1, §4] 将以往研究（如 Hydragen [4]）中的共享前缀思想应用到了 beam 组中。它将 beam 的 Query 进行分块（Tile），每个 Query 块仅读取一次 prompt 的 K/V；SGLang 的算子最多支持包含 128 个 beam 的块。它分别处理每个尾部的注意力计算，并通过在线 Softmax 合并（Online-Softmax Merge）将二者结合，这在数学上是完全等价的；其计算结果与其他注意力后端相比，仅存在浮点运算顺序上的差异。在使用 128 束分块时，2,000 个 beam 每步仅需读取 16 次 prompt，而非 2,000 次，且该收益会随着 prompt 长度和 beam 宽度的增加而进一步扩大。


![Shared-context attention: the shared prompt K/V is streamed once per 128-beam tile, each beam's private tail is read separately, and the two softmax states are merged exactly](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig6-shared-context-attention.png)


图 6. 共享上下文注意力机制按 beam 分块流式读取一次 prompt，单独读取每个 beam 的简短私有尾部，并将两个 Softmax 状态进行合并。作为对比起点的逐行注意力机制（Row-wise attention）则将整个 prompt 流式传输给每个 beam。核心结论：在 B = 2,000 且分块大小为 128 时，每步的 prompt 读取次数从 2,000 次直降至 16 次。

## 降低 Beam 解码的发射开销

在解决了数学层面的效率问题后，新的瓶颈随之出现：在一张 NVIDIA RTX PRO 6000 上处理 256 束的请求时，当主机端忙于发射内核（Kernel）、同步和垃圾回收时，GPU 有高达 69% 的时间处于空闲状态。来自 NVIDIA 的刘新宇为 SGLang 引入了免同步发射（Sync-Free Launch）和 Beam 解码 CUDA Graph。

首先，Beam 解码路径不再等待主机端。输入数据实现非阻塞上传，对于纯 Beam 批次跳过不必要的算子，从而使 Beam 选择能够近乎立即启动 GPU 工作，而此时主机端正同步准备下一步操作。其次，Beam 解码步骤被固化为 CUDA Graph，能够实现与即时模式（Eager Decoding）逐 bit 相同的确定性重放。这两项改进均在 v1.0 发布分支切出后不久便合并入主干，将在 SGLang 的下一个版本中正式推出。目前正在评审（Review）中的后续工作进一步将重放扩展到了混合 beam 宽度，并在无字典树的场景下加速选择逻辑，使得在 RTX PRO 6000 上运行 256 束的 OneRec-1.7B 时，批处理延迟降低了 8.9%–15.3%。


![From GPU bubbles to graph replay: CPU and GPU lanes for one beam request, with four measurement cards for eager decode, sync-free launch, beam decode CUDA graphs, and graphs for any mix of widths](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig7-cuda-graphs.png)


图 7. 最终阶段的 CPU 与 GPU 流水线：借助可变宽度图（Review 审核中），包括混合宽度批次在内的每个解码步骤都仅对应一次图重放。该方案建立在早期三个阶段的基础之上：主机发射每个内核且 GPU 等待的即时解码阶段、免同步发射阶段，以及固定宽度 Beam CUDA Graph 阶段。核心结论：每个阶段均标有其独立的配置架构；各阶段的优化效果不可直接相乘叠加。

## 正确性与局限性

这些快速路径并不会改变模型的输出结果。在论文中，字典树制品与它所编码的商品目录进行了交叉验证，同时稠密打分基准（Dense-Scoring Oracle）也证实了 Trie-Head 的紧凑打分与稠密打分完全一致 [1, §5.3; 附录 B]。虽然系统中存在一种近似计算全词表归一化因子的更高性能模式，但它属于可选开启项，绝非默认行为。与基于 Python-CLP 的基准相比，论文报告在资格检索平台（Qualification Retrieval Platform）上的全束 SID 集合一致性达到了 97.50%，在领英招聘助手（LinkedIn Hiring Assistant）上达到了 93.58%（在各业务场景下对 1,000 个 prompt 取平均值）。集合一致性并非逐 bit 严格等价的保证：其中的差异源自浮点求和顺序的不同，这会导致临界截断点附近的微小分差出现位次调换，但返回的每一个 ID 都绝对是有效的目录商品。

当前实现仍存在一些局限性。束搜索目前仅在原生 API 中提供，尚未适配 OpenAI 兼容端点。SID 具有固定的深度，因此 `max_new_tokens` 必须严格等于码本的数量。在混合宽度重放功能正式合并前，每个服务实例的 Beam 解码图仅支持单一定宽重放。此外，束搜索目前尚未与推测解码（Speculative Decoding）、Prefill/Decode 分离架构或 DP 注意力（DP Attention）相结合；而对于字典树无法表达的约束（例如基于单个请求的动态资格限制），仍需依赖自定义的 Logit 处理器。这些问题大多已列入后续规划蓝图（详见“未来展望”部分）。

## 快速上手

请首先安装 SGLang v1.0.0（`uv pip install -U "sglang==1.0.0.*"`）以开始使用！该版本已包含上述针对束搜索、Trie-Head 以及共享上下文注意力的各项改进。若要托管带有商品目录约束的生成式检索（GR）模型，只需在其 `config.json` 中添加 `"beam_trie_output_head": true`，并指定包含相应权重的 `trie_output_head.safetensors` 文件。具体格式请参阅 `python/sglang/srt/beam_search/trie_config.py` 中的文档说明。随后，即可在启用共享上下文注意力的情况下启动服务，并在提交请求时指定 `beam_width`：

```
SGLANG_ENABLE_BEAM_SHARED_CONTEXT_ATTENTION=1 \
python -m sglang.launch_server --model-path <your-gr-model> \
  --attention-backend flashinfer \
  --cuda-graph-bs-decode 256 512 1024 2048 --max-running-requests 2560

curl -s localhost:30000/generate -H 'Content-Type: application/json' -d '{
  "text": "<request context>",
  "sampling_params": {"beam_width": 256, "n": 256, "max_new_tokens": 3}}' \
  | jq '.meta_info.beam_results[:3]
        | map({ids: .output_ids, score: .meta_info.sequence_score})'
```

对于离线批处理任务，Python 引擎支持相同的采样参数：

```
import sglang as sgl

llm = sgl.Engine(model_path="<your-gr-model>", attention_backend="flashinfer")
out = llm.generate("<request context>",
                   {"beam_width": 256, "n": 256, "max_new_tokens": 3})
top3 = out["meta_info"]["beam_results"][:3]
```

请注意，每个 beam 在 `--max-running-requests` 和 CUDA Graph 批处理尺寸中均计为独立的一行，因此 `max_new_tokens` 应严格等于码本的数量。

NVIDIA 的 Beam 解码 CUDA Graph 优化将在 SGLang 的下一版本中上线。届时，只需在上述启动命令中追加两个环境变量：

```
SGLANG_ENABLE_BEAM_DECODE_GRAPH=1 \
SGLANG_BEAM_DECODE_GRAPH_FIXED_WIDTH=256 \
SGLANG_ENABLE_BEAM_SHARED_CONTEXT_ATTENTION=1 \
python -m sglang.launch_server ...
```

在混合宽度重放功能正式上线前，请将 `SGLANG_BEAM_DECODE_GRAPH_FIXED_WIDTH` 设置为您最常用的 beam 宽度；其他宽度的请求将以即时模式执行。

## 历时一年的上游开源历程

这项工程并非由单一团队或单个 Pull Request 独立完成。它凝结了来自不同企业与 SGLang 开源社区众多贡献者彼此承接、合力共建的智慧结晶。

2025 年 12 月，腾讯为 SGLang 提出了完整的束搜索方案设计，包括请求级动态束宽、序列级打分以及 OpenAI 兼容端点支持。尽管该 Pull Request 最终未直接合入，但其架构设计为后续演进奠定了基调。

2026 年中，来自领英的开发者基于生产环境的高可用标准对该工作进行了 Rebase 重构，随后 SGLang 的 Liangsheng Yin 将其重新打造为一等公民级别的原生请求参数，并于 8 月完成合并。11 月，领英团队贡献了 Trie-Head 与共享上下文注意力机制（详见同期论文 [1]）；这两项技术均已正式集成至 SGLang v1.0.0 中。两周之内，NVIDIA 的免同步内核发射与 CUDA Graph 深度优化也相继合入主干。


![Timeline of beam search work in SGLang from January 2025 to December 2026, colored by contributor group: Tencent, developers from LinkedIn, the SGLang team, NVIDIA, Peking University, and the community](https://www.lmsys.org/images/blog/sglang-generative-retrieval/fig8-timeline.png)


图 8. 2025 年 1 月至 2026 年 12 月期间的发展里程碑，按贡献者阵营区分颜色标注，下方汇聚了社区贡献的修复与扩展 PR。核心结论：该项技术成果是由腾讯、领英团队、SGLang 核心团队、NVIDIA、北京大学以及开源社区通力合作、接力推进而成。

先后有近 20 位贡献者提交了束搜索相关的 Pull Request，涵盖了从调度器修复到张量并行选择优化的诸多方面。

## 未来展望与参与贡献

SGLang 对生成式检索（GR）的推理服务支持仍处于起步阶段。后续的核心规划正紧锣密鼓地推进中，我们在此 RFC 中跟踪所有待办事项，期待您的积极贡献。

如果您正在生产环境中运行生成式检索或生成式推荐系统，欢迎在 sgl-project/sglang 仓库中提交 Issue 或发起 Pull Request，也欢迎加入 SGLang Slack 频道与我们交流。

## 致谢

我们由衷感谢来自腾讯的吴引光，他的束搜索设计为本工作奠定了坚实的基础；特别感谢来自 SGLang 的 Liangsheng Yin，他不仅推动了束搜索的正式落地，并全程指导了此后的每一次重大技术演进。

我们非常赞赏来自领英团队的卓越贡献（论文及 PR）：Vedant Jhaveri、Arashpreet Singh Mor、Satyam Kumar、Alex Tsun、Qing Lan、Shaunak Mishra、Sriram Vasudevan、Chunnan Yao、Fedor Borisyuk 以及 Shirisha Singh。

感谢来自 NVIDIA 的刘新宇、邱俊毅、刘雨露（实习生）、柴斌以及 Alex Liu，感谢他们与我们展开的深入技术探讨，以及为 SGLang 贡献的大量 GPU 级极致优化。

我们同样感谢广大社区贡献者：laixinn、LingZ315、chenxb002、ishandhanani、yych0745、joshuuuasu、davidliuk、deep1blue、apex-mochen、wangwu-30、kjuuii、GEJXD 以及北京大学的郜浩洋。

最后，感谢 SGLang 的 Lingyan Hao 与 NVIDIA 的 Lomis Chen，感谢他们将社区力量凝聚在一起，并在广泛的产品规划、优先级梳理以及跨团队对齐方面提供了全方位的支持。

## 基准测试环境设置

生产环境衍生负载的回放测试，如论文 [1, §6.1, 表 1; 附录 C, 表 10] 所述：

- 硬件配置：每次运行使用单张 H200，采用 BF16 精度权重与 KV Cache。

- 资格检索平台（Qualification Retrieval Platform）：0.6B 模型，B = 1,800，覆盖 3 个码本（每个码本 256 个编码）的稠密字典树，平均 Prompt 长度为 1,653 token，开启前缀缓存（Prefix Caching）。

- LinkedIn Hiring Assistant：1.7B 模型，B = 2,000，基于 3 个包含 8,192 个编码的码本构建的稀疏前缀树（sparse trie），Prompt 长度为 252 个 token，关闭前缀缓存（prefix caching）。

- 测试协议：共运行 5 次，每次包含 1,000 个实测请求。当每次运行的平均 P95 延迟保持在 1.2 秒以内，且至少 98% 的请求完成时，即判定该负载通过测试。

- 基线（Baseline）：采用原生集束搜索（beam search）结合 Python CLP 的 SGLang 0.5.19。新方案路径即为本文的构建版本。

- 组件收益指在并发度为 4（资格检索平台 Qualification Retrieval Platform）和 8（LinkedIn Hiring Assistant）时的闭环吞吐量。

计算图重放（Graph replay）：B300，Qwen3-0.6B，配备包含 100 万项的前缀树，2,048 个 token 的 Prompt，256 个集束（beams），生成 3 个新 token。结果为单个在途请求（in flight）时的平均延迟。

无同步启动（Sync-free launch）：RTX PRO 6000 (SM120)，并发度 1–4。混合宽度计算图（Mixed-width graphs）：H100，Qwen3-0.6B，单个在途请求在 16/64/256 宽度间循环切换。无前缀树选择（Trie-free selection）：RTX PRO 6000，OneRec-1.7B（词表大小 176,384），1,024 个输入 token，3 个输出 token，统计全批次延迟。

四卡 GPU OneRec P99：OpenOneRec/OneRec-1.7B，BF16，1,024 个输入 token，生成 3 个 SID token，全量词表，关闭目录约束。新测试运行使用正在评审中的 trie-free selection 分支（版本号 a3551f5），并在关闭前缀缓存的情况下，完成 3 次预热后对 48 个完整批次进行计时。较早的数值来自先前已发布的 SGLang 图表结果，因此设置和样本数量可能存在差异。

成本估算是将基线 GPU 需求除以实测的容量或吞吐量比率得出的。该估算仅涵盖 GPU 推理部分，不包括分词（tokenization）、ID 解析或其他流水线阶段。

## 参考文献

- Jhaveri et al. Efficient Wide-Beam Generative Retrieval with Model-Native Trie Decoding and Shared-Context Attention. arXiv:2611.22309, 2026.

- Ramachandran et al. Scaling JEV-like Decision Models with SGLang. LMSYS blog, September 2026.

- NVIDIA recsys-examples, SID-GR Inference.

- Juravsky et al. Hydragen: High-Throughput LLM Inference with Shared Prefixes. arXiv:2402.05099, 2024.

- Deng et al. OneRec: Unifying Retrieve and Rank with Generative Recommender and Iterative Preference Alignment. arXiv:2502.18965, 2025.

- Rajput et al. Recommender Systems with Generative Retrieval. NeurIPS 2023.

## 关联面试问题

[Q13 · 业务需要模型严格返回 JSON（如抽取字段或前端渲染），怎么保证 100% 结构化不报错？](../面试/Q13.md)

[Q51 · 如何让模型推荐商品或输出编号时，100% 保证只输出目录里合法存在的 ID？](../面试/Q51.md)

[返回索引](../索引.md)
