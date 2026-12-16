# 大模型能装进电脑，为什么不代表用起来流畅？

2026-11-18  · 高信号工程 · 推理基础 · 值得观察

[Hugging Face · 技术博客](https://huggingface.co/blog/moe-expert-streaming)

混合专家模型处理每个词元时只激活部分模块。作者探索了按需搬运这些模块的做法，以便在有限内存下运行更大的模型。

这是特定设备实验。模型能加载、首字响应快、持续生成快，是三个指标。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 一个 32GB 的电脑怎样运行远大于内存的模型

作者希望用自己的笔记本跑一个约 1,800 亿参数的混合专家模型。关键在于每个词元只会用到其中一部分专家。模型文件可以很大，当下必须就绪的模块却少得多。问题因此从“怎样一次全部装下”变成“下一步需要的内容能否及时送到”。

### 为什么按整层搬运不划算

通用的卸载方法可以在某一层开始计算之前把整块权重搬过来。但一个混合专家层里有许多候选模块，当前只会选中其中几块。把整层全搬进来，就会不断为本轮用不上的数据付传输成本。另一种做法是需要什么就读什么，但若每次又重复搬运热门模块，仍会浪费带宽。

### 作者的核心改动是预先留好槽位

设备上先开辟一块可以复用的空间，多个层共用，另用映射表记录具体专家现在位于哪个槽位。路由器选出要用的专家后，就能区分哪些已经在内存里，哪些还要从慢存储读入。已在手边的可以继续用，需要替换的才安排加载。

### 如何减少等待

作者还尝试把读取和计算安排在重叠时间里，减少处理器之间来回确认的开销。越早知道下一步该取什么，越有机会提前准备。但猜错会导致多读无用内容，缓存容量和真实访问模式都会限制收益。

### 接近另一个引擎，为何作者依然不用它干主要工作

作者报告最终约每秒 14 个词元，生成速度和对照引擎 Strata 接近，差距约 6%。但对需要大量连续输出的编程助手，他仍觉得慢，主要任务继续交给台式机。这篇记录最有用的地方是把“装得下”“单步能跑”“足够我每天用”分开回答。

## 原文全译（含图）

## 1800 亿参数，32GB 内存：用 Transformers 将 MoE 推理推向极致

直接从 SSD 流式加载 MoE 专家模块，其 Token 生成速度与 Strata 的差距缩小至 6% 以内。

我一直尝试减少对在线模型的依赖，在本地运行更大的模型。在家里，我有一台配备双 RTX 4090 的 PC（姑且称之为 Orthrus——希腊神话中的双头犬），用于工作的是一台配备 32G 统一内存的 MacBook M5。

Orthrus 运行在 Windows 11 上，因为我的孩子们总在上面玩游戏。我曾装过 Ubuntu 双系统，但他们的游戏最终占满了 2TB 磁盘的大部分空间。

我还是“移动办公开发”（RMD: rooms moving development）的狂热爱好者：在厨房啜饮咖啡办公一小时，在书桌前坐两小时，然后移步沙发。固定台式机机箱并不适合我。

我的第一次实验是在 Orthrus 上用 llama.app 运行 Qwen 3.8 27B，并通过 pi 在笔记本电脑上调用。该模型负责编码任务，像 Opus 这样的在线模型负责编排调度，第二块 RTX 则运行一个 FIM 模型用于 Neovim 中的自动补全。

当我在社交网络上谈及此事时，收到了非常强烈的反馈：使用 Strata 搭配 Qwen3.8-Flash-Next。

## 什么是 Strata？

Strata 是一款专为 Qwen 等 MoE（混合专家）模型设计的推理引擎。它只将热点专家保留在显存（VRAM）中，其余专家则放入内存（RAM）甚至磁盘。专家参数占据了 MoE 模型 90% 以上的权重，因此像这样一个 180B（1800 亿）参数的模型可以在显存小得多的 GPU 上运行。比如我的 RTX 4090！

它在笔记本电脑上也同样适用，我偶然看到了这篇博客文章，上面正是在做这件事：在 32 GB 的 Mac M4 上运行 Qwen3.8-Flash-Next，比 llama.cpp 更快，达到了 13.5 tok/s。

对于我使用 Coding Agent 的方式来说这太慢了，但这是一个值得折腾的有趣挑战。有一整批 MoE 模型无法完全装入 MacBook 的统一内存中，却本应能以尚可的速度运行。

## 其他引擎是如何进行权重卸载（Offload）的？

在决定使用 Strata 之前，我研究了当 MoE 模型显存不足时，llama.cpp、vLLM 和 Transformers 是如何处理的。其中有三个关键问题：专家模块存放在哪里、专家矩阵乘法（matmul）在哪里运行，以及生成每个 Token 时需要搬运什么？

llama.cpp 通过 mmap 映射 GGUF 文件，并能将专家模块保留在 CPU 上（通过 `--cpu-moe`、`--n-cpu-moe N`、`-ot "exps=CPU"`，或由 `--fit on` 自动选择）。这些专家模块也在 CPU 上进行计算，因此只有激活值（activations）通过 PCIe 传输，权重则不需要。当专家模块能完全放入内存（RAM）时，这种方式非常棒。当放不下时，页面缓存（page cache）就会发生颠簸（thrashing）。他们刚刚推出了一个 GPU 专家缓存（`--moe-cache-mib`），但它会导致计算图碎片化（每个 Token 的切分从 2 次激增到 50 次），即使所有内容都能装下，也会损失约 10% 的性能。

vLLM 的 `--cpu-offload-gb N` 会将 N GB 的权重放入锁页内存（pinned RAM），算子通过 PCIe 原位读取它们。对于 MoE 层，这仅限于被路由命中的专家，但没有任何缓存机制：热点专家在每个 Token 生成时都需要重新穿过 PCIe 传输一次，并且它没有磁盘存储层。默认情况下，卸载的权重包含稠密层（dense layers），在每个 Token 生成时都会读取；`--cpu-offload-params experts` 可以将其限制为仅卸载专家模块。这很适合 vLLM 的大批次（batch）场景，因为大批次几乎无论如何都会访问到每一个专家，但对单 GPU 上的单个用户来说就不那么适用了。

Transformers 通过 Accelerate（`device_map="auto"`, `offload_folder`）进行卸载，每次只处理一个模块：钩子函数（hooks）会在前向传播前将其权重复制到 GPU。对于 MoE 而言，该模块是整层的专家库（expert bank），因此每个 Token 生成时都会复制每个被卸载层的全部专家，仅仅为了使用其中的 8 到 10 个。没有缓存，也没有路由感知。在 Mac 上，CPU 和 GPU 共享相同的内存，因此“卸载到 CPU”根本无法释放任何内存。

我在单张 A10G（24 GB）上搭配充足的内存，针对 Qwen3.6-35B-A3B 测试了所有方案，Harry Mellor 随后使用更优的参数重新运行了 vLLM：

| 引擎 | 解码 (tok/s) |
| --- | --- |
| Strata, Q8_0 | 82 - 88 |
| llama.cpp, Q8_0, --fit on | 63 - 64 |
| llama.cpp, BF16, --fit on | 35 - 36 |
| vLLM, FP8, --cpu-offload-gb 16 --cpu-offload-params experts | 20.1 |
| vLLM, FP8, 相同参数, --enforce-eager | 14.7 |
| vLLM, FP8, --cpu-offload-gb 16 | 9.7 |
| vLLM, BF16, --cpu-offload-gb 50 --cpu-offload-params experts | 7.3 |
| vLLM, BF16, --cpu-offload-gb 50 | 3.3 |
| Transformers + Accelerate | 0.16 |

仅卸载专家模块使 vLLM 的速度翻倍，而 FP8 则在此基础上进一步提升（每个专家的字节数减半，更多模型部分可以留在 GPU 上）。vLLM 的另一个卸载后端通过提前复制一组组的层来实现，其运行速度低于 1 tok/s。

如果专家模块能装进内存，llama.cpp 很难被超越。如果装不下，你就必须仅流式传输路由选择的部分，通过有限大小的缓存，并且速度要足够快，使得瓶颈在于 SSD 而非 Python，理想情况下还能复用模型快速的专家算子。这就是 32 GB Mac 运行 Qwen3.8-Flash-Next 所面临的处境，而 Transformers 开箱即用的版本根本无法胜任。

## 使用 Transformers 让 Qwen3.8-Flash-Next 在我的 32 GB Mac 上跑起来

在笔记本上 Strata 对我来说已经太慢了，而 Transformers 短期内也不可能超越它。但 Accelerate 的性能差距实在太大，以至于我想尝试直接在 Transformers 本身中修复卸载机制，以我笔记本上的大模型为目标，尽管我知道它的速度可能依然慢到无法满足我的工作需求。

所有代码都是借助 AI 构建的：Transformers PR、模型特定的包以及 Metal 算子。我的工作是决定尝试什么、阅读性能分析（profile）数据，并决定保留什么。所有内容都在一个 Space 中：tarekziade/moe-expert-streaming。

### 从小规模开始

我从 OLMoE-1B-7B 开始，它可以完全装入内存，这样我就可以将生成的每个 Token 与原生 Transformers 进行对比。

第一个版本：专家模块放在磁盘上，设备上设置一个 LRU 缓存，并通过 Python 循环一次运行一个专家。在所有专家都已缓存的情况下，速度为 10.1 tok/s。原生版本约为 32 tok/s。I/O 没问题，问题出在我的循环上：原生版本使用的是 `grouped_mm`，它能在单个算子中运行一整层的所有专家。

解决方案——也是本项目最核心的想法——是将缓存转变为一个槽位池（slot pool）：一个由所有层共享的预分配设备张量（tensor），外加一个记录从专家 ID 到槽位映射的每层表。将路由选出的专家 ID 重新映射到槽位，槽位池看起来就像一个普通的专家库，因此 `grouped_mm` 可以直接在其上运行。不需要任何自定义专家矩阵乘法。这使得速度达到了 34.6 tok/s，而原生版本为 38.1 tok/s。

### experts_offload

随后，在 huggingface/transformers#50717 中，我将这个独立的加载器转化为了 `from_pretrained` 的一个选项。如需试用，请从该 PR 安装 Transformers：

```
pip install "git+https://github.com/huggingface/transformers.git@refs/pull/50717/head"
```

然后，从 OLMoE 转向真正的目标 Qwen3.8-Flash-Next：

```
path = snapshot_download("tarekziade/Qwen3.8-Flash-Next-expert-streaming")

model = AutoModelForCausalLM.from_pretrained(
    f"{path}/dense",
    dtype=torch.bfloat16,
    device_map={"": "mps", "experts.*": "disk"},
    quantization_config=MetalConfig(bits=8),
    experts_offload={
        "cache_bytes": 12 << 30,
        "quantized_experts": f"{path}/experts-q3",
    },
)
```

该仓库包含项目转换脚本的输出：稠密权重、量化为 3 位的专家模块，以及 n-gram 表。

映射到 "disk" 的专家模块走的是流式传输路径，而非 Accelerate 的卸载路径：加载器跳过它们的张量，MoE 层切换为卸载实现。未命中的专家由 8 个 I/O 线程读取，每个专家进行一次连续读取。接下来的两层路由会根据当前的隐藏状态（hidden states）提前运行，以猜测需要预取哪些专家。专家模块可以进行离线量化，从而减小读取量。它适用于采用标准专家布局的 MoE 模型。

该 API 仍在与 Transformers 维护者讨论中。`device_map` 的形式正是讨论的产物，量化专家模块未来可能会通过 #50245 的逐层量化方案实现，而不是使用专门的选项。

### 在 32 GB Mac 上运行 121 GB 的专家模块

Qwen3.8-Flash-Next 拥有 48 层，每层 512 个专家（10 个激活），在 FP8 下为 121 GB。仅仅流式传输它们还不够：还有一个 51 GB 的 n-gram 嵌入表需要专用的磁盘访问路径。因此：

- 专家模块量化为 3 位：磁盘占用 49 GB，在设备上缓存 12 GiB

- 稠密层采用 8 位（约 5.4 GB，困惑度相比 BF16 增加 0.2%）

- n-gram 表保留在磁盘上，需要时读取对应行

转换大约需要 5 个小时。加载后占用约 18 GiB，在 6K prompt 时达到峰值 25.4 GiB。这几乎到了极限：我必须关闭浏览器，否则 macOS 就会开始使用交换空间（swap）。

模型特定的部分（n-gram 表、Metal 算子）存放在基于该 PR 构建的一个小型软件包 `moe-expert-streaming` 中。第一个版本的运行速度约为 10 tok/s。

随后我在同一台 M5 上安装了 Strata，使用相同的提示词进行测试：

|  | Transformers | Strata | 差距 |
| --- | --- | --- | --- |
| 解码, 200 tokens | 10.0 tok/s | 14.8 | 1.5x |
| Prefill, 4K prompt | 68 tok/s | 220 | 3.2x |
| 6K 文档后的解码 | 7.3 tok/s | 13.7 | 1.9x |

Strata 0.1.60 使用了 IQ3_XXS 专家模块。两者均采用贪婪采样（greedy），关闭了思考（thinking）、MTP 和推测草稿（speculative drafts），Prefill 分块大小为 1,024 Token。完整配置和原始结果可以在 Space 的详情页面查看。

我还测试了 vllm-metal，这是通过 MLX 在 Apple GPU 上运行的 vLLM，最近获得了专家卸载支持。它通过有限缓存从 MLX 检查点中流式传输被路由选中的专家，与本项目类似。但它无法在 32 GB 上运行 Qwen3.8-Flash-Next，原因正是上述的 n-gram：它只流式传输专家，n-gram 表依然保留在内存中。Hub 上的 MLX 检查点在该部分就占用了 32 GB，这还没算约 5 GB 的稠密层和任何专家缓存。

## 缩小差距

大部分时间其实并没有花在专家模块上。以下是带来提升的优化点：

- 提前提交 GPU 任务。PyTorch 在 MPS 上会积攒小型算子直到下一次同步，导致 GPU 在 Python 执行期间处于闲置状态。强制在每个块之后提交带来了 +10% 的提升。这本该由 PyTorch 本身来修复。

- 为 macOS 上缺少快速路径的部分编写 Metal 算子：Gated DeltaNet 和超连接（hyper-connections）。

- 采用 Strata 自己的权重。我切换到了 Strata 的 GGUF 权重，将每个 Token 的稠密权重传输量从 5.4 GB 减少到 3.9 GB，单个专家大小从 2.15 MB 减少到 1.75 MB，并为每种专家大小设置了独立的缓存池。

- Prefill 阶段，通过使用更大的分块，并在计算当前层的同时读取下一层的专家，速度从 68 提升到了约 228 tok/s。

- 长文档：仅在索引器选定的块上执行注意力计算，并使用就地扩展的 KV Cache，而不是在每个 Token 生成时都进行复制。

- 缓存未命中：Strata 并未掩盖它，它和我一样需要等待，并且没有哪种缓存策略明显优于 LRU。真正起效的做法是在 SSD 处于闲置状态时，每层仅读取一个猜测的专家。

以下是当前运行时单个 Token 经过一个 MoE 层的过程：


![For one layer and one token, the router picks 10 of 512 experts. Eight are already in the expert cache and two are read from the SSD into free cache slots. The experts then run on the GPU from the cache slots, while the SSD reads one guessed expert for the next layer, which enters the cache only if it's used.](https://huggingface.co/datasets/huggingface/documentation-images/resolve/main/blog/moe-expert-streaming/expert-streaming.svg)


在同一台 M5 上使用相同提示词经过这些优化后的最终结果如下：

|  | Transformers | Strata | 差距 |
| --- | --- | --- | --- |
| 解码, 200 tokens | 13.9 tok/s | 14.8 | 1.06x |
| Prefill, 4K prompt | 228 tok/s | 220 | 1.0x |
| 6K 文档后的解码 | 12.4 tok/s | 13.7 | 1.1x |

在短文本解码上落后 Strata 约 6%，Prefill 略快，这一切都是完全通过 Transformers 实现的。

剩余的耗时主要来自主机往返交互，每个 Token 约 10 毫秒。同步后的唤醒只占其中的约 1 毫秒。其余部分是 GPU 在 Python 排队下一层任务时处于闲置状态。Strata 会预先将整个 Token 的工作全部排队，在主机读取专家时，GPU 在每一层等待 Metal 共享事件。PyTorch 并没有暴露这一能力。我曾尝试用一个在 CPU 写入的标志位上自旋的算子来伪造这一行为，结果 GPU 需要从一秒到无限长的时间才能感知到写入。真正的解决方案是在 PyTorch 的 MPS 流上实现一个原生算子，但存在死锁挂起的风险，所以我没有去实现它。

## 结语

它的运行速度约为 14 tok/s，逼近 Strata，但对于我使用 Coding Agent 的方式而言依然太慢了。脏活累活还是得继续交给 Orthrus。

Transformers 并没有击败 Strata，而要抹平最后约 6% 的差距，需要对技术栈进行更深层次的改造，首当其冲的就是掌握逐层同步的控制权，而 PyTorch 目前并未提供这一能力。不过，真正有意思的地方在于它是如何追到如此接近的：仅对被路由到的专家执行流式传输、让 `grouped_mm` 原样运行于其上的有界缓存（bounded cache），以及几个针对性优化的 Metal 内核。该项目中没有任何 C++ 扩展：只有 Python、运行时通过 `torch.mps.compile_shader` 编译的 Metal 内核，以及来自 Hub 的预构建内核。为本次实验编写的所有 Metal 内核现已发布在 Hub 上，项目会直接从那里加载它们。

不过，击败 Strata 从来都不是唯一的目标。构建这个方案是一次绝佳的实践，能让人从系统工程的视角去理解 MoE 和大语言模型（LLM）的底层运行机制：路由到底有多稀疏、专家缓存究竟能带来多大收益、每个 token 的内存带宽都消耗在了哪里，以及主机（Host）与 GPU 之间又互相等待了多久。Transformers 让这一切变得触手可及，便于我们逐个模块进行深入探究。

通用的专家流式传输实现参见 huggingface/transformers#50717，相关基准测试可在 Space 中查看。非常欢迎大家对该实现方案和 API 提出宝贵反馈。

感谢 Pedro、Lysandre 和 Arthur 提供的绝佳反馈，也感谢 Harry 协助测试 vLLM。

最后，感谢 Niko Veit 带来了 Strata。Strata 为在消费级硬件上实现专家流式传输树立了标杆，正是有了这些可供追赶的基准数据，才推动这项工作走到了今天的高度。

## 关联面试问题

[Q48 · 量化（INT8 / FP8 / INT4）在部署时节省了什么？什么情况下不能盲目用低比特量化？](../面试/Q48.md)

[Q50 · MoE（混合专家模型）显存和算力怎么看？为什么 35B 总参数只激活 3B 的模型还是占很多内存？](../面试/Q50.md)

[返回索引](../索引.md)
