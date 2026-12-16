# 改海报只换标题，先把不能动的部分说清楚

2026-12-08  · 前沿视野 · 高手用法 · 立即采用

[Google · Nano Banana 3](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)

Google 展示了局部改标题、按色值改色、保留版式和透明背景等能力。连续修改一张图时，把不变项固定下来，每轮只处理一个变化，更容易找到从哪一步开始走样。

模型展示不保证每张图都能保留细节。含价格、日期、品牌名时，交付前仍要逐字核对。

## 中文精读

Codex 对照原文整理

### 连续改图时，为什么“别动其他地方”这么难

海报标题变长，背景、人物和其他文字却也跟着变化，设计师只好重新检查整张图。Google 将这一版的重点放在局部对象和连续编辑上。比如只移动商品，附近的光影也要随位置改变，但海报上已经确认过的其他元素应该保持原样。

### 三种要求不能混为一谈

第一种是指定对象，例如只替换某个标题。第二种是指定属性，例如给一个元素换成确切的十六进制色值。第三种是指定交付形式，例如导出真正带透明背景的标志。画面看起来像透明棋盘格，并不能证明文件本身有透明通道。

### 读规格时要分清生成和放大

官方把原生 1K、2K 输出和可进一步放大至 4K、8K 放在同一段介绍里。放大后的文件像素更多，不能据此推断每处小字都在原生 8K 下生成，或已经逐字正确。

### 延伸理解

若任务要求品牌名、价格和日期准确，验收时应逐项比对这些不可变信息。整体观感满意和可直接印刷是两种标准。

## 原文全译（含图）

## Nano Banana 3 为图像创作带来精准的掌控力

2026 年 12 月 8 日

- x.com

- Facebook

- LinkedIn

- Mail

Bea Alessio

Google DeepMind 团队产品经理

Nicole Segaran

Google DeepMind 助理产品经理

- x.com

- Facebook

- LinkedIn

- Mail


![an illustration of a person standing on a landscape with colorful carpets](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/nano-banana__blog-header-no-brand.width-200.format-webp.webp)


您的浏览器不支持音频元素。

我们隆重推出 Nano Banana 3，这是我们最新的图像模型，旨在为您的视觉创作提供精准的控制能力。它能让您分离物体、将图像拆解为可编辑的图层，并在不破坏画面其他部分的前提下进行精细修改。即日起，您可以在 Gemini 应用、Google AI Studio 以及 Adobe、Figma 等创意工具中体验 Nano Banana 3。

- 我们正式推出 Nano Banana 3，这是我们能力最强的图像模型，专为精准的创意控制与图像编辑而生。

- 您现在可以分离对象、将图像拆解为可编辑图层、调整色彩，并生成透明背景。

- 该模型在多轮提示（multi-turn prompts）下展现出更优异的主体一致性，并支持最高达 8K 的图像超分辨率放大（upscaling）。

- 您今天即可在 Gemini 应用、Google Flow 以及 Gemini API 中体验 Nano Banana 3。

我们正式推出 Nano Banana 3，这款最新的图像模型旨在让您在生成和编辑图片时享有精准的控制力。它能理解场景中的各个独立对象，让您将视觉内容分离为不同的图层，轻点一下即可调整颜色、替换文本并去除背景。您可以在保持角色、光照与布局在不同图像间完全一致的同时，按部就班地进行修改。该模型从今天起逐步推送到 Google 旗下各款工具以及 Adobe 和 Figma 中。

#### 探索其他风格：

最后更新于 2026 年 12 月 9 日

今天，我们正式推出 Nano Banana 3 —— 这是我们迄今为止最出色的图像模型，旨在让创作者对自己的作品拥有更高的精度与掌控力。它直接回应了过去一年中最核心的用户反馈，带来了更细粒度的控制能力、透明背景支持、可靠的角色一致性以及高质量的多轮编辑体验。

Nano Banana 3 让您可以逐步微调、构建和润色作品。在不破坏原有排版的前提下替换海报标题，在光影自动适配的同时移动产品位置，使用精确的十六进制颜色代码（Hex Code）为素材重新上色，或是导出带有透明背景的干净 Logo。

以下是该模型具备的所有全新能力。今天就来 Gemini 应用、Google AI Studio / Gemini API、Gemini 企业版、Google Flow 等产品中体验 Nano Banana 3 吧。具体可用性与功能可能因产品而异。

## Nano Banana 3 有哪些新特性？

Nano Banana 3 对图像内容的理解更加透彻。它能够识别出各个独立的物体、主体和细节，并将其拆分成不同的独立部分。这意味着您可以逐一修改某个部分，而无需在每次想要做出调整时都推倒重来。

- 点击或使用提示词即可隔离任意物体：Nano Banana 3 具备空间理解能力，只需简单点击、涂鸦或输入提示词描述，即可识别并隔离出物体的像素边界。这让用户能够精准定位并编辑单一对象，同时使画面的其余部分完全保持不变。

将任意图像拆分为图层：通过提示词将平整的图像拆分为独立图层：背景层、物体层与文字层。Nano Banana 3 会自动补全被各个部件遮挡的隐藏内容，因此您可以编辑某个图层而完全不干扰其他图层。

色彩与字体控制：使用特定的十六进制色值代码（Hex Code）为物体重新上色，或直接指定字体名称来更改文字样式。

让任意背景变为透明：制作带透明背景的贴纸、图标和素材，或直接从现有图像中提取主体。


![Stickers with transparent backgrounds](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/04_-_Transparent_stickers.width-2000.format-webp.webp)


- 完全可编辑的文本：直接在矢量文件内部重写、重设样式或重新排列文案。

