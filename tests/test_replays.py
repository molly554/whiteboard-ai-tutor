"""Recheck published observations without regenerating or scoring new answers."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'bench'))
import replay_contexts
from widget_check import check


class RecordedReplays(unittest.TestCase):
    def test_replay_index_matches_source_prompts(self):
        index = json.loads(replay_contexts.DEST.read_text(encoding='utf8'))
        self.assertEqual(index, replay_contexts.build())
        self.assertEqual(sum(s.startswith("w-i") for s in index["runs"].values()), 18)

    def test_frozen_widget_results(self):
        checks = []
        for run, scenario in replay_contexts.build()['runs'].items():
            script = ROOT / 'results/widgets/scripts' / (run + '.json')
            result = check(json.loads(script.read_text(encoding='utf8')), scenario)
            self.assertFalse(result['schema_errors'], run)
            self.assertTrue(result['topic_ok'], run)
            checks.append(result)
        self.assertEqual(len(checks), 54)
        for key, count in [('state_ok', 53), ('expect_ok', 126), ('expect_missing', 6)]:
            self.assertEqual(sum(row[key] for row in checks), count, key)
