# 用 Java 把模型和确定性步骤放进同一张工作流图

2026-12-14  · 高信号工程 · Java + AI · 值得观察

[Google ADK Java](https://adk.dev/graphs/) · [对照资料](https://github.com/google/adk-java/releases/tag/v2.0.0)

Google 的 Java 智能体开发套件 2.0 支持把模型、普通 Java 函数、工具和子流程连接成图，并能追踪各节点执行情况。

GitHub 发布页日期为 12 月 14 日，内部变更记录写的是 12 月 11 日。版本能力不等于已验证的生产稳定性。

## 中文精读

Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写

### 原文给了三种组织多步任务的选择

当工作始终是顺序、并行或循环，可以使用预先做好的工作流组件。若有明确的分支、汇合和不同类型的处理步骤，图结构能把路径画清楚。若下一步需要复杂循环、递归和临时决定，直接用程序组织控制流可能更容易。文档没有要求所有任务都画成图。

### 一张图里怎么同时放普通程序和模型

节点代表执行步骤，边表示从哪一步到哪一步。普通函数处理那些输入输出能明确定义的事情，语言模型处理需要理解文字的部分。上一个节点的结果可以直接传给下一个节点。这样就不需要把每一步都改写成对话，让模型回忆上一步究竟交了什么。

### Java 版本怎样读

官方例子用 Workflow.builder() 开始定义工作流，用 fromStart().chain(...) 把起点和后续节点依次连接。普通 Java 函数可以包装成节点；模型助手也能作为其中一步。若只期待一次回答就把控制权交回流程，单轮模式可以让节点的职责更清楚。具体版本应对照下方 Java 发布说明，不能把其他语言的示例方法名直接复制过来。

### 延伸理解 · 用早晚读走一遍

第一步由程序读网页并确认是不是正文。第二步让模型判断主题并提取文章证据。第三步由程序查证据是否真的位于所引段落；未匹配就转入待审，成功才写入知识库。这样模型临时返回错误格式时，不必重新请求整篇网页。

### 选择图结构的代价

必须明确每个节点交出什么、出错时回到哪里、重复执行是否会写入两份结果。图能让依赖关系更容易检查，却不会自动实现幂等和故障恢复。官方也提醒部分第三方集成可能不兼容。

## 原文全译（含图）

## 基于图的 Agent 工作流¶

ADK 中基于图的 Agent 工作流让你可以实现更精准的控制来构建 Agent，打造结合代码逻辑与 AI 推理能力的确定性流程。基于图的工作流允许你将 Agent 逻辑定义为由执行节点和边组成的图，将基于 AI 的 Agent 推理与确定性的工具及代码有机结合。


![Graph-based flight upgrade agent](https://adk.dev/assets/workflow-design.svg)


图 1. 一个用于航班升舱的基于图的 Agent 设计，结合了不同类型的工作流节点，包括函数（Function）、人工输入（human input）、工具（Tool）以及 LLM 能力。

预置的 ADK 模板工作流（如顺序 Agent）仅能在给定的 Agent 集合之间提供预定义的流程控制。你可以继续使用长提示词、工具来构建标准的 ADK Agent，并将它们用于基于图的工作流 Agent 中。当你需要更精确的控制时，工作流 Agent 图在任务路由和执行方式上能赋予你更高的灵活性。基于图的工作流具有以下优势：

- 定义精准逻辑：显式映射路由逻辑，以管理不同节点之间的流转。

- 实现复杂结构：构建支持分支和状态管理的 Agent 工作流。

- 无需 AI 即可运行函数链：调用 Agent 工具及自定义代码，而无需调用生成式 AI 模型。

- 增强可靠性：依托结构化的节点定义而非仅凭提示词，提高 Agent 的可预测性。

ADK 中的工作流风格

ADK 提供了三种互补的方式来编排多步骤任务：

- 基于图的工作流（本节）：包含节点和边且具有显式路由的声明式图 —— 最适合确定性、结构化的流程。

- 动态工作流：在代码中进行程序化编排（循环、条件判断、递归） —— 最适合控制流过于复杂或迭代过多而不适合静态图的场景。

- 预置工作流 Agent（顺序、并行、循环）：用于常见模式的更高层级构建块，无需自行组装图。

## 快速上手¶

本节介绍如何开始使用基于图的 Agent。以下示例展示了如何创建一个顺序执行的基于图的 Agent 工作流：首先生成一个城市名称，然后通过代码函数查询该城市的当前时间，最后由最终的 Agent 汇报该信息。

```
from google.adk import Agent
from google.adk import Workflow
from google.adk import Event
from pydantic import BaseModel

city_generator_agent = Agent(
    name="city_generator_agent",
    model="gemini-flash-latest",
    instruction="""Return the name of a random city.
      Return only the name, nothing else.""",
)

class CityTime(BaseModel):
    time_info: str  # time information
    city: str       # city name

def lookup_time_function(node_input: str):
    """Simulate returning the current time in the specified city."""
    return CityTime(time_info="10:10 AM", city=node_input)

city_report_agent = Agent(
    name="city_report_agent",
    model="gemini-flash-latest",
    input_schema=CityTime,
    instruction="""You receive a CityTime with time_info and city fields.
    Output a single line stating that it is that time in that city right
    now.""",
)

def completed_message_function(node_input: str):
    return Event(
        message=f"{node_input}\n WORKFLOW COMPLETED.",
    )

root_agent = Workflow(
    name="root_agent",
    edges=[
        ("START", city_generator_agent, lookup_time_function,
          city_report_agent, completed_message_function)
    ],
)
```

在 ADK TypeScript 中，`Workflow` 接收一个 `edges` 数组。每一行按顺序罗列出要运行的节点。`node()` 函数将一个普通函数、Agent、工具或另一个 `Workflow` 包装为一个图节点，并设置节点的名称及其 `inputSchema` 和 `outputSchema` 契约。Schema 可以是 Zod 对象或 genai Schema。每个节点的返回值都会作为下一个节点的输入传递，因此你无需显式写入会话状态（session state）。

```
import {
  createEvent,
  LlmAgent,
  node,
  NodeContext,
  Workflow,
} from '@google/adk';
import { z } from 'zod';

const cityGeneratorAgent = new LlmAgent({
  name: 'city_generator_agent',
  model: 'gemini-flash-latest',
  instruction: `Return the name of a random city.
      Return only the name, nothing else.`,
});

/** The structured payload handed from the lookup node to the report agent. */
const cityTimeSchema = z.object({
  timeInfo: z.string().describe('Time information.'),
  city: z.string().describe('City name.'),
});
type CityTime = z.infer<typeof cityTimeSchema>;

/** Simulates returning the current time in the specified city. */
function lookupTimeFunction(_ctx: NodeContext, nodeInput: string): CityTime {
  return { timeInfo: '10:10 AM', city: nodeInput.trim() };
}

const cityReportAgent = new LlmAgent({
  name: 'city_report_agent',
  model: 'gemini-flash-latest',
  instruction: `Output the following line:
    It is {CityTime.timeInfo} in {CityTime.city} right now.`,
});

function completedMessageFunction(_ctx: NodeContext, nodeInput: string) {
  return createEvent({
    content: {
      role: 'model',
      parts: [{ text: `${nodeInput}\n WORKFLOW COMPLETED.` }],
    },
  });
}

export const rootAgent = new Workflow({
  name: 'root_agent',
  edges: [
    [
      'START',
      cityGeneratorAgent,
      node(lookupTimeFunction, {
        name: 'lookup_time_function',
        outputSchema: cityTimeSchema,
      }),
      node(cityReportAgent, { inputSchema: cityTimeSchema }),
      node(completedMessageFunction, { name: 'completed_message_function' }),
    ],
  ],
});
```

在 ADK Go 中，顺序工作流使用图引擎实现：`workflow.NewFunctionNode` 包装每个步骤，`workflow.Chain` 则将各个节点串联成顺序的边切片（edges slice）。该框架会自动通过 `event.Output` 将每个节点带有类型的返回值传递给下一个节点 —— 无需写入会话状态。整个图被包装在 `workflowagent.New` 中，从而生成一个标准的 `agent.Agent`。

```
// cityTime holds the data passed from the lookup step to the report step.
type cityTime struct {
    City     string
    TimeInfo string
}

// newSequentialGetStarted builds a three-node sequential workflow using the
// v2 graph engine. Each node is a workflow.NewFunctionNode whose return value
// is automatically wrapped in session.Event.Output and forwarded to the next
// node as its typed input.
//
// This is the Go equivalent of the Python Workflow example:
//
//  root_agent = Workflow(
//      name="root_agent",
//      edges=[("START", city_generator_agent, lookup_time_function,
//               city_report_agent, completed_message_function)],
//  )
func newSequentialGetStarted() (agent.Agent, error) {
    // Step 1: return a city name. The string is set as event.Output and
    // becomes the typed input of the next node.
    cityGeneratorNode := workflow.NewFunctionNode("city_generator_agent",
        func(_ agent.Context, _ any) (string, error) {
            return "Tokyo", nil
        },
        workflow.NodeConfig{},
    )

    // Step 2: receive the city name and return structured time data.
    lookupTimeNode := workflow.NewFunctionNode("lookup_time_function",
        func(_ agent.Context, city string) (cityTime, error) {
            return cityTime{City: city, TimeInfo: "10:10 AM"}, nil
        },
        workflow.NodeConfig{},
    )

    // Step 3: receive the cityTime struct and produce the final report string.
    cityReportNode := workflow.NewFunctionNode("city_report_agent",
        func(_ agent.Context, ct cityTime) (string, error) {
            return fmt.Sprintf("It is %s in %s right now.\nWORKFLOW COMPLETED.",
                ct.TimeInfo, ct.City), nil
        },
        workflow.NodeConfig{},
    )

    // workflow.Chain wires START → cityGeneratorNode → lookupTimeNode → cityReportNode.
    // Data flows through event.Output: no session state writes needed.
    return workflowagent.New(workflowagent.Config{
        Name:        "root_agent",
        Description: "Sequential workflow: generate city → look up time → report.",
        Edges:       workflow.Chain(workflow.Start, cityGeneratorNode, lookupTimeNode, cityReportNode),
    })
}
```

在 ADK Java 中，`Workflow.builder()` 通过 `EdgesBuilder` lambda 表达式构建图，其中 `fromStart().chain(...)` 会按顺序连接各个节点。配置了 `.mode(AgentMode.SINGLE_TURN)` 的 `LlmAgent` 可以直接在图中使用。前一个节点的输出会成为该 Agent 的用户轮次（user turn）输入，而它的回复则成为该节点的输出，同样无需显式写入会话状态。`FunctionNodes.of(...)` 将每个代码步骤包装为一个类型化节点，并将类似于 `CityTime` 的 Record 对象转换为 JSON 传递给下一个节点。

```
import com.google.adk.agents.AgentMode;
import com.google.adk.agents.LlmAgent;
import com.google.adk.events.Event;
import com.google.adk.workflow.FunctionNodes;
import com.google.adk.workflow.Node;
import com.google.adk.workflow.Workflow;
import com.google.genai.types.Content;
import com.google.genai.types.Part;

public final class GetStarted {

  /** The structured payload handed from the lookup node to the report agent. */
  record CityTime(String time_info, String city) {}

  public static final Workflow ROOT_AGENT = create();

  private GetStarted() {}

  public static Workflow create() {
    LlmAgent cityGeneratorAgent =
        LlmAgent.builder()
            .name("city_generator_agent")
            .model("gemini-flash-latest")
            // Outputs the city name, which the next node takes as its input.
            .mode(AgentMode.SINGLE_TURN)
            .instruction(
                """
                Return the name of a random city.
                Return only the name, nothing else.
                """)
            .build();

    // Simulates returning the current time in the specified city.
    Node lookupTimeNode =
        FunctionNodes.of(
            "lookup_time_function",
            String.class,
            CityTime.class,
            (ctx, city) -> new CityTime("10:10 AM", city.trim()));

    LlmAgent cityReportAgent =
        LlmAgent.builder()
            .name("city_report_agent")
            .model("gemini-flash-latest")
            // Takes the CityTime as its user turn and outputs its answer.
            .mode(AgentMode.SINGLE_TURN)
            .instruction(
                """
                You receive a CityTime with time_info and city fields.
                Output a single line stating that it is that time in that city right now.
                """)
            .build();

    Node completedMessageNode =
        FunctionNodes.of(
            "completed_message_function",
            String.class,
            Event.class,
            (ctx, report) ->
                Event.builder()
                    .id(ctx.invocationContext().newUuid())
                    .content(
                        Content.builder()
                            .role("model")
                            .parts(Part.fromText(report + "\n WORKFLOW COMPLETED."))
                            .build())
                    .build());

    return Workflow.builder()
        .name("root_agent")
        .edges(
            g ->
                g.fromStart()
                    .chain(
                        cityGeneratorAgent,
                        lookupTimeNode,
                        cityReportAgent,
                        completedMessageNode))
        .build();
  }
}
```

在 ADK Kotlin 中，`workflow` 函数根据其代码块所声明的边来构建 `Workflow`，并且 `chain` 会按顺序连接 `Start` 及每个节点。`LlmAgent` 本身就是一个节点，而 `node` 则将函数包装为具有类型化输入和输出的节点。每个节点的输出都会作为输入传递给下一个节点；Agent 节点则会将其输入作为用户消息（user message）接收。

```kotlin
package com.google.adk.kt.examples.graphs.getstarted

import com.google.adk.kt.agents.Instruction
import com.google.adk.kt.agents.LlmAgent
import com.google.adk.kt.models.Gemini
import com.google.adk.kt.types.Content
import com.google.adk.kt.types.Role
import com.google.adk.kt.types.Schema
import com.google.adk.kt.types.Type
import com.google.adk.kt.workflow.Start
import com.google.adk.kt.workflow.emit
import com.google.adk.kt.workflow.node
import com.google.adk.kt.workflow.workflow

val cityGeneratorAgent =
    LlmAgent(
        name = "city_generator_agent",
        model = Gemini(name = "gemini-flash-latest"),
        instruction =
            Instruction(
                """
                Return the name of a random city.
                Return only the name, nothing else.
                """.trimIndent(),
            ),
    )

// 从查询节点传递给报告 Agent 的结构化载荷。
val cityTimeSchema =
    Schema(
        type = Type.OBJECT,
        properties =
            mapOf(
                "time_info" to Schema(type = Type.STRING, description = "Time information."),
                "city" to Schema(type = Type.STRING, description = "City name."),
            ),
        required = listOf("time_info", "city"),
    )

// 模拟返回指定城市的当前时间。
val lookupTimeFunction =
    node<String, Map<String, String>>(
        name = "lookup_time_function",
        outputSchema = cityTimeSchema,
    ) { _, nodeInput ->
        mapOf("time_info" to "10:10 AM", "city" to nodeInput.trim())
    }

// 查询结果作为该 Agent 的输入传入，格式为 JSON 文本。
val cityReportAgent =
    LlmAgent(
        name = "city_report_agent",
        model = Gemini(name = "gemini-flash-latest"),
        inputSchema = cityTimeSchema,
        instruction =
            Instruction(
                """
                Output the following line, using the time_info and city from the input:
                It is <time_info> in <city> right now.
                """.trimIndent(),
            ),
    )

val completedMessageFunction =
    node<String, Unit>("completed_message_function") { _, nodeInput ->
        emit(Content.fromText(Role.MODEL, "$nodeInput\n WORKFLOW COMPLETED."))
    }

val rootAgent =
    workflow("root_agent") {
        chain(
            Start,
            cityGeneratorAgent,
            lookupTimeFunction,
            cityReportAgent,
            completedMessageFunction,
        )
    }
```

该示例代码展示了如何组装一个简单的顺序工作流，并在 Agent 处理与代码执行之间交替进行。虽然你也可以通过单个 Agent 搭配更长的提示词和工具调用（Tool Call）来完成这些步骤，但基于图的方法能让你对任务的执行顺序以及每个步骤输出的数据拥有精确的控制权。

有关基于图的工作流中数据处理的更多信息，请参阅“基于工作流节点与 Agent 的数据处理”。

## 使用图构建处理流程¶

你可以使用基于提示词的 Agent，通过 ADK Agent 的 `instructions` 字段定义包含任务与步骤描述的多步流程。然而，随着你的指令和流程变得越来越长、越来越复杂，要确保 Agent 严格遵循每一个步骤和准则就会变得更加困难，且可靠性也会降低。

与基于提示词的 Agent 相比，基于图的工作流 Agent 具有显著的优势：它允许你在代码中明确定义整个处理工作流。借助基于图的 Agent 工作流，流程中的每个步骤都可以定义为图中的一个执行节点（Node），且每个节点都可以是 AI Agent、工具（Tool）或你编写的程序代码。下图展示了一个简单的基于提示词的 Agent 是如何转化为工作流 Agent 图的：


![Prompt-based agent to graph-based workflow](https://adk.dev/assets/prompts-to-graphs.svg)


图 2. 转换为基于图的工作流的基于提示词的 Agent 指令结构。

从基于提示词的 Agent 迁移到基于图的工作流 Agent，使你能够显式拆解流程中的任务，从而定义出明确的执行流。一旦完成定义，Agent 应用程序就会沿着图中的步骤运行，并根据需要在非确定性的 AI 驱动型 Agent 与确定性的代码之间无缝切换。

以下代码示例展示了如何将图 2 中的工作流图转换为基于图的 Agent：

```python
process_message = Agent(
    name="process_message",
    model="gemini-flash-latest",
    instruction="""Classify user message into either "BUG", "CUSTOMER_SUPPORT",
      or "LOGISTICS". If you think a message applies to more than one category,
      reply with a comma separated list of categories.
   """,
)

def router(node_input: str):
    routes = node_input.split(",")
    routes = [route.strip() for route in routes]
    return Event(route=routes)

def response_1_bug():
    return Event(message="Handling bug...")

def response_2_support():
    return Event(message="Handling customer support...")

def response_3_logistics():
    return Event(message="Handling logistics...")

root_agent = Workflow(
   name="routing_workflow",
   edges=[
       ("START", process_message, router),
       ( router,
           {
               "BUG": response_1_bug,
               "CUSTOMER_SUPPORT": response_2_support,
               "LOGISTICS": response_3_logistics,
           }
       )
   ],
)
```

在 ADK TypeScript 中，路由节点（router node）会返回一个携带 `route` 值的事件，该事件通过 `createEvent({route})` 创建。第二行边（edge row）将每个路由值映射到处理它的节点。将 `route` 设置为数组会分发到每一个匹配的分支，这使得本例中的分类器可以返回多个类别。`DEFAULT_ROUTE` 配置则用于捕获未匹配到任何分支的值。

```typescript
import {
  createEvent,
  DEFAULT_ROUTE,
  LlmAgent,
  node,
  NodeContext,
  Workflow,
} from '@google/adk';

/** 该图包含对应边的路由列表。 */
const ROUTES = ['BUG', 'CUSTOMER_SUPPORT', 'LOGISTICS'] as const;

const processMessage = new LlmAgent({
  name: 'process_message',
  model: 'gemini-flash-latest',
  instruction: `Classify user message into either "BUG", "CUSTOMER_SUPPORT",
      or "LOGISTICS". If you think a message applies to more than one category,
      reply with a comma separated list of categories.
      Reply with the categories only, nothing else.`,
});

const router = node(
  (_ctx: NodeContext, nodeInput: string) => {
    const text = String(nodeInput).toUpperCase();
    const matched = ROUTES.filter((route) =>
      new RegExp(`\\b${route}\\b`).test(text),
    );
    return createEvent({ route: matched.length > 0 ? matched : DEFAULT_ROUTE });
  },
  { name: 'router' },
);

/** 发出一条面向用户的消息：携带 `content`，不带 `output`。 */
const message = (text: string) =>
  createEvent({ content: { role: 'model', parts: [{ text }] } });

const response1Bug = node(() => message('Handling bug...'), {
  name: 'response_1_bug',
});
const response2Support = node(() => message('Handling customer support...'), {
  name: 'response_2_support',
});
const response3Logistics = node(() => message('Handling logistics...'), {
  name: 'response_3_logistics',
});
const responseUnknown = node(
  (_ctx: NodeContext, nodeInput: string) =>
    message(`Could not classify that (classifier said: ${nodeInput}).`),
  { name: 'response_unknown' },
);

export const rootAgent = new Workflow({
  name: 'routing_workflow',
  edges: [
    ['START', processMessage, router],
    [
      router,
      {
        BUG: response1Bug,
        CUSTOMER_SUPPORT: response2Support,
        LOGISTICS: response3Logistics,
        [DEFAULT_ROUTE]: responseUnknown,
      },
    ],
  ],
});
```

在 ADK Go 中，条件路由使用 `workflow.NewEmittingFunctionNode` 来设置 `event.Routes`，并使用 `workflow.StringRoute` 边分发给匹配的处理节点 —— 这与 Python 中的 router 函数和字典分发直接等价。`workflow.Concat` 将顺序链与条件边合并为一个单独的边切片，并传递给 `workflowagent.New`。

```go
// classifyMessage 是路由节点。它通过发射 ev.Routes 来选择要沿用的分支
// —— 这相当于 Python 中的：
//
//  def router(node_input: str):
//      return Event(route=["BUG"])
func classifyMessage(ctx agent.Context, msg string, emit func(*session.Event) error) (any, error) {
    // 在真实工作流中，此步骤会调用 LLM；这里我们按关键字进行分类。
    category := "LOGISTICS"
    lower := strings.ToLower(msg)
    switch {
    case strings.Contains(lower, "bug") || strings.Contains(lower, "error"):
        category = "BUG"
    case strings.Contains(lower, "help") || strings.Contains(lower, "support"):
        category = "CUSTOMER_SUPPORT"
    }

    ev := session.NewEvent(ctx, ctx.InvocationID())
    ev.Routes = []string{category} // 驱动边分发
    ev.Output = msg                // 将原始消息转发给选定的处理程序
    if err := emit(ev); err != nil {
        return nil, err
    }
    return nil, nil // nil 用于抑制自动生成的终止事件
}

// newProcessPipeline 使用 v2 图引擎构建了一个“分类 + 条件路由”工作流。
// 发射节点 classifyMessage 设置 ev.Routes，
// 图引擎则通过 workflow.StringRoute 将其分发给匹配的处理节点。
//
// 这相当于 Python Workflow 示例：
//
//  root_agent = Workflow(
//      name="routing_workflow",
//      edges=[
//          ("START", process_message, router),
//          (router, {
//              "BUG": response_1_bug,
//              "CUSTOMER_SUPPORT": response_2_support,
//              "LOGISTICS": response_3_logistics,
//          }),
//      ],
//  )
func newProcessPipeline() (agent.Agent, error) {
    classifyNode := workflow.NewEmittingFunctionNode(
        "process_message", classifyMessage, workflow.NodeConfig{},
    )

    bugNode := workflow.NewFunctionNode("response_1_bug",
        func(_ agent.Context, _ any) (string, error) {
            return "Handling bug...", nil
        },
        workflow.NodeConfig{},
    )

    supportNode := workflow.NewFunctionNode("response_2_support",
        func(_ agent.Context, _ any) (string, error) {
            return "Handling customer support...", nil
        },
        workflow.NodeConfig{},
    )

    logisticsNode := workflow.NewFunctionNode("response_3_logistics",
        func(_ agent.Context, _ any) (string, error) {
            return "Handling logistics...", nil
        },
        workflow.NodeConfig{},
    )

    // workflow.Concat 将顺序链与条件边进行合并。
    // 每条 workflow.Edge 都携带一个 workflow.StringRoute 匹配器，
    // 引擎会拿它与 classifyNode 发射的 ev.Routes 进行校验。
    edges := workflow.Concat(
        workflow.Chain(workflow.Start, classifyNode),
        []workflow.Edge{
            {From: classifyNode, To: bugNode, Route: workflow.StringRoute("BUG")},
            {From: classifyNode, To: supportNode, Route: workflow.StringRoute("CUSTOMER_SUPPORT")},
            {From: classifyNode, To: logisticsNode, Route: workflow.StringRoute("LOGISTICS")},
        },
    )

    return workflowagent.New(workflowagent.Config{
        Name:        "routing_workflow",
        Description: "Classifies a message and routes it to the appropriate handler.",
        Edges:       edges,
    })
}
```

在 ADK Java 中，`FunctionNodes.of(...)` 路由节点通过使用包含 `Route.Tag` 值的列表调用 `Context.routes(...)` 来选择出向分支，而 `EdgesBuilder` 上的 `route(r -> ...)` 则通过 `r.on(...).then(...)` 将每个路由值映射到其对应的处理节点。选择多个路由将分发到每一个匹配的分支，这使得 `SINGLE_TURN` 分类器能够返回多个类别。

```java
import com.google.adk.agents.AgentMode;
import com.google.adk.agents.LlmAgent;
import com.google.adk.events.Event;
import com.google.adk.workflow.FunctionNodes;
import com.google.adk.workflow.Node;
import com.google.adk.workflow.Route;
import com.google.adk.workflow.Workflow;
import com.google.genai.types.Content;
import com.google.genai.types.Part;
import java.util.Arrays;

public final class ProcessPipeline {

  public static final Workflow ROOT_AGENT = create();

  private ProcessPipeline() {}

  public static Workflow create() {
    LlmAgent processMessage =
        LlmAgent.builder()
            .name("process_message")
            .model("gemini-flash-latest")
            // 输出其分类结果，由路由器将其转换为路由分支。
            .mode(AgentMode.SINGLE_TURN)
            .instruction(
                """
                Classify user message into either "BUG", "CUSTOMER_SUPPORT",
                or "LOGISTICS". If you think a message applies to more than one category,
                reply with a comma separated list of categories.
                """)
            .build();

    // 为每个分类发射一条路由；多条路由将并行运行多个处理器。
    Node router =
        FunctionNodes.of(
            "router",
            String.class,
            Void.class,
            (ctx, categories) -> {
              ctx.routes(
                  Arrays.stream(categories.split(","))
                      .map(String::trim)
                      .filter(category -> !category.isEmpty())
                      .<Route>map(Route.Tag::new)
                      .toList());
              return null;
            });

    return Workflow.builder()
        .name("routing_workflow")
        .edges(
            g ->
                g.fromStart()
                    .chain(processMessage, router)
                    .route(
                        r -> {
                          r.on("BUG").then(messageNode("response_1_bug", "Handling bug..."));
                          r.on("CUSTOMER_SUPPORT")
                              .then(
                                  messageNode(
                                      "response_2_support", "Handling customer support..."));
                          r.on("LOGISTICS")
                              .then(messageNode("response_3_logistics", "Handling logistics..."));
                        }))
        .build();
  }

  /** 返回向用户发送 {@code text} 的节点。 */
  private static Node messageNode(String name, String text) {
    return FunctionNodes.of(
        name,
        Object.class,
        Event.class,
        (ctx, unused) ->
            Event.builder()
                .id(ctx.invocationContext().newUuid())
                .content(Content.builder().role("model").parts(Part.fromText(text)).build())
                .build());
  }
}
```

在 ADK Kotlin 中，路由器节点通过设置 `context.routes` 来选择其出边（outgoing edges），而 `route { }` 块则将每个路由值映射到处理该分支的节点。设置多个路由会触发运行所有匹配的分支，这使得本例中的分类器能够返回多个类别。

```kotlin
package com.google.adk.kt.examples.graphs.index.processpipeline

import com.google.adk.kt.agents.Instruction
import com.google.adk.kt.agents.LlmAgent
import com.google.adk.kt.models.Gemini
import com.google.adk.kt.types.Content
import com.google.adk.kt.types.Role
import com.google.adk.kt.workflow.Route
import com.google.adk.kt.workflow.Start
import com.google.adk.kt.workflow.emit
import com.google.adk.kt.workflow.node
import com.google.adk.kt.workflow.workflow

val processMessage =
    LlmAgent(
        name = "process_message",
        model = Gemini(name = "gemini-flash-latest"),
        instruction =
            Instruction(
                """
                Classify user message into either "BUG", "CUSTOMER_SUPPORT",
                or "LOGISTICS". If you think a message applies to more than one category,
                reply with a comma separated list of categories.
                """.trimIndent(),
            ),
    )

val router =
    node<String, Unit>("router") { context, nodeInput ->
        context.routes = nodeInput.split(",").map { Route.Tag(it.trim()) }
    }

val response1Bug =
    node<Any?, Unit>("response_1_bug") { _, _ ->
        emit(Content.fromText(Role.MODEL, "Handling bug..."))
    }

val response2Support =
    node<Any?, Unit>("response_2_support") { _, _ ->
        emit(Content.fromText(Role.MODEL, "Handling customer support..."))
    }

val response3Logistics =
    node<Any?, Unit>("response_3_logistics") { _, _ ->
        emit(Content.fromText(Role.MODEL, "Handling logistics..."))
    }

val rootAgent =
    workflow("routing_workflow") {
        chain(Start, processMessage, router)
        router.route {
            "BUG" then response1Bug
            "CUSTOMER_SUPPORT" then response2Support
            "LOGISTICS" then response3Logistics
        }
    }
```

该示例代码展示了如何通过编排一系列 Agent 来定义包含节点间路由图，这些节点是离散的任务，可以包含 Agent、工具（Tools）、自定义代码、乃至其他工作流 Agent。有关构建高级流水线的更多信息，请参阅《为工作流 Agent 构建图路由》。

适用于所有 Agent 的全局指令

使用 App 上的 `GlobalInstructionPlugin`（Python、TypeScript、Java）或 Agent 上的 `GlobalInstruction` 参数（Go），可在整个工作流中应用一致的规则。

## 已知局限性¶

基于图的工作流存在一些已知局限性。它们与以下 ADK 功能不兼容：

- 集成（Integrations）：部分第三方集成可能无法与基于图的工作流兼容。

Go：图工作流 API

ADK Go 中的 `workflow` 包与 Python 的 `Workflow` 类完全等价。使用 `workflow.NewFunctionNode` 和 `workflow.NewAgentNode` 定义节点，使用 `workflow.Chain` 或带 `[]workflow.Edge` 的 `workflow.Concat` 连接它们，并使用 `workflowagent.New` 将图封装为可运行的 Agent。条件路由使用与 `event.Routes` 匹配的 `workflow.StringRoute`、`workflow.IntRoute` 或 `workflow.BoolRoute`。扇入（Fan-in）合并则由 `workflow.NewJoinNode` 处理。

## 下一步¶

有关高级路由模式及扇出（Fan-out）/ 合并（Join）的示例，请参阅《为工作流 Agent 构建图路由》。有关预构建的高阶替代方案（顺序、并行、循环），请参阅《预构建工作流 Agent》。

## 关联面试问题

[Q18 · 工作流（Workflow）和自主 Agent 怎么选型？怎么防止 Agent 死循环？](../面试/Q18.md)

[Q20 · Function Calling（函数调用）的底层交互流程是怎样的？工具报错了怎么让模型自愈？](../面试/Q20.md)

[Q22 · ReAct 和 Plan-and-Execute（先规划后执行）两种 Agent 范式怎么选？](../面试/Q22.md)

[Q26 · 如何把用户自然语言中的多步约束传给工具，确保不漏掉隐含条件或发生越权？](../面试/Q26.md)

[Q27 · Spring AI 调用工具时，模型和 Java 应用各负责什么？写操作超时怎么防重？](../面试/Q27.md)

[Q28 · 线上用户反馈聊天请求很慢，Java 后端如何分阶段精准定位耗时？](../面试/Q28.md)

[Q38 · 从零设计一个 AI 新闻或知识库去重服务，唯一键怎么选？怎么识别同事件不同媒体报道？](../面试/Q38.md)

[Q41 · 一个复杂 Agent 需要同时查三个外部系统再汇总，Java 并发编排怎么保证可控与容错？](../面试/Q41.md)

[Q62 · 【白板系统设计】设计一个接入公司内部多个系统（查订单、退改签、发工单）的客服 Agent](../面试/Q62.md)

[返回索引](../索引.md)