- 自适应场景效果：阴影会动态变化，标签能贴合曲面，倒影也能根据水面等背景元素产生相应反射。

## Nano Banana 3 带来了哪些改进？

无论您在何处使用 Nano Banana 3，我们也对您最依赖的核心功能进行了全面升级。

- 多轮一致性：按步骤逐步精修场景。模型能更严谨地遵循不断推进的修改需求，同时保持构图的其他部分完全不变。

- 主体一致性：在不同场景间保持角色和产品的高度辨识度与一致外观。

- 文本渲染与本地化：渲染清晰、易读的文本，或直接在现有图像素材中翻译文案。

- 视觉质量与分辨率提升：在原生 1K 和 2K 输出中呈现更丰富的光影细节、更细腻的纹理质感以及更出色的指令遵循能力，并提供最高达 4K 和 8K 的超分辨率放大选项。


![a pair of glasses shown across multiple images](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/Consistency.height-1210.format-webp.webp)



![Original language text](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/nano-banana-text-rendering-09-w.height-1210.format-webp.webp)



![Localized text](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/Translation.height-1210.format-webp.webp)



![High quality visual](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/nano-banana-visual-quality-03-w.height-1210.format-webp.webp)


- 品牌与风格控制：通过多张参考图在整组图像间维持一致的风格，确保一系列视觉产物严格遵循同一套设计规范系统。

- 现实世界知识：基于 Gemini 模型的现实世界常识与网络搜索能力，Nano Banana 3 能够更准确地呈现特定主体与现实概念。

- 宽高比：灵活适配多种不同的图像宽高比例。


![a collage of pictures showing boxes, a book and a room with similar script reading "trace"](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/BrandControl.height-1210.format-webp.webp)



![A magnet attracting small particles of metal](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/nano-banana-world-knowledge-02-.height-1210.format-webp.webp)



![A vase at different aspect ratios](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/nano-banana-aspect-ratios-03-wm.height-1210.format-webp.webp)


## 与创意工作者携手构建，专为创意而生

Nano Banana 3 的诞生旨在拓展设计与创意开发的边界，放大人类的工艺匠心，并作为创作者得心应手的生产力工具。我们认真倾听了创意人员、开发者和设计师的需求以塑造这一模型，并且非常高兴能将这些能力直接带入他们日常使用的产品与工作流中。我们首先与 Adobe、Figma Weave、Comfy 和虚幻引擎（Unreal Engine）等平台展开集成合作，让用户能在他们现有的工作流程中更加自由地探索创意。

凭借空间智能、原生分层以及精准的品牌控制能力，该模型为跨学科创作开辟了全新的途径 —— 涵盖建筑、时尚、游戏设计、字体排印等众多领域。

我们正与扎哈·哈迪德建筑事务所（ZHA）以及 Temi Coker 等这些领域的顶尖创意先锋展开密切合作，在真实的创意工作流中运用 Nano Banana 3 进行创作。我们期待在接下来的几个月里分享更多他们的创作成果。

## 合作伙伴评价

我们已经看到开发者、创意平台和企业团队开始将 Nano Banana 3 集成到他们的产品中。以下是早期合作伙伴的评价：

## 提供清晰的内容真实性验证方式

随着图像模型能力的不断提升，我们认为为人们提供必要的工具以验证图像是否由 AI 生成或编辑至关重要。使用 Nano Banana 3 生成或编辑的每一张图像都会嵌入我们肉眼不可见的 SynthID 水印以及 C2PA 内容凭证（Content Credentials），从而让追溯视觉素材的来源与编辑历史成为可能。您可以直接在 Gemini 应用、Google 搜索和 Chrome 中的 Gemini 里检查图像来源，也可以将媒体上传至 SynthID 检测器（SynthID Detector）进行查验。

## 立即体验 Nano Banana 3

即日起，Nano Banana 3 正式面向全球推送：

- 面向所有用户 1：可在 Gemini 应用、Google 搜索和 Gemini Notebook 中体验。如果您是 Google AI Pro、Ultra 或 AI Pro 教育版订阅者，可在 Google Pics 应用内以及 Google 文档、幻灯片和云端硬盘中体验。

- 面向创意人员与设计师：可在 Google Flow 中体验（Google AI Pro 和 Ultra 订阅者可使用更多附加工具），也可在您已日常使用的创意工具中体验，如 Adobe、Comfy、Figma Weave 等等。

- 面向开发者：可在 Google Antigravity 中体验，通过 Gemini API 付费梯队构建应用，也可使用付费 API Key 或以 Google AI Pro/Ultra 订阅者身份在 Google AI Studio 中进行体验。

- 面向企业客户：可通过 API 在 Gemini 企业版中体验（并逐步推广至 Agent），针对指定的 Google Workspace 商业版和企业版订阅用户，可在 Google Pics 应用以及 Google 文档、幻灯片、云端硬盘中使用，亦可在 Google Ads 中体验。

Nano Banana 3 将图像生成真正转变成了一套完善的编辑工作流。我们期待看到用户如何用它打破界限，创造无限可能。

## 在您的收件箱中获取来自 Google 的最新动态

订阅我们的简讯，获取产品更新、活动资讯、特别优惠等内容。

完成。还差最后一步。

请查看您的收件箱以确认订阅。

您也可以使用以下方式订阅：。

您的信息将根据 Google 的隐私权政策进行使用。您可以随时退订。

## 可复制指令

只替换顶部标题，文字使用我给出的新标题。保留原图尺寸、主体位置、其他文字、颜色和背景。新标题过长时只调整标题字号，不重排整张图。

[返回索引](../索引.md)
