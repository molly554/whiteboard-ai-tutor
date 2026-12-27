# Drawing lab

[Try the water cycle](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water&lang=en) or [打开水循环演示](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water&lang=zh).

These four three-step lessons run locally by default. Choose **Draw a line**, **Place a point** or move a market curve. A stroke alone never asks for feedback. Select the action, choose **Ask about my drawing**, review the selection and press **Check**. A correction adds a dashed guide and an explanation while keeping the original mark. Use **Continue Step** to resume. A circle around an option or an ambiguous link gets no automatic correction.

默认使用本地规则。画线、标点或移动曲线后，选择要检查的动作，点击「检查我的图」，核对选区后再确认。纠线保留原笔迹。遇到两个可能的终点时，用「指选」补选目标，再检查同一条线。点「继续讲解」回到课程。

## What to try

The view box is 1600 × 900. All coordinates below refer to that space, independent of zoom. The first step always contains the complete task. Later steps add short explanations below it.

| Lesson | Action | Expected response |
| --- | --- | --- |
| [Water](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water) | Link vapor (350,405) to evaporation (1250,280). Try the reverse direction too. | Cooling can turn vapor into liquid. A dashed line points to condensation (1250,530). The correct link needs no extra drawing. |
| [Market](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=market) | Drag supply from (455,554) to (625,554). Choose **Select last move**. Restart, then drag demand from (455,346) to (625,346). | The first move gives a price of 4 and quantity of 6. The dashed comparison holds original supply fixed and shifts demand right by 2, giving a price of 6 and quantity of 6. The second move reaches that outcome directly. |
| [Parabola](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=plot) | Use the point tool at (1150,520), then (1150,340). | The first click marks (2,2). The guides meet at (2,4), since 2 × 2 = 4. Only point marks are interpreted as answers. |
| [Meters](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=circuit) | Link either the ammeter (350,280) or the voltmeter (350,530) to series (1250,280) or parallel (1250,530). Try halfway between the choices (1250,405). | The ammeter shares the lamp’s path. The voltmeter connects across it. A midpoint prompts clarification. |

## Rule contract

The browser imports `lesson(id, lang)`, `renderOps(id, lang, stepIndex, shifts)` and `judge(id, lang, input)` from [lessons.mjs](lessons.mjs). Languages are `en` and `zh`. Step indices start at zero. Each course declares `drawingLab: true`. Drawing instructions use ordinary v1 primitives plus stable reference names in `target` and draggable market lines in `curve`.

Pass selected marks as `{id, kind, color, points: [[x,y], ...]}`. A point uses `kind: "point"` with exactly one coordinate pair. For market moves, pass `action: {curve, from, to}`, where both positions contain `{supply, demand}`. Optional `obstacles` are local marks considered for guide placement only. Only the rendered selection should be submitted to a service. Never forward the entire input, lesson, corrections or local storage.

- Box hits use point-to-rectangle distance and the current screen scale in CSS pixels per board unit. The default limit is 12 px. A gap under 4 px between the two closest candidates calls for clarification. The optional `target` resolves a close tie. Both drawing directions work.
- The plot uses board coordinates (760 + 195x, 700 − 90y). Each axis must be within 0.20 of the target in data units, inclusive. Rounding is for display only.
- Market coordinates are (200 + 85Q, 710 − 52P). Supply has P = Q − s and demand has P = 10 + d − Q, where each horizontal shift is between −3 and 3. Their crossing has Q = (10 + d + s)/2 and P = (10 + d − s)/2. The comparison uses the original supply and shifts demand right by the magnitude of the selected move, capped at d = 3.
- Results contain `verdict`, localized `text`, optional guide instructions in `ops` and observed facts in `evidence`. A verdict is `correct`, `corrected`, `clarify` or `ignore`. Only a clear mismatch produces a guide. Label slots avoid existing ink. If all slots are covered, the explanation remains in the answer panel.

## Reproduce the checks

Run from the repository root with Node.js and the project’s Playwright development dependencies.

```sh
node bench/drawing.mjs
node bench/drawing.mjs --json
npx playwright test tests/drawing.spec.js --project=chromium
```

[The fixed suite](../../bench/drawing-cases.mjs) contains 32 synthetic traces, eight for each topic. The two expected answers, two clear errors, two ambiguities, one unrelated mark and one follow-up per topic have distinct checks. Each trace runs with three scale and stroke combinations across English and Chinese. Repeats share the same denominator.

| Rule check | Denominator |
| --- | --- |
| Identify a definite target, including a resolved follow-up | 20 |
| Correct a clear mistake | 8 |
| Ask before interpreting an ambiguous target | 8 |
| False positives on unrelated marks | 4 |
| Resolve a follow-up | 4 |
| Keep the script position during rule replay | 32 |

The command reports synthetic rules, patch contents and script reconstruction. Actual timed playback, network isolation and duplicate response handling have separate browser tests. A 32/32 result applies to these fixtures only. No live model, handwriting accuracy or learning outcomes are measured here. The historical benchmark and interactive recordings are separate.

32 例固定轨迹只验证四节课的预设规则、补绘与脚本位置。缩放与语言复测不增加样本数。实际页面播放、网络隔离与重复响应另有浏览器测试。这些数字不代表模型准确率、任意手写内容识别能力或真实学习效果。
