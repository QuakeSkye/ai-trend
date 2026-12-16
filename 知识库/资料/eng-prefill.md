# 每张卡分到一样多的 token，为什么还有卡在等？

2026-12-10  · 高信号工程 · 工程实现 · 立即采用

[NVIDIA、Inferact、vLLM](https://vllm.ai/blog/2026-12-10-kimi-k31-pro-vera-rubin)

Kimi K3.1 Pro 的输入处理阶段会同步等待最慢的分组。相同数量的新 token，读取的历史上下文可能差很多。

作者在 C512 对照中报告路由优化使吞吐提升 7%，P99 首字等待时间下降 45%。该结果针对文中集群和负载。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 先分清模型的两个工作阶段

收到长问题后，模型先处理输入，建立后面生成要用的历史信息。这个阶段常叫预填充。开始回答后，它又要一小步一小步生成新内容，叫解码。前者影响多久看到第一个字，后者影响之后读起来是否流畅。原文讨论了两边的优化。

### 分到同样多的字，为什么一张卡还是慢

假设两组都要处理新增的 500 个词元。一组刚开始新会话，另一组接着很长的历史聊天。新增数量相同，不代表需要读的历史一样多。旧内容有多少已经缓存、剩下多少还要计算，也会影响该步用时。

Kimi 的相关计算需要不同分组在特定位置会合。只要有一组没做完，其他组就得等。把输入数量平均分摊，仍可能把耗时高度集中的请求分到同一组。

### 入口和执行器分别做什么

Dynamo 路由器在请求进来时，结合未缓存输入、历史上下文的处理代价和已有排队任务，估计发到哪里更合适。到了 vLLM 执行器内部，又按预计时间控制这一轮安排多少工作。前者决定谁接单，后者决定这一轮做多少。

### 为什么不能说一个路由算法就带来八倍收益

文章报告的最高约 8.08 倍是在特定测试负载和交互条件下，比较不同硬件平台及整套软件实现得到的每卡吞吐量。后文还涉及缓存空间、底层计算和解码路径。把总收益全部算给调度器，就混淆了多个同时变化的因素。

### 延伸理解

要单独验证调度收益，可在同一硬件上回放相同到达顺序，分别启用路由与单步预算。除了总体吞吐，还要查看长请求有没有被持续推迟。

## 原文全译（含图）

## 在 NVIDIA Vera Rubin 上优化 Kimi K3.1 Pro：吞吐量最高达 GB300 的 8 倍


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-09-kimi-k31-pro-vera-rubin/hero.png)


## 核心要点速览（TL;DR）

在 SemiAnalysis AgentX 基准测试中，运行于 NVIDIA Vera Rubin NVL72 上配合 Dynamo 的 vLLM，在相同交互延迟（Interactivity）下，为 Kimi K3.1 Pro 提供了最高达 NVIDIA GB300 NVL72 单 GPU 吞吐量 8.08 倍的性能表现——在单用户每秒 238 个 token 时，单 GPU 吞吐量达到 103.5K tokens/s。峰值吞吐量达到每 GPU 175.8K tokens/s，单请求更可达到单用户每秒 885 个 token。

本文将详细介绍实现这些成果背后的各项优化：

- 为各个阶段匹配恰当的并行策略。Prefill（预填充）和 Decode（解码）阶段各自采用专属的并行拓扑，并随负载动态调整。Prefill 在低延迟场景下采用 TP8 + DCP8；高吞吐场景下，针对 Dense（稠密）权重采用 DEP 配合分布式权重数据并行（DWDP），使 DEP 能够部署在 8 张 GPU 上并释放出显存供 KV Cache 使用。Decode 在低并发时采用 TP16 + DCP16，高并发时采用混合架构 DP8 × (TP4 + DCP4) 搭配宽 expert 并行（Wide EP）。

