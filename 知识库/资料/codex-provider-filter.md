# 同名 Astra 在不同平台上，工具为什么要展示不同选项？

2026-12-11  · 高信号工程 · 避坑 · 立即采用

[OpenAI Codex · GitHub](https://github.com/openai/codex/pull/67276)

Codex 这次变更把 Astra 放在模型目录靠前位置，同时为不同托管环境定义不同的输入和推理选项。

这是一条代码变更说明，不能据此断言厂商底层模型永久不支持某项能力。

## 原帖解读

Codex 对照原文整理

### 原文列出的差异

内置目录声明文字、图片和音频输入；经 Bedrock 或 Vertex AI 使用时，这次改动只列文字与图片。两条托管路径还过滤了一种持续推理选项，Vertex AI 额外隐藏快速档。

### 这为什么是实现问题

客户端必须先知道实际提供服务的渠道，才能展示用户可以提交的参数。只按模型名称缓存一份能力表，会让前一个平台上的选择被带到另一个平台。这个风险是从变更推导出的解释，并非作者给出的故障率。

## 原文全译（含图）

将 GPT-6.3 Astra 添加至 Codex 模型目录

## 变更内容

- 将 gpt-6.3-astra 设为内置模型目录中的默认模型，并在 Amazon Bedrock 和 Vertex AI 上赋予其最高优先级。包含针对 Bedrock Runtime 的全球以及美国跨区域配置文件（cross-region profiles）。

- 在内置目录中声明支持文本、图像和音频输入。将 Bedrock 和 Vertex AI 上的 GPT-6.3 Astra 限制为仅支持文本和图像输入。

- 在 Bedrock 和 Vertex AI 上过滤掉持久化推理（Persistent reasoning），因为这两个云厂商均不支持禁用该特性的推理力度（disabled reasoning effort）。在 Vertex AI 上隐藏不受支持的 Fast 层级。

## 测试

扩展测试覆盖范围，涵盖 Bedrock 的回退与跨区域选择、使用 GPT-6.3 Astra 的 Vertex AI 请求，以及针对特定云厂商的能力过滤机制。更新模型选择器的快照以适配全新的排序规则和默认设置。

## 关联面试问题

[Q29 · 为什么主模型切到备用模型后普通聊天正常，一调工具或传音频就抛异常？](../面试/Q29.md)

[返回索引](../索引.md)
