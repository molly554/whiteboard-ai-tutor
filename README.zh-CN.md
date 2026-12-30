<div align="center">

# Whiteboard AI Tutor · 白板 AI 导师

**开源 AI 家教，在交互式白板上边讲边画，一步步讲清数学证明和科学原理。**

[English](README.md) · 简体中文

**[▶ 看勾股证明](https://molly554.github.io/whiteboard-ai-tutor/player/index.html?run=main-or-gemini-4-argon-low-r1-pythagoras-3&sc=r1-pythagoras&lang=zh)** · **[动手画一笔](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water&lang=zh)** · **[对比模型板书](https://molly554.github.io/whiteboard-ai-tutor/compare.zh.html)**

演示在浏览器中运行，无需登录或 API 密钥，不调用模型。

<a href="https://molly554.github.io/whiteboard-ai-tutor/player/index.html?run=main-or-gemini-4-argon-low-r1-pythagoras-3&amp;sc=r1-pythagoras&amp;lang=zh"><img src="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/hero.png?v=proof-a5ea51a" alt="勾股定理的几何证明，四个直角三角形围出一个正方形。点击播放完整讲解。" width="800"></a>

<sub>同样的四个三角形，换一种拼法，为什么就能证明勾股定理？点击动画，逐步看 Gemini 4 Argon 的讲解。</sub>

[GPT-6.3 Astra 试评](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh) · [六模型评测](#排行榜) · [本地运行](#快速开始) · [绘图协议](protocol/PROTOCOL.md) · [MIT 许可](LICENSE)

</div>

## 白板可以用在哪些场景？

- **AI 家教** · [七月地球离太阳更远，为什么北半球反而更热？](https://molly554.github.io/whiteboard-ai-tutor/player/index.html?run=main-or-gemini-4-argon-low-r1-i1-seasons-distance-3&sc=r1-i1-seasons-distance&lang=zh) 看学生中途追问后，老师怎么在原图上接着讲地轴倾斜。
- **AI 学习助手** · [预测新的均衡点](https://molly554.github.io/whiteboard-ai-tutor/player/?s=w2-predict-equilibrium.en&lang=zh)。点击「播放」，等课程暂停后，把绿色圆点拖到你认为正确的位置。播放器会在本机检查答案。
- **在线教育平台** · [预览光合作用讲义](https://molly554.github.io/whiteboard-ai-tutor/lesson-pdf.html?run=main-or-haiku-5.5-low-r1-photosynthesis-3&sc=r1-photosynthesis&lang=zh)。把每一步板书和讲解保存为 PDF，学生可以从讲义跳回原课程复习。

公开示例使用录制课程和本地练习。开发者可以[在本机运行播放器](#快速开始)，或参考[绘图协议](protocol/PROTOCOL.md)接入自己的模型。

<details>
<summary>操作指南 · 手绘练习、同题对比与 PDF 导出</summary>

### 亲手试一笔

1. 打开[水循环练习](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water&lang=zh)，点 **画一条线**。
2. 故意把「水蒸气变成小水滴」连到 A「蒸发」，点 **检查我的图** → **检查**。
3. 看看白板如何保留你的原线，再补一条线指向 B「凝结」。点 **继续讲解** 回到课程。

演示根据线条的位置给出预写反馈，笔迹留在本机。另有 32 组固定轨迹用于回归测试。可选的本机模型转接仅用模拟响应测试过。

[四个练习的操作说明](docs/DRAWING.md) · [本机模型转接](protocol/DRAWING-TUTOR.md)

### 同一道题，对比两个模型

[打开模型对比](https://molly554.github.io/whiteboard-ai-tutor/compare.zh.html)：选择一道题和同一个思考档，
并排查看两份原始板书、评审意见与本次生成的耗时和费用。每份讲解都可单独打开播放器回放，对比链接可复制分享。

[筛选全部 64 块白板](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html#boards)：按题目、模型、评审结果和思考档查找案例。
中思考档只评审了三个场景；没有可用输出的单元与未评审的组合会分别标明。

### 将完整讲解保存为 PDF

在[画廊](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html#boards)中打开一节原版 v1 课程，点击 **PDF 预览** → **打印 / 另存为 PDF**。互动板件和手绘练习暂不支持导出 PDF。[试用课件预览](https://molly554.github.io/whiteboard-ai-tutor/lesson-pdf.html?run=main-or-haiku-5.5-low-r1-photosynthesis-3&sc=r1-photosynthesis&lang=zh)。

课件以 **A4 横向** 展示单节课的全部步骤：每步结束时的板书、完整原始讲解，长文本自动续页。打断续讲会先展示打断时的白板与学生追问，每页附有回放来源链接。

建议使用电脑端 **Chrome 或 Edge**，在打印窗口选择“另存为 PDF”，保留 A4 横向、默认缩放，并关闭浏览器额外的页眉页脚。手机可放大预览，保存方式取决于浏览器和系统。预览在独立标签页打开，原播放器的进度与速度保持不变。切换中英文只影响操作界面，不翻译原始讲解；无需 API 密钥或额外 PDF 服务。

</details>

## 快速开始

打开[在线画廊](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html)，或在本机用 Python 3 启动。回放、对比和导出 PDF 都无需安装额外依赖或提供 API 密钥。

```bash
git clone https://github.com/molly554/whiteboard-ai-tutor.git
cd whiteboard-ai-tutor
python serve.py
```

打开[本机中文画廊](http://localhost:8811/gallery.zh.html)，点击板书即可回放。[播放器](http://localhost:8811/player/?lang=zh)也能显示八个场景的绘图检查结果。

<details>
<summary>用自己的密钥生成新课（可选，按调用计费）</summary>

让本地服务保持运行。在另一个终端进入项目目录，设置环境变量 `OPENROUTER_API_KEY`。下面只检查一个模型是否可用，不会生成课程。

```bash
python -m pip install -r requirements.txt
python bench/run.py preflight --via openrouter --models sonnet-5.5
```

**可选的付费试跑**。下面这条命令会安排两次低推理档请求，分别生成一节课和一次学生追问。结果单独保存在 `my-smoke` 下。用同一条命令重试时，`--resume` 会跳过已成功的请求。

```bash
python bench/run.py smoke --via openrouter --models sonnet-5.5 --conds low --phase my-smoke --resume
```

一元二次方程示例解析成功后，可以[在本机回放](http://localhost:8811/player/?run=my-smoke-sonnet-5.5-low-r1-quadratic-1&sc=r1-quadratic&lang=zh)。请求记录见 `results/runs/my-smoke.jsonl`，课程文件在 `results/scripts/`。

</details>

<details>
<summary>复现完整评测与本机模拟</summary>

- 复现六模型评测时，按[完整步骤](docs/METHOD.md#5-reproduce)操作，另备 DeepSeek 密钥。建议用单独的工作副本，将新输出与仓库中的存档分开。汇总脚本读取 `main-or`、`main-ds` 两组记录及其检查结果，不会汇总 `my-smoke` 或默认的 `main.jsonl`。
- 本机模拟时，启动 `python bench/mock_server.py`，再在运行评测的终端设置 `WB_MOCK_BASE=http://127.0.0.1:8899`，并使用独立名称，例如 `--phase mock-smoke`。仅启动模拟服务时，运行器仍会请求真实模型。

</details>

## 工作原理

[开放绘图协议](protocol/PROTOCOL.md)把每一步讲解和 JSON 绘图指令放在一起，由浏览器逐笔播放。学生追问时，可以把当前板书和问题一起传给模型，让它沿用已有的图形和标注。

<details>
<summary>查看绘图流程、JSON 示例和打断续讲回放</summary>

```mermaid
flowchart LR
  Q([学生提问]) --> M[大模型 + 冻结的协议]
  M -- "流式输出 JSON 指令" --> P[播放器]
  P -- "写字、画线、擦除" --> B[(白板)]
  I([学生打断]) --> S[白板状态:<br>对象、位置、文字]
  B --> S
  S -- "问题 + 状态" --> M
```

模型不碰画布。它输出若干步骤，每一步有一句旁白和一组操作：

```json
{ "title": "The tilt", "say": "Earth's axis is tilted 23.5 degrees and keeps pointing the same way.",
  "ops": [
    { "op": "erase",   "ids": ["guess", "check"] },
    { "op": "write",   "id": "key", "x": 60, "y": 128, "text": "Real reason: the axis is tilted 23.5°", "size": 36, "color": "blue" },
    { "op": "ellipse", "id": "earth1", "cx": 280, "cy": 600, "rx": 34, "ry": 34, "color": "blue", "fill": "blue" },
    { "op": "line",    "id": "axis1", "x1": 255, "y1": 657, "x2": 305, "y2": 543 } ] }
```

一共六种操作（`write`、`line`、`rect`、`ellipse`、`path`、`erase`），画在 1600 × 900 的白板上。
完整提示词见 [`protocol/PROTOCOL.md`](protocol/PROTOCOL.md)（实测用的中文原文），另有[英文译本](protocol/PROTOCOL.en.md)。
第一条指令一到就能画，所以在最快的模型上，学生 2–4 秒就能看到第一笔，远早于整节课生成完。

### 打断

<div align="center">
<img src="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/interrupt.png" alt="学生打断供需曲线的讲解，模型在同一块板上接着讲" width="800">
</div>

学生插话时，应用中断当前的流，把问题和白板上的内容（每个对象的 id、类型、位置、文字）一起发给模型。
模型只回新的步骤，可以按 id 擦掉或批注已有的对象。

</details>

<details>
<summary>互动图形如何计算和判题</summary>

### 互动板件（实验）

这个独立实验让播放器根据几个参数算出图形，学生可以拖动图形来验证自己的预测。

- `widget` 操作（协议 v1.1 草稿）只写图形的种类和参数，例如
  `{"op": "widget", "id": "sd", "kind": "supply-demand", "params": {"demandShift": 2}}`，每个坐标、标注和读数都由播放器算出。它会展开成普通的 v1 操作，
  所以播放、检查脚本和已有录制都不受影响。
- 播放空闲时，可以拖动曲线或地球，也可以拖动圆点作答。播放器在本地检查落点，轻点或取消拖动会保留原来的作答状态。
- 目前有两个板件（供需、四季），都是手写的，配 4 节示例课：
  [在播放器里试试](https://molly554.github.io/whiteboard-ai-tutor/player/?s=w2-predict-equilibrium.en&lang=zh)。
- [回放一次学生打断后的续讲](https://molly554.github.io/whiteboard-ai-tutor/player/?dir=widgets/&sc=w-i1&run=wsmoke-sonnet-5.5-w-i1-1&lang=zh)。
  学生已经把供给曲线向右拖了 2 个单位。回放先还原这张图，再解释为什么价格降到 4、数量升到 6。
  网页播放的是已有录制，不会调用模型。PDF 预览仅支持原有的 v1 课程。
- 一次小规模的跟进实测（3 个模型、6 个任务、54 次调用、$0.37）：所有输出都能解析、通过格式检查，模型都选对了板件，板件没覆盖的题也没有被硬套。
  两个手写板件和 54 次调用，说明不了其他知识点和其他模型，更说明不了拖动是否帮助学习。这些调用不在上面的 288 次里，也不在排行榜上。

设置、协议草稿、结果和局限见 [`docs/INTERACTIVE.zh-CN.md`](docs/INTERACTIVE.zh-CN.md)（[English](docs/INTERACTIVE.md)）。

</details>

<details>
<summary>查找播放器、课程数据和模型适配器</summary>

### 仓库结构

```
protocol/      冻结的提示词（实测用的中文原文 + 英文译本）和 v1.1 板件草稿
scenarios/     5 节课、3 次追问，另含 widgets/ 互动示例与 drawing/ 手绘练习
player/        网页播放器与绘图检查工具，无需构建
  lab/         使用本地规则的手绘练习
  ink/         笔迹处理
  tutor/       可选的教学模型适配器
  widgets/     互动图形与运行环境
tutor_server.py  可选的本地模型转接服务
bench/         运行器、各家接口适配、汇总、盲评辅助脚本、图表和动图生成
results/
  runs/        每一次 API 调用：耗时、token 用量、费用、原始输出
  scripts/     263 份解析成功的输出，可直接重放
  lint/        每次调用的检查结果
  review/      64 份渲染板书、盲评分数、编号对应表和评语
  astra/       三模型试评、AI 评语、课程脚本与回放页
  widgets/     板件实验：原始调用、输出和汇总（与 v1 结果分开存放）
docs/          报告、方法、图表和动图
index.html     全部评审板的画廊（也是 GitHub Pages 的入口）
audit.html     18 份备查板书
```

</details>

## AI 讲对了，图也画对了吗？

[看这张供需图](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh&sc=r1-supply-demand)。GPT-6.3 Astra 讲对了需求增加时价格如何变化，标出的新均衡点却离两条曲线的交点约 **80 像素**。回放时留意它在哪一步画偏了。

最初的 [LLM 评测](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html#benchmark)覆盖 Claude、Gemini 和 DeepSeek 三个系列的 **6 个模型、288 次生成、64 份盲评板书**。按主要错误分类，20 份未通过的板书里，**6 份**把季节或方向画反，另有 **6 份**把交点标偏。[并排看六个模型怎么证明勾股定理](#同一个问题六个模型)。

## GPT-6.3 Astra 在八道原题上的表现

每个模型每题取一份答案。两个独立的 GPT-6.3 Astra 会话分别看最终板书和逐步讲解，评审时隐藏了生成模型的名称。

| 模型 | 两次评审均通过 | 评审有分歧 | 均未通过 |
|---|---:|---:|---:|
| GPT-6.3 Astra | 7/8 | 0 | 1 |
| GPT-6.2 Sol | 8/8 | 0 | 0 |
| Gemini 3.8 Flash | 4/8 | 1 | 3 |

Astra 用 Codex 高推理档生成首稿，Sol 和 Flash 取自低推理档存档的首次输出。样本小、生成条件不同，Astra 也评了自己的答案。结果单列，[原排行榜](#排行榜)保持不变。

[查看三模型回放](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh) · [6 个互动案例](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh&sc=w-l1) · [32 组笔迹](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh&sc=ink) · [评测方法](results/astra/README.md)

## 排行榜

Gemini 4 Argon 的 11 份受评板书全部通过。DeepSeek V4.1 Flash 起笔只需 2.5 秒（中位数），但低推理档的 24 次生成有 7 次出现空白板。[并排比较两个模型](https://molly554.github.io/whiteboard-ai-tutor/compare.zh.html)。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/leaderboard-dark.svg">
  <img src="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/leaderboard-light.svg" alt="排行榜：盲评通过比例、第一笔耗时、单个知识点成本" width="900">
</picture>

[浏览 64 份盲评板书](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html#boards) · [完整报告](docs/REPORT.zh-CN.md) · [评测方法](docs/METHOD.md)

<details>
<summary>六模型明细 · 评分、起笔速度和单课成本</summary>

首轮评测使用同一份提示词，覆盖数学、科学和经济学的 8 个场景。每个模型测试两档推理，每档重复 3 次。

主测试花费 3.84 美元，另有 0.99 美元用于冒烟测试，合计 4.83 美元。[浏览得分和原始记录](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html#benchmark) · [阅读完整报告](docs/REPORT.zh-CN.md)

| 模型 | 盲评通过 | 严口径 | 第一笔（讲解，p50） | 单个知识点成本 | 主要问题 |
|---|---|---|---|---|---|
| Gemini 4 Argon | **11 / 11** | 11 | 8.0 秒 | $0.0277 | 本轮单课成本最高 |
| Claude Haiku 5.5 | 9 / 11 | 9 | 12.9 秒 | $0.0019 | 低档也会思考，所以起笔晚 |
| Gemini 3.8 Flash | 8 / 11 | 8 | 3.4 秒 | $0.0080 | 标的点不在曲线上，位置标错 |
| Claude Sonnet 5.5 | 7 / 11 | 5 | 2.8 秒 | $0.0158 | 版面最干净，但图经常和文字对不上 |
| DeepSeek V4 Pro | 5 / 10 | 4 | 3.8 秒 | $0.0064 | 文字叠在一起、盖住原图（关闭思考时） |
| DeepSeek V4.1 Flash | 4 / 10 | 4 | **2.5 秒** | $0.0017 | 24 次调用里 7 次画出空白板（关闭思考时） |

延迟和成本是低思考档的数字。「严口径」把「标出的点离真正交点 20–35 像素」的板也算不通过。
每个模型只评了 10 或 11 份板书，通过率接近时很难分出高下，详见[局限](#局限)。

</details>

<details>
<summary>64 份板书如何抽样和评分</summary>

### 怎么评的

```mermaid
flowchart LR
  R[288 次调用] --> A[自动指标:<br>解析、协议、延迟、成本]
  R --> L[检查脚本:<br>出界、重叠]
  R --> X[渲染成品板]
  X --> Z[随机编号,<br>隐藏模型名]
  Z --> V[按固定评分表盲评]
  V --> U[揭盲,<br>汇总]
  U --> H[选出 18 份备查板书]
```

- **抽样。** 低思考档每个「模型 × 场景」取 1 块（48 块），中思考档取三个场景（16 块）。三次重复里取检查脚本结果居中的那次，不取最好的。
- **盲评。** 成品板渲染成图片并换成随机编号；打分全部落盘后才打开对应表（[`bench/blind_view.py`](bench/blind_view.py) 从不输出模型名）。
- **通过标准。** 内容正确、图文一致、版面评分至少 1 分（满分 2 分）。遇到学生追问，还必须回答问题。评审另行记录讲解是否完整、是否保留了原有板书。
- **评审者。** Claude Fable 5.2，不在被测模型之列。它按图上的像素位置核对几何关系（点是不是在交点上，地轴朝哪边倾）。
- **评审状态。** 已公布的分数来自 AI 盲评。[18 份备查板书](https://molly554.github.io/whiteboard-ai-tutor/audit.html)可供查看，成绩中未计入人工复核结果。

细节和复现步骤见 [`docs/METHOD.md`](docs/METHOD.md)，完整报告见 [`docs/REPORT.zh-CN.md`](docs/REPORT.zh-CN.md)（[English](docs/REPORT.md)）。

</details>

<details>
<summary>11 个模型的速度和成本 · 另测 264 次</summary>

### 第二轮：速度和成本（2026 年 12 月）

这一轮测等待时间和单课成本。11 个模型用同一份提示词，每个场景各跑三次，共 8 个场景、264 次调用，花费 2.55 美元。推理关闭或设为低档。结果不计入[原排行榜](#排行榜)。后续的 [Astra 试评](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh) 从这里取了 16 份板书做 AI 盲评，GPT-6.2 Sol 和 Gemini 3.8 Flash 各 8 份。

| 模型 | 原样画得出来 | 加下面的兜底规则后 | 第一步出完，中位数 | P90 | 讲到一半要停下来等 | 每课 API 费用 |
|---|--:|--:|--:|--:|--:|--:|
| DeepSeek V4.1 Flash（关思考） | 19/24 | 24/24 | 2.2 秒 | 3.3 秒 | 0/24 | $0.002 |
| Claude Haiku 5.5（关思考） | 13/24 | 13/24 | 2.4 秒 | 2.9 秒 | 0/13 | $0.001 |
| Claude Sonnet 5.5 | 22/24 | 23/24 | 2.9 秒 | 9.4 秒 | 0/22 | $0.018 |
| GPT-6.2 Sol | 24/24 | 24/24 | 3.6 秒 | 4.8 秒 | 0/24 | $0.011 |
| Gemini 3.8 Flash | 24/24 | 24/24 | 4.1 秒 | 4.8 秒 | 0/24 | $0.008 |
| 千问 4 Max（关思考） | 24/24 | 24/24 | 5.3 秒 | 7.9 秒 | 2/24 | $0.012 |
| GPT-6 Luna | 11/24 | 24/24 | 5.5 秒 | 9.4 秒 | 0/24 | $0.001 |
| 千问 3.8 Flash（关思考） | 24/24 | 24/24 | 6.3 秒 | 10.2 秒 | 7/24 | $0.001 |
| GLM 5.4 | 24/24 | 24/24 | 6.9 秒 | 13.7 秒 | 0/24 | $0.009 |
| Gemini 4 Hydrogen | 24/24 | 24/24 | 9.3 秒 | 13.5 秒 | 0/24 | $0.031 |
| Kimi K3.1 Pro（关思考） | 14/24 | 23/24 | 11.7 秒 | 14.8 秒 | 8/23 | $0.026 |

这一轮所有的空白板都是同一个原因：模型在每一笔里漏写了 `"op"` 字段，播放器分不出这一笔是画线还是写字。类型其实能从
其余字段看出来（有 `text` 是写字，`x1 y1 x2 y2` 是画线，`x y w h` 是画框，`cx cy rx ry` 是画圆），「加兜底规则后」那一列就是
这么补的。模型干脆用文字回答、不画板的情况，这条规则救不了，Haiku 5.5 关思考后有 11 次是这样。

「第一步出完」指收到完整第一步所用的时间。「停下来等」指按估计语速，读完这一步的旁白一秒后，下一步仍未到达。费用取五道整课题的平均值。

**为什么 Sonnet 能画出 23 份板书，停顿一栏却是 0/22？** 一节四季课中，模型先写了两步初稿，又给出七步修正版。计时对应初稿，绘图用的是修正版，只有其余 22 份能逐步匹配时间、计算停顿。

全部请求从洛杉矶的同一台机器发出。DeepSeek 直连，其余模型通过 OpenRouter 固定到各自的官方服务商。每个模型只有 24 次，差一两份板书很难分出高下。

原始调用（含每一段输出到达的时间）：[`results/runs/wb2.jsonl`](results/runs/wb2.jsonl)。

</details>

<details>
<summary>样本规模、计时和其他局限</summary>

### 局限

- **评审样本小。** 每个模型评了 10 或 11 份板书，9 / 11、8 / 11、7 / 11 之间分不出高下。
- **只看了最终画面。** 另外补看了 6 块板在最大一次擦除之前的画面；其余中间状态和动画节奏没有评。
- **只有一份提示词。** 协议冻结在一种写法上，而且是中文的；换一种写法，排名可能会变。
- **八个场景、三次重复。** 都是中学程度的科学、数学和经济题，说明不了真实学生问题下的表现。
- **延迟是在一台桌面电脑上测的**，Claude 和 Gemini 还多经过 OpenRouter 一跳。只适合模型之间互相比较。
- **中思考档的结果被上限截断。** 23 次调用撞上 8000 token 上限，那一档的解析成功率反映的是截断，不是能力。
- **手写字体取决于系统。** 播放器用的是 Windows 自带的 Ink Free；在其他系统上会退回到通用手写体，重放的样子可能和评审用的板书图片（在 Windows 上渲染）不一样。
- **价格会变。** 成本按 2026-11-11 的官方标价计算。

</details>

## 同一个问题，六个模型

「勾股定理为什么成立？」每个模型各取一份低推理档的原始板书。

<table>
<tr>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B62.png" alt="Gemini 4 Argon"><br><sub><b>Gemini 4 Argon</b> · 通过 · 两种摆法，几何精确</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B54.png" alt="Gemini 3.8 Flash"><br><sub><b>Gemini 3.8 Flash</b> · 通过 · 同一个证明，高亮框放偏</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B01.png" alt="Claude Haiku 5.5"><br><sub><b>Claude Haiku 5.5</b> · 通过 · 代数推导版</sub></td>
</tr>
<tr>
<td><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B48.png" alt="Claude Sonnet 5.5"><br><sub><b>Claude Sonnet 5.5</b> · 通过 · 写完推导又擦掉</sub></td>
<td><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B16.png" alt="DeepSeek V4 Pro"><br><sub><b>DeepSeek V4 Pro</b> · 不通过 · c² 正方形没有画在斜边上，大小也不对</sub></td>
<td><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B61.png" alt="DeepSeek V4.1 Flash"><br><sub><b>DeepSeek V4.1 Flash</b> · 不通过 · 板上没有形成论证</sub></td>
</tr>
</table>

全部 64 块评审板和每块的结论、评语都在[在线画廊](https://molly554.github.io/whiteboard-ai-tutor/gallery.zh.html)里，点任意一块板可以看它被写出来的过程。

<details>
<summary>查看六项发现和三张典型错图</summary>

### 发现了什么

1. **讲解正确，图也可能画错。** [按主要错误分类](docs/REPORT.zh-CN.md)，最常见的两类问题是季节或方向画反、交点标偏。下方可以看到这两种错例。
2. **没有全能冠军。** Gemini 4 Argon 画得最准（11 / 11）。Claude Sonnet 5.5 起笔用时 2.8 秒，版面最干净。Claude Haiku 5.5 的单课成本约为前两者的 1/8 到 1/15，通过了 9 / 11。
3. **又快又便宜的模型，关掉思考后可能根本不按协议写。** DeepSeek V4.1 Flash 在 24 次调用里有 7 次，指令里没有 `op` 字段：JSON 能解析，但什么都画不出来。
4. **自动检查脚本是个糟糕的裁判。** 它给 64 块板里的 41 块判了「硬错误」，盲评认为其中 26 块合格。它惩罚内容丰富的图（标注贴着线），却看不出最主要的问题：图和自己的标注矛盾。
5. **多思考换来的主要是等待。** 开启思考后，Gemini 3.8 Flash 和两个 DeepSeek 模型的第一笔要等 30–120 秒，另有 23 次调用没画完就撞上了 8000 token 的输出上限。
6. **打断能接住，但接得不整洁。** 24 块打断板全部回答了学生的问题；其中 11 块把新内容压在原图上，或者把整板擦掉重来。

<table>
<tr>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B09.png" alt="季节标注对调"><br><sub><b>标注对调。</b>北端朝向太阳的地球旁写着「北半球冬天」。（Claude Sonnet 5.5）</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B40.png" alt="均衡点不在交点上"><br><sub><b>点不在交点上。</b>E₂ 画在供给线上、D₂ 与 S 交点的上方，P₂ 和 Q₂ 因此读错。（Gemini 3.8 Flash）</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B39.png" alt="标题叠字"><br><sub><b>叠字。</b>每一步的小标题都写在同一个位置。（DeepSeek V4 Pro）</sub></td>
</tr>
</table>

</details>

## Lynote 的学习工具

- **[AI Study Guide Maker](https://github.com/lynote-ai/ai-study-guide-maker/blob/main/README.zh-CN.md)** — 把课堂笔记、PDF 和课件变成可互动的复习指南。按章节复习重点，先看提示再答题，答完还能对照原文看讲解。
- **[Lynote AI Study Agent](https://lynote.ai/ai-study-guide-maker)** — 一个学习助手，可以把 PDF、课程录音和视频整理成笔记、闪卡和测验。

## 项目更新与参与

已发布的改进见[更新日志](CHANGELOG.md)，后续方向见[路线图](ROADMAP.md)。
画廊与播放器都是静态网页，重放示例无需构建、托管推理服务或 API 密钥。
界面支持中英文，录制的模型输出保留原始语言。

欢迎参与白板动画、可视化学习与教育 AI 相关改进。请先阅读[中文贡献指南](CONTRIBUTING.zh-CN.md)，
再查看[公开任务](https://github.com/molly554/whiteboard-ai-tutor/issues)。

<details>
<summary>可以参与的改进</summary>

### 值得接着测的方向

- 更高层的指令（`mark_intersection(a, b)`、`label(id, text)`），让代码而不是模型去算位置。这正对着最常见的错误（[#7](https://github.com/molly554/whiteboard-ai-tutor/issues/7)）。
  由参数算出整张图的「互动板件」是其中的一次独立尝试，见 [`docs/INTERACTIVE.zh-CN.md`](docs/INTERACTIVE.zh-CN.md)。
- 第二遍：把模型自己画出的板截图给它看，让它修正。
- 用视觉模型当裁判并和人工结论对照，代替检查脚本当闸门。
- 给旁白配语音，以及真正的「写到一半被打断」。

</details>

<details>
<summary>本项目和 OpenAI Skydive 的关系</summary>

### 和 OpenAI 的 Skydive 是什么关系

这里展示的是边讲边画、学生中途追问的交互。公开课程使用录制回放，没有实时语音，也不会读取屏幕或操作电脑。本项目独立开发，与 OpenAI 无隶属关系。

</details>

## 许可

[MIT](LICENSE)。`results/` 里的模型输出仅用于研究和对比。

## 特别鸣谢

[AtomGit](https://atomgit.com/Lynote/whiteboard-ai-tutor) 提供国内镜像，方便中国大陆用户访问项目与下载发布版本。

[模真真](https://mozhenzhen.com/go/whiteboard-ai-tutor) 提供 AI 模型比价与接口验证工具。
