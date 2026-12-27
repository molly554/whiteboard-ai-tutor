# Drawing lab

[Try the water cycle](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water) · [中文体验](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water&lang=zh)

## Try a wrong answer first

1. Choose **Draw a line**. Connect vapor turning into drops to **Evaporation**.
2. Choose **Ask about my drawing**. The newest line is selected. Use **Select** for a different mark. Choose Chinese for the reply if you like.
3. Press **Check**. Your line remains. A second line points to **Condensation**. Draw toward the gap between the choices to try an ambiguous answer.
4. Choose **Continue Step**. Lesson language stays fixed. **Ask a question** offers two supported prompts. A text reply draws only when you explicitly request it.

| Activity | Input | What is checked |
|---|---|---|
| [Water cycle](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=water) | One line in either direction | Vapor to liquid is condensation |
| [Market](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=market) | Use Ask to drag one curve horizontally. Select the last move | An increase in demand at fixed supply |
| [Graph](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=plot) | Use Point to mark a location | Both coordinates within 0.2 of (2, 4) |
| [Circuit](https://molly554.github.io/whiteboard-ai-tutor/player/lab/?s=circuit) | One connection at a time | Ammeter in series, voltmeter in parallel |

The public page runs a fixed set of geometry rules and authored explanations on your device. The language switch changes the interface and the example. A reply can have a different language. The lab has no automatic grading, speech synthesis, cloud accounts or PDF export. Original recording and PDF links still work.

## On your device

Writing leaves playback running. To change the view, pan or use two fingers. After a pinch, lift both fingers before writing again. A tap in Ask selects a mark or a card. A long press pans the board. Use Escape to close a panel, then return to Ask. Undo, redo and the eraser affect only your marks.

Personal marks and the last safe step are stored in this browser per lesson version when storage is available. They can be visible to others using the same browser profile. Use **Clear my marks** before leaving a shared device. Reloading pauses at a saved step. It does not recover unsent questions or unfinished feedback. Shared links carry only the language and lesson ID.

## Reproduce the checks

Use Python 3.12 and Node 22 from the repository root. No model credentials are required.

```sh
python serve.py 8811
# Open http://127.0.0.1:8811/player/lab/
# In a second terminal
node bench/drawing.mjs
python -m unittest discover -s tests
npm ci --ignore-scripts
npx playwright install chromium webkit
npx playwright test
```

There are four groups of eight synthetic actions. Each group includes two correct and two wrong inputs, two ambiguous selections, a stray mark and a follow-up. Three scale and language variants exercise the same 32 cases. This is a repeatability check for the player. It does not measure handwriting recognition across arbitrary subjects or learning gains.

For a separate experiment with a local relay, see [the protocol](../protocol/DRAWING-TUTOR.md). The default public demo never sends a drawing to a model. The relay can send selected information to an external provider only in an explicitly configured session. Live calls may cost money. Our regression suite uses fixtures.

## 中文操作

打开水循环课，点“画一条线”，把水蒸气变水滴连到“蒸发”。点“检查我的图”，确认选区后检查。导师补线指向“凝结”，原线仍在。若连到两个选项之间，先选中你想指的对象再检查。点“继续讲解”才回到主课。

供需题可在指选模式拖动曲线，选取上次移动后检查。函数题要用标点工具。电路题每次检查一条连线。四节课都是本机规则演示。个人随记仅保存在当前浏览器，使用公共设备后请清除。分享链接只包含课程与语言。可选模型转接需要单独启用，外发前会提示接收方和选中内容。

`node bench/drawing.mjs` 检查四个主题的 32 组固定输入，三套显示与语言变体只算一次。结果不并入模型榜单，也不能代表真人手写识别率。
