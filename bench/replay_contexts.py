"""Build the static replay index from the recorded inputs. No model calls."""
import json
from pathlib import Path

from widget_scenarios import load_scenarios

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "scenarios" / "widget-contexts.json"


def build():
    contexts = {}
    for key, scenario in load_scenarios().items():
        if scenario["kind"] != "interrupt":
            continue
        _, lesson, prompt = scenario["messages"]
        context = json.loads(prompt["content"])
        board = context["board"]
        # The last base step ends *after* the recorded drag. Never replay it twice.
        steps = json.loads(lesson["content"])["steps"][:board["atStep"]]
        for widget in board["widgets"]:
            steps[-1]["ops"].append(dict(op="widget", id=widget["id"],
                                        kind=widget["kind"], params=widget["params"]))
        contexts[key] = dict(steps=steps, question=context["question"],
                             events=board["student_events"])
    runs = {}
    for file in sorted((ROOT / "results/widgets").glob("*.jsonl")):
        if file.name not in ("wsmoke.jsonl", "wmain.jsonl"):
            continue
        for line in file.read_text(encoding="utf8").splitlines():
            row = json.loads(line)
            runs[row["run_id"]] = row["scenario"]
    return {"version": 1, "runs": runs, "contexts": contexts}


if __name__ == "__main__":
    DEST.write_text(json.dumps(build(), indent=2, sort_keys=True) + "\n", encoding="utf8")
