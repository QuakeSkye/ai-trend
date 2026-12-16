# 量子计算机还跑不动的程序，怎么检查 AI 有没有改错？

2026-11-23  · 前沿视野 · 模型与研究 · 值得观察

[Google DeepMind](https://deepmind.google/blog/finding-faster-quantum-algorithms-with-agents-and-formal-verification/)

研究人员让多组 Gemini 4 智能体寻找更省资源的量子电路，再用形式化验证检查结果。团队公开了 Lean 工具库、问题说明和已经验证的解法。

验证只覆盖写进数学规格的要求，实际硬件表现还要另外测量。

## 中文精读

Codex 对照原文整理

### 难点在于还没有足够大的机器来直接试

量子算法的一项改进可能要到未来规模的硬件上才显出价值。若把一条电路改短了，现阶段能跑的几个小例子都正确，仍然不能保证规模扩大后行为相同。Google DeepMind 的研究把寻找候选方案和检验候选方案交给不同机制。

### 助手提出想法，证明工具核对条件

多组 Gemini 助手搜索新的量子电路或改写方式。团队把要满足的数学条件写成正式命题，配套的 Lean 工具检查证明过程。这样一来，验证无需以实际跑完目标规模的量子程序为前提。只要证明缺一步，候选还不能被当成已经验证的解法。

### 读加速比时要带上对象

报告中的 2.57 倍对应 Grover 算法的一种特定实现。不同电路设计可能在门操作数量、所需资源和执行路径上各有取舍。不能把某一实现的资源改进外推到所有量子算法，更不能写成已经在现实设备上测得相同倍数的通用提速。

### 留下了什么可复查材料

公开的问题描述、Lean 工具和通过检查的解法，让后来者可以追到被证明的条件。形式化验证的保证只到所写的命题为止，命题是否完整表达最终应用的需求，还需要领域判断。

## 原文全译（含图）

2026 年 11 月 23 日 · 科学

Sergey Shirobokov、Ben Jaderberg 与 Ryan Babbush

利用 Agent 团队与形式化验证，改进用于模拟聚变能、化学与酶反应的量子算法

量子计算机不久后便有望解决传统经典超级计算机难以企及的问题。然而，这里存在一个难题：即便使用目前最优的量子算法，一些重要应用所需的计算资源依然超出了早期量子硬件所能承载的极限。

在一篇最新论文中，我们利用多个 Gemini 4 Agent 组成的团队改进了现有的经典量子算法，构建出超高效率的量子线路（Quantum Circuit）。这些经过优化的线路正是指导量子计算机如何执行算法的指令集，未来有望协助我们运行各类模拟，攻克从聚变能源到药物研发等一系列复杂的科学挑战。为了帮助社区在此基础上继续深入研究，我们已在 GitHub 上开源了相关的 Lean 库、问题规格说明（Problem Specifications）以及经过验证的解决方案。

由于计算资源密集型的量子线路既无法在经典计算机上进行完整测试，也无法在当前小规模的量子处理器上运行，我们必须通过数学手段证明其正确性。我们的 Agent 团队利用形式化定理证明器 Lean，对每一项结果都给出了严格证明。

尽管我们优先聚焦于未来可能对人类重大挑战（如清洁能源和药物设计）产生深远影响的领域，但该方法并不局限于这些特定问题。

- 我们找到了一种量子线路，有助于计算惯性约束聚变中的一项关键属性（惯性约束聚变是一种利用激光压缩氢燃料直至点火的聚变反应方式）。我们的 Agent 团队将所需的计算开销（综合考虑了所需量子比特数与操作门数量的度量指标）降低了 11.8 倍，并将所需的纠错量子比特内存从 5,650 个压缩至 4,338 个。

- Agent 团队还削减了模拟药物代谢中各类分子及某些光化学反应所需的开销；这类复杂反应以往极难由经典计算机完成模拟。对于一种常见的光敏分子，Agent 团队通过简化算法追踪粒子位置和电场力的方式，使量子模拟的开销降低了 8 倍。针对能够代谢人体大部分药物且对药物设计至关重要的细胞色素 P450（Cytochrome P450）酶，团队通过替换臃肿的内存查找逻辑，实现了 2.5 倍的性能提升，并将内存需求从 481 个量子比特降至 333 个。

- 此外，我们还改进了一项基础量子算法和一个广泛使用的算术底层模块。我们针对格罗弗算法（Grover's algorithm，一种用于在无序列表中检索目标的基础量子操作）的某种特定实现带来了 2.57 倍的加速；同时，针对反正弦函数（arcsin，一种被大量其他量子算法用于将数值加载至量子态的通用例程），实现了 290 倍的速度提升。

要在科学模拟中实际运行这些算法，所需的计算资源依然高于第一代容错量子计算机可能提供的能力，但这些优化提升依然意义非凡。

同样令我们振奋的，还有发现这些成果的研究范式。我们基于 Lean 为量子算法开发了一个全新的开源库，可供协同工作的多 Agent 团队调用，确保它们提出的构想均具备严格的数学正确性保障。随后，我们只需定义问题规范来设定研究方向，并监督 Agent 团队的进展。我们将自身的量子算法领域知识与构建 Agent 团队的方法相结合，最终催生了切实的科学突破。

这一套方法同样能够加速量子计算其他领域的研究，并在更广泛的维度上赋能科学发现。经过形式化证明验证的 AI 搜索方案，大幅压缩了以往需要数年人工设计的工作量，让研究人员得以将更多精力投入到问题定义与成果解读之中。

## 致谢

本项研究由 Google DeepMind 与 Google Quantum AI 合作完成。该成果凝结了论文全体作者的心血：Sergey Shirobokov、Ben Jaderberg、Katerina Hristova、George Tsoukalas、Johannes Bausch、Eric Wieser、Francisco J. H. Heras、Nicholas C. Rubin、Guang Hao Low、Sébastien Racanière、Nenad Tomašev、Lei M. Zhang、James D. Watson、Tanuj Khattar、Aws Albarghouthi、Stavan Jain、Harun Khan、Leopoldo Sarra、Andrew W. Senior、Michael Broughton、Hussain Masoom、Sergio Boixo、Ryan Babbush、Swarat Chaudhuri 与 Pushmeet Kohli。

我们还要感谢 Kevin Ishimwe、Ibrahim Alkhashem 和 Matthew Harrigan 针对 Lean 库提供的反馈与讨论；感谢 Emilien Dupont 和 Sebastian Nowozin 对论文手稿提出的意见；感谢 Brendan Tracey 在聚变应用方面给出的建议。最后，感谢 Uchechi Okereke、Ali Douraghy 和 Andy Song 提供的法务及政策支持，以及 Alex Wilkins、Evie Gray、Danielle Breen、Dimple Vijaykumar、Muinat Abdul、Jason Freidenfelds、Chris Kwaku-Abdullahi 和 Rob Ashley 在视觉呈现与成果传播方面给予的协助。

[返回索引](../索引.md)
