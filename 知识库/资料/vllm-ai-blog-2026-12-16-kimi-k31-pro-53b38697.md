# Kimi 推理，为什么要把预填充和解码拆开？

2026-12-16 08:00 · 高信号工程 · AI 基础设施 · 值得观察

[vLLM · 技术博客](https://vllm.ai/blog/2026-12-16-kimi-k31-pro-di-mi355x)

单机运行时，低并发闲置算力，高并发耗尽显存。工程师把读入提示词和逐字生成分给不同节点，再按并发量调整比例。

TCO 数据基于 $1.50/GPU-hr 参考价与合成接受率曲线，且延迟释放解码块默认关闭，不代表含主机内存与功耗的完整硬件成本。

## 中文精读

gemini-4-hydrogen · low

### 决策依据：为何放弃单节点耦合架构？

Kimi K3.1 Pro 是 2.8T 参数（约 104B 激活）的混合 MoE 模型，单节点 8 卡将 Prefill（预填充）与 Decode（解码）耦合在同一并行布局与 HBM 池中，导致低并发算力闲置、高并发 KV 容量耗尽。作者决策采用 vLLM 多节点分离推理（DI），按并发区间调整 P:D 节点比例：低延迟区间（c8–c16）用 1P1D/1P2D 保护生成速度，高吞吐区间（c48–c264）扩展至 1P3D/2P3D 平衡预填充算力与解码容量。

| 指标 | 结果 | 比较口径 |
| --- | --- | --- |
| 2P3D c264 每美元总吞吐 | 63.08M tok/$ | 40 GPUs, DCP8, $1.50/GPU-hr, 含缓存输入 |
| 1P1D c8 P90 交互速度 | 335.3 tok/s/u | 16 GPUs, DCP1, max_num_seqs=1 |
| c264 主机内存命中占比 | 62.2% | MoRI-UMBP 共享主机 DRAM 层, 2P3D |
| 128K 1P1D 预填充优化后耗时 | 358.1 s | 64 × 128K输入/100输出, c16, 对比基线 420.0 s |
| GSM8K 严格匹配准确率 | 97.88%–98.33% | 1,319 题, 真实权重与真实块拒绝采样, 全部5个配置 |

### 核心机制：跨节点状态同步与主机内存池化

Prefill 节点统一采用 TP8 + DCP8（8 路解码上下文并行）以支持 1M 上下文。在低延迟区间，Decode 切至 DCP1（消除步间跨卡通信），通过 **MoRI-IO** 同轨 RDMA 传输后在节点内 xGMI 广播；在高吞吐区间，Decode 保持 DCP8 并跳过本地已命中的 DSA（稀疏注意力）前缀，使 p50 RDMA 写流量降低 41%。同时，**MoRI-UMBP** 池化每节点约 1.8 TB 主机 DRAM，在 c264 承接 62.2% 的预填充 token 查询，配合 SPF（最短预填充优先）准入减少排队阻塞。

### 反常与修复实例：MegaMoE EP8 从减速 11% 到提速 14.7%

作者在 128K 1P1D 基准测试（64 个 128K 输入/100 输出请求，c16，Figure 6）中发现，单独开启 AITER MegaMoE EP8（8 路专家并行）反而使中位耗时增加 11%（420.0 → 466.0 s）。

- **首次分歧与根因**：共享专家与潜变量上投影仍按 TP8 切分，迫使每个 MoE 块前后执行额外 TP 集合通信；且大批量内核默认使用 a8w4 而非 4-bit MXFP4。

- **修复与复验**：将小权重复制到每张卡以消除集合通信，耗时转为 -9.9%；再启用 Large-M 4-bit MXFP4（a4w4）内核，总耗时降至 358.1 s（-14.7%）。针对复制带来的 20.1 GiB/GPU 额外 HBM 开销，通过 PyNccl 缓冲区复用、零拷贝权重别名与分块工作区全部收回，在 c264 下保留了 44.73 GiB（P）/ 72.60 GiB（D）可用 KV。

### 解码端机制：按批大小特化的算子与图分块

Decode 阶段针对不同批大小采用独立后端：低并发（c8–c16，K=7）使用 **FlyDSL MonoKernels** 持久化融合算子与跨层 DSpark 草稿融合，在 1P1D c8 下维持 2.98 ms p90 延迟；高并发（c48–c264，K=4）使用融合 **RecoverSSM** 校验 KDA 线性循环状态（避免回滚损坏或全量保存 FP32 检查点），在 96 请求下将单层耗时从 71.41 降至 28.81 µs（Figure 10A），并通过 HIP-graph ≤256 行分块绕过融合算子行数上限。

### 适用边界：TCO 口径、合成接受率与默认配置

文中每美元吞吐基于 SemiAnalysis InferenceX 参考价（$1.50/GPU-hr）及包含缓存输入在内的总吞吐口径，未计入硬件实际采购价、墙电功耗或额外主机内存成本。Figure 1 与 Table 1 为单次 3,600 秒全栈运行结果；AgentX 吞吐扫描使用标定的合成接受率曲线（K=7 时 3.96，K=4 时 3.36），真实权重与真实块拒绝采样仅在 1,319 题 GSM8K 上验证（97.88%–98.33% 严格匹配）。此外，缓解解码 KV 爆满的延迟块分配（`prefill_finish`）在已发布配置中默认关闭。

### 延伸理解 · 非原文结论

迁移示例（编辑推演，非原文结论）：在面试或架构评审中，若需为长上下文多轮 Agent 服务做 P/D 分离，可先用固定并发压测验证“EP/TP 切换是否引入隐藏集合通信”——通过对比开启前后单步时间与 NCCL/RCCL 通信占比来定位；当请求前缀命中率高但解码并发波动大时，该方案在主机 DRAM 充足且网络支持同轨 RDMA 时有效，但在无高速 RDMA 互联或单轮短文本为主（缓存命中率低）的场景下会因传输开销高于重算而失效。

## 原文全译（含图）

## 概要 (TL;DR)

- 多节点 AgentX TCO 前沿表现：在 SemiAnalysis InferenceX 参考定价（$1.50/GPU-hr）下，AMD Instinct™ MI355X 上的多节点分离推理（Disaggregated Inference，DI）实现了 63.1M total tokens/$（2P3D c264，55.2 tok/s/user）、38.0M（1P2D c64，104.5 tok/s/user）以及 5.74M（1P1D c8，335.3 tok/s/user）——在所有重叠的交互性（interactivity）数据点上，单卡吞吐量和 tokens/$ 较单节点（Single-Node）MI355X 提升了 +21.9% 至 +48.4%，较我们 Day-0 单节点峰值提升了 +40.4%。

- 合理配置 P 与 D 池规模（1P1D–2P3D）：保持 Prefill 阶段序列分片（TP8 / DCP8）以提供 1M 上下文容量，同时让 Decode 阶段通过同轨（same-rail）MoRI-IO 交接在副本低 ITL 模式（DCP1，draft K = 7）与序列分片吞吐模式（DCP8，K = 4）之间切换，并结合 DSA 本地前缀跳过（DSA local prefix skipping，p50 RDMA 写入量减少 41%）。

- 以主机内存（Host DRAM）换取 GPU 重计算：通过独立部署的 MoRI-UMBP 池化每节点约 1.8 TB 的主机内存（2P3D 下约 9 TB），在 c264 并发下结合最短预填充优先（Shortest-Prefill-First，SPF）准入与负载感知路由，直接供应了 62.2% 的被查询 Prefill token。

- 加速 Prefill 并保留 HBM 容量：消除 MegaMoE EP8 周围的 TP 集合通信并启用 Large-M 4-bit MXFP4，将原本 11% 的性能下降扭转为 128K 基准测试中位挂钟时间减少 14.7%；同时 HBM 去重在 0.95 GPU 显存利用率下为每张 GPU 保留了 44.73 GiB P / 72.60 GiB D 的可用 KV 空间。

- 按批大小（Batch Width）特化 Decode：持久化 FlyDSL MonoKernels 与跨层 DSpark draft 融合在 c8 下维持了 2.98 ms 的 p90 全响应 token 间延迟（ITL），而融合的 RecoverSSM 验证与 HIP-graph 分块（chunking）则将 c264 的 Decode 节点扩展至更宽的活跃批次。

- 采样与真实权重 GSM8K 验证：AgentX 吞吐量扫描使用 InferenceX 校准的合成接受率曲线（K = 7 时为 3.96，K = 4 时为 3.36），且 0 个请求因错误丢弃；同时在真实块拒绝采样（block rejection sampling）下进行的 1,319 条提示词真实权重 GSM8K 精度测试中，全部五个配置方案均取得了 97.88%–98.33% 的严格匹配率（strict match）。

## 引言

像 AgentX 这样的多轮智能体（agentic）工作负载，本质上是一个总拥有成本（TCO）的挑战。编程智能体（Coding agents）会在数十轮工具调用中反复回放超过 100K token 的历史上下文，同时又期望在开始生成后能获得极快的 token 流式输出体验。每 token 的服务成本归根结底取决于一个比率：每 GPU 小时产出的可用 token 数除以单卡小时成本。

在像 Kimi K3.1 Pro 这样的 2.8T 混合架构模型上，每个活跃会话都会在计算实例与主机内存之间耦合稀疏注意力 KV 页、线性循环（linear recurrent）检查点以及投机采样草稿模型（speculative-drafter）的滑动窗口 KV。我们在 Day-0 发布的 Kimi K3.1 Pro 版本确立了单节点 MI355X 的支持，但将 Prefill 和 Decode 耦合在同一个 8-GPU 节点上，会迫使两个阶段共享单一的并行布局和 HBM 显存池——这不仅会在低并发时闲置算力，还会在高强度多轮负载下耗尽 KV 容量。

迁移到 vLLM 中的多节点分离推理（DI）架构，在 AMD Instinct™ MI355X（288 GB HBM3E）上解锁了四个系统级 TCO 杠杆：（1）针对不同工作区间合理配置 Prefill 与 Decode 的 GPU 比例及并行度；（2）将换出的 KV 历史卸载到约 1.8 TB/节点的主机内存中，而非消耗 GPU 小时进行重计算；（3）将无 TP 集合通信的 Prefill EP8 与大容量 HBM KV 池配对；（4）为窄批次（narrow-batch）和宽批次（wide-batch）Decode 分别匹配专属的 FlyDSL 算子。

## AgentX TCO 前沿与系统架构

在本文中，x P y D 表示在客户端并发度 c N 下使用 x 个 Prefill 8-GPU 节点和 y 个 Decode 8-GPU 节点，而 P90 交互性（P90 Interactivity，即 1 / p90 ITL）衡量每用户首 token 之后的生成速度。图 1 和表 1 在 SemiAnalysis InferenceX 上将全部五个 MI355X 多节点 DI 方案与单节点 MI355X（在相邻交互性数据点之间线性插值）以及我们的 Day-0 单节点基线进行了对比。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-01-performance.svg)


