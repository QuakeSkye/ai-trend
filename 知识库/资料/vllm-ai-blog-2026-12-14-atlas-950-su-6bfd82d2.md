# Atlas 950 SuperPoD上基于vLLM Ascend的DeepSeek-V4.1-Flash推理性能评测与优化

2026-12-14 08:00 · 高信号工程 · 人工智能硬件与系统 · 值得观察

[vLLM · 技术博客](https://vllm.ai/blog/2026-12-14-atlas-950-superpod-deepseek-v41-flash)

本文评估了在64卡Atlas 950 SuperPoD上使用vLLM Ascend运行DeepSeek-V4.1-Flash解码阶段的表现，DEP64配置下单卡吞吐可达11,062.70 tok/s。通过结合W4A4量化、细粒度张量并行及URMA零拷贝等软硬协同优化，大幅摊薄了MoE路由耗时与CPU调度开销。

测试基于固定128K输入与1K输出的稳态推理负载，且使用了模拟KV缓存与合成接受率（3.25）的草稿模型，不能直接等同于多轮交互等动态非稳态场景。

## 中文精读

gemini-3.8-flash · low

### 基准测试环境与DEP64解码性能

作者在8台服务器共64张Ascend 950DT NPU构建的Atlas 950 SuperPoD上评估DeepSeek-V4.1-Flash解码表现。评测采用DEP64架构（数据并行DP64、专家并行EP64与张量并行TP1），目标模型含384个路由专家，单卡承载7个物理专家。负载设定为128K输入、1K输出，配合DSpark推测解码。在单卡批大小从8提升至256时，稳态单卡吞吐从2,559.02升至11,062.70 tok/s/NPU，等效单用户生成速度由319.88降至43.21 tok/s/user，整体表现与官方DeepInfer参考基准相当。

### 扩展专家并行降低解码单步延迟

当专家并行规模从DEP8扩展到DEP64时，每张卡需要承载的专家数从49个递减至7个。在单卡32个并发请求下，单卡输出吞吐由3,409.63提升至6,604.65 tok/s/NPU（增幅93.7%），平均单步解码耗时从30.13 ms降至15.80 ms。这其中MegaMoE模块耗时从18.16 ms缩减到5.06 ms，贡献了绝大部分延迟收益。但在DEP32扩展至DEP64时吞吐仅增长10.29%，说明MoE之外非路由网络层约8.22 ms的耗时构成了边际收益递减的瓶颈。

### 框架层元数据复用与NUMA线程绑定

超宽专家并行使单步耗时极短，主控CPU调度稍有延迟就会造成全卡等待。作者通过框架层两项优化降低宿主机开销：一是将KV缓存元数据由多次小算子合并为插槽映射与滑动窗口两个批处理算子，并重用预分配缓冲区视图，使小并发下的步延迟缩短20%；二是实施NUMA就近绑定，每个计算卡专享独立的CPU线程池，由5个逻辑核心处理请求调度与内核下发，3个独立核心承载ACL等运行时清理，消除了卡间线程抢占与上下文迁移。

### 注意力输出与LM-Head细粒度张量并行

纯数据并行通常会在每张卡上全量复制注意力输出投影和LM-Head词表权重。vLLM Ascend引入细粒度张量并行（Fine-Grained TP）：对于DSA注意力输出投影，将两阶段投影权重切分到DP子组内，通过All-to-All与Reduce-Scatter交换部分激活，降低单卡显存读写；对于LM-Head，将词表按维度切分并在子组内先All-Gather收集隐藏状态，完成局部矩阵乘法后再经All-to-All聚合各请求的完整词表Logits，兼顾显存占用与并行计算。

### MegaMoE W4A4全链路与URMA传输优化

为榨干算力，路由专家采用MXFP4低比特路径，而共享专家维持A8W8本地运行。向量核（AIV）将SwiGLU激活、路由加权及再量化融合，生成的打包MXFP4数据直接输入第二阶段矩阵乘法（GMM2）。在合并返回阶段，系统利用UnifiedBus上的统一远程内存访问URMA直接写入接收端全局内存，规避缓冲区拷贝；接收端采用预置BF16标记的Data-as-Flag机制，向量核在累加就绪数据的同时核验到达状态，实现高效重叠通信。

## 原文全译（含图）

## 在 Atlas 950 SuperPoD 上基于 vLLM Ascend 部署 DeepSeek-V4.1-Flash

我们在包含 64 个 NPU 的 Atlas 950 SuperPoD 配置上，使用 vLLM Ascend 对 DeepSeek-V4.1-Flash 的 Decode（解码）阶段进行了评测。该 128K/1K 基准测试涵盖了 6 种批次大小（Batch Size）。我们还测试了 Decode 阶段从 DEP8 扩展至 DEP64 的扩展性表现，并深入分析了决定这些测试结果的框架、MegaMoE 以及硬件选型方案。

## Atlas 950 SuperPoD 上的 Decode 性能

图 1 展示了 Atlas 950 SuperPoD 在 DEP64 配置下测得的 Decode 运行工作点。每个标记代表单张 NPU 的一种批次大小。

图 1. 128K/1K 工作负载下的 vLLM-Ascend 实测数据（W4A4 路径），附带官方 DeepInfer 数据点作为参考。

| 每 NPU 批次大小 (Batch per NPU) | vLLM-Ascend W4A4 每用户每秒 Token 数 (tok/s/user) | vLLM-Ascend W4A4 每 NPU 每秒输出 Token 数 (output tok/s/NPU) | DeepInfer 每用户每秒 Token 数 (tok/s/user) | DeepInfer 每 NPU 每秒输出 Token 数 (output tok/s/NPU) |
| --- | --- | --- | --- | --- |
| 8 | 319.88 | 2,559.02 | 332 | 2,660 |
| 16 | 276.31 | 4,420.92 | 295 | 4,730 |
| 32 | 206.40 | 6,604.65 | 213 | 6,810 |
| 64 | 132.96 | 8,509.57 | 131 | 8,390 |
| 128 | 77.84 | 9,964.15 | 71.3 | 9,130 |
| 256 | 43.21 | 11,062.70 | 38.8 | 9,940 |

注：DeepInfer 数值为从官方 Decode 图表中读取的近似坐标值。

### 测试环境配置

我们使用 vLLM-Ascend 运行了 DeepSeek-V4.1-Flash 的 Decode 基准测试，在 8 个节点的 64 张 NPU 上采用 DEP64 配置。在此处，DEP64 表示 DP64、EP64 以及 TP1 的组合。目标模型具有 384 个路由专家（Routed Experts），每个 Rank 配置 1 个副本，即每张 NPU 承载 7 个物理专家。128K/1K 工作负载使用 131,072 个 Token 的逻辑输入长度（采用 Mock KV），每个请求的输出长度为 1,024 个 Token。DSpark 每步提出 3 个投机 Draft Token，综合接受长度为 3.25。

所有 6 种批次大小均在稳态下进行评测，此时所有 64 个 Rank 均在目标批次大小下运行，且无排队等待的请求。我们将输出吞吐量报告为每张 NPU 每秒生成的 Token 数量，并通过将每 NPU 吞吐量除以每 NPU 批次大小，推导出等效的单用户生成速度。

## 通过更宽的专家并行扩展 Decode 性能

在单 NPU 并发请求数为 32 的 128K 输入宽专家并行（Wide EP）基准测试中，vLLM-Ascend 在 DEP64 下的每 NPU 输出吞吐量达到了 6,604.65 tok/s/NPU，相比 DEP8 下的 3,409.63 tok/s/NPU 显著提升（在所测配置中提升了 +93.7%）。在相同范围内，平均 Decode 单步耗时（Mean Step Time）从 30.13 ms 下降至 15.80 ms。全部四种配置均采用了强制负载均衡路由（Forced Balanced Routing）、每张 NPU 配置 1 个冗余目标专家，以及带有 3 个 Draft Token 和 3.25 综合接受长度的 DSpark 投机解码。

图 2. EP8 至 EP64 各阶段平均 Decode 单步耗时细分，每个柱形上方标有每 NPU 输出吞吐量。

| Decode 配置 | 并发请求数 | 每 NPU 目标专家数 | Engram 放置位置 | 每 NPU 输出 Token 数 (Output tok/s/NPU) | 平均单步耗时 (Mean step, ms) | 目标 MegaMoE 耗时 (Target MegaMoE, ms/step) |
| --- | --- | --- | --- | --- | --- | --- |
| DEP8 | 256 | 49 | CPU 卸载 (CPU offload) | 3,409.63 | 30.13 | 18.16 |
| DEP16 | 512 | 25 | HBM | 4,738.41 | 21.46 | 10.45 |
| DEP32 | 1,024 | 13 | HBM | 5,988.60 | 17.32 | 6.69 |
| DEP64 | 2,048 | 7 | HBM | 6,604.65 | 15.80 | 5.06 |

### 更宽的 EP 在何处节省了时间

更宽的 EP 通信组将目标模型的 384 个路由专家分散到更多设备上。在每张 NPU 预留 1 个冗余专家的情况下，本地专家数量从 EP8 时的 49 个骤降至 EP16 的 25 个、EP32 的 13 个以及 EP64 的 7 个。目标 MegaMoE 的单步耗时也从 18.16 ms 降至 5.06 ms。

EP8 对 Engram 采用了 CPU 卸载方案。从 EP16 到 EP64，Engram 均保留在 HBM 中。在这些采用 HBM 的配置中，DEP64 的每 NPU 吞吐量高出 39.4%，平均单步耗时缩短了 5.66 ms。目标 MegaMoE 耗时减少了 5.39 ms，占单步净耗时降幅的约 95%。目标模型其余部分的单步耗时则稳定维持在 8 ms 左右（EP16 为 8.17 ms，EP64 为 8.22 ms）。

### DEP64 带来的收益

从 DEP32 到 DEP64，在保持单 NPU 批次大小相同的情况下，总并发量从 1,024 翻倍至 2,048 个请求。单 NPU 输出吞吐量增长了 10.29%，平均单步耗时从 17.32 ms 降至 15.80 ms。该吞吐量增幅小于从 EP16 到 EP32 时观察到的 26.4% 增幅。在 DEP64 下，目标 MegaMoE 每步耗时 5.06 ms，而目标模型其余部分耗时 8.22 ms，留给通过进一步优化 MoE 来缩短整个单步耗时的空间已然不多。

## 针对 Decode 阶段的框架层优化

### 降低 Attention 元数据开销

我们按批次计算一次请求边界和逻辑窗口位置，并在各个 KV Cache 组之间共享这些数据。针对兼容的 Cache 组，我们将一系列细碎的算子下发替换为两个批处理算子（Batched Kernel）：一个用于插槽映射（Slot Mapping），另一个用于滑动窗口索引（Sliding-Window Indices）。我们还在相同计算图形状（Graph Shape）的多次重放间，复用指向预分配缓冲区的视图（View）。

这些元数据优化减少了 Host 端的停顿（Stall），在每个 DP Rank 处理 8 个请求时，将 Decode 单步中位延迟降低了 20%，并在高吞吐量推理服务场景下，每步节省超过 400 µs。

此外，我们还在 Decode 图内部的独立 Stream 上捕获索引器（Indexer）元数据的准备工作。该流程在批次输入就绪后立即启动，并与主 Stream 上较早的模型层并行执行。当计算图在后续的前向传播中需要索引器结果时，会对各 Stream 进行同步。


![Attention metadata sharing across KV cache groups and preparation on a separate graph stream](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/framework-attention-metadata.png)


> 图注：跨 KV Cache 组共享 Attention 元数据并在独立的计算图 Stream 上进行准备

图 3. 兼容的 KV Cache 组共享元数据并使用两个批处理 Kernel。索引器元数据的准备工作与较早的模型层并行运行，并在索引器消费该结果前设立计算图依赖项。

### 绑定 CPU 线程以加速宽 EP 解码

Decode 单步耗时更短，意味着 Host 端准备并提交下一批次的时间更少。在宽 EP（Wide EP）模式下，某一个 Rank 的提交延迟可能导致其他 Rank 在下一次专家数据交换时陷入等待。我们将每个 Rank 的 EngineCore 与 Worker 绑定到与其 NPU 处于同一本地 NUMA 节点的专属 CPU 池上。将这些线程维持在同一个池中限制了 CPU 迁移，并有助于降低 Kernel 提交抖动（Jitter）。同时，为服务器上的每个 Rank 分配专属 CPU 池也减少了跨 Rank 的 CPU 资源争抢。

在每个 Rank 内部，我们将调度和 Kernel 提交操作与运行时维护任务（Housekeeping）相隔离。在典型的小批次配置中，EngineCore 和 Worker 共享 5 个逻辑 CPU 用于请求调度、批次准备和 Kernel 提交；而 Worker 的 ACL 线程、资源释放线程和运行时回收线程则各自运行在该池之外的独立逻辑 CPU 上。


![Per-rank NUMA-local CPU pools and separate logical CPUs for runtime housekeeping](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/framework-wide-ep-cpu-affinity.png)


> 图注：单 Rank 专属 NUMA 本地 CPU 池与用于运行时维护任务的独立逻辑 CPU

图 4. 每个 Rank 拥有独立的 CPU 池。展开视图展示了小批次下的线程分配方案：EngineCore 与 Worker 共享 5 个逻辑 CPU，另有 3 个专用逻辑 CPU 用于执行维护任务。

### 用于 Attention 输出投影的细粒度 TP

纯 DP（数据并行）解码会在每个 Rank 上全量复制 Attention 输出投影。vLLM Ascend 支持将该投影切分（Shard）并跨 DP Rank 子组分布，同时各 Rank 依然保留对其请求的所有权。对于两阶段 DSA 投影，`wo_a` 沿 Attention 输出组进行切分，`wo_b` 则沿相匹配的输入通道进行切分。这降低了每张 NPU 需要存储和读取的投影权重规模。详见 vLLM Ascend 细粒度 TP 指南。

通过 All-to-All 操作，每个激活值组被发送至持有对应权重分片的 Rank。每个 Rank 将其本地的 `wo_a` 和 `wo_b` 分片应用于来自该子组中所有 Rank 的 Token。接着，Reduce-Scatter 操作对部分投影结果求和，并将每个 Token 的完整输出返回至其原始所属的 Rank。DSA 路径使用了针对 Decode 计算图量身定制的固定容量交换缓冲区。


![Fine-grained TP for DSA output projection, showing All-to-All and Reduce-Scatter across two data-parallel ranks](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/framework-oproj-fine-grained-tp.png)


> 图注：用于 DSA 输出投影的细粒度 TP，展示了跨两个数据并行 Rank 的 All-to-All 和 Reduce-Scatter 过程

图 5. 每个 Rank 对两个批次中分配给自己的 Attention 输出组进行投影计算，随后接收属于自身 Token 的完整投影结果。

### 用于 LM Head 的细粒度 TP

LM Head 负责将最终的隐藏状态（Hidden States）映射到词表 Logits。vLLM Ascend 支持跨 DP 子组沿词表维度切分 LM Head 权重。每个 Rank 仅存储和读取其对应的词表分片。执行器（Runner）将隐藏状态张量填充（Pad）至固定容量，并利用 All-Gather 在通信组内共享。本地 GEMM 将聚合后的张量与当前词表分片进行矩阵乘评分。随后，All-to-All 将 Logit 分片返回至各个请求的所属节点，由所属节点重新组装针对自身请求行的完整词表 Logits 并进行采样。详见 vLLM Ascend LM-head 实现。

可通过 `finegrained_tp_config.lmhead_tensor_parallel_size` 配置切分大小。LM-head TP 支持 Eager 模式和 Graph（计算图）执行模式，涵盖独立的 MoE 服务部署和分离式（Disaggregated）解码架构。它还可以与标准 TP 结合使用；在该配置下，最终的 TP All-Gather 操作将补全每个所属节点请求行的词表数据。


![Fine-grained TP for the LM head, showing hidden-state All-Gather, vocabulary-sharded GEMM, and logits All-to-All](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/framework-lmhead-fine-grained-tp.png)


> 图注：用于 LM Head 的细粒度 TP，展示了隐藏状态 All-Gather、词表分片 GEMM 以及 Logits All-to-All 流程

图 6. 在该示例中，标准 TP 为 1。每个 Rank 针对自身的词表分片对两个批次计算评分，并为其自身负责的请求接收完整词表的 Logits。

## 深入底层 · 使用 W4A4 优化 MegaMoE

宽 EP 的性能测试充分表明了优化 MegaMoE 的价值。即使在 EP64 下，当每 NPU 处理 32 个请求时，目标模型的 MegaMoE 阶段在 15.80 ms 的平均 Decode 单步耗时中仍占据 5.06 ms。我们对路由路径的三个部分进行了优化：从 MegaMHC 到 Dispatch（分发）的交接、两个专家矩阵乘法之间的激活值处理，以及专家输出向 Token 所属节点的返回过程。

### 从 MegaMHC 到路由专家的直接交接

MegaMHC 将归一化后的激活值量化为两个输出。针对路由专家，它将打包好的 MXFP4 E2M1 激活值与缩放因子（Scales）直接写入 MegaMoE 通信缓冲区。Dispatch 从源 Rank 拉取该表示，随后 Gate/Up 分组矩阵乘法（GMM1）在 Cube 核心（AIC）上利用打包好的 W4 权重及其缩放因子执行 FP4 × FP4 计算。

共享专家在源 Rank 本地运行，并使用带有另一套独立缩放因子的 MXFP8 激活值。这既保留了 A8W8 共享专家路径，又使路由专家能够享受到 W4A4 带来的收益。

### 融合 GMM1 与 GMM2 之间的计算任务

Vector 核心（AIV）上的路由 Epilogue 会执行 SwiGLU 激活函数、乘以路由权重，并将计算结果重新量化为 MXFP4。Down 投影（GMM2）直接消费这些打包的 FP4 数值和 E8M0 缩放因子，从而使两个路由矩阵乘法均采用 FP4 × FP4 精度。Combine 阶段将路由输出返回至 Token 的原始所属 Rank，并在该节点与本地共享专家的输出进行累加求和。


![Fused MegaMoE routed and shared expert data paths](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/megamoe-a4w4-fused-kernel.png)


> 图注：融合后的 MegaMoE 路由与共享专家数据路径

图 7. MegaMHC 为路由分支写入 MXFP4，为本地共享分支写入 MXFP8。路由 Epilogue 在 Combine 返回结果之前为 GMM2 打包输入数据。

### 利用 URMA 返回专家计算输出

URMA（统一远程内存访问，Unified Remote Memory Access）通过 UnifiedBus 提供远程内存操作能力。在 MegaMoE Combine 阶段，专家 Rank 直接从全局内存中读取每个已计算完成的 GMM2 输出 Tile（数据块），并将其直写至 Token 所属节点的接收缓冲区，绕过了发送端 Unified Buffer 的中转暂存拷贝。每个 Tile 一旦就绪便立即提交发送，从而使写入传输能够与后续 Tile 的计算实现重叠（Overlap）。算子内部负责处理完成状态检查与缓冲区复用。详见 openEuler 关于 URMA 的文档。

### 数据即标志（Data-as-Flag）完成机制

接收端 Rank 使用预留的 BF16 哨兵值（Sentinel）初始化每个接收槽位。到达的 URMA 载荷会直接覆盖该数值。Vector 核心在遍历读取载荷数据的同一步骤中，同时完成就绪检查并累加已就绪的专家输出。一旦某个 Token 所选的所有专家结果均已返回，便提交该 Token 的路由计算结果，随后与本地共享专家的输出相加。该快速路径利用双缓冲接收槽位，最多可跟踪 16 个候选 Token，因此在某 Token 尚有路由未完成而等待时，其他 Token 仍可正常完成处理。


![MegaMoE Combine flow showing direct URMA writes to the token owner, BF16 sentinel replacement, and per-token reduction](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/megamoe-combine-urma-data-as-flag.png)


> 图注：MegaMoE Combine 流程展示：向 Token 所属节点直写 URMA 数据、BF16 哨兵值替换以及逐 Token 归约（Reduction）

图 8. 每个计算完成的专家 Tile 直接写入其目标槽位。在 Token 所属节点侧，“数据即标志”机制在各 Token 变为就绪状态时检查数据到达情况并归约专家输出。

### 相同输入尺寸下的 EP64 算子评测

EP64 算子基准测试在每 Rank 批处理大小（batch size）匹配的条件下，将 W4A8 路径作为基线。所报告的 MegaMoE 加速比从批大小 128 时的 1.065 倍提升至批大小 1,024 时的 1.276 倍。

图 9. 在每 Rank 批处理大小相同的情况下，MegaMoE W4A4 算子相对于 W4A8 基线（虚线）的相对加速比。

## Atlas 950 SuperPoD 架构解析

Atlas 950 SuperPoD 采用昇腾 950DT NPU、鲲鹏 950 主机处理器以及华为的 UnifiedBus 互连网络。华为公布的规格显示，每个计算机柜包含 64 颗昇腾 950DT NPU 和 16 颗主机 CPU。参考：华为 Atlas 950 SuperPoD 发布公告 · Atlas 950 SuperPoD 产品规格说明

### 昇腾 950DT 计算与内存特性

| 已公布规格 | 64-NPU 计算机柜 |
| --- | --- |
| 昇腾 950DT NPU 数量 | 64 |
| HBM 容量 | 每 NPU 96 GB（每机柜 64 × 96 GB） |
| HBM 峰值带宽 | 每 NPU 4.0 TB/s |
| 理论峰值 FP16 / BF16 算力 | 每机柜 31.1 PFLOPS |
| 理论峰值 MXFP8 / HiF8 算力 | 每机柜 58.8 PFLOPS |
| 理论峰值 MXFP4 算力 | 每机柜 114.1 PFLOPS |

华为以机柜为单位公布计算峰值。平摊到 64 颗 NPU 上后，FP16/BF16 算力数据大约对应每颗 NPU 486 TFLOPS。参考：Atlas 950 SuperPoD 产品规格说明

第三代达芬奇（Da Vinci）AI Core 将用于矩阵乘法的 Cube 核心与用于激活、缩放和量化等操作的 Vector 核心配对组合。直接数据交换和共享的片上内存使这两种核心能够以更少的数据搬移传递中间结果。Cube 核心原生支持 MXFP8 和 MXFP4。在上述 MegaMoE 执行路径中，Cube 核心运行两次专家矩阵乘法，Vector 核心则执行融合了 SwiGLU、路由权重和重整化（requantization）的收尾操作（epilogue）。打包后的 MXFP4 数据直接输入第二次矩阵乘法。

### 64-NPU 机柜内的 UnifiedBus 互连

每颗昇腾 950DT NPU 通过其 I/O Die 引出 15 条链路，每条链路速率为 112 GB/s，用于高速 NPU 间互连，每颗 NPU 可提供高达 1.68 TB/s 的双向 UnifiedBus 带宽。在每个 64-NPU 计算机柜内部，每个刀片上的 8 颗 NPU 通过直接全互联（full-mesh）链路相连，允许任意 NPU 直接访问其同刀片内的其余 7 颗同级芯片；而 8 个刀片之间则通过 Clos 交换网络实现互联（图 10）。参考：Atlas 950 SuperPoD 产品规格说明


![Atlas 950 SuperPoD compute cabinet and UnifiedBus topology, showing an eight-NPU full mesh and a Clos fabric across blades](https://vllm.ai/blog-assets/figures/atlas-950-superpod-deepseek-v41-flash/atlas-950-superpod-hardware.png)


> 图注：Atlas 950 SuperPoD 计算机柜与 UnifiedBus 拓扑结构，展示了刀片内的八 NPU 全互联架构以及跨刀片的 Clos 交换网络

图 10. Atlas 950 SuperPoD 机柜架构与 UnifiedBus 拓扑结构。

更宽维度的专家并行（EP）改变了专家布局和通信模式。在 EP64 下，每个 Rank 承载 7 个物理专家，被路由的激活值将被分发（dispatch）到拥有所选专家的 Rank 上。在专家矩阵乘法完成后，Combine 阶段将输出结果返回给原始 Rank。机柜内的互连网络为这些流量同时提供了直连和交换两种路径。EP64 的性能表现，直观反映了分发/聚合（dispatch/combine）通信开销与单个 Rank 承载更少专家所带来的计算收益之间的最终权衡结果。

## 展望

我们衷心感谢 DeepSeek 开源并分享了 DeepSeek-V4.1-Flash 及其优化算子，这为我们的工作奠定了基础；同时感谢他们发布了 DeepInfer 及其性能评测结果，为我们提供了宝贵的学习与对比参考。

下一步，我们将在系统层面针对不同的工作负载进一步优化性能，包括算子实现和调度优化。

[返回索引](../索引.md)
