# 把一次满意的回答变成下次能直接用的指令

未标日期  · 前沿视野 · 高手用法 · 立即采用

[Anthropic · GitHub](https://github.com/anthropics/skills)

Anthropic 公开的技能库把常做的事写成一套说明，规定何时使用、如何完成、产出什么。普通聊天也能借这个方法。比如你刚让 AI 把一份冗长报告改得很好，直接让它从本轮对话提炼出下一次的要求。

下面这句放在你满意的对话末尾即可。它会替你整理用法，避免把这次的人名、数字和临时要求带到下一次。

## 中文精读

Codex 对照原文整理

### 仓库里到底装了什么

Anthropic 给出的技能示例把一项工作的指令、脚本及相关资料组织在同一目录里。使用者可以按任务需要加载它们。这样做能把许多对话里反复说明的约定，变成可复用的文件。

### 从哪里读起

先看技能说明里的名称和描述，理解什么任务会触发它。再看正文如何安排步骤、引用哪些配套资源、要求交付什么。仓库区分了创意设计、开发、企业沟通与文档处理等用途。文件处理类技能可能同时依赖程序，复制一段说明并不意味着相应的文件处理能力也随之可用。

### 示例和真实工作之间的距离

仓库提供示范，不保证自己的账号、文件结构和工具与示例相同。最值得移植的是任务边界和验收条件。下面的指令是本站给普通聊天场景的简化用法，不会安装技能，也不能替代真正执行脚本的环境。

## 原文全译（含图）

注意：本代码仓库包含 Anthropic 为 Claude 实现的 Skills（技能）。有关 Agent Skills 标准的更多信息，请参阅 agentskills.io。


![skills.sh](https://camo.githubusercontent.com/1eee1efbe838e31f0782abcd65352005b9c7afba3f47ae36e9a929715db1f317/68747470733a2f2f736b696c6c732e73682f622f616e7468726f706963732f736b696c6c73)


## Skills（技能）

Skills 是由指令、脚本和资源组成的文件夹，Claude 可以动态加载它们，以提升在特定专业任务上的表现。无论是按照贵公司的品牌指南创建文档、使用贵组织的特定工作流分析数据，还是自动化处理个人任务，Skills 都能教会 Claude 如何以可复现的方式完成这些特定任务。

如需了解更多信息，请查看：

- 什么是 Skills？

- 在 Claude 中使用 Skills

- 如何创建自定义 Skills

- 利用 Agent Skills 为智能体赋能以应对真实世界

## 关于本代码仓库

本代码仓库包含展示 Claude Skills 系统潜力的示例。这些技能涵盖了从创意应用（艺术、音乐、设计）到技术任务（测试 Web 应用、MCP 服务器生成），再到企业级工作流（沟通、品牌设计等）的广泛领域。

每个技能都是独立的，保存在各自的文件夹中，并配有一个 `SKILL.md` 文件，其中包含 Claude 所使用的指令和元数据。你可以浏览这些技能，为你自己的技能寻找灵感，或理解不同的设计模式与实现方式。

本仓库中的许多技能都是开源的（Apache 2.0 协议）。我们还在 `skills/docx`、`skills/pdf`、`skills/pptx` 和 `skills/xlsx` 子文件夹中，附带了支撑 Claude 底层文档能力的“文档创建与编辑”技能。这些同样是开源的（Apache 2.0 协议），我们希望将其分享给开发者，作为正在生产级 AI 应用中活跃运行的复杂技能的参考范例。

## 免责声明

这些技能仅用于演示和教学目的。尽管 Claude 中可能已具备其中的某些能力，但你从 Claude 获取的实际实现和行为可能与这些技能中所展示的有所不同。这些技能旨在展示其模式和可能性。在将技能用于关键任务之前，请务必在你的环境中进行全面测试。

## 技能集合

- `./skills`：包含创意与设计、开发与技术、企业与沟通以及文档技能的示例

- `./spec`：Agent Skills 规范

- `./template`：技能模板

## 在 Claude Code、Claude.ai 以及 API 中试用

## Claude Code

你可以在 Claude Code 中运行以下命令，将本代码仓库注册为 Claude Code 插件市场：

```
/plugin marketplace add anthropics/skills
```

然后，安装特定的一套技能：

- 选择“Browse and install plugins”（浏览并安装插件）

- 选择 `anthropic-agent-skills`

- 选择 `document-skills` 或 `example-skills`

- 选择“Install now”（立即安装）

或者，也可以直接通过以下命令安装任一插件：

```
/plugin install document-skills@anthropic-agent-skills
/plugin install example-skills@anthropic-agent-skills
```

安装插件后，只需在对话中提及该技能即可使用。例如，如果你从市场安装了 `document-skills` 插件，你可以向 Claude Code 发送类似如下的指令：“使用 PDF 技能从 path/to/some-file.pdf 中提取表单字段”。

## Claude.ai

这些示例技能已全部向 Claude.ai 的付费方案用户开放。

要使用本仓库中的任何技能或上传自定义技能，请按照“在 Claude 中使用 Skills”中的说明进行操作。

## Claude API

你可以通过 Claude API 使用 Anthropic 预构建的技能，也可以上传自定义技能。更多信息请参阅“Skills API 快速入门”。

## 创建一个基础技能

技能的创建非常简单——只需一个包含 `SKILL.md` 文件的文件夹，文件中包含 YAML 前置元数据（frontmatter）和指令。你可以将本仓库中的 `template-skill` 作为起点：

```
---
name: my-skill-name
description: A clear description of what this skill does and when to use it
---

# My Skill Name

[Add your instructions here that Claude will follow when this skill is active]

## Examples
- Example usage 1
- Example usage 2

## Guidelines
- Guideline 1
- Guideline 2
```

前置元数据仅需包含两个字段：

- `name` - 你的技能的唯一标识符（小写，用连字符表示空格）

- `description` - 关于该技能的作用及其触发/使用时机的完整描述

下方的 Markdown 正文包含了 Claude 将遵循的指令、示例和准则。有关更多详细信息，请参阅“如何创建自定义 Skills”。

## 合作伙伴技能

Skills 是教会 Claude 如何更好地使用特定软件的绝佳方式。随着我们发现来自合作伙伴的优秀示例技能，我们可能会在此处重点展示：

- Notion - 适用于 Claude 的 Notion 技能

## 可复制指令

请根据这次对话，提炼一段下次我可以直接复制的指令。保留我纠正过的错误、喜欢的表达和最终格式，删去本次专属的名字与数字。只输出指令，控制在 150 字以内。

## 关联面试问题

[Q21 · MCP（模型上下文协议）和传统 Function Calling、Skills 之间是什么关系？](../面试/Q21.md)

[返回索引](../索引.md)