> 图注：图 1. MI355X 上跨 Day-0、单节点与多节点 DI 的 AgentX TCO–交互性前沿曲线。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-01-performance.svg)


| MI355X DI 方案 | P90 交互性 | MI355X DI Total tok/$ | 对比单节点 Δ | Total tok/s/GPU | Output tok/s/GPU |
| --- | --- | --- | --- | --- | --- |
| 2P3D c264 (40 GPUs, DCP8) | 55.2 tok/s/u | 63.08M | +27.9% | 26,283 | 190.3 |
| 1P2D c64 (24 GPUs, DCP8) | 104.5 tok/s/u | 38.01M | +48.4% | 15,838 | 114.2 |
| 1P3D c48 (32 GPUs, DCP8) | 156.2 tok/s/u | 22.33M | +21.9% | 9,305 | 61.1 |
| 1P2D c16 (24 GPUs, DCP1) | 258.3 tok/s/u | 10.95M | +42.2% | 4,562 | 28.7 |
| 1P1D c8 (16 GPUs, DCP1) | 335.3 tok/s/u | 5.74M | — | 2,390 | 18.9 |

测试设置：在 MI355X 上按 $1.50/GPU-hr 发布的 InferenceX 扫描（完整扫描链接见可复现性章节）；总吞吐量包含缓存输入；单节点 Δ 按交互性线性插值（1P1D c8 超出了单节点的 314.1 tok/s/user 上限）。

