# 为什么助手记得讨论过什么，却找不到最后的决定？

2026-12-09  · 高信号工程 · AI 应用 · 值得观察

[Hugging Face · 技术博客](https://huggingface.co/blog/recall-eval)

recall-eval 让记忆工具在真实对话里找出包含答案的消息。作者发现，最容易搜到的往往是讨论问题的那一段，真正定案的回复反而没有关键词。

只比较重排模型，会漏掉作者讨论的另外两件事：保留上下文，以及防止长工具输出占满候选。

## 中文精读

Codex 对照原文整理

### 原文的第 341 条消息

一位开发者几周后想找回一次代码评审。项目名、编号、要检查的问题都在最初的提问中。经过 16 条工具请求和结果后，助手给出判断，指出流式测试用的其实是已经完成的调用。这才是用户要找的消息，但这条消息没有重复最初那些搜索词。

如果把每条消息都当成独立文档，系统很容易把提问找回来，却把回答丢在后面。这解释了为什么用户觉得“它明明记得我们聊过，怎么就不知道最后定了什么”。

### 怎样让测试真正测到回忆能力

作者在六组对话里设置问题，要求提问像隔了一段时间后自然会问的话，并避免照搬答案中连续四个英文词或六个汉字。有的决定在总结、提交说明或后续对话中再次出现，这些可替代的证据也会被列为正确位置。

工具要报告实际展示了哪些消息。前八个结果中只要有一个包含标注的答案位置，就算找到。还要看第一名是否命中、首个正确结果排多靠前、回复有多长。否则把整段聊天全部返回就能让命中率很好看。

### 先定位信息在哪一层丢失

文中基线先用按关键词相关程度排序的 BM25 找 30 个候选，再让另一模型把问题与候选逐对比较、重新排序。在普通聊天上，前 30 条几乎总能找到证据。在编程助手记录上，有 19% 到 33% 的问题在这一步就已经漏掉答案。

看其中的 funes-memory 数据集，原始前八条命中率约 47%，换几种重排器后约 54% 到 58%。如果只允许在现有 30 条内调顺序，约 67% 就是这批候选的上限。这个上限不约束改变切分、扩大上下文或换召回方式的系统。

### 为什么带上邻近对话比换排序器更关键

作者自己的工具先把语义和关键词检索合并，再让文字、工具调用、工具输出等不同类型分到候选名额，避免大量机器日志淹没几句人话。命中一次讨论后，还会补上这轮最初的提问、助手收尾以及下一次用户输入。这样一句“就用第二个”才和前面两个方案连得上。

在编程记录上，补齐对话边界带来约 15 至 30 个百分点的前八命中率提升，在普通聊天上却至多约 1 个百分点。原文也明说，这套工具用过该数据集做调整。不能把这个结果当成在全新业务上的独立验证。

### 延伸理解 · 面试追问

上线前怎么选？先把失败问题分成“候选完全缺证据”“有证据但排得太后”“找到了讨论却漏了结论”三类。三类分别对应召回、重排和上下文拼接。比较方案时固定总返回长度，避免只是靠多塞文字取胜。

## 原文全译（含图）

## 你的 Agent 记忆工具能否找到答案？recall-eval 正式发布

编程 Agent（Coding Agent）的记忆往往如金鱼般短暂，而记忆工具能让它们在不同会话之间保持连贯性。为了改进我们自研的工具 funes，我们急需一个基准评测集（Benchmark）。

现有的 LongMemEval 并不适用：它是基于纯聊天记录构建的，而编程 Agent 的会话中大部分都是工具调用（Tool Calls）与工具返回结果（Tool Results）。

为此，我们构建了 huggingface/recall-eval 数据集，专门用于衡量记忆工具在真实编程 Agent 对话记录中检索答案的能力。该数据集包含采用 Parquet 格式的标准会话跟踪记录、消息级别的 Ground Truth（真实标注数据）、一个零依赖的评分脚本以及一个基线记忆工具，方便任何人对自己的解决方案进行评估。

## 涵盖三种语言的 6 组编程 Agent 与聊天对话记录

recall-eval 数据集包含 6 个集合共 676 个问题，涵盖英语、中文和葡萄牙语：

| 集合 | 问题数 | 会话数 | 消息数 | 会话内容描述 |
| --- | --- | --- | --- | --- |
| funes-memory | 240（英语） | 139 | 38,703 | 开发 funes 的全过程：包含 94 个 Claude Code 会话、38 个 Codex 会话和 7 个 pi 会话 |
| thomasmustier-pi-sessions | 100（英语） | 715 | 161,068 | 一名开发者在 16 个项目中使用 pi 的记录 |
| swe-chat (Chinese) | 100（中文） | 635 | 104,646 | 527 个 SWE-chat 会话（Claude Code、OpenCode、Cursor、Codex）及 108 个 pi-web 会话 |
| swe-chat (Portuguese) | 36（葡萄牙语） | 153 | 39,414 | SWE-chat 会话（Claude Code、Gemini CLI） |
| sharegpt (English) | 100（英语） | 2,000 | 6,738 | 与模型进行的编程聊天，不包含任何工具调用 |
| sharegpt (Chinese) | 100（中文） | 2,000 | 6,738 | 对应上述完全相同的 2,000 个编程聊天及其 100 个中文问题 |

其中 4 个集合来自已发布在 Hugging Face Hub 上的真实编程 Agent 对话记录：

- huggingface/funes-memory

- 16 个 thomasmustier/*-sessions 数据集

- SALT-NLP/SWE-chat (Baumann et al., 2026)

- woxQAQ/pi-web

两个 sharegpt 集合则取自 shareAI/ShareGPT-Chinese-English-90k。由于它们不包含任何工具调用，并在两种语言之间对齐了完全相同的聊天内容，因此可作为干净的纯聊天对照组。

funes-memory、sharegpt 和 swe-chat 的跟踪记录直接存放在仓库中，采用 Hub 的 session-trace Schema 存储为 Parquet 文件（包含 messages、tools、trace、harness、sent_at 和 metadata 字段）。pi-web 和 thomasmustier 会话则直接读取 Hub 在其源仓库上生成的 Parquet 转换文件，并在每个集合的 sessions*.jsonl 文件中锁定了具体的 Revision 版本。

## 绝不提前“剧透”答案的问题设计

每个问题都针对过去工作中的某一件事进行提问。在编程 Agent 集合中，问题的类型主要分为以下三类：

- decision（决策）：用户所做出的某项选择

- investigation（调研）：用户要求 Agent 去核查的某件事

- verdict（结论）：某项测试、构建或基准测试的最终结果

以下是 thomasmustier-pi-sessions/questions.jsonl 中的第一条数据：

```
{
  "id": "t001",
  "kind": "investigation",
  "question": "Once reasoning traces became clickable, what did the defensiveness and verbosity review of pine-of-glass PR #108 call its biggest remaining problem?",
  "gold": [
    {"session_id": "01a07c52-130c-769d-bafe-dae209dd616d", "message": 341}
  ],
  "quote": "Reviewed revision `801c841`. There are still useful cuts; the biggest remaining issue is test realism, not comments. No changes made. ### Findings 1. **The streaming test updates an already-completed call.** `tests/contract/pi-traceline-click.test.ts:118–122` creates `b` with a final result, then su"
}
```

字段 gold 指向第 341 条消息，该消息包含正确答案，但全文从未提及 pine-of-glass、PR #108、clickable、defensiveness 或 verbosity。这些词其实出现在会话更早的位置——在它前方的 16 条工具调用和工具结果消息中。

每个问题的措辞都严格遵循以下规则，避免与答案发生逐字匹配：

- 措辞贴合人们在数周后的提问习惯，并指明具体主题。

- 问题本身不泄露答案的任何内容。

- 问题与包含答案的消息之间，不得出现连续 4 个英文单词（或 6 个中文字符）的重合。

答案往往会在后续的总结、Git Commit 提交信息或后续会话中被重复提及。gold 字段同样列出了这些复述位置，只要命中其中任意一处即可算作找回成功。

## 如何使用 recall-eval 评测你的记忆工具

在某个集合上评测记忆工具只需四个步骤：

- 完整摄入该集合 sessions*.jsonl 文件中列出的对话记录。

- 使用该集合对应的语言，逐字逐句提问一次每个问题。

- 将返回的每个命中项（Hit）映射到它实际展现的具体消息上，每个问题输出一行 JSON，并附带回复的总字符长度：

```
{"id": "t001", "hits": [[{"session_id": "…", "message": 41}], [{"session_id": "…", "message": 7}, {"session_id": "…", "message": 8}]], "chars": 9120}
```

- 使用 score.py 对结果文件打分（该脚本仅依赖 Python 标准库）：

```
python3 score.py thomasmustier-pi-sessions/questions.jsonl hits.jsonl
```

例如，对 funes 1.14.0 在该集合上公布的命中结果进行评分，输出如下：

```
thomasmustier-pi-sessions/questions.jsonl: 100 questions, scored on their first 8 hits. 0 got no hits.

                   hit@1 hit@5 found@8     MRR  questions
all                   38    79      87   0.543        100
  decision            12    17      19   0.646         21
  investigation       22    57      63   0.496         73
  verdict              4     5       5   0.750          6

reply size: median 15,656 chars
```

当返回的前 8 个命中项中包含 gold 中列出的消息时，该答案即视为成功找回（found@8）。评分脚本还会汇报 hit@1、hit@5、MRR 以及回复大小的中位数。如果在召回率旁边不标明回复大小，记忆工具完全可以通过将整个对话记录暴力塞进 Agent 上下文的方式来虚标 found@8 指标。

## 使用单命令基线验证 recall-eval

为了验证该数据集和 score.py，recall-eval 在 baseline.py 中提供了一个简易的记忆工具实现。它返回的每个命中项都是单条独立消息，其得分可作为对比的基线：

- BM25：基于 SQLite 全文索引的关键词检索，保留 Top 8 消息

- Reranked（重排序）：取 BM25 检索出的 Top 30 消息，使用 BAAI/bge-reranker-v2-m3 交叉编码器（Cross-Encoder）进行重排序，最终保留 Top 8

只需一条命令即可在所有 6 个集合上运行上述两种方案并打分：

```
uv run baseline.py
```


![Single-message BM25 and cross-encoder reranking across the six sets.](https://huggingface.co/datasets/huggingface/documentation-images/resolve/main/blog/recall-eval/baseline-ceiling.svg)


> 图注：在 6 个集合上运行的单条消息 BM25 检索与交叉编码器重排序表现。

ShareGPT 聊天与编程 Agent 对话记录的表现立刻呈现出明显分化：

- 在 sharegpt 上，BM25 找出的 Top 30 候选集几乎涵盖了所有问题的答案，重排序模型能顺利将其排入前 8 名。

- 在编程 Agent 的对话记录中，BM25 的 Top 30 会遗漏 19% 到 33% 的问题答案，导致重排序模型根本没有机会看到正确答案。

通过执行 `uv run baseline.py --rerankers` 换用其他交叉编码器可以提升排序表现，但无法补救候选集召回的缺失。在 Dataset Card 评测的 5 款开源重排序模型中：

- Qwen3-Reranker-0.6B 与 bge-reranker-v2-m3 在 6 个集合上的平均排序表现最佳。

- gte-reranker-modernbert-base 在 funes-memory 集合上的表现最优。


![Five open cross-encoders reranking BM25's top 30 messages on funes-memory.](https://huggingface.co/datasets/huggingface/documentation-images/resolve/main/blog/recall-eval/baseline-rerankers.svg)


> 图注：5 款开源交叉编码器对 funes-memory 上 BM25 召回的 Top 30 消息进行重排序的效果对比。

## funes 在 recall-eval 上的评测表现

funes 是我们专为编程 Agent 开发的开源记忆工具：它会在本地将对话记录索引到 Lance 数据集中，并为你的 Agent 提供召回工具，可返回带有精确出处（Provenance）的原文片段。尽管 funes 在本地运行的也是轻量级的 gte-reranker-modernbert-base 重排序模型（而非体积更大的多语言模型），但混合检索（Hybrid Search）和会话帧（Exchange Framing）机制使它的 found@8 成绩大幅超越了单条消息的基线瓶颈。

需要事先说明的是：funes 曾基于该数据集进行过针对性调优，因此在本次评测中相当于“主场作战”。所有运行结果和脚本均在 dacorvo/funes-recall-eval 中开源。以下是 funes 1.14.0 在全部 6 个集合上的表现：


![funes 1.14.0 at its default settings (8 hits reranked from 30 candidates) compared with the single-message baseline.](https://huggingface.co/datasets/huggingface/documentation-images/resolve/main/blog/recall-eval/funes-vs-baseline.svg)


> 图注：funes 1.14.0 在默认配置下（从 30 个候选片段中重排序选出 8 个命中项）与单条消息基线的对比。

为了弄清各个组件的具体贡献，我们在保持相同混合索引的前提下，分别测试了关闭重排序器或关闭块类型池配额时的 funes 1.14.0 表现，并统计了仅靠会话帧（Exchange Framing）才能呈现的答案数量：


![What exchange framing, cross-encoder reranking and block-type pool shares each add on funes 1.14.0.](https://huggingface.co/datasets/huggingface/documentation-images/resolve/main/blog/recall-eval/funes-ablations.svg)


> 图注：会话帧（Exchange Framing）、交叉编码器重排序与按块类型分配候选池配额在 funes 1.14.0 中各自带来的增益。

- 语义与关键词混合检索：funes 并非对整条消息运行 BM25，而是对每个内容块进行分块切分，并将语义检索（使用 bge-small-en-v1.5，若指定 `--multilingual` 则使用 multilingual-e5-small）与 BM25 进行融合，填满其 30 个候选块的候选池。这一举措能够将虽然表述用词不同但语义相同的片段召回：即便在关闭重排序器的情况下，funes（结合会话帧机制）在 4 个编程 Agent 集合上的 found@8 就已达到 71% 到 86%。

- 会话帧（Exchange Framing）：检索命中的内容可能只是引向某项决策的讨论或检查过程，而真正包含答案的消息往往是一句极短的用户回复（例如“就选第二个方案”）或最后的收尾总结。通过拼接引入当前轮次交互的 Prompt、Assistant 的结束消息以及下一轮 Prompt，在严格控制回复中位数大小的同时，大幅提高了编程 Agent 集合上的 found@8（但在 sharegpt 上提升微乎其微）。

- 本地交叉编码器重排序：当混合检索填充好 30 个候选池后，使用 gte-reranker-modernbert-base 进行本地重排序，提升了所有集合上的 found@8，并在 6 个集合中的 5 个上提高了 hit@1。

- 按块类型均分候选池配额（Equal pool shares per block type）：当所有内容块在单一候选池中竞争时，工具执行结果（tool_result）切块往往会在进入重排序阶段前挤占掉对话内容。按块类型（text、thinking、tool_use 和 tool_result）分别独立执行一次混合检索，并赋予每类块均等的候选池配额，这有效提高了 funes-memory 和 thomasmustier-pi-sessions 上的 found@8，对 swe-chat 影响微弱，对纯文本的 sharegpt 则完全没有影响。

## 在你的记忆工具上测试 recall-eval，或体验 funes

如果你正在为编程 Agent 构建记忆工具，欢迎克隆 huggingface/recall-eval，将你的工具指向其中的会话列表，并在返回的命中结果上运行 score.py 进行评测。

如果你希望自己的编程 Agent 能够跨会话、跨设备回忆起过去的开发工作，funes 提供了开箱即用的单一本地二进制文件，无需账号或 API Key，并支持将数据可选同步至你自己拥有的私有 Hugging Face 数据集中。自 v1.14.0 起，它已在支持 macOS 和 Linux 的基础上原生支持 Windows，并且除了 Claude Code、Codex、pi 和 Hermes 之外，还新增了对 Google Antigravity 的支持（`funes add agy`）。

在 macOS 和 Linux 上安装：

```
curl -fsSL https://huggingface.co/buckets/huggingface/funes/resolve/install.sh | sh
```

在 Windows（PowerShell）上安装：

```
irm "https://huggingface.co/buckets/huggingface/funes/resolve/install.ps1" | iex
```

随后将其接入你的 Agent：

```
funes add claude
```

## 关联面试问题

[Q01 · 知识库问答出错，怎么定位是哪一步坏了？](../面试/Q01.md)

[Q03 · 中文企业知识库，该用关键词检索还是向量检索？](../面试/Q03.md)

[Q07 · 长上下文时代（128K/1M Token），为什么还需要 RAG？Lost in the Middle 是什么？](../面试/Q07.md)

[Q09 · 用什么指标证明检索真的变好了？只看 Top-K 命中率够吗？](../面试/Q09.md)

[Q12 · Reranker（重排器）和向量检索有什么本质区别？为什么不直接用重排器扫全库？](../面试/Q12.md)

[Q14 · 怎么抑制 RAG 的幻觉，并确保引用编号真的支持模型说的话？](../面试/Q14.md)

[Q23 · Agent 跑多轮对话和几十次工具调用后，上下文爆了怎么办？记忆系统怎么分层？](../面试/Q23.md)

[Q61 · 【白板系统设计】从零设计一个企业级高可用 RAG 知识库问答系统，你怎么画架构和讲取舍？](../面试/Q61.md)

[返回索引](../索引.md)
