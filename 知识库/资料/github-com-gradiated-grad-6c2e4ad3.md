# Grad：基于线上追踪数据训练低成本小模型的后训练技术栈

2026-12-15 01:25 · 前沿视野 · 人工智能与开发工具 · 值得观察

[Hacker News · 社区精选](https://github.com/gradiated/grad) · [对照资料](https://news.ycombinator.com/item?id=50893397)

开源框架 Grad 允许开发者直接提取生产环境的链路追踪数据，通过预置配方或交互式训练接口，将 100M 至 27B 参数量的小模型微调为高性价比的专用工具。这种架构能将模型调用成本与延迟降至前沿闭源模型的数百分之一，同时支持本地 CPU 调试、Kubernetes 自建私有化或云端托管部署。

项目目前处于活跃开发的公测（Beta）阶段，CLI 参数与 API 仍可能变动；若在无 GPU 环境下强行本地训练较大模型，执行速度会显著变慢。

## 中文精读

gemini-3.8-flash · low

### 痛点与定位：用小模型替代昂贵的前沿模型

在模型路由、安全审核、决策判断及向量检索等特定任务中，直接调用顶级前沿模型的成本和延迟极其高昂。Grad 的核心思路是将生产环境的调用轨迹（traces）直接转化为参数量在 100M 至 27B 的专用小模型。作者指出，在注入合适上下文的情况下，小模型的表现不仅能超越通用模型，还能带来 100 到 1000 倍的成本优势。它提供全套 CLI 与训练配方，帮助开发者打通从数据抓取、后训练到部署的全流程。

### 极简工作流：从数据导入、成本预估到训练部署

开发者可通过安装 CLI 快速上手，支持从 Hugging Face 或 Langfuse、Braintrust 等链路追踪平台导入数据。以训练尤达（Yoda）语气聊天为例，用户可在正式训练前运行 --plan 预估参数与费用，该用例预计仅耗费约 0.02 美元。随后利用 SFT 配方对 0.8B 的 Qwen 3.5 运行 2 轮迭代，并在终端实时监测 loss 下降。训练完成后，开发者既能一键托管部署，也能下载 LoRA 适配器权重并挂载至 vLLM 或 SGLang 框架中自建推理服务。

### 预置配方系统：涵盖路由、决策与前沿微调机制

配方（Recipes）针对常见工程场景预设了稳健的默认超参数，同时也允许人工或 AI Agent 自定义。目前框架支持挑选高性价比候选的 RouterRecipe、给出校准化分类判断的 DecisionModelRecipe，以及标准的监督微调 SFTRecipe。此外，后续规划及正在实现的配方还包括偏好对齐的 DPORecipe、基于规则验证的 GRPORecipe、替换超长前置提示词的 CartridgeRecipe，以及面向密集检索与蒸馏的专用配方。

### 交互式训练 API：本地环境与云端算力的解耦设计

当托管配方无法满足高度定制的强化学习（RL）流程时，系统开放了 Trainer API。该机制把数据读取、环境仿真等逻辑保留在开发者的本地机器或常规算力上，而将耗费算力的权重反向传播及优化更新托管至云端 GPU。Grad 还在论文库中复现了主流强化学习与蒸馏算法，包括通过组内优势强化样本的 GRPO、平衡少见标记概率的 DAPO、校正长文本长度惩罚的 Dr. GRPO，以及引导模型自主推理的 SDFT 等。

### 架构解耦与跨语言支持：自托管依赖与多端 SDK

为保障数据隐私，私有化部署版本可将全部提示词、链路日志和权重完全留在企业自身的内网环境中。系统仅依赖 Postgres、S3 和 Redis 三项基础外部组件，便于在 Kubernetes 集群中以 Helm 部署。在本地开发时，CLI 自带包含微型 CPU 测试模型与 Web 游乐场的沙盒环境。同时，作者提供了 Python、TypeScript、Go 和 Rust 官方 SDK，使开发团队可直接将自动化训练流程嵌入现有的 CI/CD 或后端系统。

### 延伸理解 · 非原文结论

这种将复杂前向与后向更新移至云端、训练控制保留在本地轻量环境中的模式，大幅削弱了工程团队自建大规模分布式 GPU 训练基础设施的门槛。

## 原文全译（含图）

### 将线上追踪（Traces）数据转化为专精单一任务的小模型。


![Coverage](https://camo.githubusercontent.com/00f76cb2692590f77c2be7e148197d615cc5a6e7212c3a06ff86fc5cb4a61909/68747470733a2f2f636f6465636f762e696f2f67682f4772616469617465642f677261642f67726170682f62616467652e737667)



![License: MIT](https://camo.githubusercontent.com/3f66e5c1e948d61ed1824c4de00ca0cfdf12d13a6e274045433807519130c96e/68747470733a2f2f696d672e736869656c64732e696f2f62616467652f6c6963656e73652d4d49542d626c75652e737667)



![Docs](https://camo.githubusercontent.com/5eb71507cf03e6e53e9933ed1eb17a39fd91cfdd75ca021db16cce0473c96a33/68747470733a2f2f696d672e736869656c64732e696f2f62616467652f646f63732d6772616469617465642e636f6d2d6262356231362e737667)



![SDKs: Python, TypeScript, Go, Rust](https://camo.githubusercontent.com/b9eaa1fd0c647c88e6ebd1917b0c429dd14de8c1e7b81e35e55d564cdec5f678/68747470733a2f2f696d672e736869656c64732e696f2f62616467652f53444b732d507974686f6e25323025433225423725323054797065536372697074253230254332254237253230476f253230254332254237253230527573742d3231316431372e737667)



![Self-host: Postgres + S3](https://camo.githubusercontent.com/58955008476b2ef5d5f736b2c20e4140c1e79b568635425e26f4a0ea92b2e03f/68747470733a2f2f696d672e736869656c64732e696f2f62616467652f73656c662d2d686f73742d506f73746772657325323025324225323053332d3333363739312e737667)



![Discord](https://camo.githubusercontent.com/fcab5c90143fb98277b6886c26ac08423d0137632f95044c714b02db5f573b55/68747470733a2f2f696d672e736869656c64732e696f2f62616467652f446973636f72642d6a6f696e253230746865253230636f6d6d756e6974792d3538363546322e7376673f6c6f676f3d646973636f7264266c6f676f436f6c6f723d7768697465)


文档 · 快速入门 · 配方（Recipes） · 训练器与强化学习（Trainers & RL） · 私有化部署


![grad quickstart demo: train with live loss curve and deploy](https://github.com/Gradiated/grad/raw/main/docs/assets/demo.gif)


grad 是一个用于构建特定任务专用模型的开源后训练（post-training）技术栈。

在匹配的上下文中训练的小模型（参数量在 100M 至 27B 之间），其表现能超越 Astra / Fable，而成本和延迟仅为其极小一部分，通常能便宜 100 到 1000 倍。这让你可以将它们用于那些前沿大模型因成本过高或延迟过大而无法落地的生产场景——例如模型路由（model-routing）、安全分类器、决策模型或嵌入（embeddings）。

grad 让这些模型的训练和部署变得轻而易举。它提供了一套用于管理训练任务的 CLI，以及可直接应用于生产数据、将其转化为实用模型的配方（recipes）。

你可以在本地运行（grad local），在 Kubernetes 上进行私有化部署，或者使用托管的 Gradiated 服务。数据归你所有，模型也完全属于你，你可以自行部署提供服务，也可以交由我们代为托管。

公测说明：grad 正在积极开发中，目前处于公测（Beta）阶段。API、CLI 参数和配方可能会在版本更迭中发生变化。如果你遇到 Bug 或有任何反馈，欢迎提交 Issue。

## 快速入门

本快速入门将指导你使用 grad 训练一个小模型。更倾向于在本地运行？请参阅本地开发指南——或参阅私有化部署指南以在你的 Kubernetes 集群中进行配置。

### 1. 安装 CLI

```
brew install gradiated/tap/grad
```

### 2. 登录

```
grad login
```

在 SSH 环境或容器中请使用 `grad login --device`。

### 3. 导入数据集

```
grad datasets import hf gradiated/yoda --split train
```

让我们拉取一些尤达大师（Yoda）的对话数据来进行训练。学无止境，你的模型亦然。你也可以通过 Langfuse、Braintrust 或 PostHog 等集成导入自己的数据。

### 4. 预览训练成本

```
grad train --plan \
  --dataset yoda --name yoda --recipe sft \
  --model qwen/qwen3.5-0.8b --batch-size 8 --epochs 2 --thinking off
```

本次训练任务将使用 SFT（监督微调）配方，我们将训练一个 0.8B 参数量的 Qwen 3.5 模型，让它像尤达一样说话。

`--plan` 参数会为你展示本次运行的配置详情（学习率、训练数据规模、预估成本等）。本次运行将花费约 0.02 美元，可直接从你的免费额度中抵扣。

### 5. 训练你的模型

在终端中启动训练任务，并观察损失值（loss）下降：

```
grad train \
  --dataset yoda --name yoda --recipe sft \
  --model qwen/qwen3.5-0.8b --batch-size 8 --epochs 2 --thinking off \
  --max-cost-usd 1 --wait
```

▶ 观看完整演示


![grad train live view: loss curve dropping during an SFT run. Click to watch the full demo GIF](https://github.com/Gradiated/grad/raw/main/docs/assets/train-loss.png)


### 6. 部署或下载你的模型

部署模型：

```
grad deploy yoda@latest
```

或者下载 LoRA 适配器权重，使用 vLLM 或 SGLang 在你自己的 GPU 上提供服务：

```
grad artifacts download yoda@latest --output ./yoda
vllm serve Qwen/Qwen3.5-0.8B --enable-lora --lora-modules yoda=./yoda
```

使用 SDK 在 CI 中实现训练自动化，或将其作为后台任务运行：

#### Python

```python
import os
from grad import Grad
from grad.recipes import SFTRecipe

client = Grad(api_key=os.environ["GRADIATED_API_KEY"])

dataset = client.datasets.from_hf(
    "gradiated/yoda",
    split="train",
)

recipe = SFTRecipe(model="qwen/qwen3.5-0.8b", batch_size=8, epochs=2, thinking="off")
print(client.runs.plan(dataset=dataset, name="yoda", recipe=recipe))

run = client.runs.create(dataset=dataset, name="yoda", recipe=recipe, max_cost_usd=0.05).wait()
run.download("./yoda", format="files")
```

#### TypeScript

```typescript
import { Grad, recipes } from "@gradiated/grad";

const grad = new Grad({ apiKey: process.env.GRADIATED_API_KEY });

const dataset = await grad.datasets.fromHf("gradiated/yoda", {
  split: "train",
});

const params = {
  dataset,
  name: "yoda",
  recipe: recipes.sft({ model: "qwen/qwen3.5-0.8b", batchSize: 8, epochs: 2, thinking: "off" }),
  maxCostUsd: 0.05,
};

console.log(await grad.runs.plan(params));

const run = await grad.runs.create(params).wait();
await run.download("./yoda", { extract: true });
```

#### Go

```go
client := grad.NewClient(grad.WithAPIKey(os.Getenv("GRADIATED_API_KEY")))

dataset, _ := client.Datasets.FromHF(ctx, "gradiated/yoda", grad.HFOptions{
	Split: "train",
})

params := grad.RunParams{
	Dataset:    dataset,
	Name:       "yoda",
	Recipe:     grad.SFTRecipe{Common: grad.Common{Model: "qwen/qwen3.5-0.8b", BatchSize: 8, Epochs: 2}},
	MaxCostUSD: 0.05,
}

plan, _ := client.Runs.Plan(ctx, params)
fmt.Println(plan)

run, _ := client.Runs.Create(ctx, params).Wait(ctx)
_, _ = run.Download(ctx, "./yoda", grad.Extract())
```

#### Rust

```rust
use grad::{Client, CreateOptions, DownloadOptions, PlanRunRequest, RecipeKind, RecipeSpec, WaitOptions};

let client = Client::builder().api_key(std::env::var("GRADIATED_API_KEY")?).build()?;

let recipe = RecipeSpec::new(RecipeKind::Sft).model("qwen/qwen3.5-0.8b");
let req = PlanRunRequest::new("yoda", "yoda", recipe).max_cost_usd(0.05);
println!("~${:.2}", client.runs().plan(&req).await?.estimated_cost_usd);

let run = client.runs().create(&req, &CreateOptions::default()).await?;
client.runs().wait(&run.id, &WaitOptions::default()).await?;

client.artifacts().download("yoda@latest", &DownloadOptions::extract("./yoda")).await?;
```

## 配方（Recipes）

配方允许你针对常见场景直接使用预定义的训练配置，比如训练路由模型、决策模型或运行强化学习（RL）。

我们在这些配方的默认参数上倾注了大量心血，确保它们在不同数据集上都能表现稳健，但一切参数依然支持由你或 Agent 自由配置。

你可以从 .jsonl/.parquet、Hugging Face 或线上实时追踪源（Langfuse、LangSmith、Braintrust、PostHog）导入数据。

| 配方 | 训练目标 | 输入数据 |
| --- | --- | --- |
| RouterRecipe | 选出满足质量要求的最经济模型 | 提示词 + 评分，或裁判模型（Judge） |
| DecisionModelRecipe | 对结构化 SystemOne 问题给出校准后的回答（已适配 grad deploy） | 状态 + 问题 + 期望输出（expected_output） |
| SFTRecipe | 监督微调 LoRA | 对话消息或提示词 + 补全内容（completion） |
| DPORecipe（即将推出） | 基于偏好对齐的 LoRA | 提示词 + 偏好样本（chosen） + 拒绝样本（rejected） |
| GRPORecipe（即将推出） | 带有确定性验证器的可验证强化学习（RL） | 提示词 + 期望输出 |
| CartridgeRecipe（即将推出） | 替代长系统提示词的 PrefixKV 盒芯（cartridge） | 静态上下文 + 提示词 |
| EmbeddingRecipe（即将推出） | 针对特定领域微调的稠密检索编码器 | 查询（query） + 正例（+ 负例） |
| DistillRecipe（即将推出） | 由较大教师模型蒸馏训练出的小型 LoRA 学生模型 | 提示词 + 教师模型 |

### 基于本地追踪数据训练路由模型

示例支持数据追踪中包含成本和质量评分。此示例预估了训练路由模型的成本，然后向当前活跃配置文件提交了一个预算上限为 20 美元的运行任务。

```python
from grad import Grad
from grad.recipes import RouterRecipe

client = Grad()
dataset = client.datasets.push("support-prod", "./examples/support_traces.jsonl")
recipe = RouterRecipe(rubric="resolved")
print(client.runs.plan(dataset=dataset, name="support-router", recipe=recipe))
run = client.runs.create(
    dataset=dataset, name="support-router", recipe=recipe, max_cost_usd=20
).wait()
print(run.eval_report)
```

## 交互式训练器与强化学习（RL）

当托管配方不够灵活时，你可以通过 Trainer API 自行驱动自定义训练循环。

这将工作拆分为两个部分：训练循环、数据加载及任何环境代码均在你的笔记本电脑或本地算力上运行，而权重更新则在云端 GPU 上执行——因此你无需自行维护复杂的训练基础设施即可执行训练任务。

以下是使用 Python SDK 构建的简单训练循环：

```python
import os
from grad import Grad, losses, optim

client = Grad(api_key=os.environ["GRADIATED_API_KEY"])

with client.trainers.create(model="qwen/qwen3.5-0.8b", max_cost_usd=20) as trainer:
    fb = trainer.forward_backward(batch, loss=losses.CrossEntropy())
    trainer.optim_step(optim.AdamW(lr="auto"))
    print(fb.result().loss)
    artifact = trainer.export("my-lora").result().artifact
```

所有 SDK 均支持此功能，因此你可以使用自己熟悉的语言在自有后端或 CI 中运行训练循环。

我们已经使用 Trainer API 为你实现了多种主流训练方法：

- GRPO：针对同一问题生成多个答案，并强化那些得分高于群体平均水平的回答。

- DAPO：在结果好坏参半的问题上进行训练，并为有潜力的高价值罕见 token 赋予更大的概率提升空间。

- Dr. GRPO：防止长文本错误因 token 数量摊薄而受到更轻的单 token 惩罚。

- GKD：学生模型自行生成回答，并在每一步学习教师模型接下来会预测的内容。

- SDFT：利用能看到参考范例的自身模型版本作为教师，帮助模型学会独立作答。

欲了解更多内容，请查阅论文库。

## 本地训练

安装 Grad 发行版。Rust CLI 中内置了训练规划器以及 Python 训练器源码。Grad 会优先复用现有的 uv。在 Linux 和 macOS（x86-64 或 arm64）上，它会在必要时下载经过校验和比对的副本，然后为所选设备缓存 Python 及相关依赖。直接运行（Direct run）无需登录，亦无需 Docker、Node.js 或 Grad 服务端。

使用 `grad train --local`（亦可写作 `--direct`）搭配 `--plan`，可查看所选设备、记录数、步数以及云端预估信息。添加 `--json` 可读取 `data.device`。Grad 会自动检测单个本地设备。也可以通过 `--device cpu`、`--device mps`、`--device cuda:0` 或 `--device rocm:0` 进行显式指定。该参数优先级高于 `GRAD_TRAINER_DEVICE`，并在设备不可用时报错。GPU 序号遵循运行时的可见设备顺序。启动训练任务时请保持相同的配置选项。

若要在受支持的 CUDA GPU 上执行 SFT，添加 `--qlora` 即可在冻结的 4-bit NF4 基座模型上训练 LoRA 适配器。这需要相应的 CUDA 依赖项和兼容的模型。在此模式下，Grad 会忽略未经校准的显存预估。针对云端训练，请使用带有已注册数据集和云端登录状态的 `grad train --cloud`。云端会自动分配硬件并预估耗时与成本。切换执行目标并不会自动上传本地文件，须先显式将其导入到目标工作空间中。

可以使用随机初始化的微型测试模型尝试一次完整的训练和导出流程。该模型的输出仅用于验证流水线连通性。

```
echo '{"messages":[{"role":"user","content":"Hi"},{"role":"assistant","content":"Hello"}]}' > demo.jsonl
grad datasets inspect demo.jsonl
grad datasets validate demo.jsonl --recipe sft --model test/tiny-qwen3
grad datasets preview demo.jsonl --model test/tiny-qwen3 --limit 1
grad train --local --dataset demo.jsonl --recipe sft --name demo --model test/tiny-qwen3 --plan
grad train --local --dataset demo.jsonl --recipe sft --name demo --model test/tiny-qwen3 --export peft_dir
```

可以传入 Grad 格式记录的 JSONL 文件，或传入 `hf://owner/dataset@revision` 以使用默认配置的 train 数据切片（split）。数据记录必须能够完整载入内存。服务端数据标注、检查点（checkpoint）评测任务和云端预算控制需要通过排队任务（queued run）执行。计划中会输出云端预估数据以供对比。直接本地训练不会产生任何 Grad 费用。

训练器在启动前会打印运行目录。如果任务中断，只需在原命令后加上 `--resume .grad/runs/<run-id>` 重新执行即可。Grad 会核对解析后的配置和有序记录，然后从最近一次完整的检查点开始启动新的运行任务。原始运行记录将完好保留。规范打包构件（canonical bundle）成功导出后，会释放新运行任务的优化器检查点。

每次运行完成后，都会在 `.grad/runs/<run-id>/` 下写入 `plan.json`、`metrics.jsonl` 以及规范构件 `artifact.grad.tar.gz`。将打印出的归档路径复制到 `BUNDLE` 变量中。对于 LoRA 构件，合并权重或提供推理服务同样需要访问其基座模型权重。

```
grad serve "$BUNDLE"                       # 回环接口 /v1/chat/completions，模型名 local
grad artifacts export "$BUNDLE" --format merged_hf --output ./merged
grad artifacts export support@latest --format peft_dir --output ./adapter
grad artifacts export "$BUNDLE" --format ollama --quant q4_k_m --output ./ollama
```

开发服务器默认在 8000 端口接收非流式文本请求。它使用 512-token 上下文并最多生成 64 个 token。导出功能可以读取本地 bundle 或注册表（registry）引用，并写入新目录。gguf 和 ollama 需要将 llama.cpp 的可执行文件 convert_hf_to_gguf.py 和 llama-quantize 添加到 PATH 环境变量中。Ollama 导出包含一个 Modelfile。若要发布导出的模型，在配置好 Hugging Face 身份验证后添加 `--push-to owner/new-repo` 即可。这会创建一个新的私有仓库并上传导出文件。

托管的 macOS 训练环境需要使用 Apple Silicon。Intel 处理器的 Mac 可以使用 CLI、仪表盘（dashboard）和云端版本（Cloud）。

将 `GRAD_TRAINER_PYTHON` 设置为现有训练器解释器的绝对路径，即可绕过 uv。

### 运行本地队列和仪表盘

发布归档和 Homebrew formula 包含 grad、grad-server 和一个专用的 Valkey 服务器。您无需 Docker 或 Node.js 即可运行 CLI 和仪表盘。在终端中以普通用户身份启动服务器。在受支持的 Linux 和 macOS 系统上，首次启动会下载经过校验和验证的 PostgreSQL 17 发行版。PostgreSQL 和 Valkey 使用私有的 Unix 套接字（sockets）。按下 Ctrl-C 可停止所有三个进程并保留它们的数据。

```
grad local --device cpu    # 省略 --device 会自动检测硬件
```

在包含 demo.jsonl 的目录中打开第二个终端，运行：

```
export GRADIATED_PROFILE=local
grad import ./demo.jsonl --dataset mini
grad train --dataset mini --recipe sft --model test/tiny-qwen3 --name demo --wait
grad ui
grad artifacts export demo@latest --format peft_dir --output ./adapter
```

Rust 服务端在 API 源（origin）处托管预构建的仪表盘。它在本地存储运行记录和数据集，按需启动训练器，并支持排队训练、交互式会话、评估、指标监控、取消任务以及构件下载。某些评估需要依赖推理端点。直接运行的任务保留在当前项目中。

设置 `GRAD_DATABASE_URL` 可以使用您自己专用的 PostgreSQL 数据库。Grad 会在该数据库上应用迁移，并在关机时保持数据库运行。由于数据集和构件文件保存在本地数据目录（`$XDG_DATA_HOME/gradiated/local/native`，默认为 `~/.local/share/gradiated/local/native`）中，请将其与数据库一同保留。请与其他 Grad 安装环境使用相互独立的数据库。

对于源码编译构建，请运行 `cargo build --bin grad --bin grad-server` 和 `scripts/build-valkey target/debug`（Linux 需要安装 musl-tools）。您也可以使用 PATH 中的 valkey-server 或设置 `GRAD_VALKEY_BIN`。若要包含仪表盘，请先通过 `pnpm -C server/ui install --frozen-lockfile` 和 `pnpm -C server/ui exec vite build` 构建 server/ui。在这种方式下，只有 UI 构建过程需要 Node.js。若仅通过 Cargo 安装了 CLI，则需要其旁边有匹配的 grad-server，或者在执行 `grad local` 时将 `GRAD_SERVER_BIN` 设置为其所在路径。

如需将服务器保持在后台运行，请使用以下命令：

```
grad local up -d
grad local status
grad local logs --tail 50
grad local down
```

## 自托管（Self-hosting）

自托管的 grad 可以将所有 Prompt、追踪日志（traces）、检查点（checkpoints）和模型权重保存在您自己的基础设施内部。

自托管服务器使用 PostgreSQL 和 S3 兼容的对象存储。针对多个 API 副本，可配置共享的 Valkey。训练器运行在 Python 环境中。

请通读自托管指南，在您的 Kubernetes 集群中配置 grad。我们希望尽可能简化这一过程，如果您遇到任何问题，欢迎在代码仓库中提交 Issue。

## SDK 与 CLI

| 客户端 | 安装方式 | 文档 |
| --- | --- | --- |
| Python | pip install grad-sdk (PyPI) | sdks/python/README.md |
| TypeScript | npm install @gradiated/grad (npm) | sdks/typescript/README.md |
| Go | go get github.com/Gradiated/grad/sdks/go@latest (pkg.go.dev) | sdks/go/README.md |
| Rust | cargo add grad-sdk (crates.io) | sdks/rust/README.md |
| CLI | brew install gradiated/tap/grad、cargo install --locked grad-cli@0.5.0 或 GitHub Releases | CLI 参考指南 |

CLI 专为 Agent 友好而设计，所有命令均支持 `--json` 以便脚本调用，在任何命令后添加 `--help` 都将解释其使用方法。相关文档也内置于 `grad docs list` 中。

## 文档指引

| 指南 | 涵盖内容 |
| --- | --- |
| 训练概览 | 快速入门、安装 CLI 以及运行您的首个任务 |
| 模型路由器（Model router） | 训练一个针对每个 Prompt 选择成本最低模型的路由器 |
| 决策模型（Decision models） | 针对分类、Yes/No 校验和打分任务训练快速模型 |
| 监督微调（SFT） | 在精选的输入/输出样本上微调小模型 |
| 轨迹与数据集（Trajectories & datasets） | 推送聊天日志、从 Hugging Face 导入以及格式化数据集 |
| 集成 | 从 Langfuse、LangSmith、Braintrust 和 PostHog 同步追踪日志与反馈 |
| 部署 | 部署到 Gradiated Cloud 或下载权重以用于 vLLM 和 SGLang |
| 训练器 API（Trainer API） | 自定义训练循环、采样、强化学习损失函数（RL losses）、蒸馏和检查点 |
| 自托管 | 本地原生运行或在 Kubernetes 上使用 Helm 部署 |
| 论文库 | GRPO、DAPO、Dr. GRPO、GKD、SDFT 等算法的可运行实现 |
| CLI 参考指南 | 涵盖数据集、运行记录、训练器、集成和构件的相关命令 |

## 参与贡献

如果您认可这个项目，参与贡献的首要方式就是给我们提供反馈！告诉我们什么是好的、什么做得不够好、缺少了什么以及哪里出了问题。详见下方的社区部分。

除此之外，我们也十分欢迎 PR（以及 Issue）——有关本地环境搭建、代码生成（codegen）和测试命令，请参阅 CONTRIBUTING.md。

发布历史可在 CHANGELOG.md 中查看。

## 社区

欢迎提交 PR 和 Issue——直接在仓库中发起即可。如果您打算提交一次巨大的 PR，最好先与我们沟通讨论。

社区 Discord——在这里可以与我们进行非正式交流，提交反馈、功能建议，或结识使用该平台的其他开发者。

## 许可证

MIT 开源许可证。详见 LICENSE。

[返回索引](../索引.md)