与单节点 MI355X（8 张 GPU，c1–c48）相比，解耦 Prefill 与 Decode 在全部四个重叠的交互性数据点上将单卡吞吐量和 tokens/$ 提升了 +21.9% 至 +48.4%——例如在 104.5 tok/s/user 附近，从单节点 c16（103.5 tok/s/user）的 25.75M 跃升至 1P2D c64 的 38.01M tok/$（插值对比提升 +48.4%）。多节点 DI 还突破了单节点曲线的两端极限。在吞吐量一端，2P3D c264 达到 63.08M tok/$——在交互性高出 +78.4%（55.2 vs. 30.9 tok/s/user）的同时，比单节点峰值（54.78M）高出 +15.1%，比 Day-0 的 44.92M 峰值高出 +40.4%。在交互性一端，1P1D c8（max_num_seqs=1）将首 token 后的流式输出速度从 314.1 推高至 335.3 tok/s/user（代价是并发排队使 P90 TTFT 为 27.6 s，而单节点 c1 为 1.81 s），而 1P2D c16（max_num_seqs=2）在保持 258.3 tok/s/user 的同时将 P90 TTFT 控制在 4.63 s。

在跨节点解耦 Prefill 与 Decode 之前，七次单节点 InferenceX 提交（从 Day-0 到我们最新的单节点版本）已将公布的 8-GPU c48 总吞吐量从 18,716 提升至 22,826 tok/s/GPU（+22%）。请注意，这一历史演进涵盖了算子、运行时、草稿模型以及黄金接受率校准更新，而非单变量 A/B 测试；此后，多节点 DI 进一步向外拓展了单卡吞吐量曲线的两端边界。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/perf-history.webp)


> 图注：图 1b. InferenceX 上历史 MI355X AgentX 提交记录。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/perf-history.webp)


### 混合模型架构与请求数据流

Kimi K3.1 Pro 是一个拥有 2.8T 总参数（约 104B 激活参数）、支持 1M 上下文的混合 MoE 模型，共 93 层（1 层稠密层 + 92 层 MoE 层）。它交替排列了 69 层线性循环 Kimi Delta Attention（KDA）层与 24 层门控 DeepSeek Sparse Attention（DSA / MLA）层（96 个头，原生 MXFP4 top-2,048 索引器）、896 个路由专家（top-16）+ 2 个共享专家，以及一个采用 2,048-token 滑动窗口注意力（SWA）的 5 层 DSpark 投机草稿模型。在 MI355X 上使用 FP8 KV、MXFP4 索引器键缓存以及 FP32 循环状态进行部署时，每个返回的会话都会在计算实例与主机内存之间耦合三种不同的状态——DSA 潜在（latent）KV 页、KDA 循环检查点以及 DSpark SWA 页（图 2）。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-02-system-overview.svg)


> 图注：图 2. 跨 P/D 实例与主机内存池的端到端请求与混合状态数据流。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-02-system-overview.svg)


## 1. 分离 Prefill 与 Decode：按工作区间合理配置 GPU

第一个 TCO 杠杆是消除阶段不匹配带来的浪费：Prefill 需要宽上下文和专家并行来消化长提示词，而 Decode 则需要紧凑的单节点批次上限以实现低 ITL，或需要宽序列分片以支撑高并发。在全部五个方案中，每个 Prefill 节点均运行 TP8 配合 8 路 Decode 上下文并行（DCP8）+ MegaMoE EP8，并通过 MoRI-IO（RDMA WRITE）推送新鲜 KV；而 Decode 则特化为两个工作区间：

| Decode 工作区间 | 并发度与拓扑 | D 并行度与 Draft K | 单 D 节点 max_num_seqs | 主机缓存与路由 | Decode 执行路径 |
| --- | --- | --- | --- | --- | --- |
| 低 ITL (Low-ITL) | c8 (1P1D, 16G), c16 (1P2D, 24G) | TP8 / DCP1, K = 7 | 1–2 | 关闭 · 哈希 / D 缓存感知 | 持久化 FlyDSL MonoKernels |
| 高吞吐 (Throughput) | c48 (1P3D, 32G), c64 (1P2D, 24G), c264 (2P3D, 40G) | TP8 / DCP8, K = 4 | 5–96 | 独立 MoRI-UMBP · 负载感知 + 1 s 亲和性 | 融合 FlyDSL + RecoverSSM + DCP 多流 |

