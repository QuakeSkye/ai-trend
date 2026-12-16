# Datasette 的演示里，AI 到底负责了哪一步？

2026-12-12 07:52 · 高信号工程 · Agent · 值得观察

[Simon Willison](https://simonwillison.net/2026/Dec/11/adding-graphql-support-to-datasette)

Simon Willison 介绍了一段视频。插件让 SQLite 数据能通过 GraphQL 查询，新版本又让助手帮用户组织这类查询。

链接短文没有贴出鹈鹕数据的完整结构、具体查询语句或耗时结果。

## 原帖解读

Codex 对照原文整理

### 分清三个角色

SQLite 存放数据。Datasette 的插件提供一个查询入口，让用户通过 GraphQL 说明想取哪些字段。Datasette Agent 在这个入口之上，协助人把问题写成查询。读者能从短文确认的是这三者如何配合。

### 真正有意思的转折

作者说，自己处理鹈鹕数据时把结构弄得不理想，GPT-6.3 Astra 想出了一个绕开的办法。这解释了为什么他值得录一段视频。正文没有交代绕行的具体操作，不能据此断言模型重建了表、修复了原始数据，或一定使用了某种查询技巧。

### 延伸理解

一条查询能产生结果，和数据之间的关系本身整理正确，是两种不同的成果。要核对演示中的具体方法，证据应来自视频里的实际查询。

## 原文全译（含图）

为 Datasette 添加 GraphQL 支持，并使用 Datasette Agent 构建查询（Advent 第 11 天）。datasette-graphql 插件为 Datasette 增添了一个 GraphQL 端点，让你可以针对 SQLite 中的数据运行 GraphQL 查询。

该插件的最新版本增加了对 Datasette Agent 的支持，因此你可以在构建 GraphQL 查询时获得 AI 的协助。

该视频实战演示了 datasette-graphql 与 Datasette Agent 的协同工作，其中还展示了全新的 GPT-6.3 Astra 如何针对我不小心反规范化（denormalized）的鹈鹕（pelican）数据想出了一个极具创意的变通解决方案。

[返回索引](../索引.md)
