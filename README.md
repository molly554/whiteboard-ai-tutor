<div align="center">

# Whiteboard AI Tutor

**An open-source AI tutor that teaches math and science by drawing each step on an interactive whiteboard.**

English · [简体中文](README.zh-CN.md)

**[▶ Watch the proof](https://molly554.github.io/whiteboard-ai-tutor/player/index.html?run=main-or-gemini-4-argon-low-r1-pythagoras-3&sc=r1-pythagoras&lang=en)** · **[Draw an answer](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water)** · **[Compare models](https://molly554.github.io/whiteboard-ai-tutor/compare.html)**

Try the demos in your browser. No sign-up, API key or live model calls.

<a href="https://molly554.github.io/whiteboard-ai-tutor/player/index.html?run=main-or-gemini-4-argon-low-r1-pythagoras-3&amp;sc=r1-pythagoras&amp;lang=en"><img src="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/hero.png?v=proof-a5ea51a" alt="Four right triangles form a square in a proof of the Pythagorean theorem. Click to replay the lesson." width="800"></a>

<sub>Four triangles, two arrangements, one proof. Click to replay the full Gemini 4 Argon lesson at your own pace.</sub>

[GPT-6.3 Astra results](https://molly554.github.io/whiteboard-ai-tutor/results/astra/) · [Six-model benchmark](#leaderboard) · [Quickstart](#quickstart) · [Drawing protocol](protocol/PROTOCOL.en.md) · [MIT license](LICENSE)

</div>

## What can you build with the whiteboard?

- **AI tutor** · [Why is the Northern Hemisphere warmer in July when Earth is farther from the Sun?](https://molly554.github.io/whiteboard-ai-tutor/player/index.html?run=main-or-gemini-4-argon-low-r1-i1-seasons-distance-3&sc=r1-i1-seasons-distance&lang=en) Replay a student’s interruption and watch the tutor explain axial tilt on the same board.
- **AI study assistant** · [Predict the new equilibrium](https://molly554.github.io/whiteboard-ai-tutor/player/?s=w2-predict-equilibrium.en). Press **Play**, then drag the green dot when the lesson pauses. The player checks your answer locally.
- **Online learning platform** · [Preview a geometry handout](https://molly554.github.io/whiteboard-ai-tutor/lesson-pdf.html?run=main-or-gemini-4-argon-low-r1-pythagoras-3&sc=r1-pythagoras&lang=en). Give students a printable copy of each step with a link back to the animated lesson.

The examples use recorded lessons and local exercises. To build your own lessons, start with the [local player](#quickstart) and [drawing protocol](protocol/PROTOCOL.en.md).

<details>
<summary>Practice drawing, compare two lessons or export a PDF</summary>

### Try a line of your own

1. Open the [water cycle exercise](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water) and choose **Draw a line**.
2. Deliberately connect **Vapor to droplets** to **A. Evaporation**. Select **Ask about my drawing** → **Check**.
3. Watch the tutor keep your line and add one to **B. Condensation**. Select **Continue Step** to resume.

The demo uses geometry rules and written feedback. Your marks stay on your device. A separate regression suite covers 32 scripted inputs. The optional local relay has only been tested with simulated responses.

[All four exercises](docs/DRAWING.md) · [Local relay](protocol/DRAWING-TUTOR.md)

### Compare the same question across models

[Open the model comparison](https://molly554.github.io/whiteboard-ai-tutor/compare.html): choose a question and thinking setting,
then inspect two original boards, review notes and recorded run metrics side by side. Open each replay independently and copy a link to share the selected comparison.

[Browse all 64 reviewed boards](https://molly554.github.io/whiteboard-ai-tutor/#boards) using question, model, verdict and thinking-setting filters.
The medium-thinking review covers only three scenarios. Missing usable outputs and unreviewed combinations are shown separately.

### Save a complete lesson as PDF

Open an original v1 lesson in the [gallery](https://molly554.github.io/whiteboard-ai-tutor/#boards). Choose **PDF preview** in the player, then **Print / Save as PDF**. Interactive widgets and drawing exercises do not support PDF export. [Try a lesson preview](https://molly554.github.io/whiteboard-ai-tutor/lesson-pdf.html?run=main-or-gemini-4-argon-low-r1-pythagoras-3&sc=r1-pythagoras&lang=en).

The preview includes every step-end board and the full original explanation on **A4 landscape** pages; long explanations continue onto extra pages. Interrupted lessons start with the board at interruption and the student's question. Each page links back to the replay.

Use desktop **Chrome or Edge**, select **Save as PDF**, and keep A4 landscape at the default scale with browser headers/footers off. Phone previews can be enlarged; saving depends on the browser and system. The preview opens separately and preserves the source player's progress and speed. English/Chinese controls do not translate the recorded lesson. No API key or server-side PDF service is needed.

</details>

## Quickstart

Open the [gallery](https://molly554.github.io/whiteboard-ai-tutor/) or run it locally with Python 3. Playback, comparisons and PDF export need no extra packages or API key.

```bash
git clone https://github.com/molly554/whiteboard-ai-tutor.git
cd whiteboard-ai-tutor
python serve.py
```

Open [the local gallery](http://localhost:8811/) to replay a board. The [player](http://localhost:8811/player/) also shows the drawing checks for the eight scenarios.

<details>
<summary>Generate a new lesson with your own key · optional paid test</summary>

Leave the local server running. In a second terminal, open the project folder and set `OPENROUTER_API_KEY` in your environment. This example uses only one model. The preflight checks availability without generating a lesson.

```bash
python -m pip install -r requirements.txt
python bench/run.py preflight --via openrouter --models sonnet-5.5
```

**Optional paid test.** The following command schedules two requests at low reasoning, one lesson and one interruption. It stores them under `my-smoke`. Repeating it with `--resume` skips previously successful requests.

```bash
python bench/run.py smoke --via openrouter --models sonnet-5.5 --conds low --phase my-smoke --resume
```

Once the quadratic lesson parses, [replay it locally](http://localhost:8811/player/?run=my-smoke-sonnet-5.5-low-r1-quadratic-1&sc=r1-quadratic). Check `results/runs/my-smoke.jsonl` for errors and `results/scripts/` for saved lessons.

</details>

<details>
<summary>Full benchmark and local simulation</summary>

- To reproduce the six-model study, follow [the full procedure](docs/METHOD.md#5-reproduce) in a separate working copy with fresh output files. The full run needs a DeepSeek key as well. The aggregator reads `main-or` and `main-ds` plus their lint results. It ignores `my-smoke` and the default `main.jsonl`.
- For local simulation, start `python bench/mock_server.py` and set `WB_MOCK_BASE=http://127.0.0.1:8899` in the terminal running the benchmark. Use a separate phase such as `--phase mock-smoke`. Starting the mock server alone leaves the runner connected to the real providers.

</details>

## How it works

The [open drawing protocol](protocol/PROTOCOL.en.md) pairs a line of explanation with JSON drawing commands. The browser animates each step. A follow-up question can include the current board so the next answer can reuse existing shapes and labels.

<details>
<summary>See the protocol, JSON example and interruption replay</summary>

```mermaid
flowchart LR
  Q([Student question]) --> M[LLM + frozen protocol]
  M -- "streams JSON ops" --> P[Player]
  P -- "handwriting, strokes, erasing" --> B[(Board)]
  I([Student interrupts]) --> S[Board state:<br>objects, positions, text]
  B --> S
  S -- "question + state" --> M
```

The model never touches a canvas. It emits steps, each with a line of narration and a list of operations:

```json
{ "title": "The tilt", "say": "Earth's axis is tilted 23.5 degrees and keeps pointing the same way.",
  "ops": [
    { "op": "erase",   "ids": ["guess", "check"] },
    { "op": "write",   "id": "key", "x": 60, "y": 128, "text": "Real reason: the axis is tilted 23.5°", "size": 36, "color": "blue" },
    { "op": "ellipse", "id": "earth1", "cx": 280, "cy": 600, "rx": 34, "ry": 34, "color": "blue", "fill": "blue" },
    { "op": "line",    "id": "axis1", "x1": 255, "y1": 657, "x2": 305, "y2": 543 } ] }
```

Six operations (`write`, `line`, `rect`, `ellipse`, `path`, `erase`) on a 1600 × 900 board. The full prompt is
[`protocol/PROTOCOL.md`](protocol/PROTOCOL.md) (the tested prompt, in Chinese) with an
[English translation](protocol/PROTOCOL.en.md). Because the first operation is usable as soon as it arrives, the
student sees the first stroke after two to four seconds on the fastest models, long before the lesson has finished
generating.

### Interruptions

<div align="center">
<img src="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/interrupt.png" alt="A student interrupts a supply-and-demand lesson; the model continues on the same board" width="800">
</div>

When the student cuts in, the app stops the stream and sends the model the question together with what is on the
board (every object's id, type, bounding box and text). The model replies with new steps only; it may erase or
annotate existing objects by id.

</details>

<details>
<summary>How draggable diagrams work</summary>

### Interactive widgets (experiment)

In this separate experiment, the player computes the diagram from a few parameters. Students can then drag the diagram to test a prediction.

- A `widget` operation (a protocol v1.1 draft) names a figure and its parameters, for example
  `{"op": "widget", "id": "sd", "kind": "supply-demand", "params": {"demandShift": 2}}`. The player works out every coordinate, label
  and readout. It lowers to ordinary v1 operations, so playback, the linter and the recordings are unchanged.
- When playback is idle, drag a curve, move the Earth or answer a question by dragging a dot. The player checks
  the drop locally. A tap or cancelled drag leaves the previous answer in place.
- Two widgets exist so far (supply and demand, seasons), written by hand, with four example lessons:
  [try them](https://molly554.github.io/whiteboard-ai-tutor/player/?s=w2-predict-equilibrium.en).
- [Replay a student interruption](https://molly554.github.io/whiteboard-ai-tutor/player/?dir=widgets/&sc=w-i1&run=wsmoke-sonnet-5.5-w-i1-1).
  The student moved supply right by 2. The replay restores that board before explaining why price fell to 4 and quantity rose to 6.
  This is a recording. The web demo makes no model calls. PDF preview is available for the original v1 lessons only.
- In a small follow-up run (3 models, 6 tasks, 54 calls, $0.37) every output parsed and passed the schema check, and the
  models chose the right widget, or none for a topic no widget covers. Two hand-written widgets and 54 calls say nothing
  about other topics or models, and nothing about whether dragging helps anyone learn. These calls are not part of the 288
  above and not on the leaderboard.

Setup, protocol draft, results and limits: [`docs/INTERACTIVE.md`](docs/INTERACTIVE.md).

</details>

<details>
<summary>Find the player, lesson data and model adapters</summary>

### Repository layout

```
protocol/      the frozen prompt (tested version in Chinese, plus an English translation) and the v1.1 widget draft
scenarios/     5 lessons, 3 interruptions, plus separate widgets/ and drawing/ exercises
player/        browser player and drawing checks, no build step
  lab/         drawing exercises using local rules
  ink/         stroke handling
  tutor/       optional tutor adapter
  widgets/     interactive diagrams and runtime
tutor_server.py  optional local model relay
bench/         runner, provider adapters, aggregation, blind-review helpers, chart and animation builders
results/
  runs/        every API call: timings, token usage, cost, raw output
  scripts/     the 263 outputs that parsed, ready to replay
  lint/        linter output per run
  review/      64 rendered boards, blind scores, ID mapping and notes
  astra/       three-model pilot, AI reviews, scripts and replay page
  widgets/     the widget experiment: raw calls, outputs and summary (separate from the v1 results)
docs/          report, method, chart and animation assets
index.html     gallery of all reviewed boards (also the GitHub Pages entry point)
audit.html     18 boards selected for optional review
```

</details>

## Can an AI explain a graph correctly and still draw it wrong?

[Look at this supply and demand graph](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?sc=r1-supply-demand). GPT-6.3 Astra correctly explains why the price rises, then marks the new equilibrium about **80 pixels away** from where the curves cross. Replay the steps to see when the dot lands.

The [original LLM benchmark](https://molly554.github.io/whiteboard-ai-tutor/#benchmark) covers **288 runs** across **6 models** in the Claude, Gemini and DeepSeek families. We blind-reviewed **64 boards**. Two problems accounted for **12 of the 20 failures**. Six boards reversed a season or direction, and six marked a point away from the intersection. [See how all six drew the same proof](#same-question-six-models).

## GPT-6.3 Astra on the original eight questions

We sampled one answer per model per question. Two separate GPT-6.3 Astra sessions reviewed the final drawing and step-by-step explanation with the model names hidden.

| Model | Both passed | Split decision | Neither passed |
|---|---:|---:|---:|
| GPT-6.3 Astra | 7/8 | 0 | 1 |
| GPT-6.2 Sol | 8/8 | 0 | 0 |
| Gemini 3.8 Flash | 4/8 | 1 | 3 |

Astra produced fresh drafts in Codex with high reasoning. Sol and Flash use the first archived low-reasoning run for each question. The sample is small, the settings differ, and Astra judged its own work alongside the other models. We keep this pilot separate from the [original leaderboard](#leaderboard).

[Replay all three models](https://molly554.github.io/whiteboard-ai-tutor/results/astra/) · [Six widget cases](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?sc=w-l1) · [32 ink cases](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?sc=ink) · [Review method](results/astra/README.md)

## Leaderboard

Gemini 4 Argon passed all 11 of its reviewed boards. DeepSeek V4.1 Flash started drawing in a median of 2.5 seconds, but 7 of its 24 low-reasoning runs produced a blank board. [Compare two models side by side](https://molly554.github.io/whiteboard-ai-tutor/compare.html).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/leaderboard-dark.svg">
  <img src="https://molly554.github.io/whiteboard-ai-tutor/docs/assets/leaderboard-light.svg" alt="Leaderboard: blind-review pass share, time to first stroke, cost per lesson" width="900">
</picture>

[Browse 64 reviewed boards](https://molly554.github.io/whiteboard-ai-tutor/#boards) · [Full report](docs/REPORT.md) · [Method](docs/METHOD.md)

<details>
<summary>Six models · scores, latency and cost per lesson</summary>

The original study used the same prompt across eight math, science and economics scenarios, with two reasoning settings and three runs per setting.

The main runs cost $3.84 and smoke tests cost $0.99, for a total of $4.83. [Browse the scores and recorded runs](https://molly554.github.io/whiteboard-ai-tutor/#benchmark) or [read the full report](docs/REPORT.md).

| Model | Blind review: boards passed | Strict | First stroke (lesson, p50) | Cost per lesson | Main weakness |
|---|---|---|---|---|---|
| Gemini 4 Argon | **11 / 11** | 11 | 8.0 s | $0.0277 | highest cost per lesson in this sample |
| Claude Haiku 5.5 | 9 / 11 | 9 | 12.9 s | $0.0019 | thinks even on the low setting, so it starts late |
| Gemini 3.8 Flash | 8 / 11 | 8 | 3.4 s | $0.0080 | marks points off the curves, mislabels positions |
| Claude Sonnet 5.5 | 7 / 11 | 5 | 2.8 s | $0.0158 | cleanest layout, but the figure often contradicts the text |
| DeepSeek V4 Pro | 5 / 10 | 4 | 3.8 s | $0.0064 | overprinted text, covered diagrams (thinking off) |
| DeepSeek V4.1 Flash | 4 / 10 | 4 | **2.5 s** | $0.0017 | 7 of 24 calls drew a blank board (thinking off) |

Latency and cost are for the low-thinking setting. "Strict" also fails boards where a marked point sits 20–35 px off
the true intersection. With only 10 or 11 reviewed boards per model, small differences in pass rates are inconclusive. See [Limitations](#limitations).

</details>

<details>
<summary>How we sampled and scored 64 boards</summary>

### How it was evaluated

```mermaid
flowchart LR
  R[288 runs] --> A[Automatic metrics:<br>parse, protocol, latency, cost]
  R --> L[Linter:<br>off-board, overlaps]
  R --> X[Render final boards]
  X --> Z[Random ids,<br>model names hidden]
  Z --> V[Blind review<br>with a fixed rubric]
  V --> U[Unblind,<br>aggregate]
  U --> H[18 boards set aside for optional audit]
```

- **Sample.** One board per model and scenario at low thinking (48), plus three scenarios at medium thinking (16).
  Of the three repeats, the one with the median linter score was taken, not the best one.
- **Blind.** Boards were rendered to images under random ids. Scores were written to disk before the id mapping was
  opened ([`bench/blind_view.py`](bench/blind_view.py) never prints a model name).
- **Pass criteria.** A board must be factually correct, match the explanation and score at least 1 out of 2 for layout. An interruption must also answer the student's question. Reviewers recorded completeness and whether the tutor preserved the existing drawing separately.
- **Reviewer.** Claude Fable 5.2, which was not one of the tested models. It checked geometry from pixel positions
  (is the dot on the intersection? which way does the axis lean?).
- **Review status.** The published verdicts come from AI review. The [18-board audit sample](https://molly554.github.io/whiteboard-ai-tutor/audit.html) is available for inspection. No human audit is included in the scores.

Details and the exact reproduction steps are in [`docs/METHOD.md`](docs/METHOD.md). The full write-up is
[`docs/REPORT.md`](docs/REPORT.md) ([中文](docs/REPORT.zh-CN.md)).

</details>

<details>
<summary>Speed and cost across 11 models · 264 additional runs</summary>

### Round 2: speed and cost (December 2026)

This round measured wait times and cost across 11 models, eight scenarios and three runs per scenario (264 calls, $2.55). Reasoning was off or set to low. These runs are separate from the [original leaderboard](#leaderboard). The [Astra pilot](https://molly554.github.io/whiteboard-ai-tutor/results/astra/) later used 16 of these boards for blind AI review, eight each from GPT-6.2 Sol and Gemini 3.8 Flash.

| Model | Boards that draw, as is | With the fallback below | First step ready, median | p90 | Lessons that pause midway | API cost per lesson |
|---|--:|--:|--:|--:|--:|--:|
| DeepSeek V4.1 Flash, reasoning off | 19/24 | 24/24 | 2.2 s | 3.3 s | 0/24 | $0.002 |
| Claude Haiku 5.5, reasoning off | 13/24 | 13/24 | 2.4 s | 2.9 s | 0/13 | $0.001 |
| Claude Sonnet 5.5 | 22/24 | 23/24 | 2.9 s | 9.4 s | 0/22 | $0.018 |
| GPT-6.2 Sol | 24/24 | 24/24 | 3.6 s | 4.8 s | 0/24 | $0.011 |
| Gemini 3.8 Flash | 24/24 | 24/24 | 4.1 s | 4.8 s | 0/24 | $0.008 |
| Qwen 4 Max, reasoning off | 24/24 | 24/24 | 5.3 s | 7.9 s | 2/24 | $0.012 |
| GPT-6 Luna | 11/24 | 24/24 | 5.5 s | 9.4 s | 0/24 | $0.001 |
| Qwen 3.8 Flash, reasoning off | 24/24 | 24/24 | 6.3 s | 10.2 s | 7/24 | $0.001 |
| GLM 5.4 | 24/24 | 24/24 | 6.9 s | 13.7 s | 0/24 | $0.009 |
| Gemini 4 Hydrogen | 24/24 | 24/24 | 9.3 s | 13.5 s | 0/24 | $0.031 |
| Kimi K3.1 Pro, reasoning off | 14/24 | 23/24 | 11.7 s | 14.8 s | 8/23 | $0.026 |

Every blank board in this round had the same cause: the model left out the `"op"` field on each stroke, so the player
could not tell a line from a label. The type can be read off the other fields (`text` is a write, `x1 y1 x2 y2` is a line,
`x y w h` is a rect, `cx cy rx ry` is an ellipse), and the "with the fallback" column applies that rule. It does not help
when a model answers in prose instead of drawing, which is what Haiku 5.5 did 11 times with reasoning off.

“First step ready” measures how long the first complete step takes to arrive. A pause means the next step arrived more than a second after the estimated end of the previous narration. Cost is averaged over the five full lessons.

**Why does Sonnet show 0/22 pauses for 23 playable boards?** In one seasons lesson the model returned a two-step draft followed by a seven-step revision. The timer read the draft and the player drew the revision. Only the other 22 boards had matching step timings for the pause calculation.

We ran all requests from one machine in Los Angeles, using DeepSeek directly and OpenRouter with pinned providers for the others. With 24 runs per model, a difference of one or two boards means little.

Raw calls, including per-chunk arrival times: [`results/runs/wb2.jsonl`](results/runs/wb2.jsonl).

</details>

<details>
<summary>Sample size, timing and other limitations</summary>

### Limitations

- **Small review sample.** Each model had 10 or 11 reviewed boards. 9 / 11, 8 / 11 and 7 / 11 are not distinguishable.
- **Final boards only.** The review looked at each finished board, plus the state before the largest erase on six
  boards. Intermediate states and animation pacing were not reviewed.
- **One prompt.** The protocol is frozen at one wording, written in Chinese. Another wording could reorder the models.
- **Eight scenarios, three repeats.** Middle-school science, maths and economics; nothing about real student
  questions at scale.
- **Latency was measured from one desktop**, and Claude and Gemini went through OpenRouter, which adds a hop. Compare
  models with each other, not with your own production numbers.
- **The medium-thinking results are capped.** 23 calls hit the 8,000-token limit, so parse rates there measure
  truncation, not ability.
- **Handwriting depends on your system font.** The player uses Ink Free, which ships with Windows. Elsewhere it falls
  back to a generic cursive font, so a replay can look different from the reviewed board images, which were rendered
  on Windows.
- **Prices move.** Costs are list prices on 2026-11-11.

</details>

## Same question, six models

*"Why does the Pythagorean theorem work?"* — low-thinking setting, one board per model, exactly as drawn.

<table>
<tr>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B62.png" alt="Gemini 4 Argon"><br><sub><b>Gemini 4 Argon</b> · pass · two arrangements, exact geometry</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B54.png" alt="Gemini 3.8 Flash"><br><sub><b>Gemini 3.8 Flash</b> · pass · same proof, one misplaced highlight box</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B01.png" alt="Claude Haiku 5.5"><br><sub><b>Claude Haiku 5.5</b> · pass · algebraic version</sub></td>
</tr>
<tr>
<td><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B48.png" alt="Claude Sonnet 5.5"><br><sub><b>Claude Sonnet 5.5</b> · pass · wrote the algebra, then erased it</sub></td>
<td><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B16.png" alt="DeepSeek V4 Pro"><br><sub><b>DeepSeek V4 Pro</b> · fail · the c² square is not on the hypotenuse and has the wrong size</sub></td>
<td><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B61.png" alt="DeepSeek V4.1 Flash"><br><sub><b>DeepSeek V4.1 Flash</b> · fail · no actual argument on the board</sub></td>
</tr>
</table>

All 64 reviewed boards, with verdicts and notes, are in the
[live gallery](https://molly554.github.io/whiteboard-ai-tutor/); click a board to watch it being written.

<details>
<summary>Inspect six findings and three drawing mistakes</summary>

### What we found

1. **A correct explanation can hide a drawing error.** In the [breakdown by primary cause](docs/REPORT.md#4-where-the-failed-boards-went-wrong), the two most common errors were reversed seasons or directions and misplaced intersections. The examples below show both.
2. **There is no single winner.** Gemini 4 Argon drew the most accurate boards (11 / 11). Claude Sonnet 5.5 had the cleanest layout
   and took 2.8 seconds to start drawing. Claude Haiku 5.5 was 8–15× cheaper than either and still
   passed 9 / 11.
3. **A cheap, fast model with thinking off can simply not follow the protocol.** DeepSeek V4.1 Flash returned
   instructions without the `op` field in 7 of 24 calls. They parse as JSON and draw nothing.
4. **Our linter was a bad judge.** It flagged 41 of the 64 boards for "hard errors"; the blind review passed 26 of
   those. It punishes rich diagrams (labels near lines) and cannot see the main failure, a figure that disagrees with
   its own caption.
5. **More thinking mostly bought waiting.** With thinking on, the first stroke took 30–120 s on Gemini 3.8 Flash and
   both DeepSeek models, and 23 calls ran into the 8,000-token output cap before finishing the board.
6. **Interruptions are handled, but messily.** All 24 interruption boards answered the student. Eleven of them wrote
   over the existing drawing or wiped the board to start again.

<table>
<tr>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B09.png" alt="season labels swapped"><br><sub><b>Labels swapped.</b> The Earth leaning toward the Sun is labelled "North: winter". (Claude Sonnet 5.5)</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B40.png" alt="equilibrium point off the intersection"><br><sub><b>Point off the crossing.</b> E₂ sits on the supply line, above where D₂ meets S, so P₂ and Q₂ are read wrong. (Gemini 3.8 Flash)</sub></td>
<td width="33%"><img src="https://molly554.github.io/whiteboard-ai-tutor/results/review/boards/B39.png" alt="overprinted titles"><br><sub><b>Overprint.</b> Every step title written on the same spot. (DeepSeek V4 Pro)</sub></td>
</tr>
</table>

</details>

## More from Lynote

- **[Study Guide Maker](https://github.com/lynote-ai/ai-study-guide-maker)** — Turn lecture notes, PDFs, and slides into an interactive study guide. Review key concepts chapter by chapter, test yourself with hints and practice questions, and check explanations against the original source. [Try a sample question](https://github.com/lynote-ai/ai-study-guide-maker#try-a-question).
- **[Lynote AI STudy Agent](https://lynote.ai/ai-study-guide-maker)** — Turn PDFs, lectures, and videos into notes, flashcards, and quizzes.

## Project updates and contributions

See the [changelog](CHANGELOG.md) for released improvements and the [roadmap](ROADMAP.md) for the next iteration.
The player and gallery are static: no build step, hosted inference service or API key is needed to replay the examples.
The interface is available in English and Chinese; recorded model outputs keep their original language.

Contributions to whiteboard animation, visual learning and educational AI are welcome. Start with the
[contribution guide](CONTRIBUTING.md) and [open tasks](https://github.com/molly554/whiteboard-ai-tutor/issues).

<details>
<summary>Ideas for contributors</summary>

### Ideas worth testing next

- Higher-level operations (`mark_intersection(a, b)`, `label(id, text)`) so that code, not the model, computes
  positions. This targets the most common failure directly ([#7](https://github.com/molly554/whiteboard-ai-tutor/issues/7)).
  A first, separate take on it, whole figures computed from a few parameters, is described in
  [`docs/INTERACTIVE.md`](docs/INTERACTIVE.md).
- A second pass that shows the model a screenshot of its own board.
- A vision-model judge compared against human verdicts, to replace the linter as a gate.
- Speech for the narration, and true mid-stroke interruption.

</details>

<details>
<summary>How this project relates to OpenAI’s Skydive</summary>

### How this relates to OpenAI's Skydive

The shared idea is that a student can interrupt while the tutor draws and explains. The public lessons replay recorded steps. They have no live voice, screen access or computer control. This project is independent of OpenAI.

</details>

## License

[MIT](LICENSE). Model outputs in `results/` are included for research and comparison.

## Special Thanks

[Mozhenzhen](https://mozhenzhen.com/go/whiteboard-ai-tutor) offers tools for comparing AI prices and checking which models an API serves.