这也解释了为什么 P:D 比例会从 1P1D（c8）→ 1P2D（c16）→ 1P3D（c48）演变，随后又重新平衡至 1P2D（c64）和 2P3D（c264）。从 c8 到 c48，为了保护 P90 生成速度，每个 Decode 节点被限制在 1、2 和 5 个活跃序列，因此扩展并发度必须增加 Decode 实例。而在 c64 和 c264 下，放宽交互性目标使得 DCP8 可以将单 D 节点的序列上限提高到 16 和 96——从而将瓶颈重新转移回聚合 Prefill 算力与主机缓存恢复，此时 1:2 和 2:3 的 P:D 比例能够最大化 tokens/$。

关键在于，Kimi K3.1 Pro 中只有 24 层 DSA（MLA）会跨 DCP 进行分片。DSA 的压缩潜在 KV 随序列长度线性增长至 1M token 并在所有头之间共享，因此 DCP8 沿序列维度切分页面，提供理论 8 倍的 DSA KV 容量。KDA 固定大小的循环状态以及 DSpark 受限的 2,048-token 窗口则天然按头在 TP8 间分片。

### 桥接序列分片 Prefill 与副本 Decode

在低 ITL 区间，以 TP8 / DCP1 运行 Decode 可以从每个生成步中移除跨 GPU 上下文集合通信，同时保持 Prefill 运行在 TP8 / DCP8 以获得长上下文容量。在一个保持 Prefill 为 DCP8 的独立 1P1D c1 MoRI-IO READ A/B 测试中，将 Decode 从 DCP8 切换至 DCP1 使 Decode ITL 从 3.20 ms 降至 2.93 ms（代价是交接广播使 P90 TTFT 从 1.96 s 变为 2.41 s）。

在低 ITL 区间，MoRI-IO 分两步执行这种 DCP8 → DCP1 转换（图 3）。首先，Prefill 将其 DCP 交错粒度对齐到 DSA 块大小（块 k 位于 P rank k mod 8），从而支持通过 RoCE 从每个 P rank i 到其同轨配对的 D rank i 进行同轨 MoRI-IO 传输——无需跨轨跳数，只需发送 1 份 RDMA 副本而非 8 倍。其次，在第一个 Decode 步之前，D 节点内部通过 xGMI 广播将全部 8 个分片扇出到每个 D rank 上（同构的 DCP8 → DCP8 方案跳过第二步；KDA 和 SWA 则直接按 rank 对 rank 传输）。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-03-pd-handoff.svg)


> 图注：图 3. 从序列分片 Prefill 到副本 Decode 的两步 DSA KV 转换。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-03-pd-handoff.svg)


### 在大规模下削减冗余 RDMA 交接

在高吞吐区间（DCP8 → DCP8），返回的会话经常会命中已经驻留在目标 Decode 节点上的缓存前缀。借助 DSA 本地前缀跳过（DSA local prefix skipping），D 会报告其本地命中边界，从而使 P 在 MoRI-IO WRITE 期间跳过传输匹配的 DSA 块，同时完整发送更新后的 KDA 检查点和 SWA 页。在多轮 1P2D 评估中，该机制达到了 71.2% 的 D 本地命中率，并将 p50 RDMA 写入量削减了 41%（跨 8 个 rank 从 1,126 降至 668 MiB；总字节数减少 35%）。虽然单次交接在孤立状态下可以隐藏在 Prefill 计算之后（p50 尾延迟仅 0.2 ms），但当多个 P 和 D 节点同时将 MoRI-IO 交接与点对点主机缓存 RDMA 恢复重叠执行时，每轮中位数减少约 458 MiB 的传输量能显著缓解 RoCE 网络结构与网卡（NIC）的争用。

可选的延迟接收块分配（在已发布方案中默认关闭）：在突发性重度 Prefill 负载下，请求到达时立即预留其 Decode KV 块会在该请求仍在 P 队列排队时锁定 D 显存。作为一项可选能力，DI 可以将单请求的 D 块预留推迟到 Prefill 准入（`prefill_admit`）或完成（`prefill_finish`）时再进行，同时 P 保留源块直到 D 确认传输完成。在 c192（K = 3）压力测试中，将预留时机从 `prefill_admit` 推迟到 `prefill_finish`，使空块 Decode 请求的平均数量从 27 降至 0.1，并将 Decode KV 饱和时间（≥95% 满）从 53% 降至 7%（图 4）。

## 2. 分布式缓存与调度：以主机内存换取 GPU 算力

第二个 TCO 杠杆是用集群级主机内存替代昂贵的 GPU 重计算。在 AgentX 中，每一轮都会在长对话后追加一段简短的工具输出，因此在我们的扫描测试中，95.7%–96.8% 的被查询 Prefill token 都能匹配缓存前缀。然而在高并发下，活跃会话在等待工具调用期间会将其空闲的 KV 块从 GPU HBM 中换出。

在我们的多节点 Prefill 工作节点上，图 5 展示了 MoRI-UMBP（统一内存与缓冲池，Unified Memory and Buffer Pool）如何在并发度扩展时保持高缓存命中率。在全部五个方案中，全新 Prefill 计算占比均保持在 4.3% 以下：随着 GPU HBM 命中率从 c8 的 96.5% 降至 c264 的 33.5%，共享的 MoRI-UMBP 主机内存层直接供应了 62.2% 的被查询 Prefill token——让 GPU 专注于计算新 token，而不是重算 100K+ 历史。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-05-cache-scheduling.svg)


> 图注：图 5. 跨并发区间的 Prefill 工作节点提示词 token 构成拆解。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-05-cache-scheduling.svg)


