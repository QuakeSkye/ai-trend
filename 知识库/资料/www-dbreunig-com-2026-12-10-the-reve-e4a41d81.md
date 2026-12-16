# 芯片能加急，产品为什么快不起来？

2026-12-11 06:55 · 前沿视野 · AI 架构与产品观察 · 值得观察

[Drew Breunig (@dbreunig)](https://www.dbreunig.com/2026/12/10/the-revenge-of-the-slow-pace-layers-ai-progress.html)

Drew Breunig 把 AI 进展按速度分层。算力能靠采购扩张，产品设计、治理和使用习惯各有节奏。预测交付日期时，先找出最慢的一层。

适用条件：依赖基础设施、监管审批或用户习惯改变的跨层系统。反例：纯软件内部且已有明确产品市场契合度（PMF）的编程场景，目前受慢层阻力最小。

## 中文精读

gemini-4-hydrogen · low

### 从反常现象切入：花钱加速算力为何反遭地方抵制？

作者试图解决的核心问题是：**为什么 AI 行业投入巨资加速算力和模型迭代，却在落地时频频撞墙？** 传统的线性思维认为“缺什么就用钱买什么”，但现实中出现了反常：数据中心在中期选举的 47 项地方公投中输掉了 46 项，甚至引发联邦层面的暂停建设法案。作者引入 Stewart Brand 的**节奏层（Pace Layers，指系统中不同层级按各自固有速度演进的模型）**指出，用钱强行加速原本很慢的层级，必然与无法靠钱加速的层级产生摩擦。

| 指标 | 结果 | 比较口径 |
| --- | --- | --- |
| 中期选举中数据中心地方公投落败比例 | 46 out of 47 | 美国中期选举地方公投（仅北达科他州 Harwood 获胜） |
| 生成式 AI 偶尔或每周使用率 | 40 to 55 percent | 美国工作与非工作场景，2024年6月至2026年6月 |
| 生成式 AI 每日使用率 | 10 percent | 美国工作与非工作场景，2024年6月至2026年6月 |

### 节奏层机制：快层提议，慢层裁决

在节奏层架构中，越靠上的层级变化越快、试错成本越低；越靠下的层级变化越慢、权重越大。作者将 AI 技术栈按演进速度拆解为四个层级（见图 18）：

- **天级**：提示词（Prompts）、技能与工具。

- **月级**：Agent 调度框架（Harnesses）、合成数据、模型权重。

- **年级**：训练方法、芯片设计、企业采纳、安全与治理。

- **十年级**：高校教育、晶圆厂与数据中心、能源生产、人类原生数据。


健康的技术生态允许层与层之间存在适度“滑动（slippage）”以传递反馈，但绝不能脱节。例如早期“一步步思考（think step by step）”的提示词技巧，花了很长时间才向下沉淀为合成数据和推理模型。

### 实例追踪：绕过电网审批的燃气轮机如何引爆社会反噬

以宏观基础设施为例，微软 CEO Satya Nadella 曾指出当前最大的瓶颈不是芯片过剩而是**电力**，大量芯片只能躺在库存里无法通电。

- **首次分歧**：面对漫长的地方审批和电网接入周期，部分建设者决定用钱硬砸电力层。

- **失败尝试与副作用**：以 SpaceX 在田纳西与密西西比州边界的 Colossus 2 数据中心为例，他们直接将燃气轮机拉到州界线外发电以绕过本州监管。这一做法直接导致二手航空涡轮机出现短缺，且 2026 年 4 至 7 月的卫星图（见图 45）显示，发电厂周边出现了比 2025 年同期严重得多的深红色污染羽流。

- **反噬与复验**：绕过社区讨论和市政流程的代价很快显现——数据中心在中期选举中输掉 46/47 项地方公投（反对率多在 60% 至 90%），随后参议员 Josh Hawley 提出了暂停数据中心建设的法案。

### 软件层的适用边界：模型能力跑赢了产品设计

同样的规律也适用于软件层，**技术能力的演进速度已经远超产品设计与用户体验（UX）**。根据 Benedict Evans 2026 年 11 月的统计（见图 70），美国工作与非工作场景下“偶尔或每周使用”生成式 AI 的比例已升至 40%–55%，但**每日使用率仍停滞在约 10%**。目前真正跑通产品市场契合度（PMF）的只有**编程（Coding）**。


作者用两个历史案例说明这一边界：内燃机刚发明时，由于缺乏铺装道路和加油站，汽车被做成了高轮马车（High wheeler）；互联网刚接入手机时，受限于屏幕和网络，只能提供纯文本的 WAP 网页，直到 2007 年 iPhone 才重构了交互。ChatGPT 发布四年后，模型已大幅进化，但产品形态依然停留在“文本聊天”阶段。在 UX、文化接受度和治理等慢层跟上之前，整个行业的实际推进速度仍由最慢的那一层决定。

### 延伸理解 · 非原文结论

【编辑推演，非原文结论】在面试中讨论“企业引入 AI 编程或 Agent 工具”时，可迁移此模型：不要只看采购了多少模型额度（快层），而要盘点代码审查（Code Review）、安全合规与集成测试流程（慢层）。验证方法：对比团队的“周活跃率”与“日活跃率”，若前者高而后者长期停滞，说明慢层存在摩擦；何时失败：当管理层强行要求全员使用 AI 生成代码，却未同步改造测试覆盖率与审查机制时，返工和线上故障会拖垮整体研发效率。

## 原文全译（含图）

### 我们无法在不产生摩擦的情况下强行加速

本周，我在一个小型活动上做了一场题为“AI 技术栈的步调层（Pace Layers）”的演讲。在演讲中，我尝试将斯图尔特·布兰德（Stewart Brand）的步调层框架应用到近期的 AI 生态事件中。我们可以用钱来加速那些通常很慢的事情（比如基础设施建设或公司投资），但最终，那些无法用钱加速的层（如文化、情绪和设计）会把整体速度拖慢。

以下是演讲的幻灯片和笔记。一如既往，欢迎随时向我反馈、交流想法或提出问题。


![Title slide: Pace Layers of the AI Stack. We can't speed things up without creating friction. Drew Breunig, Cmpnd.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.001.jpg)


早在今年六月，我就写过关于使用步调层作为 AI 生态组织结构的文章。事实证明，这是一个极具韧性的模型。接下来，让我们聊聊什么是步调层、人们如何花钱去加速较慢的层，以及为什么强行加速会产生摩擦。


![Stewart Brand's Pace Layering diagram from The Clock of the Long Now: six nested arcs, from fastest to slowest: Fashion, Commerce, Infrastructure, Governance, Culture, and Nature.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.003.jpg)


斯图尔特·布兰德是一个非常有趣的人。他是一位了不起的思想家，曾亲历计算领域一些最重要的历史时刻。1968 年，在道格拉斯·恩格尔巴特（Douglas Engelbart）演示最早的图形用户界面（GUI）、鼠标、超文本等技术的“所有演示之母”（The Mother of All Demos）现场，布兰德负责掌镜。1985 年，他创建了最早的虚拟社区之一。

1999 年，他写了一本名为《长今之钟》（*The Clock of the Long Now*）的书，在书中提出了“步调层”的概念。我非常喜欢用这个框架来理解世间万物。

这个理念的核心在于：系统由不同的层组成，每一层都以各自的速度运行，并且彼此之间相互反馈。

有些层变化得非常快。它们充满了疯狂、古怪的想法。人们尝试这些想法，然后抛弃它们，再拿起新的想法。这就是时尚层：音乐、设计。你可以想出各种疯狂的点子，成本极低，但你不确定它们是否会流行起来。

如果它们真的流行起来，可能会被商业机构采纳，而商业的步调要慢一些。它们被转化为产品，向下移动到商业层，并开始进入大众市场。

如果商业层也成功了，我们就必须围绕它重新调整我们的基础设施。基础设施的调整需要更长的时间，因此它位于更下方。在基础设施之下是治理层，它构成了围绕该基础设施的法规。再往下，则是围绕这一切的人群文化。


![Quote from Stewart Brand: Fast learns, slow remembers. Fast proposes, slow disposes. Fast is discontinuous, slow is continuous… Fast gets all our attention, slow has all the power.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.004.jpg)


布兰德用这个框架来探讨架构，以及思想是如何沿着技术栈向下流动的。

“快层学习，慢层记忆。快层提议，慢层裁决。快层是断续的，慢层是连续的。快层吸引我们所有的注意力，慢层掌握所有的权力。”

但他也抛出了另一个有趣的观点：如果你强迫某一层以超过其自然速度的节奏运行，就会产生摩擦。

健康的生态系统是有序运转的。没有任何一层的运行速度会比它下面那一层快出太多。摩擦保持在一个健康的水平。你希望层与层之间存在一定程度的错位，以便相互传递信息，为彼此提供磨合协商的空间。但不能过度。


![A pace layer chart of the AI stack, ordered by rate of change. Days: prompts, skills and tools. Months: agent harnesses and apps, synthetic data, models (weights), hired expert data. Years: training methods and frameworks, chip and accelerator design, organizations adopting AI, governance and safety. Decades: universities and education, fabrication and data centers, energy production, organic human-made data.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.005.jpg)


步调层是我迄今为止找到的用于概念化 AI 生态的最佳方式，因为 AI 正在重塑和重构我们所做的一切。它的影响如此广泛，横跨了多个不同的层级。

在最顶层，人们每天都在想出新的提示词（prompts）输入给模型。这成本极低。其中好的提示词会演变成技能（skills）和工具（tools），变得更加规范化。这些又会进一步反哺智能体框架（agent harnesses），甚至有时直接影响模型本身。

举个例子：在 ChatGPT 问世后的第一年，在模型还没有推理能力之前，有人偶然发现了一种提示策略。他们意识到，如果在问题的末尾加上几个词：“一步步思考”（think step by step），模型就会给出更好的答案。

就是这么简单。这是最朴素的技巧。

但你突然意识到：哦，这些模型是通过生成 token 来进行推理的，这让它们能够搜索、回溯并丰富上下文。“一步步思考”极大地提升了模型的能力上限。

这个简单的提示词催生了新型合成数据、专家创建的数据，以及（最终的）推理模型。没有推理模型，我们就不会有智能体（agents）。而这一切都始于提示词里的一句话。它沿着技术栈一路向下流动。

但这需要时间。写提示词很快，而模型训练很慢。


![1. Some layers can be moved faster with money. 2. This creates more friction with the layers where money can't buy speed. 3. The slowest layer you depend on sets your pace.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.006.jpg)


今天我想提出以下观点：

- 你可以用钱让某些层跑得更快。

- 但这会与那些无法用钱加速的层产生摩擦。

- 而你所依赖的最慢的那一层，决定了你的最终步调。

你会以为自己跑得飞快。然后，突然之间，慢层觉醒了，你意识到自己还没有还清那一层的“债”。现在你必须想办法解决它。


![An aerial photo of a massive data center campus surrounded by farmland, overlaid with the text: Chips outpace infrastructure.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.007.jpg)


让我们先看一个宏观的例子：数据中心。

芯片的迭代速度超过了基础设施。

在步调层中，芯片位于基础设施之上。《纽约客》曾有一篇很棒的文章，讲述计算机芯片的制造，以及它们可能是人类有史以来制造过的最复杂的东西。即便如此，芯片的发展依然比基础设施快。


![Quote from Satya Nadella: The biggest issue we are now having is not a compute glut, but it's power… you may actually have a bunch of chips sitting in inventory that I can't plug in.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.008.jpg)


去年年底，微软 CEO 萨蒂亚·纳德拉（Satya Nadella）表示：

我们目前面临的最大问题不是算力过剩，而是电力……你可能会有一堆芯片躺在库存里，但我却插不上电。

获得当地审批需要时间。雇佣建筑工人、盖起大楼并接入公用事业电网需要更多时间。


![A row of tall, silver gas turbine exhaust stacks behind a fence.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.009.jpg)


但你可以让基础设施跑得更快。一些人想：“我们可以用钱解决这个问题。”

这就是 SpaceX 在州界线另一侧（避开其数据中心所在州的监管）架设的涡轮机，用来向数据中心输送电力。他们拿不到公用电网的接入许可，于是直接用卡车拉来涡轮机并点火发电。

而现在，二手飞机替换涡轮机出现了短缺，因为其他人也在效仿这一招。

他们正在用钱强迫电力层提速。


![Two satellite pollution maps of the area south of Memphis, around the Colossus 2 data center and its power plant on the Tennessee-Mississippi border. April through July 2025, before the turbines, is mostly yellow. April through July 2026, after the turbines, shows a dark red plume centered on the power plant.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.010.jpg)


但这激怒了慢层。

这是本周早些时候《纽约时报》的一篇文章，画面显示你甚至可以从太空看到这些设备造成的污染。我相信这对住在附近的居民来说并不意外……


![A Financial Times chart: Data centres lost 46 out of 47 local ballots in the midterms. Share of votes against data centres on November 3, by state. Nearly every measure in Ohio, Illinois, Maine, Kansas, California, Florida, Nevada, New Jersey, and Wisconsin shows a majority against, most by 60 to 90 percent. Harwood, North Dakota is the only win for data centres.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.011.jpg)


在中期选举中，数据中心在 47 项地方投票中输掉了 46 项。而且不是微弱劣势，而是惨败。北达科他州的哈伍德（Harwood）是唯一获胜的地方。

随着涡轮机污染的故事不断传播，情况只会变得更糟。

这就是慢层的复仇。建设者来到城镇，试图绕过当地的审批流程，跳过社区讨论会以及所有其他需要耗费时间的市政程序。交易在密室中获得批准。数据中心引发的抵制是一个复杂的问题，但强迫某些层以超出寻常的速度运转，正在引发那些无法或不愿轻易加速的层的强烈反噬。


![A TechCrunch article from December 9, 2026: Senator Hawley introduces a data center moratorium bill, the first from a Republican.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.012.jpg)


而且这种反噬并没有放缓。就在昨天，乔希·霍利（Josh Hawley）提出了一项数据中心暂停建设法案。他是联邦层面上第一位采取此类行动的共和党人。


![The same aerial photo of a data center campus, overlaid with the text: Pushing a layer faster creates friction.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.013.jpg)


强行加速某一层会产生摩擦。

这是宏观视角。或者更确切地说，这是从步调层较下方看到的视角，在那里，文化、基础设施、治理和监管相互挤压。我们试图让它们跑得更快，而这产生了摩擦。

最终，慢层会觉醒。你只能在有限的时间内跑在它们前面。


![A hand holding a phone showing an early ChatGPT conversation, overlaid with the text: Capability outpaces design.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.014.jpg)


但现在让我们把镜头拉回到软件层面。

AI 生态发展得如此迅速。然而，在软件技术栈周围，有许多缓慢的事物我们还没有足够的时间去妥善改进。你无法以模型进步的同等速度去加速它们。

技术能力超越了产品设计。


![Quote from Nilay Patel: The products aren't good enough to sell people on the costs… The AI industry will not get out of it until they make better products. Until everyone can see without needing to be convinced… that just using these products makes your life better.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.015.jpg)


中期选举数据中心失利后，The Verge 的主编尼莱·帕特尔（Nilay Patel）在 The Vergecast 播客中说了这样一番话：

这些产品还不够好，不足以让人们为这些成本买单。你不能告诉人们，他们必须忍受自家后院数据中心的嗡嗡声，只为了换取 AI 概览和历史上最荒谬的深度伪造垃圾内容（deep fake slop）。

这不值得。对任何人来说都不值得。而且智能体还不是真正的智能体，人们可能还没有以任何理想的方式去使用它们。所有这些公司在这些产品上的投入都大于产出。欧洲储存血液的冰箱正在遭到黑客攻击。

成本太高了，收益却不真实。如果你把这与腐败联系起来，你会觉得：为了把这些成本强加给我，这些 CEO 们在白宫里和特朗普握手，把墨西哥湾改名为美利坚湾（Gulf of America），为我们不想要的宴会厅买单。这是显而易见的加密腐败（crypto-corruption），而且产出的依然是垃圾。

AI 行业只有做出更好的产品才能摆脱这种困境。直到无需说服、无需广告宣传、无需任何这类东西，每个人都能亲眼看到使用这些产品确实让自己的生活变得更好。

如果你像我一样，会使用智能体并把事情交给它们处理：请务必认识到，你只是个例。

人们很少使用 AI。这些产品对他们来说无关紧要。


![A slide from Benedict Evans, November 2026: Engagement is broad but shallow. Two line charts of generative AI use at work and non-work use in the USA, June 2024 to June 2026. Any use and weekly use climb steadily toward 40 to 55 percent, while daily use stays roughly flat around 10 percent.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.016.jpg)


这是本尼迪克特·埃文斯（Benedict Evans）最新演讲《AI 之问》（AI Questions）中的一张幻灯片。左边是工作中的生成式 AI 使用情况，右边是非工作场景的使用情况。

你可以看到使用率正在上升。但实际上只体现在偶尔使用上。每天都使用 AI 的人数基本持平。

每天使用的那群人，那些极客，像我这样的人，那 10% 的人：他们已经全力投入了。好吧，不是全力，但他们每天都在用。

其他所有人都在观望。因为产品还不够好。


![A slide from Benedict Evans, November 2026: The capacity gap, usage versus potential. A stacked bar chart of workplace generative AI use by industry in the USA, 2023 to 2026. Tech leads by a wide margin, especially in daily use, followed by finance and professional services, then healthcare, retail, manufacturing, and government.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.017.jpg)


我们只有一个产品市场契合度（PMF）成立的领域。只有一个。

我们拥有的这个 PMF 就是编程。其他领域也有一些萌芽，但与编程相比都相形见绌。如果我们按 token 消耗量来绘制图表，编程的优势会更加悬殊。

我们仍然需要摸索出其他所有领域的产品设计。


![A photo of a high wheeler, an early automobile that looks like a horse-drawn buggy with tall, thin carriage wheels, overlaid with the text: It takes time to figure out how to use tech.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.018.jpg)


亨利·福特（Henry Ford）有一句名言经常被引用。但就像大多数名言一样，人们往往忘记了它所处的时代背景。

这句话是：“如果我问顾客他们想要什么，他们会说想要一匹更快的马。”

确实如此。但我们忘记了，在相当长的一段时间里，上市的产品恰恰就是“一匹更快的马”。

这就是所谓的高轮车（high wheeler）。当内燃机刚问世时，人们造出来的汽车就是这副模样。

为什么？因为其他所有层都还没有跟上。

当时有铺好的柏油路吗？没有。所以你需要巨大的轮子来通过各种马道。当时到处都还是马匹、马车和轻便四轮车吗？是的。所以我们使用了与其他所有东西完全相同的零部件。

于是我们造出了更快的马。

为了制造出真正的汽车，我们必须等待其他层迎头赶上。铺设好的道路、不同的生产工艺、加油站——所有底层的步调层。只有到那时，我们才能开始想象这项新技术所赋能的理想产品，一个能够吸引大众的产品。

让我们看看更近期的历史。

当手机第一次连接到互联网时，我们的“更快的马”看起来就像左边那部手机。它看起来和用起来仍然像一部电话。手机上的互联网是无线应用协议（WAP）。没人用它。它只有纯文本，通过邮票大小的屏幕显示，而且我们必须用数字键盘打字。

内燃机先造出了更快的马。互联网先造出了能联网的电话。

然后 iPhone 问世了，它重塑了手机的外观和交互方式。它为我们带来了应用程序（App）。大屏幕、灵敏的触摸屏以及更快的网络，使苹果能够为手机上的互联网设计出最佳体验。

ChatGPT 于 2022 年底问世。四年过去了，感觉我们已经走了很远。

但与此同时，交互界面本质上依然没变。还是文本聊天。模型发生了翻天覆地的变化，但产品本身、设计、围绕它的用户体验（UX）却依然如故。

从产品的角度来看，对于聊天界面，我们仍然停留在“左边”的阶段。我们正在等待底层使能技术的跟进，等待产品设计的跟随。像 Muse 和 Dot 这样的个人智能体正开始推动新的交互模式，但一切仍然停留在文本聊天上。


![The thesis again: 1. Some layers can be moved faster with money. 2. This creates more friction with the layers where money can't buy speed. 3. The slowest layer you depend on sets your pace.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.020.jpg)


所以，正如我所说：

- 有些层可以用钱加速。

- 这会与那些用钱买不来速度的层产生摩擦。那些缓慢的事物包括：设计、UX、产品设计、文化、社会、治理、监管、基础设施。

- 你所依赖的最慢的那一层，决定了你的步调。


![1. What layers do you depend on? 2. Which of them is the slowest? 3. Can money move it?](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.021.jpg)


因此，请思考以下问题：

- 你依赖哪些层？

- 其中哪一层是最慢的？

- 钱能推动它吗？


![The Stewart Brand quote again: Fast learns, slow remembers. Fast proposes, slow disposes. Fast is discontinuous, slow is continuous… Fast gets all our attention, slow has all the power.](https://www.dbreunig.com/img/resized/ai2_pace_layers/ai2_pace_layers.022.jpg)


请记住：快层学习，慢层记忆。快层提议，慢层裁决。

考虑到现在一切都在飞速运转，这一点很难被铭记。但这种快是人为强行加速的结果，因为有太多的资金涌入其中。

而结果就是，产生了如此巨大的摩擦。

[返回索引](../索引.md)
