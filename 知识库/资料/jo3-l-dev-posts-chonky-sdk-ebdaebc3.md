# Anthropic 与 OpenAI 的 Go SDK 为何让二进制体积膨胀 75 MB

2026-12-16 00:19 · 前沿视野 · 软件开发 · 值得观察

[Hacker News · 社区精选](https://jo3-l.dev/posts/chonky-sdk) · [对照资料](https://news.ycombinator.com/item?id=50906767)

在 Go 项目中引入 Anthropic 和 OpenAI 的官方 SDK 会导致编译产物体积剧增 75 MB。这一问题是由 Go 链接器反射机制全局禁用死代码消除，以及两家 SDK 滥用 init 初始化函数强行常驻未用类型共同导致的。

若项目仅需基础的 LLM API 调用，作者建议直接发起原生 HTTP 请求，以规避 SDK 带来的体积负担。

## 中文精读

gemini-3.8-flash · low

### 体积膨胀现象与初步排查

作者开发一个仅包含基础大模型调用的简单 Go 项目，编译后发现二进制体积超过 100 MB，其中高达 75 MB 来自 Anthropic 和 OpenAI 的 SDK。查看两家 SDK 代码库发现，其根目录文件极多，Anthropic SDK 甚至需要 2 GB 内存才能完成构建。

### 反射导致死代码消除（DCE）全局失效

Go 链接器的死代码消除（DCE，用于剔除未引用代码）存在已知限制：只要项目中任意位置使用了动态反射（如 `reflect.Value.MethodByName`），链接器就会保守地对所有导出方法禁用 DCE。作者的项目使用了标准库 `html/template`，该库深度依赖反射，导致原本只调用一个 API 的程序链接了约 500 个未使用的 SDK 服务方法。在临时移除模板库后，Anthropic SDK 的体积贡献从 25 MB 降至 8 MB，OpenAI SDK 从 51 MB 降至 25 MB。

### SDK 内部 init 函数注册带来的强制引用

即使去除了反射，两个 SDK 依然占据了大量体积。以 OpenAI SDK 为例，其处理联合类型（union types）时，在包初始化函数 `func init()` 中通过 `apijson.RegisterUnion` 动态注册类型变体。由于 `init` 函数在加载时必须执行，哪怕业务代码从未声明或使用相关参数类型（如 `AudioVoiceNewParams`），链接器也无法将其剔除，最终导致海量自动生成的代码被迫打包进二进制。

## 原文全译（含图）

## Anthropic 与 OpenAI 的 Go SDK 为何让我的二进制体积膨胀了 75 MB

我最近一直在写一个使用 LLM API 的小型 Go 项目。令我大吃一惊的是，编译出来的二进制文件居然超过了 100 MB！最后排查发现，其中有整整 75 MB 都是由 Anthropic 和 OpenAI 的 SDK 造成的。在这篇文章中，除了简短吐槽一下当下的软件工程现状之外，我还会解释为什么 Go 的死代码消除（Dead-Code Elimination, DCE）在这种情况下失效了。

首先是吐槽环节。当我发现 Anthropic 和 OpenAI 的 SDK 才是罪魁祸首后，我去翻看了它们各自的代码库。你知道 Anthropic 的 SDK 在构建时需要 2 GB 的空间吗？事实上，它根目录下的文件多到我在 GitHub 上需要滑整整一分钟才能滑到 README。OpenAI 的 SDK 情况也差不多。

现在让我稍微客观点。首先，我的项目只使用了非常基础的 LLM API 调用：我不需要流式传输（streaming）、dreams 或是任何非平凡的复杂特性。如果有人需要这些 API 的完整功能，我相信这些 SDK 会更有价值。此外，这两个库的大部分代码都是根据 API 规范自动生成的。尽管如此，以 Anthropic 和 OpenAI 拥有的资源，他们完全可以做得更好。其他具有类似复杂 API 的 Go SDK（例如 AWS）虽然体积也相当大，但在提供基础功能时，绝对不会像 Anthropic 或 OpenAI 那样引入如此庞大的依赖负担。

好了，进入技术探讨。有人可能会好奇，为什么 Go 的死代码消除没有起作用？毕竟，就算 Anthropic 和 OpenAI 的 SDK 包含了数十万行代码，当我们仅仅使用 SDK 发起一次简单的 LLM 调用时，大部分代码在逻辑上应该都是不可达的。这个问题的根本原因有两个：一方面，Go 链接器一个长期存在的局限性使情况大幅恶化；但另一方面，我认为这两个 SDK 各自的技术选型也起到了推波助澜的作用。

这里涉及到的 Go 死代码消除的核心局限性在于：在项目中的任何地方使用运行时反射（runtime reflection），都会阻碍 DCE 的分析。Go 的 `reflect` 包提供了一种通过 `reflect.Value.MethodByName` 按名称在运行时值上查询方法的方式。因此，如果有人调用了 `rv.MethodByName("Foo")`，那么 `rv` 类型上的 `Foo` 方法就无法被安全地消除。当 `MethodByName` 的参数不是静态已知时，Go 链接器就会非常保守地在全局范围内禁用所有导出方法的 DCE。这种局限性固然令人遗憾，但这已是众所周知的事实，并且在 `MethodByName` 的文档中也有明确说明。

我的项目本身并没有直接使用 `reflect` 包。但是，它包含了一个静态网站组件，该组件使用了 Go 的标准 HTML 模板库 `html/template`。这个包允许编写访问作为上下文传入的任意 Go 数据的字段和方法的模板，为了实现这一点，它的底层实现中大量使用了运行时反射。由于我在代码库的其他地方使用了 `openai.Client` 和 `anthropic.Client` 类型的值，并且可以通过这些 Client 类型访问到各种服务类型，我的最终二进制文件最终链接进了大约 500 个 OpenAI 和 Anthropic 的服务方法（而实际上我只调用了一个）。

在临时移除 `html/template` 之后，Anthropic SDK 贡献的体积降到了 8 MB（之前是 25 MB），OpenAI SDK 降到了 25 MB（之前是 51 MB）。这确实是个可喜的改进，但二者加起来的体积仍然不容忽视。我认为剩下的问题完全是由 Anthropic 和 OpenAI 代码库本身的设计所致。我们重点看一下 OpenAI 的 SDK。其中一些 API 响应类型是联合类型（union types），即它们的结构可以根据鉴别器标签（discriminator tag）匹配多个变体中的某一个。例如，这是我在搜索时看到的第一个例子：

```
type AudioVoiceNewParams struct {
	OfAudioSample *AudioVoiceNewParamsBodyAudioSample `json:",inline"`
	OfPrompt *AudioVoiceNewParamsBodyPrompt `json:",inline"`
	paramUnion
}
```

为了在运行时能够正确序列化和反序列化这个结构，该 SDK 选择在一个初始化函数中将鉴别器和各个变体记录在运行时中。（对于不熟悉 Go 的读者，`func init` 是一个在包初始化时总会被执行的神奇函数。）

```
func init() {
	apijson.RegisterUnion[AudioVoiceNewParams]("type",
		apijson.Discriminator[AudioVoiceNewParamsBodyAudioSample]("audio_sample"),
		apijson.Discriminator[AudioVoiceNewParamsBodyPrompt]("prompt"),
	)
}
```

因此，即便你从来没有使用过 `AudioVoiceNewParams`，它依然会在运行时被引用！

读完上述讨论后，一种很自然的想法可能是将问题归咎于 Go 链接器的局限性以及 Anthropic 和 OpenAI SDK 所使用的 API 代码生成器。但我并不同意——尽管我承认 Anthropic 和 OpenAI 确实不应承担全部责任——主要原因有两点：

第一，作为这些 SDK 的终端用户，无论底层原因是什么，这种局面都是不可接受的。如果我只是想发起一次基础的 LLM 调用，我不希望引入 Anthropic 和 OpenAI SDK 中的所有服务类型并编译 30 万行代码。即使问题最终归咎于 Go 链接器的局限性和 API 代码生成器，Anthropic 和 OpenAI 也有谨慎义务去规避这些已知问题，确保他们的软件包能按预期高效运行。

第二，OpenAI 和 Anthropic 拥有一支由极度聪明、不知疲倦的外星级程序员组成的大军（指前沿大模型），他们理应能够轻松修复这些显而易见的问题。（事实上，当我把 Opus 5.5 指向第二个关于 `init` 函数的问题时，它几乎立刻就给出了一个合理的修复方案。）LLM 不仅可以用来编写更多的代码，还可以用来编写质量更高、性能更好、对用户更友好的代码。令人失望的是，我们并没有看到更多后者的产出，尤其是来自前沿 AI 实验室的产出。

更新补充：我把这篇文章发到了 Hacker News 上，引起了一些关注。有几位评论者建议直接发起 HTTP 调用。事实上，一旦发现这个问题，我就在项目中用直接 HTTP 调用替换了 SDK 的使用，我的构建速度瞬间又变得轻快敏捷了。但我依然坚信，Anthropic 和 OpenAI 必须给他们庞大臃肿的 SDK 减减肥。

[返回索引](../索引.md)