在混合架构模型上复用卸载的前缀需要对齐全部三种状态类型：DI 会将 KDA 循环状态与匹配的注意力页一同保存检查点，支持细粒度的 DSpark SWA 前缀命中（在早期的单节点 c48 测试中带来 +18.5% 吞吐量），并在共享前缀边界处保留子智能体（subagent）分叉检查点。在我们的高吞吐方案（c48–c264）中，每节点约 1.8 TB 的主机内存（2P3D 五个节点共约 9 TB）支撑着三项协同机制：

- 仅元数据主节点与集群级 P/D 主机池：MoRI-UMBP 主节点仅追踪对象租约而不中继 KV 载荷，而独立的 P 和 D 内存池则通过 RDMA 进行点对点 KV 传输。P 和 D 节点均将主机内存贡献到同一个共享层中——包括新解码出的 KV——并具备节点内 TP 去重能力，且不会对远程拉取的数据进行冗余的本地重缓存。

- 最短预填充优先（SPF）准入：如果没有调度保护，一个 100K+ 的冷启动 Prefill 可能会独占步长 token 预算，从而阻塞正在等待简短后缀的热轮次。SPF 按未缓存后缀长度对排队请求进行排序，为短轮次预留步长预算，并优先于正在运行的 Prefill 准入已完成 UMBP 恢复的请求——在受控 A/B 测试中，将恢复后等待时间削减了 66.6%（2.41 → 0.80 s），并将主机命中 TTFT 降低了 27.3%（6.08 → 4.42 s）。

- 带 1 s 前缀亲和性的负载感知路由：在 c48–c264 上，vLLM Router 将活跃负载均衡与 1 s 会话粘性相结合（无需依赖实时 KV 事件）。在针对 `consistent_hash` 的 1 小时 1P2D c64 受控测试中，该策略平衡了两个 D 节点上的运行请求数（12.81 / 10.19 → 11.48 / 11.41），并将 P90 TTFT 降低了 11.7%（8.06 → 7.12 s）。

## 3. 加速 Prefill 并回收 HBM 以扩展 KV 容量

第三个 TCO 杠杆最大化了每张 288 GB MI355X GPU 所能承载的并发工作量：Prefill 必须在不牺牲容纳数百个活跃会话所需的 HBM 容量的前提下，快速处理未缓存的后缀。

### 将序列并行与无 TP 集合通信的 MegaMoE 配对

Kimi K3.1 Pro 的 896 个路由专家（top-16）在不同阶段偏好不同的并行方式。EP8（每卡 112 个完整专家）和 TP8（896 个专家 × 1/8 分片）在每张 GPU 上存储相同字节数的路由权重，但宽 Prefill 步（高达 18,432 个 token）会激活几乎所有专家——这使得 EP8 能够运行完整未分片的专家 GEMM 维度，同时摊销 all-to-all 分发（dispatch）与合并（combine）的开销。Decode 运行较窄的步长，此时 all-to-all 开销超过了 GEMM 收益，因此 Decode 保持在 TP8。

我们将 Prefill EP8 与 vLLM 的层内序列并行（Sequence Parallelism，SP）配对，后者跨 8 个 rank 切分残差、归一化（norm）和局部投影（在单节点 AgentX 上带来 c16 +1.1% 至 c48 +5.0% 的提升）。在 SP 下，每个 rank 本地在本地已经持有 1/8 的 token 行，无需 MoE 前的 all-gather 即可直接送入 EP8 分发。

然而，最初单独开启 AITER MegaMoE EP8 反而使 128K 1P1D 基准测试变慢了 11%（在 c16 的 64 × 128K 输入 / 100 输出提示词下，从 420.0 s 增至 466.0 s；图 6）。造成这一回退的原因有两个：并行的共享专家（shared expert）以及合并后的潜在上投影（latent up-projection）仍保持 TP8 分片——迫使每个 MoE 块周围出现额外的 TP all-gather 和 reduce-scatter 集合通信；此外，MegaMoE 的大批量算子默认使用了 8-bit 激活 × 4-bit 权重（a8w4），而非 4-bit MXFP4（a4w4）。

将这些较小的共享专家和潜在权重复制到每张 GPU 上，可使每个 rank 在其自身的 token 切片上本地运行这两个投影——从而消除这些额外的 TP 集合通信，将 11% 的性能下降扭转为 −9.9% 的挂钟时间缩减。将 MegaMoE 的大批量路由算子升级为 Large-M 4-bit MXFP4（a4w4）后，总中位挂钟时间缩减进一步扩大至 −14.7%（在匹配的约 5.6M token Prefill KV 容量下，从 420.0 降至 358.1 s）。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-06-prefill.svg)


> 图注：图 6. 序列并行 MoE 数据流与匹配容量下的 Prefill 挂钟时间消融实验。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-06-prefill.svg)


- AITER Prefill 评分的页表分桶（Page-table bucketing）：当 AITER MXFP4 Prefill 评分器（scorer）运行时，针对每个精确的 paged-KV 宽度编译独立算子会颠簸其 32 项的 LRU 缓存（在变长 AgentX 上下文长度下导致每个 rank 出现 60–100 ms 的 `hipModuleUnload`/`hipModuleLoadData` 停顿）。将宽度向上取整到 6 个 2 的幂次分桶（1K–32K 页，覆盖 1M token）可完美契合缓存容量，并在 42 GiB KV 预算下将孤立的 8× MI355X P 工作节点吞吐量提升了 +25.7%（14,569 → 18,317 tok/s；步长时间从 138 降至 38 ms；34 GiB 下提升 +8.9%）。在我们的基准测试镜像中，常见分块形状会优先路由至专属的 FlyDSL 评分器，而这 6 个分桶的缓存则处理其余的 AITER 评分器调用。

