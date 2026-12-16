# PDF 知识库里的数字明明正确，答案为什么错了？

2026-11-30 23:10 · 高信号工程 · AI 应用 · 值得观察

[Hugging Face · ibm-granite](https://huggingface.co/blog/ibm-granite/granite-docling-v2-compact-vision-language-models)

IBM 团队的 Granite Docling V2 同时处理版面、阅读顺序、表格和公式。文本识别正确不等于行列关系还在。

先检查解析后的材料。表格列头丢失时，换更大的回答模型也没有补回原始关系。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 版面本身也在传递信息

一页财报里，“2025 年”和“2026 年”各占一列，金额单位写在表头。把每个字符都识别对，却把两列交错排列，拿到的文本就可能把本年的数安在上一年。公式、脚注和图片标题也有类似问题。这是 IBM 发布 Granite Docling V2 时先解释的困难。

### 两种尺寸分别解决什么

团队提供两款小型视觉语言模型，把整页图像转成带结构的文档。20 亿参数版本侧重密集页面、复杂表格、公式和小字号。5 亿参数版本对需要细看的页面投入更多处理，对简单页面尽量保持速度。作者给出的单张 H100 每秒 18.49 页属于后一版本的测试，并非任意扫描件的最低速度。

### 为什么输出格式和模型同样重要

两款模型都输出 DocLang。这种格式让标题、段落、表格和图片有明确身份，并能保留它们在页面中的位置与阅读次序。这样下游程序接到一个金额以后，有机会继续追到它属于哪一行、哪一列和哪一页。

### 延伸理解

若知识库读错了年份，先把模型实际取到的文档片段和原 PDF 对在一起。列名在解析时就消失了，换检索算法解决不了；列名在切段时才消失，则应调整表头保留策略。

## 原文全译（含图）

## Granite Docling V2：用于端到端文档转换的紧凑型视觉-语言模型


![01_carved_landscape (1)](https://cdn-uploads.huggingface.co/production/uploads/63c64fdd77caf00391006211/ovpGAmfIvfg_7za3z1pD-.png)


文档不仅仅包含文本。表格、公式、代码、列表、图片以及阅读它们的顺序都承载着意义，而大多数转换工具在处理过程中都会丢失其中的一部分。今天，IBM 的 Docling 团队正式发布 Granite Docling V2：包含两个小巧紧凑的开源模型，能够一步将任意页面转换为完整的结构化文档，并让每个元素各归其位。

Granite Docling V2 是继 SmolDocling 和 Granite Docling 258M 之后的又一进阶之作。它保留了前代模型的核心优势——通过一个能够通读整页的小模型进行处理，同时在准确率上取得了巨大突破；全新的 500M 模型在速度上也超越了 Granite Docling 258M。

- Granite Docling V2 2B：我们最精确的模型，在十项基准测试中均斩获最高准确率，并具备最佳的页面布局解析能力。它能够阅读密集页面、小号字体、复杂表格和公式，并能处理从科学论文、财务报告到表单、报纸和演示文稿（PPT）等各种各样的文档。

- Granite Docling V2 500M：准确率紧随其后，在单张 H100 上的处理速度达到每秒 18.49 页。它仅在有需要的页面上（例如内容密集页面和小号字体）进行更深入的细致分析，从而在处理其他内容时保持极高的速度。专为大规模文档集的转换而打造。

Granite Docling V2 在十项文档转换基准测试中树立了准确率与速度的新标杆（Pareto 前沿）：2B 模型准确率最高，而 500M 模型则以极高的速度提供了与之接近的准确率。


![teaser](https://cdn-uploads.huggingface.co/production/uploads/63c64fdd77caf00391006211/ZN5wDWawhDn5YbCg0wqtB.png)


这两个模型都支持 DocLang，这是一种由 IBM、NVIDIA、Red Hat、ABBYY 和 HumanSignal 在 LF AI & Data 基金会旗下成立的工作组所开发的开放文档格式。每一个标题、段落、表格、公式和图片都会保留其类型、在页面上的位置以及在阅读顺序中的位次，因此没有任何内容会被简单粗暴地压平为纯文本。一份输出即可通过 Docling 轻松转换为 Markdown、HTML 或 JSON，随时可用于搜索、RAG 和 Agent。如果只需要页面的一部分？直接按需提取表格、公式或文本即可。

需要更极致的速度？Granite Docling V2 2B Flash 和 500M Flash 能够在 IBM watsonx 的 Docling 以及 IBM watsonx Software 的 Docling 中以更快的速度提供同等水平的准确率。

这两个模型均基于 Apache 2.0 许可证开源，并可在 Hugging Face Transformers、用于快速推理服务的 vLLM、适用于 Apple Silicon 的 MLX-VLM 以及 Docling 中运行。

立即开始体验：在 Granite Docling V2 Playground 中亲自试用，在 Docling Benchmark Explorer 中查看它们的对比表现，并阅读技术报告以了解它们的构建细节。更多信息请访问 docling.ai。

## 关联面试问题

[Q01 · 知识库问答出错，怎么定位是哪一步坏了？](../面试/Q01.md)

[Q02 · 怎样切分带表格和跨页内容的 PDF，才能保住语义？](../面试/Q02.md)

[Q08 · 什么是 Parent-Child（父子文档）切分和 Sentence Window（句子窗口）检索？](../面试/Q08.md)

[Q43 · 企业有几十万份文件要做离线初始化入库和日常增量更新，数据流水线怎么防丢防慢？](../面试/Q43.md)

[Q61 · 【白板系统设计】从零设计一个企业级高可用 RAG 知识库问答系统，你怎么画架构和讲取舍？](../面试/Q61.md)

[返回索引](../索引.md)