- 均衡 Rank 负载并扩充 KV 缓存容量。数据并行负载均衡器（DPLB）结合了 NVIDIA Dynamo 路由器中的上下文感知路由机制与 vLLM 调度器中的每步耗时预算（per-step time budget），使步调一致（lockstep）的 DEP Prefill rank 保持负载均衡。DWDP 与 HBM KV 资源池形成协同效应：DWDP 为每张 Prefill GPU 释放了 58 GiB HBM，资源池将这部分显存以及 Decode 的富余显存转换为与主机 DRAM 共享的全局 Mooncake KV 存储。两者共同增加了 2,752 GiB（+15%）的容量，并在最大吞吐量下将前缀缓存（prefix-cache）命中率维持在 95.5%。

- 逼近物理极限的算子实现。针对 NVIDIA Rubin 重构的低延迟专属 Decode 路径，将 Batch-1 的 Decode 步耗时缩短至原来的 1/1.57；而适配 Rubin 本地 Die 架构的 MegaMoE 与持久化（persistent）KDA Decode 算子，分别将高 Batch 下的 MoE 层与 KDA Decode 提速最高达 2.8 倍和 3.8 倍。


![Figure 1. SemiAnalysis InferenceX, total tokens/s per GPU vs. P90 interactivity, NVIDIA Vera Rubin NVL72 vs. GB300 NVL72, both on Dynamo vLLM.](https://vllm.ai/blog-assets/figures/2026-12-09-kimi-k31-pro-vera-rubin/figure-1.png?v=3)


> 图注：Figure 1. SemiAnalysis InferenceX，单 GPU 总 tokens/s 对比 P90 交互延迟，NVIDIA Vera Rubin NVL72 对比 GB300 NVL72，两者均基于 Dynamo vLLM。

## 为各个阶段匹配恰当的并行策略

Kimi K3.1 Pro 是一个拥有 2.78T 总参数的 MoE（混合专家）模型，每个 token 激活约 105B 参数，其 93 个层以约 3:1 的比例混合了 Kimi Delta Attention（线性注意力）与稀疏注意力（sparse attention）。

在低并发下，每步延迟决定整体速度，因此每个请求会被切分分散到多张 GPU 上执行。在高并发下，每个 token 所需读取的专家权重字节数与 KV 显存容量决定吞吐量。Prefill 与 Decode 阶段的特征截然不同，因此两者各自采用独立的拓扑设计。

### Prefill 阶段

在低并发下我们采用 TP8 + DCP8 进行 Prefill；在高吞吐场景下，则采用 DEP8 或结合 DWDP 的 DEP16。

#### 高吞吐：DEP + DWDP

在高负载下，同样处理每 GPU 8K 个新 token，DEP Prefill 比 TP8 + DCP8 快约 1.5 倍。数据并行将完整的请求分配给每张 GPU，因此稠密层无需集合通信（collectives），每个算子都能获得体量大且独立的计算负载。

DEP 带来两项代价。其一是显存开销：基础的 DEP8 无法装入显存。每张 GPU 既要保存自身负责路由的专家权重（约 180 GiB），又要完整保存一份 68 GiB 的稠密权重，高负载下显存会直接耗尽。其二是步调一致（lockstep）开销：DEP16 可以装入显存，但其 16 个 rank 在每个 MoE 层都必须进行同步，因此最慢的那个 rank（由于拥有更长的上下文或分配到更多专家 token）会拖慢整个通信组的步调。

我们利用在 TensorRT-LLM 中开发的分布式权重数据并行（DWDP）解决了显存开销问题。每张 GPU 仅保留稠密权重的一个分片，并通过 NVIDIA NVLink 提前两层从对等 GPU 中预取其余分片。被路由的专家权重则依然保持专家并行（EP），因为复制专家权重会导致每层搬运的数据量过大。DWDP 非常契合 Rubin 架构：NVL72 机架中的所有 72 张 GPU 共享同一个 NVLink 域，且 Prefill 的 Chunk 足够长，计算能够完全掩盖数据复制的开销。

如图 2 所示，DWDP 带来了两大收益：

- 使 DEP 能够部署在 8 张 GPU 上。如果不采用 DWDP，能够容纳 DEP Prefill 的最小规模为 16 张 GPU。引入 DWDP 后，DEP8 即可容纳，因此在 Prefill/Decode 分离（P/D disaggregation）架构中，Prefill 容量可以以 8 张 GPU 为步长进行扩容，以精准匹配 Decode 的速率。更小的通信组也意味着处于步调一致同步中的 rank 更少，路由器也能获得更多独立的 Prefill 队列。

- 带来更多 KV 显存。在 DEP16 上，DWDP 将每张 GPU 的 KV Cache 显存容量从 71 GiB 提升至 129 GiB。释放出来的 HBM 还可以将全局 KV 存储扩展到主机 DRAM 之外（详见下文 HBM KV 资源池章节）。

哪种拓扑胜出取决于具体负载。在中等并发下，两个 DEP8 + DWDP8 组的性能优于单个 DEP16 组，因为等待最慢 rank 所浪费的时间更少。在最大吞吐量下，同时活跃的会话数量大幅增加，每个会话的上下文在多轮对话之间必须保持被缓存状态。此时 KV 缓存容量成为瓶颈，因此具备最多空闲 HBM 的 DEP16 + DWDP16 拔得头筹。

#### 低延迟：TP8 + DCP8

在低并发下，单位时间到达的 Prompt 很少，因此 Prefill 吞吐量并非瓶颈，核心指标是每个 Prompt 的处理完成速度。DEP 会将每个 Prompt 放在单张 GPU 上运行，而 TP8 + DCP8 则将其切分到全部 8 张 GPU 上并行处理，从而获得比 DEP 更低的 TTFT（首字延迟）。

### Decode 阶段

最优的 Decode 拓扑随负载变化而定。图 3 展示了随着每 GPU 请求数增加，各拓扑下的 Decode 步耗时变化：在每 GPU 低于约 1.5 个请求时，TP16 + DCP16 最快；高于该负载时，混合架构 DP8 × (TP4 + DCP4) 搭配宽 EP 性能最优。

- 每 GPU 低于 1.5 个请求：采用 TP16 + DCP16。TP 切分矩阵计算，DCP 按序列位置切分每个请求已缓存的上下文，因此每步中每张 GPU 仅需读取 1/16 的权重和上下文。在每 GPU 1/4 请求或更低负载下，它比 DP 拓扑快 2 至 3.5 倍。

- 每 GPU 高于 1.5 个请求：采用混合架构 DP8 × (TP4 + DCP4) 搭配 EP32。DP 将请求分配给由 4 张 GPU 构成的计算组。在组内，TP4 和 DCP4 分摊稠密计算与每个请求的上下文，而 MoE 层则在整个 Decode 引擎全局范围内路由 token。在每 GPU 最多 4 个请求的区间内，DP 拓扑的步耗时稳定维持在 13–16 ms，这是因为步调一致的 rank 无论持有多少行，都需要完整读取其负责的全部专家。EP32 读取的专家数据字节数仅为 EP16 的一半（每 GPU 44.6 GiB 对比 89.1 GiB），因此在每 GPU 2 至 16 个请求时延迟降低 2 ms，且每 GPU 可容纳 36 个请求（EP16 仅能容纳 26 个）。

- 为什么不采用纯 DEP。DEP16 和 DEP32 的运行延迟与混合架构仅相差 1–2 ms，但每张 GPU 都必须完整保存一份 68 GiB 的非专家稠密权重。混合架构将这部分权重平摊在 4 张 GPU 上，从而使每张 GPU 多出 51 GiB 的 KV 显存空间，每步读取的稠密权重字节数减少至 1/4，并将每个引擎中处于步调一致的 rank 数从 32 个缩减至 8 个。

## 引擎层：均衡 Rank 负载并扩充 KV 缓存容量

### 数据并行负载均衡（DPLB）

数据并行的 Prefill rank 处于步调一致的同步执行状态，因此每步的耗时取决于负载最重的 rank。在真实的 Agent 业务负载中，Prompt 长度从数千新 token 到数万不等；尽管各 rank 之间的 token 数量已经非常接近（最忙 rank/平均值比率在 1.10 以内），但长上下文的 Attention 计算工作量却并不均匀。DPLB 在两个层面上进行负载均衡。

Dynamo 路由器中的上下文感知路由。路由器协同选择 Prefill 实例与 DP rank，根据未缓存的 token 数量、基于已缓存上下文的 Attention 开销以及目标节点已排队的负载量进行估算，将每个请求分发至能够最快完成的节点。在规格匹配的节点上以 C512 负载测试，该机制带来了 +7% 的吞吐量提升，并将 P90 TTFT 降低了 13%，P99 TTFT 降低了 45%。

vLLM 调度器中的每步耗时预算（per-step time budget）。每个 rank 在单步中的处理量通过预估耗时而非 token 数量来设限，并且长 Prompt 会被调度在最后执行。在 DEP16 环境下的单机内 A/B 测试中，该策略将每步中等待最忙 rank 的时间占比从 30.0% 降至 24.5%，并将 Prefill 吞吐量提升了 10–14%。

### HBM KV 资源池：将闲置 HBM 转为额外 KV 容量

在最大吞吐量工况下，系统的核心瓶颈是 KV 存储容量而非计算能力。Agent 会话在各轮交互之间存在等待空闲期，而每个会话的上下文（通常超过 100K token）必须在空闲期内保持缓存，以便下一轮对话能够命中前缀缓存（prefix cache）。同时并发运行的会话越多，必须保留在缓存中的上下文总量就越大。一旦超出存储上限，上下文会在下一轮对话开始前被逐出，导致命中率断崖式下跌，每一次缓存未命中都会沦为一次长上下文的重新 Prefill（re-prefill），严重挤占本应用于处理新请求的 Prefill 算力。一旦超过该临界点，继续增加并发度不仅不会提升吞吐量，反而会导致吞吐量下降。

已缓存的上下文驻留在一个跨所有计算托盘（tray）主机 DRAM 建立的全局 Mooncake 存储池中，任何 Prefill rank 都可以通过 RDMA 加载任意会话的前缀。虽然每个托盘的主机 DRAM 容量是固定的，但 GPU 上却存在未被使用的 HBM：DEP16 + DWDP16 留出了最多的 Prefill HBM 空闲（见图 2），而 Decode 节点在满足当前运行请求所需 KV 之外也保留了一定的安全余量。我们将此前在 MiniMax M3.1 Flash 上研发的 HBM KV 资源池技术拓展到了 K3.1 Pro：每个 Prefill 和 Decode GPU 将自身无需用于推理服务的 HBM 作为切片（HBM slice）提供给 Mooncake，并入与主机 DRAM 相同的全局资源池中。在 C2176 负载下，这些切片额外增加了 2,752 GiB 容量（每张 Prefill GPU 提供 42 GiB，每张 Decode GPU 提供 44 GiB），在原有 17,824 GiB 主机 DRAM 基础上扩容了 15%；在长达一小时的实测中，前缀缓存命中率稳定维持在 95.5%。

## 逼近物理极限的算子实现

在低 Batch 下，Decode 步表现为由一系列短算子和跨 GPU 同步构成的长链路，因此低延迟优化的核心在于消除算子下发（launch）、同步开销以及串行依赖。在高 Batch 下，MoE 层与 KDA Decode 占据主导地位，因此该场景下的核心在于减少数据字节的搬运，并确保数据尽可能停留在读取它的芯片裸片（die）本地。

### 低延迟：专用的 Decode 路径

我们基于 vLLM 现有的专用 Decode 后端展开优化。该后端将每一步构造成由 PDL（流水线数据加载）串联的 CuTe DSL 算子组成的单个 CUDA 图，算子内部内嵌了跨 GPU 通信逻辑。我们在其基础上进行的算子级改造，使 Batch 1 下的 Decode 步提速 1.57 倍，Batch 10 下提速 3.2 倍（图 4）。

- 针对 Rubin 深度重调，实现更细粒度的重叠（Overlap）。每个算子的调度分发配置表（dispatch tables）均针对 Rubin 的 SM 数量进行了专属调优。以往需要等待整个算子执行完毕的许多交接流程，如今改用细粒度信号控制，使每个算子能在数据到达的瞬间立即启动：KDA 头部在上一层 MoE 尾部计算收尾的同时流式载入自身权重；o-proj 在头部算子产生输出的瞬间即刻启动；而专家算子则在路由结果生成的瞬间立刻介入执行。

- Rubin 架构专用的 MoE 专家算子。专为 Rubin 打造的专家算子，内部融合了激活函数。共享专家（shared expert）与被路由专家的执行路径解耦并行，使得两者能够重叠并发执行，而非串行先后运行。

- 融合 KDA 头部算子。KDA 的投影（projection）与循环递归（recurrence）在一个线程块集群（thread-block cluster）上融合为单个算子运行，递归状态在每一步仅写回一次，而不是每个草稿 token（draft token）写回一次。

- 分片验证（Sharded verify）。草稿 token 的验证在每张 GPU 各自负责的词表分片上独立执行，从而完全避免了在多 GPU 之间全量汇聚（gather）全词表 logits 的通信开销。

- 归并底层的稀疏注意力（Sparse attention under the merge）。跨 GPU 的 Top-k 归并操作通过单次 NVLink 组播（multicast）完成，当归并传输在通信链路上飞线传输的同时，稀疏注意力计算已经在各 GPU 的本地候选集上并行启动。

### 高吞吐：适配 Rubin 本地 Die 架构的 MegaMoE 与 KDA Decode

在高 Batch 下，MoE 层在 EP16 配置下运行速度比基线快 1.8 倍，在 EP32 下快 2.8 倍；KDA Decode 的运行速度则提升了 3.8 倍（图 5）。

MoE（MegaMoE）。我们基于 FlashInfer 的 MegaMoE 进行了构建，该架构将 token 分发（dispatch）、路由专家计算以及聚合（combine）统一在单个持久化算子中执行。我们减轻了其通信负担（使用对称内存区域替代 NVSHMEM，并将每步交换的专家大小数据量压缩至 1/32），加深了分发流水线，针对不同 Shape 调优了 Tile 配置，并将输入归一化（input norm）折叠融合进了聚合算子中；输出保持位级完全一致（bit-identical）。该算子同时具备裸片感知能力（die-aware）。每张 Rubin GPU 包含两个计算 die，当从本地 die 读取 HBM 时带宽约为 18 TB/s，而当权重条带化（striped）跨两个 die 分布时带宽仅为 13 TB/s。我们将每个专家的权重固定放置于单个 die 上，且仅在该 die 对应的 SM 上执行其计算 Tile，在 EP16 Decode 规模下使 MoE 算子耗时降低了 16–18%。

KDA Decode。我们摒弃了先执行 Triton 验证再执行独立提交（commit）算子的传统方案，而是运行单个持久化算子，由各 SM 在循环中轮询处理 (request, head) 对。针对每个处理对，算子读取 64 KiB 的 FP32 状态，融入上一步接受的 token，写入检查点，求解 8×8 delta 规则方程系统，并依次应用 RMSNorm、门控（gate）机制与 MXFP8 量化。仅凭借这一持久化算子改造，单层的计算耗时就从 162.3 µs 锐减至 42.7 µs。

## 致谢

本项工作由 NVIDIA 的 Wei Zhao 领衔，并与 Inferact 团队共同完成。我们感谢 Moonshot AI 开源了 Kimi K3.1 Pro，感谢 NVIDIA 提供了 Vera Rubin NVL72 系统访问权限以及在 Dynamo 和 Rubin 内核方面的全方位工程支持，同时感谢 SemiAnalysis 提供了 AgentX 基准测试以及 InferenceX 的相关测试结果。

## 关联面试问题

[Q45 · 大模型推理为什么要分成 Prefill（预填充）和 Decode（解码）两个阶段？瓶颈分别在哪里？](../面试/Q45.md)

[Q47 · vLLM 为什么比普通 HuggingFace Transformers 推理快得多？核心靠哪两项技术？](../面试/Q47.md)

[Q52 · 线上做推理服务压测时，怎么算清并发量、延迟目标和需要多少张 GPU 卡？](../面试/Q52.md)

[返回索引](../索引.md)