- 查询分片稀疏 MLA（ShardQ）：默认情况下，MXFP4 索引器跨 rank 切分行，而稀疏 MLA 仍需交换选中的页 ID 或合并部分 log-sum-exp 统计量。ShardQ 临时收集（gather）KV 上下文，使每个 rank 通过查询/输出 all-to-all 在本地运行全部 96 个稀疏 MLA 头，同时保持持久化 KV 为 DCP8 分片。长的未缓存 32K–128K Prefill 突发负载摊销了临时 KV 收集开销，带来 +2.5% 至 +4.1% 的收益，而缓存命中率高的热 AgentX 轮次在吞吐量上则保持中性（图 7）。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-07-prefill-sparse.svg)


> 图注：图 7. 孤立 AITER Prefill 评分器分桶 A/B 测试与 ShardQ 查询分片稀疏 MLA。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-07-prefill-sparse.svg)


### 回收 20.1 GiB 的本地复制开销

复制 BF16 共享专家权重解锁了快速的本地 DP Prefill，但也带来了高昂的显存代价：在等 KV 测试中每张 GPU 额外消耗约 20.1 GiB HBM。若不加以控制，每卡损失 20 GiB KV 会增加高并发下的 HBM 换出，并侵蚀 tokens/$。

我们通过三个独立领域回收了这一显存余量：对常驻通信与权重缓冲区进行去重、限制 18,432-token 瞬态 Prefill 工作区大小，以及在 KV 性能剖析（profiling）前对启动分配进行碎片整理。这些措施共同使快速 EP8 Prefill 与大容量 KV 池得以在 0.95 GPU 显存利用率下的 2P3D c264 扫描中共存：Prefill 工作节点初始化时拥有 44.73 GiB 可用 KV/GPU（16.3M tokens/节点），Decode 工作节点拥有 72.60 GiB 可用 KV/GPU（35.6M tokens/节点），完成了 27,931 个剖析请求且 0 个请求因错误丢弃。

- 1. 常驻缓冲区去重：复用带有 1 MiB `NCCL_BUFFSIZE` 的 PyNccl（RCCL）通信器，将非 Torch 常驻显存削减了 8.13–10.37 GiB/GPU；零拷贝权重别名（将每个 rank 的 TP 切片视图直接指向全部 92 个 MoE 层中完整复制的权重）回收了 2.44 GiB/GPU；将常规与大尺寸 Prefill 的 MegaMoE 缓冲区容量分开（`main=1024` / `large=4096`），在保持按位一致输出的同时每 rank 节省了 1.17 GiB。

- 2. 瞬态 Prefill 工作区：在 18,432-token Prefill 上将 DSpark 的辅助特征投影按 4,096 行分块，将峰值临时显存从 1.48 降至 0.38 GiB（−74%），同时将稀疏 MLA KV all-gather 限制在 512 MiB 预算内分组执行，避免了 1.60 GiB 的跨请求填充峰值。

- 3. 启动分配器与 KV 前预热：作用域分配器调优将非活跃碎片从 4.10 降至 0.79 GiB，同时在 KV 剖析前预构建自定义索引器和 KDA JIT 算子——并在 `--enforce-eager` 模式下强制执行分配器余量上限——防止了容量测定后的 OOM。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-08-memory.svg)


> 图注：图 8. 作用域 HBM 缩减与初始化的多节点 KV 池。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-08-memory.svg)


## 4. 跨低 ITL 与高吞吐区间扩展投机解码

第四个 TCO 杠杆在截然相反的批次区间内拉伸了单卡 Decode 产出。每个 Decode 步都会执行“DSpark 草稿生成 K 个 token → 目标模型并行验证 K + 1 个 token → 运行时提交接受的 token 并更新混合状态”。为了同时高效服务交互式流式输出和高并发集群，我们为每个区间配对了专用的 Decode 后端。

### 低 ITL 区间：持久化目标链与跨层 DSpark 融合

在 c8–c16（1–2 序列/节点，K = 7）下，短算子之间的 GPU 算子启动与排空（drain）开销主导了步长延迟。持久化 FlyDSL MonoKernels（详见技术博客深度解析）将目标层折叠为持久化启动，涵盖 KDA 注意力、DSA 序言（prologue）+ 单次启动 Decode 索引，以及链式输出投影 + MoE + 算子内 TP all-reduce。在 DSpark 的 5 个串行草稿层中，跨层草稿 MonoKernel 将每层的尾部（`o_proj`、TP all-reduce、MLP、TP all-reduce）直接融合进下一层的头部（RMSNorm、QKV、RoPE）。在已发布的 1P1D c8 上，整个软件栈维持了 2.98 ms 的 p90 全响应 ITL（335.3 tok/s/user）。

在 KDA 目标层上，专属启动融合了 KDA 注意力，并将输出投影、MoE 与对称内存 TP all-reduce 串联起来。在 DSA 目标层上，专属序言与单次启动的 FlyDSL 索引器 Decode-logits 算子（在 128K 上下文下比 AITER 快 1.2–1.3 倍）以及稀疏 MLA 配对。在 DSpark 的 5 个串行草稿层上，Layer-0 头部启动之后，每层依次执行 FlyDSL SWA 注意力（split + combine）以及融合的跨层尾部+头部算子（在 Layer 4 以 `final_norm` 结束）。在历史单节点 128K 组合 A/B 测试（K = 7）中，收紧索引器、序言和 MoE 链将 1 个请求时的验证步长从 11.85 降至 11.49 ms，2 个请求时从 15.37 降至 14.65 ms（图 9）。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-09-monokernel.svg)


