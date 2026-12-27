# Roadmap

## v0.5.0 — Drawing lab

- Four [interactive tasks](docs/DRAWING.md) with personal marks, explicit checks, local corrections and step-by-step resumption.
- A separate opt-in model experiment with a local relay. Public geometry checks stay reproducible without credentials.
- Continue evaluating free-form edits, real handwriting and accessibility with volunteers. The 32 fixed cases measure reproducibility only.

## v0.4.1 — Reliable widget playback

- Cancel incomplete drags safely and keep seasonal feedback consistent with the displayed position.
- Restore the starting board of each recorded widget interruption and export only revealed content.
- Check reference lessons, widget interactions, model comparisons and v1 PDF previews without calling a model.

See the [supply shift replay](https://molly554.github.io/whiteboard-ai-tutor/player/?dir=widgets/&sc=w-i1&run=wsmoke-sonnet-5.5-w-i1-1) and [release notes](CHANGELOG.md).

## v0.4.0 — Interactive widgets (experiment)

- Figures the player computes from a few parameters and the student can drag; answers judged by code; student actions reported as structured events.
- Two hand-written widgets, four example lessons, a draft protocol and a small separate model run. See [docs/INTERACTIVE.md](docs/INTERACTIVE.md) ([中文](docs/INTERACTIVE.zh-CN.md)) and [CHANGELOG.md](CHANGELOG.md).

## v0.3.0 — Complete-lesson PDF preview

- Preview every step-end board and its full narration as A4 landscape pages, with long-text continuation pages.
- Include the board at interruption and student question for continuation lessons.
- Print or save from desktop Chrome/Edge without changing the source player's state; offer English/Chinese controls and phone preview.

Implemented from the request in [#9](https://github.com/molly554/whiteboard-ai-tutor/issues/9). See [CHANGELOG.md](CHANGELOG.md).

## v0.2.0 — Compare explanations

- Filter the existing boards by teaching scenario, model, review verdict and thinking setting.
- Compare two models on the same question, with finished boards and review notes side by side.
- Open each recording independently, return to the comparison and share the selected question and models.

This release uses the existing recordings and scores. See [CHANGELOG.md](CHANGELOG.md).

## v0.1.0 — Demo and discovery

An animation-first gallery, responsive playback, English/Chinese interface continuity, and clearer project and benchmark information.

## Research directions

Higher-level geometry operations ([#7](https://github.com/molly554/whiteboard-ai-tutor/issues/7)), screenshot-based correction,
evaluation against human judgments, speech narration and mid-stroke interruption remain separate experiments.
Manual editing, undo and restoration are being evaluated in [#3](https://github.com/molly554/whiteboard-ai-tutor/issues/3).
Widgets are a first, separate take on moving figure geometry from the model into the player; a larger catalogue, general building blocks, PDF support for widget lessons and student trials remain open.
The frozen v1 benchmark remains available for reproducibility.
