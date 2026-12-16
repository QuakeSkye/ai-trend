# 从 RoPE 看中美模型如何互相借鉴

2026-12-12 20:21 · 前沿视野 · 大模型架构 · 值得观察

[Sebastian Raschka](https://magazine.sebastianraschka.com/p/how-us-and-chinese-llms-build-on)

把模型拆成位置编码、注意力等组件，再沿时间线追踪各自的来路。以旋转位置编码为例，能看到中国团队提出的方法怎样进入 LLaMA。

本文仅追踪架构组件而未包含训练技术（因多数实验室不公开训练细节）；在 RoPE 普及的背景下，Inkling 2 Small 是作者所知唯一显著未使用 RoPE 的 Transformer 架构。

## 中文精读

gemini-4-hydrogen · low

### 追踪范围界定：为何只看架构组件且不涵盖训练技术

作者旨在通过逐个拆解**架构组件**，验证中美**开源权重模型**（open-weight models）及闭源模型之间的双向贡献。


作者明确排除了训练技术，原因有二：

- 多数实验室不公开训练技术，难以合理归因并统计各技术的实际使用比例；

- 本文篇幅已达约 9,000 词，训练技术需另文讨论。


在关系图谱的口径上，**实线箭头**代表后续团队明确引用了早期论文或在技术报告中记录了该组件（例如小米 MiMo-V2-Flash 引用 Longformer 的**滑动窗口注意力**）；**虚线**则表示两者存在相同思路但无直接引用证据（如 Primer 与 Kimi Linear 均对 Q/K/V 应用短卷积，但 Kimi Linear 实际引用的是 Gated DeltaNet）。此外，图谱连接并非穷尽。

### RoPE 机制：如何在注意力计算中编码相对位置

**旋转位置编码（RoPE）**用于向**注意力机制**（attention mechanism）注入显式的位置信息。该设计由苏剑林等人在 2021 年的 RoFormer 论文中提出（所有作者均隶属于深圳追一科技有限公司）。


其核心机制是对每个**查询（query）**和**键（key）**中的特征对施加旋转，旋转幅度取决于 token 的位置，且每对特征拥有各自的旋转速率。


举例来说：当位于第 5 位的 token 回看第 2 位的 token 时，两者相对距离为 3；若在序列开头增加 3 个 token（如加入系统提示词），它们分别移至第 8 位和第 5 位，但通过 RoPE 进入注意力分数的相对距离依然是 3（`8 - 5 = 5 - 2 = 3`）。

### 跨国扩散与例外：从 RoFormer 到 LLaMA 及当前生态

原始 **LLaMA** 论文明确将 RoPE 归功于 RoFormer，这构成了作者图谱中第一条**从中国流向美国**的箭头——即美国实验室在其开源权重模型中采用了来自中国的方法。（为求严谨，作者补充道 EleutherAI 的 GPT-NeoX-20B 在 2022 年、早于 LLaMA 发布前就已使用 RoPE。）


如今，几乎所有基于 Transformer 的大语言模型都采用了 RoPE。据作者所知，目前唯一显著未使用 RoPE 的 Transformer 架构是 **Inkling 2 Small**，它改用了**可学习的相对位置偏置**（learned relative-position bias）。

## 原文全译（含图）

### 现代 LLM 架构中的组件从何而来，以及这些想法如何在研究实验室之间传播

最近，我在 Substack 上的一篇短文中写道：如果没有中国的开源权重（open-weight）模型，美国的开源权重模型就不会如此出色，反之亦然。而如果没有开源权重模型，闭源专有模型也不会如此出色（且便宜）。

在本文中，我想跟进这篇短文，逐一深入分析各个组件，更详细地探讨双方的贡献。


![原文配图](https://magazine.sebastianraschka.com/p/fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fa8592ecc-e30b-4597-b341-5c0dca72be6e_4000x3520.png)


图 1. 中美实验室共享的架构理念时间线。基于我最初的图表更新。

（注：很多人联系我询问欧洲模型的情况，本文后面也会涵盖这些模型。）

另一点值得一提的是，图表和文章都聚焦于架构组件。我之所以没有纳入训练技术，有两个原因。首先，大多数实验室不会公开他们的训练技术，因此很难准确归功，也很难弄清目前有多少模型使用了某种特定技术。其次，本文长达约九千字，已经是我博客上最长的文章之一，而训练技术值得单独写一篇文章来探讨（也许未来的某个时候会写）。

在开始之前，我想先澄清关于上图的一些细节。

实线箭头表示后来的团队在技术报告中引用了早期工作，或明确记录了使用该组件。

当我在两个模型中发现了相同的想法但无法建立直接联系时，我使用了虚线。例如，Primer 和 Kimi Linear 都对查询（query）、键（key）和值（value）应用了短卷积。Kimi Linear 的作者实际上为此引用了 Gated DeltaNet（见第 4 节）。从 Longformer 指向 MiMo-V2-Flash 的实线箭头则表明，小米在滑动窗口注意力（sliding-window attention）方面引用了 Longformer。

这些连线并非详尽无遗。例如，我试图专注于将某一方（无论是在论文还是开源权重模型中）最早出现的组件或设计连接到另一方。不过，下面的图表展示了这些组件在我的“LLM 架构画廊”（LLM Architecture Gallery）中所收录模型里的普及程度。

在接下来的章节中，我将更详细地讨论每个概念及其关联。

## 1. 旋转位置编码（RoPE）

让我们从头开始，简要介绍一下 RoPE。我认为可以跳过原始的 Transformer 设计和初代 GPT 架构本身，因为我之前已经多次介绍过它们了。（如果想详细了解原始 GPT 架构，我的书《从零构建大语言模型》（Build a Large Language Model (From Scratch)）可能是最好的起点。）

从技术上讲，如下图所示，循环 Transformer（looped transformer）的设计在时间线上出现得更早一些，但由于循环 Transformer 在 2018 年还是一个小众话题，直到最近才流行起来，我们将在第 13 节中再回过头来讨论它。


![原文配图](https://magazine.sebastianraschka.com/p/fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fa927192a-eb01-4535-a0aa-30e3434234c0_3490x794.png)


图 2. 从 RoFormer 到 LLaMA 的 RoPE 演进。

我之前的文章《理解现代 LLM 中的位置编码》（Understanding Positional Embeddings in Modern LLMs）已经详细介绍了 RoPE 及相关背景（约 10,000 字）。因此，如果我在这里简短解释，还请见谅。

简而言之，RoPE 的核心是在注意力机制中加入显式的位置信息。假设一个 token 位于位置 5，并（作为 query）回看位于位置 2 的 token。现在，我们在开头添加 3 个 token（例如，想象一下添加系统提示词）。此时，我们就变成了在位置 8 回看位置 5。在这两种情况下，两个 token 之间都相隔 3 个位置（8 - 5 = 5 - 2 = 3）。换句话说，通过 RoPE 进入注意力分数的相对距离是相同的。


![原文配图](https://magazine.sebastianraschka.com/p/fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fe3dd1645-4339-476f-87b0-413803705814_2022x2517.png)


图 3. MiniMax-M3 应用 RoPE 的位置。摘自我的位置编码指南。

苏剑林（Jianlin Su）及其同事在 2021 年的 RoFormer 论文中提出了 RoPE，他们对每个 query 和 key 中的成对特征应用了旋转操作。对给定特征对旋转多少角度取决于 token 的位置，并且每一对特征都有其各自的旋转速率。

原始的 LLaMA 论文明确将该想法和设计归功于 RoFormer。这就是图表中第一个从中国指向美国的箭头，展示了美国实验室在其开源权重模型中采用了来自中国的方法（RoFormer 论文的所有作者均隶属于深圳追一科技有限公司）。（为了严谨起见，EleutherAI 的 GPT-NeoX-20B 在 2022 年、即 LLaMA 发布之前就已经使用了 RoPE。）

如今，几乎所有基于 Transformer 的 LLM 都使用 RoPE（如果你想查看它们，可以参考我的“LLM 架构画廊”）。

与其列出所有包含 RoPE 的架构的长名单，不如反过来看看：据我所知，唯一值得注意的、**没有**使用 RoPE 的基于 Transformer 的 LLM 架构是 Inkling 2 Small，它使用了可学习的相对位置偏置（learned relative-position bias）。（详见我的 RoPE 文章。）

[返回索引](../索引.md)