> 图注：图 9. 目标层与跨层 DSpark MonoKernel 融合及 Decode 延迟。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-09-monokernel.svg)


### 高吞吐区间：支持回滚的安全 KDA 验证与 HIP-graph 分块

在 c48–c264（DCP8，K = 4）下，三个 Decode 节点每节点吸收数十个并发会话，以实现 63.1M tok/$。除了针对 DCP8 集合通信的 DSA 多流重叠外，还有两项宽批次优化确保了高吞吐 Decode 的速度（图 10）：

- 支持回滚的安全 RecoverSSM 与融合 FlyDSL 验证 + 门控 RMSNorm：在 K + 1 个草稿 token 上原地推进 KDA 的线性循环状态会在后缀被拒绝时破坏状态，而保存 K + 1 份完整的 FP32 检查点则会使 HBM 流量激增。RecoverSSM 仅保留单一 FP32 检查点，在验证 5-token 窗口的同时发出紧凑的增量记录，并仅重放被接受的前缀。将这一 FlyDSL RecoverSSM 验证过程与门控 RMSNorm 融合，消除了归一化前的 HBM 往返读写，在 8–96 个请求下将单层延迟较未融合的 Triton RecoverSSM + RMSNorm 降低了 45.9%–59.7%（96 个请求时从 71.41 降至 28.81 µs；图 10A）。在全部 69 个 KDA 层中，每层节省 42.6 µs 意味着每个验证步可缩减约 2.94 ms——这在约 20–30 ms 的宽批次步长中占据了相当可观的比例。

- 突破单次调用算子上限的 HIP-graph 分块：c264 方案每节点配置高达 96 个序列（K = 4 时为 480 个目标行 / 384 个草稿行），已发布的 D 工作节点观测到中位数 42、P90 51 以及最高 63–64 个运行请求。此前，配置超过 256 个最大行数会在启动时禁用融合的 FlyDSL 草稿投影/MLP 算子，并将宽步长推回至原生 PyTorch/Triton 算子。在捕获的 HIP graph 内部，将调用拆分为固定的 ≤256 行分块（草稿投影/MLP 以及目标 `lm_head` + all-gather）和 ≤48 请求启动（Markov 采样），使融合草稿算子在 c264 上保持激活状态。在跨 384–640 行的单节点图重放中，分块还将 Markov 加速了 1.26×–1.61×，将 `lm_head` 加速了 1.03×–1.14×（640 行时每步节省约 0.25 ms，约占步长的 1%；图 10B）。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-10-decode.svg)


> 图注：图 10. 融合 FlyDSL RecoverSSM 微基准测试与突破单次调用算子上限的 HIP-graph 分块。


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-16-kimi-k31-pro-di-mi355x/fig-10-decode.svg)


## 可复现性

MI355X 多节点 MoRI P/D 方案——涵盖全部五个 AgentX 数据点（c8–c264）、Router 策略以及分布式 MoRI-UMBP 配置（vllm #71832, `Kimi-K3.1-Pro.yaml`）——以及 ROCm DI 算子与混合连接器集成（vllm #71055）均已合入上游 vLLM `main` 分支，精确的基准测试环境打包在 `vllm/vllm-openai-rocm:kimi-k31-278c367` 中。完整的测试框架配置、扫描日志以及 5 点 GSM8K 评估均已发布在 SemiAnalysis InferenceX 的 InferenceX PR #5313（MI355X DI 扫描，GSM8K 精度）中，同时发布的还有单节点（#5360）与 Day-0（#4806）基线。

## 范围与局限性

- 参考 TCO 模型与 token 统计口径：每美元 token 数遵循 SemiAnalysis InferenceX 的参考 GPU 小时费率（MI355X 为 $1.50/GPU-hr）以及 `per_gpu.total_tput_tps`（该指标将缓存输入 token 与生成输出一并计入）。参考费率为建模假设，不同于硬件市场街价、整机墙上功耗或额外主机内存的资本支出（CAPEX）。

- 全栈扫描 vs. 组件消融：图 1 与表 1 报告了每个数据点单次 3,600 秒的全栈 InferenceX 运行结果。第 1–4 节中的机制数据来自所述设置下的受控 A/B 测试或单层微基准测试；延迟块分配（`prefill_finish`）为可选功能，在已发布方案中默认关闭。

- 采样模式与算子步宽：AgentX 吞吐量扫描使用校准的合成接受率曲线（K = 7 时为 3.96，K = 4 时为 3.36）以隔离服务系统性能，而 5 点 GSM8K 运行则执行真实的块拒绝采样。低 ITL MonoKernels 针对窄 Decode 批次（c8–c16），而更宽的高吞吐步长对于未分块的算子则会回退至原生算子。

## 总结与展望

在 MI355X 上取得的多节点 tokens/$ 与交互性成果，源于三条系统工程经验：

- 跨前沿曲线合理配置阶段并行度与 P:D 比例。将 DCP8 + EP8 Prefill 与副本 DCP1 / K=7 Decode（通过同轨 MoRI-IO 交接）或 DCP8 / K=4 Decode 配对，在 c264 下达到 63.1M tokens/$，在 c8 下达到 335.3 tok/s/user（单卡吞吐量较单节点 MI355X 提升 +21.9% 至 +48.4%）。

- 将集合通信移除与 HBM 容量回收协同设计。单独使用 MegaMoE EP8 使 128K 1P1D 基准测试变慢 11%；结合 token 本地化的共享/潜在分支（−9.9%）与 Large-M 4-bit MXFP4（a4w4）将挂钟时间扭转为 −14.7%，同时回收 HBM 余量，为高并发缓存保留了 44.7–72.6 GiB KV/GPU。

