# Drawing Lab checks

The public [Drawing Lab](../player/lab/) uses geometry rules and prepared explanations.
The optional Python server can ask for a second check of one selection. Text prompts
always stay on the rule path. It does not provide general handwriting recognition,
free-form chat or a model benchmark.

## Run a local check

Use Python 3.11 or newer from the repository root. Pick one command and open the
address printed in the terminal, normally `http://127.0.0.1:8812/player/lab/?model=1`.
Stop the process with Ctrl+C. The server only binds to `127.0.0.1`. Do not expose it
to other machines or use it as an authenticated multi-user service.

| Command | What happens after you select Check |
|---|---|
| `python tutor_server.py` | The external route is off, even if a key exists. Choose the rule demo to check your work locally. |
| `python tutor_server.py --mock` | Confirm to send the selection to the local test fixture. No key or network provider is involved. |
| `python tutor_server.py --model ALIAS` | If configured, confirm to send the selection through OpenRouter to the displayed provider and model. This may incur charges. |

To try the fixture, draw a single line from inside the water vapor card to
the middle of the evaporation card. Choose **Ask about my drawing**, then
**Check**. Inspect the recipient before confirming. The correction appears
beside your line. Declining keeps your work on the board. The fixture handles
simple examples in all four lessons. A close call near a boundary can disagree
with the local geometry check and will produce a retry prompt.

For external checks, install `python -m pip install -r requirements.txt`, set
`OPENROUTER_API_KEY` in the **server process environment** and replace `ALIAS`
with an entry shown by `python tutor_server.py --help`. Routes come from
[`bench/config.py`](../bench/config.py). The provider is fixed at startup.
There is no provider fallback, browser key field or automatic retry. A missing
key leaves the route disabled. Removing `?model=1` returns to local rules.
The automated tests use synthetic drawings and a mock, and do not establish
the availability, accuracy or cost of any live model.

## Wire format and boundaries

- `GET /tutor/config` returns `enabled`, `mode` (`off`, `mock` or `openrouter`),
  `recipient` and `model`. The lab requests it only on loopback with `?model=1`.
- After confirmation the browser sends one same-origin `POST /tutor/check`
  with `Content-Type: application/json` and `X-WB-Confirmed: 1`. The server checks
  Host and Origin, permits only the lab's static assets and does not enable CORS.
  The header signals the page's confirmation, it does not authenticate local software.
- Each request contains either selected marks or a single selected curve move.
  A mark has an ID, a kind (`stroke` or `point`), an RGB hex color and points in
  1600 × 900 board coordinates. A move has `curve`, `from` and `to`, with supply
  and demand shifts in each state. `target` can be empty. Only visible semantic
  targets are allowed. The JSON body is capped at 64 KiB, 32 marks, 3,000 points
  per mark and 600 question characters.
- The gateway removes both request IDs before sending to OpenRouter, adding
  geometry for visible cards and a task instruction. It sends the selection,
  submitted check prompt and visible lesson text. It receives no screenshot,
  unselected strokes, conversation history or precomputed verdict. The server
  does not log requests or save drawings. External providers apply their own
  data policies. Use non-sensitive examples.

Example browser request

```json
{
  "actionId": "a1", "attemptId": "t1", "lesson": "water", "lang": "en", "step": 1,
  "marks": [{"id":"m1","kind":"stroke","color":"#b44935","points":[[355,405],[1160,270]]}],
  "action": null, "target": "", "question": "Check",
  "visible": ["Vapor to droplets", "Evaporation", "Condensation"],
  "allowedTargets": ["vapor", "evaporation", "condensation"]
}
```

Example response

```json
{
  "actionId": "a1", "attemptId": "t1", "target": "", "verdict": "corrected",
  "evidence": {"targets": ["vapor", "evaporation"]}
}
```

The server assembles the provider stream before returning one JSON object.
It rejects incomplete streams and unknown fields. Allowed verdicts are
`correct`, `corrected`, `clarify` and `ignore`. Evidence identifies the observed
endpoints, the plotted point or the moved curve and its resulting price and
quantity. The adapter compares the **entire** verdict and evidence with a local
snapshot. The page supplies explanations, numbers and drawing operations from
that verified local result. Provider text, code and drawing commands are never
rendered.

Both sides have a 20-second total deadline. A failed check keeps the draft and
selection for a manual retry, using the same action ID and a fresh attempt ID.
The server rejects concurrent attempts for one action and repeated attempt IDs
within its last 4,096 requests. The page accepts at most one success per action.
Changing the selection, closing the editor or leaving the lesson invalidates
pending work. Cancellation cannot recall data already sent or reverse charges.

## Check without a key

Run `python -m unittest discover -s tests -p test_tutor.py` for request, stream
and privacy checks. With the repository's Playwright setup, run
`npx playwright test tests/adapter.spec.js --project=chromium` for consent,
retry, cancellation and late-response tests against an isolated local fixture.
