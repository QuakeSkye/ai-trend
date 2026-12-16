# 千问的大查找表为何放在主存，推理速度还能跟得上？

2026-12-04  · 高信号工程 · 工程实现 · 值得观察

[vLLM、Inferact](https://vllm.ai/blog/2026-12-04-qwen4-35b-a3b)

Qwen4-35B-A3B 的 FP8 版本若将 N-gram 表全放显存，会占约 20.5 GB。每个 token 实际只查少数行。

文章展示了特定硬件上的实现。是否适合迁移取决于访问稀疏度、主机带宽和可重叠的计算时间。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 先看清显存是被哪部分占用的

作者列出的 FP8 版本中，模型主体约 39.7 GB，额外还有约 20.5 GB 的 N-gram 表。这张表保存词元组合对应的表示。模型在靠前的层里根据相邻两个或三个词元查找少数行，再把结果融入当前表示。

### 大表和普通权重哪里不同

表很大，但每个位置需要读的行很少。如果把整张表常驻显存，大多数数据在这一轮都用不到。相比之下，普通大矩阵计算经常需要读很多权重。两者都很占空间，适合的存放方式却不同。

### 怎样把数据搬运藏在计算后面

vLLM 把表留在主机的固定内存中。已经知道要查哪些行时，利用前面一层还在计算的时间，提前把需要的数据取过来。若数据在计算结束前送到，等待就可以被部分掩盖。并发上升、传输变多或可重叠时间缩短时，收益会改变。

### 文章还验证了训练与生成能否对齐

另一个实验关心的是同一个词元在生成端和训练端取得的对数概率是否一致。特定 NVIDIA GB200 设置下，开启批次不变性选项后，团队报告十个强化学习步骤中的 682,536 个比较位置没有逐位差异。这是明确软硬件条件下的复现实验，不代表所有推理硬件都能得到相同结果。

### 延伸理解

选择哪些参数搬离显卡，先算每步真正访问的数据量，再除以实际传输带宽。把得到的时间和可以并行的计算时长对照，才能判断这次节省显存会带来多少等待。

## 原文全译（含图）

## vLLM 正式支持 Qwen4-35B-A3B：首日即达（Day-0）


![原文配图](https://vllm.ai/blog-assets/figures/2026-12-04-qwen4-35b-a3b/hero.png)


通义千问（Qwen）团队今天发布了 Qwen4-35B-A3B，这是 Qwen4 系列的首个开源模型；vLLM 在发布首日便实现了全面支持，覆盖 NVIDIA Blackwell 和 Hopper、AMD MI350X 和 MI355X，以及阿里巴巴平头哥真武 PPU。该模型为一个多模态 MoE 架构，总参数量为 35B，激活参数量为 3B，外加 20B 的 N-gram 嵌入表和一个 2B 的 MTP（多 Token 预测）模块，原生支持 1M Token 的上下文长度。在单张 B300 上，采用推荐的采样设置处理 SPEED-Bench Prompt 时，FP8 Checkpoint 的单请求生成吞吐量可达 514 tokens/s。

## 内容速览（TL;DR）

- 单 GPU 容纳 1M 上下文。vLLM 将 20B 参数的 N-gram 表保存在主机内存（Host Memory）中，因此模型本身与完整的 1M-token 上下文仅需一张 GPU 即可放下。

- 每 1M-token 上下文仅需 8 GiB 的 NVFP4 缓存。仅有 10 个 Qwen 稀疏注意力（QSA）层需要维护 KV Cache，并采用模型预先训练好的 NVFP4 格式；其余 30 个 Gated DeltaNet 层则维护固定大小的状态。如果全模型 40 层均使用 BF16 的全注意力（Full Attention），同样的上下文长度将需要 80 GiB。

- 小模型使系统开销更加凸显。在仅有 3B 激活参数的情况下，CPU 端计算、算子启动（Kernel Launch）开销和采样逻辑在每个解码步骤（Decode Step）中占据了相当大的比例。vLLM 将后续的 MTP 投机步骤（Draft Steps）重新整合为一个单一的 CUDA Graph 进行重放，将 top-k/top-p 掩码操作分散到各个 SM，并利用 PDL（程序化依赖启动）让存在依赖关系的算子相互重叠执行。

- 首日实现零偏差强化学习（Zero-Mismatch RL）。在 NVIDIA GB200 上启用 `VLLM_BATCH_INVARIANT=1` 后，vLLM 的 Rollout 生成与 Megatron-LM (mLite) 的训练计算出的 logprobs 达到了按位完全一致（在 10 个 DAPO RL 训练步中，682,536 个位中出现 0 个比特错误）；与此同时，NVFP4 KV、FP8 索引器、MTP-3、前缀缓存（Prefix Caching）以及 CUDA Graph 均保持开启状态，吞吐量依然能达到标准 RL Rollout 性能的 92.7%（单张 GB200 上达到 6,322 tokens/s）。相关代码和配方（Recipes）已在 vllm-project/zero-mismatch-rl 开源。

我们提供了支持 Qwen4 的 Docker 镜像：针对 NVIDIA 平台的 `vllm/vllm-openai:qwen4` 和针对 AMD 平台的 `vllm/vllm-openai-rocm:qwen4`。在 NVIDIA 平台上：

在 AMD MI350X 和 MI355X 上，以下命令使用 AITER 算子提供 BF16 Checkpoint 的服务，并在加载时使用 `--quantization mxfp4` 将路由专家（Routed Experts）量化为 MXFP4：

FP8 Checkpoint 包含一个 39.7 GB 的模型主体和一个 20.5 GB 的 N-gram 表；BF16 Checkpoint 则分别为 72.7 GB 和 41 GB。其他硬件平台的运行命令请参见相关配方。

## 模型架构

Qwen4-35B-A3B 采用了 Qwen3.8-Flash-Next 的架构，vLLM 自 8 月起便已对其提供支持（#53896）。

图 1. Qwen4-35B-A3B。左图：模型全局结构。右图：10 个 Block 之一的内部结构。

三个线性层紧随一个稀疏层。全模型的 40 个层组成了 10 个 Block，每个 Block 包含 3 个 Gated DeltaNet 层和 1 个 QSA 层，每层之后均连接一个包含 256 个路由专家（Top-8 激活）外加 1 个共享专家的 MoE 模块。Gated DeltaNet 会将上下文压缩为一个固定大小的状态，因此只有 QSA 层需要维护 KV Cache。

Qwen 稀疏注意力（Qwen Sparse Attention）。一个索引器（4 个 Query Head，1 个 Key Head）以 4 个 Token 为单位的块对上下文进行打分。随后，每个 Query 会对得分最高的 512 个块（共 2,048 个 Token）以及当前的未完整块进行注意力计算，拥有 16 个 Query Head 和 2 个 KV Head，维度为 256。该模型在训练时就专门针对 NVFP4 KV Cache 进行了优化。

N-gram 嵌入。在第 2 层，模型会在一个包含 20B 参数的表中查找经过哈希处理的二元组（Bigrams）和三元组（Trigrams），随后通过门控投影（Gated Projection）和短卷积将结果混入残差连接中。每个 Token 只需读取极少数行。

门控残差（Gated Residuals）。残差流的宽度为 4 条流。在每个注意力层和 MoE 子层周围，一个 Rank-256 的门控机制会将这些流混合并输入子层，再将输出写回残差流。

MTP（多 Token 预测）。包含一个针对多步预测训练的 MTP 层，在每个解码步骤中提出 3 个投机 Token 供主模型进行验证。

## 在 vLLM 中部署 Qwen4

NVFP4 稀疏注意力。Qwen4 训练时即采用了 NVFP4 KV Cache，相比 BF16 缩小了 3.6 倍；vLLM 在 SM89、SM90、SM10x 和 SM12x 架构上均原生支持以 NVFP4 格式提供推理服务。配合 Gated DeltaNet，这使得 1M-token 的上下文开销锐减至 8 GiB。相关算子由 FlashInfer 提供：在 SM10x（数据中心 Blackwell）上，小 Batch 的 Decode 运行在 CAKE tcgen05 算子上，其余情况则运行在 PrimTS 上；SM89 和 SM90（Ada 与 Hopper）使用 FlashInfer 的稀疏分页注意力（Sparse Paged Attention），而 SM12x（RTX Pro Blackwell）则采用 CAKE。

保存在主机内存中的 N-gram 表。在 FP8 Checkpoint 下，该表将占用 20.5 GB 的显存。vLLM 选择将其保存在锁页主机内存（Pinned Host Memory）中。每个 Token 仅需读取少数几行；在 NVIDIA 硬件上，vLLM 能够在 N-gram 层的前一层执行期间，利用辅助 CUDA 流（Side Stream）并行将这些数据拉取过来。

AMD MI350X 和 MI355X。QSA 和 Prefill 阶段由 AITER 和 FlyDSL 算子驱动，同时通过 `--monokernel` 将小规格的 Decode 步骤作为持久化算子启动（Persistent Kernel Launches）执行。

阿里巴巴平头哥真武。平头哥团队通过 `vllm-sail` 插件在真武 PPU 上为 Qwen4-35B-A3B 提供了支持：支持单张 M890（TP1）或两张 810E（配合专家并行的 TP2）。运行命令详见配方。

## 小模型所暴露出的系统开销

在仅有 3B 激活参数的情况下，解码步骤的用时非常短：在单张 B300 上处理单个请求时，主模型验证 4 个位置并由 MTP 层投机 3 个 Token 的全程仅需约 4 毫秒。在这种规模下，围绕模型数学计算之外的所有系统开销都会直接反映在延迟中：步与步之间的 CPU 处理、算子之间的启动间隙（Launch Gaps）以及采样操作。我们的主要精力都投入在削减这些开销上。

将 MTP 投机整合至单一 CUDA Graph 中。首个投机步骤会运行 MTP 层的索引器并预测 Token 1。步骤 2 和步骤 3 会复用该 Token 的选择结果，但仍需要更新索引器元数据。过去，vLLM 会在每步之间通过 CPU 重建这部分元数据，导致 GPU 处于空闲状态，且每一步都必须作为独立的 Graph 启动。现在，vLLM 直接在 GPU 上就地（In-place）更新元数据（#58449），从而使得步骤 2 和步骤 3 可以合并为一个 CUDA Graph 进行重放。

图 2. 就地更新元数据前后，MTP 投机步骤 2 与步骤 3 的执行对比。

并行采样掩码。对于如此小规模的模型，采样在单步耗时中占据了不可忽视的比例。Qwen4 的采样设置为 top-k 20 和 top-p 0.95，MTP 的验证步骤必须在执行拒绝采样（Rejection Sampling）之前精确应用这两个掩码。旧的算子为每个 Token 启动一个程序实例，这意味着 4 位置的验证步骤最多只能利用 B300 上 148 个 SM 中的 4 个。新算子将每个 Token 的词表切分到多个程序中并行处理，同时保证计算结果绝对精确（#66792）。

PDL（程序化依赖启动）。Decode 是一连串具有依赖关系的短算子调用链，因此 vLLM 利用程序化依赖启动（Programmatic Dependent Launch）让它们重叠执行。在这些调用链中，每个算子都会将所有不依赖前序算子的工作提前到 `griddepcontrol.wait` 之前执行，并在确保安全的前提下尽早调用 `griddepcontrol.launch_dependents`。

- 门控残差。在每个子层之前，4 条流需要依次经过合并与 RMSNorm、带 SiLU 激活的降维投影（Down-projection），以及带门控混合的升维投影（Up-projection）；若在 MoE 层之前，紧随其后的算子则是 Router GEMM。合并与规范化算子在完成自身的 wait 后立即发出就绪信号，使得降维投影算子可以在前者运行的同时完成启动与初始化。升维投影算子先加载自己的权重并发出就绪信号，随后才等待降维投影的结果；与此同时，Router GEMM 在进入自身的 wait 之前便预取了权重数据。此时，调用链中的三个算子同时常驻在硬件上：正在收尾的降维投影、正在等待它的升维投影，以及正在加载权重的 Router。

- Gated DeltaNet。这里的调用链包含投影、卷积、循环（Recurrence）和输出投影。卷积算子在 wait 之前便预加载权重、偏置以及状态历史，且仅在其写入操作完成后才发出信号，以避免循环算子的线程块抢占其仍需要的 SM。循环算子在 wait 之前先行读取元数据，并根据状态的布局排布提前暂存部分循环状态。

图 3. 在 4-token 验证步骤中，MoE 层前的门控残差链使用 PDL 的执行情况。

在单张 B300 上使用 FP8 Checkpoint 并执行上述命令的测试结果：

| 并发请求数 | 单请求输出吞吐（tokens/s） | P50 TPOT | P50 TTFT |
| --- | --- | --- | --- |
| 1 | 514 | 1.91 ms | 46 ms |
| 4 | 336 | 2.81 ms | 62 ms |

测试采用 SPEED-Bench 定性评测 Prompt，temperature 1.0，top-p 0.95，top-k 20。MTP 每步提出 3 个 Token；在并发为 1 时，平均每步接受 2.25 个 Token。

## 零偏差强化学习（Zero-Mismatch RL）

在不开启批次不变性（`VLLM_BATCH_INVARIANT=0`，BI 关闭）的情况下，Qwen4-35B-A3B 在 vLLM Rollout 与训练器之间生成的 Token 会产生高达 97.8% 的偏差（4,005 / 4,096，max_abs = 2.84）。通过使用 vllm-project/zero-mismatch-rl 中的工作流技能（Workflow Skill），我们在 NVIDIA GB200 上基于原生 SkyRL、vLLM 和 Megatron-LM (mLite) 实现了首日可用的按位完全一致 RL（`VLLM_BATCH_INVARIANT=1`，BI 开启），且保留了所有推荐的推理加速特性（BF16 权重、NVFP4 KV Cache、FP8 QSA 索引器、MTP-3、前缀缓存以及 CUDA Graph）。

图 4. 左图：在 8xGB200 上运行 10 步 DAPO-Math-17K 训练，Rollout 与训练器之间保持了 0 / 682,536 的比特级零误差（相比之下，BI=0 时偏差达 97.8%）。右图：单张 GB200 上 BI=1 与 BI=0 的配对推理服务吞吐量对比。

在单张 GB200 上运行，采用 BF16 权重、NVFP4 KV、FP8 索引器、MTP-3、前缀缓存和 CUDA Graph（仅切换 `VLLM_BATCH_INVARIANT` 状态）：

| 负载类型 (1xGB200, TP1) | BI 关闭 | BI 开启 | BI 开启 / BI 关闭 比值 |
| --- | --- | --- | --- |
| RL rollout (512 in / 2048 out, c=32) | 6,821 tok/s | 6,322 tok/s | 92.7% |
| RL rollout (512 in / 2048 out, c=64) | 9,966 tok/s | 8,894 tok/s | 89.2% |
| 无缓存 8K in / 1K out (c=1 / c=32) | 701 / 4,251 tok/s | 620 / 3,375 tok/s | 88.5% / 79.4% |

所有代码、配方及技能均已开源在 vllm-project/zero-mismatch-rl（包含 vLLM、Megatron-LM/mLite 和 SkyRL 分支）。

## 使用方法

Qwen4 默认开启思考模式。可在 `chat_template_kwargs` 中设置 `reasoning_effort`（可选 `xhigh`、`high` 或 `low`），或通过 `enable_thinking: false` 关闭思考模式：

## 致谢

感谢通义千问（Qwen）团队发布 Qwen4-35B-A3B 并与我们通力合作实现首日支持；感谢 AMD 团队为 MI350X 和 MI355X 支持所贡献的 AITER 和 FlyDSL 算子；感谢阿里巴巴平头哥团队提供的真武 PPU 支持；感谢 FlashInfer 团队提供的 NVFP4 稀疏注意力算子；以及感谢 vLLM 社区为本工作奠定基石的上游贡献。

## 关联面试问题

[Q46 · 什么是 KV Cache（键值缓存）？它为什么会成为长上下文和高并发的最大显存杀手？](../面试/Q46.md)

[Q48 · 量化（INT8 / FP8 / INT4）在部署时节省了什么？什么情况下不能盲目用低比特量化？](../面试/Q48.md)

[Q50 · MoE（混合专家模型）显存和算力怎么看？为什么 35B 总参数只激活 3B 的模型还是占很多内存？](../面试/Q50.md)

[返回索引](../索引.md)