- 用主机内存与调度替代 GPU 重计算与排队气泡。通过 MoRI-UMBP 池化约 1.8 TB/节点的主机内存（服务了 c264 62.2% 的 Prefill token），并配以 SPF 准入与负载感知路由（在组件测试中使恢复后等待减少 66.6%、P90 TTFT 降低 11.7%），让 GPU 专注于生成新 token。

展望未来，我们将继续沿三个方向推进 MI355X DI：

- 实时 KV 事件与恢复感知路由：将实时的 MoRI-UMBP 驻留情况以及 Prefill/恢复成本估算反馈给跨多 P 池（2P3D+）的 vLLM Router，以削减尾延迟 TTFT。

- 提升中并发效率与低 ITL 排队 TTFT：调优 c16 和 c48 下的单 D 序列上限以提高中段单卡吞吐量，并调整 c8 下的低并发批次限制以降低排队 TTFT，同时保持 >300 tok/s/user 的流式输出速度。

- 更大规模的多节点池与持续上游优化：向 2P3D 之外扩展，同时继续打磨后续的 ROCm DI 算子与混合连接器改进并合入上游 vLLM `main`。

## 致谢

我们感谢 Moonshot AI 团队开源 Kimi K3.1 Pro，以及 vLLM 和 SemiAnalysis InferenceX 社区的持续合作。特别感谢来自 AMD 和 Inferact 的贡献者在本项工作中所做的工程努力：

- AMD: Andy Luo, Bill He, Seungrok Jung, Charles Wu, Hyukjoon Lee, Amanzhol Salykov, Christian Gilli, Jiahui Cao, Gilbert Lei, Di Tian, Yutong Wu, Niko Ma, Yanglong Wu, Duyi Wang, Richard Li, Fangzhou Ai

- Inferact: Taoyu Zhu, Yifan Qiao, Jiangyun Zhu, Joe Cotant

## 参考资料

- vLLM Delivers Day-0 Support for Kimi K3.1 Pro

- Upstream vLLM MI355X MoRI P/D Recipe (vllm#71832) and ROCm DI Integration (vllm#71055)

- Inferact and Red Hat AI Bring Speculative Decoding to Kimi K3.1 Pro and Muse Spark Open

- Keeping Agents Fast: High-Interactivity Decode with FlyDSL MonoKernels in vLLM

- Skip the DRAM Tier: MoRI UMBP Runs the Agentic KV Cache on NVMe

- FlyDSL, ROCm MoRI, and ROCm AITER

- InferenceX AgentX metric definitions

- SemiAnalysis InferenceX Kimi K3.1 Pro AgentX benchmarks: #5313 (MI355X multi-node DI), #5360 (MI355X single-node), and #4806 (MI355X Day-0)

## 免责声明

本文中的端到端 AgentX 性能与 GSM8K 精度数据均取自上述已合并的 SemiAnalysis InferenceX Pull Request，在 AMD Instinct™ MI355X（gfx950，288 GB HBM3E）集群上按每个工作点单次 3,600 秒 AgentX 运行测得。第 1–4 节中的组件与微基准测试对比均在各小节所述的模型版本与测试设置下，于 AMD Instinct™ MI355X 系统上测得。

第三方内容由拥有该内容的第三方直接向您许可，而非由 AMD 向您许可。所有链接的第三方内容均按“原样”提供，不附带任何形式的保证。您使用此类第三方内容完全由您自行决定并承担风险，在任何情况下 AMD 均不对第三方内容承担责任。您承担全部风险，并对因使用第三方内容而可能引起的任何损害负全责。

所示结果来自特定测试配置，可能会因工作负载、模型和系统配置而异。

本文档中提供的信息仅供参考，可能包含技术不准确、遗漏和印刷错误。本文档中包含的信息如有更改，恕不另行通知，且可能因多种原因（包括但不限于产品和路线图变更、组件和主板版本变更、新模型和/或产品发布、不同制造商之间的产品差异、软件变更、BIOS 刷写、固件升级等）而变得不准确。任何计算机系统都存在无法完全预防或缓解的安全漏洞风险。AMD 不承担更新或以其他方式更正或修订此信息的义务。但是，AMD 保留随时修订此信息并更改本文档内容的权利，且 AMD 没有义务通知任何人此类修订或更改。

本信息按“原样”提供。AMD 对本文件的内容不作任何陈述或保证，也不对其中可能出现的任何不准确、错误或遗漏承担任何责任。AMD 明确否认任何关于不侵权、适销性或特定用途适用性的默示保证。在任何情况下，AMD 均不对任何人因依赖或使用本文档中包含的任何信息而引起的任何直接、间接、特殊或其他后果性损害承担责任，即使 AMD 已被明确告知发生此类损害的可能性。

AMD、AMD 箭头徽标、AMD Instinct、AMD EPYC、AMD ROCm 及其组合是 Advanced Micro Devices, Inc. 的商标。本出版物中使用的其他产品名称仅用于识别目的，可能是其各自公司的商标。Linux 是 Linus Torvalds 在美国和其他国家/地区的注册商标。PyTorch、PyTorch 徽标、vLLM 及任何相关标志是 The Linux Foundation 的商标。本出版物中引用的所有其他商标和产品名称，包括 Kimi、Moonshot AI、Inferact、SemiAnalysis 和 InferenceX，均为其各自所有者的财产。© 2026 Advanced Micro Devices, Inc. 保留所有权利。

[返回索引](../索引.md)
