# GPT-6.3 Astra whiteboard pilot

[Open the results](https://molly554.github.io/whiteboard-ai-tutor/results/astra/) · [中文结果](https://molly554.github.io/whiteboard-ai-tutor/results/astra/?lang=zh) · [Board reviews](data.json) · [Ink trials](ink.json)

A reader can inspect an explanation, enlarge the final frame, replay the strokes, or read the original operations and both AI reviews. The original leaderboard is unchanged.

## Sample and provenance

The source snapshot is [706899c](https://github.com/molly554/whiteboard-ai-tutor/tree/706899c19509e26136a2215ac57abc0ec01c4772). All tasks use public examples. No student traces, private course material or account data are required.

| Sample | Source | Count |
|---|---|---|
| GPT-6.3 Astra | New first drafts generated directly in separate Codex sessions for the [original protocol](../../protocol/PROTOCOL.md) and [widget draft](../../protocol/PROTOCOL-v1.1-widgets.md), high reasoning | 8 + 6 |
| GPT-6.2 Sol | [wb2 archive](../runs/wb2.jsonl), low setting, repeat 1 | 8 |
| Gemini 3.8 Flash | Same archived run set, low setting, repeat 1 | 8 |

Use [scenarios.py](../../bench/scenarios.py) and [widget_scenarios.py](../../bench/widget_scenarios.py) for the frozen questions, earlier steps and interruption states. Each Astra generator read one suite's protocol and message arrays from files, wrote JSON directly, and received no render or scoring feedback. Codex provided the inference. No third-party API was used for Astra. The scripts, rendering and validation ran in a local workspace.

The archive selection rule was fixed before AI scoring. The run ID in each applicable data row identifies its source, including smoke records when they are repeat 1. JSON whitespace was normalized. No drawings were repaired or regenerated after inspection. Scores apply only to this sample. Reasoning levels, providers, session context, dates and the generation workflow differ. No matched cost, latency, variance or general model ranking can be inferred.

## Checks and reviews

1. Parse with [common.py](../../bench/common.py). Check widget operations, requested state and expected direction with [widget_check.py](../../bench/widget_check.py). The original player supplies the recorded context for interruptions. Save every final board at 1280 × 720 and retain the automated layout warnings for all steps.
2. Two separate GPT-6.3 Astra sessions saw different shuffled orders of anonymous PNGs paired with the task and step-by-step narration. Interruption records included the initial board state. The judges did not see model labels, each other's votes or the automatic scores. Reviewers share a model family with one participant and may share biases. There was no human panel.
3. Use the [original review dimensions](../../docs/METHOD.md). Each strict pass requires correct content, diagram agreement and a readable layout (1 or 2). Interruptions must answer the question. A marked point 20–35 pixels off a true intersection is borderline and fails strict review. Teaching quality and preservation of the prior board are separate fields. The numerator counts boards that passed **both** judgments. Split votes remain visible. This extra agreement requirement differs from the historical scoring procedure.
4. Static review sees a final board and the narration. It cannot see transient elements that were erased. Automated checks and interaction tests are separate. For example, the supply-and-demand drawing in the Astra v1 sample places the new equilibrium about 80 pixels off the intersection in its 1280-pixel image. In the interactive seasons lesson, narration uses a season boundary where the shared widget note uses a midpoint. The latter inconsistency involves the renderer as well as the script. The equilibrium quiz has a three-sentence step where the protocol asks for at most two.

## Structured ink

A separate GPT-6.3 Astra session received 36 shuffled, unlabeled selections from the [32 synthetic cases](../../bench/drawing-cases.mjs) in one batch. Four cases have a second turn. The model saw coordinates, curve actions and the requested target when present. It had the task rules, card boxes, coordinate conversion, point tolerance and minimum move of 0.05. It returned one of four decisions and the observed targets in order. A case matches only if all of its turns match both reference fields. This experiment includes edge cases the live relay would filter out. No student images, screenshots, model-written drawing patches or learning outcomes were assessed.

## Local inspection

Run the server described in the [main README](../../README.md), then open `/results/astra/`. View [the scripts](scripts/) and [board images](boards/). Use `npx playwright test tests/astra.spec.js` for consistency, language navigation and widget replay checks. The tests use stored outputs and require no model credentials.
