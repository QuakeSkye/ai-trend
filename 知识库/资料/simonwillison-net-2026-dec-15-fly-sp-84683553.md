# 利用 Fly Sprites 2.0 为 Datasette Agent 构建沙箱代码执行环境

2026-12-16 07:54 · 高信号工程 · 云原生与安全沙箱 · 值得观察

[Simon Willison](https://simonwillison.net/2026/Dec/15/fly-sprites-datasette-agent)

作者为解决 Datasette Agent 无法通过单纯 SQL 完成任意数据导入与清洗的问题，引入了沙箱代码执行能力。借助新发布的 Fly Sprites 2.0，作者构建了首个沙箱抽象后端插件 datasette-agent-sandbox-sprites。

依赖 Fly.io 提供的 Sprites 2.0 沙箱运行环境；适用于无法用纯 SQL 表达的复杂数据清理与任意数据导入场景。

## 原帖解读

gemini-3.8-flash · low

### 解决纯 SQL 无法表达的数据导入与清洗痛点

Datasette Agent 在处理任务时，单纯依赖 SQL 查询无法完成任意格式的数据导入以及复杂的清洗操作。为了解决该限制，作者一直寻求为其接入**沙箱代码执行**（sandboxed code execution）机制，使 Agent 能够在隔离环境中运行通用代码。

### 基于 Sprites 2.0 实现首个沙箱后端插件

随着 Fly.io 发布 Sprites 2.0 沙箱产品升级，作者开发了 `datasette-agent-sandbox-sprites` 插件演示。该插件作为通用的 `datasette-agent-sandbox` 抽象层的第一个具体后端实现。

## 原文全译（含图）

2026 年 12 月 15 日 - 链接博客

利用 Fly Sprites 为 Datasette Agent 构建沙箱代码执行环境（降临历第 15 天）。Fly.io 今天发布了 Sprites 2.0——这是其 Sprites 沙箱产品的升级版本，我曾在今年一月份首次撰文介绍过它。

我一直在寻找为 Datasette Agent 添加沙箱代码执行能力的方法，以支持导入任意格式的数据，以及执行无法仅用 SQL 查询表达的数据清洗操作。

今天的视频演示了全新的 datasette-agent-sandbox-sprites 插件，这是我计划构建的通用 datasette-agent-sandbox 抽象层所支持的首个后端。

免责声明：Fly.io 过去曾赞助过我的工作，但我对 Sprites 的热情完全出于个人兴趣，并未因制作此视频获得任何报酬。我不接商业推广内容。

发布于 2026 年 12 月 15 日晚上 11:54

## 近期文章

- GPT-6.3 Astra 在视频生成与 3D 建模领域堪称性能猛兽 - 2026 年 12 月 13 日

- dbshare.town 通过 AT Protocol 和 Bluesky 发布 SQLite 数据库 - 2026 年 12 月 9 日

- 一款通过 Cohere Transcribe 2 进行实时转录的 Web 应用 - 2026 年 12 月 7 日

- Lenny's Podcast：编码已被彻底解决——我们接下来该做什么？ - 2026 年 11 月 29 日

这是一篇由 Simon Willison 发布于 2026 年 12 月 15 日的链接博文。

sandboxing 63 datasette 1,612 fly 42 datasette-agent 40

### 每月简报

每月赞助我 10 美元，即可通过电子邮件获取一份精心整理的当月最重要 LLM 进展摘要。

付费让我为您提炼精华、精简信息！

[返回索引](../索引.md)
