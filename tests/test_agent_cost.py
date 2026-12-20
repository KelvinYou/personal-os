import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import agent_cost  # noqa: E402

CONFIG = agent_cost.load_config()
SOCIAL = agent_cost.repo_rules("social-lab", CONFIG)
GAMES = agent_cost.repo_rules("game-script-lab", CONFIG)
USAGE = {"input_tokens": 2, "cache_read_input_tokens": 1000, "cache_creation_input_tokens": 100, "output_tokens": 10}


def bash(cmd: str) -> dict:
    return {"type": "tool_use", "name": "Bash", "input": {"command": cmd}}


def write(path: Path, rows: list[dict]) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows))
    return path


class SessionMetricsTest(unittest.TestCase):
    def test_tokens_once_per_request_and_calls_classified(self):
        rows = [
            {"type": "assistant", "requestId": "r1", "timestamp": "2026-12-18T08:00:00Z",
             "message": {"usage": USAGE, "content": [bash(".venv/bin/python3 scripts/phone.py tap-text 发布")]}},
            {"type": "assistant", "requestId": "r1", "timestamp": "2026-12-18T08:00:01Z",
             "message": {"usage": USAGE, "content": [bash("make publish-xhs POST=data/posts/gr-a-2026-12-18")]}},
            {"type": "assistant", "requestId": "r2", "timestamp": "2026-12-18T08:30:00Z",
             "message": {"usage": USAGE, "content": [{"type": "tool_use", "name": "Read", "input": {}}]}},
        ]
        with tempfile.TemporaryDirectory() as tmp:
            m = agent_cost.session_metrics(write(Path(tmp) / "s.jsonl", rows), SOCIAL)
        self.assertEqual(m["tokens"], 2 * 1112)
        self.assertEqual((m["tool_calls"], m["manual_phone"], m["script"]), (3, 1, 1))
        self.assertEqual(m["minutes"], 30.0)
        self.assertEqual((m["requests"], m["base_ctx"], m["mean_ctx"], m["max_ctx"]), (2, 1102, 1102, 1102))

    def test_image_results_are_counted(self):
        rows = [{"type": "user", "message": {"content": [
            {"type": "tool_result", "content": [{"type": "image", "source": {}}]},
            {"type": "tool_result", "content": "text only"}]}}]
        with tempfile.TemporaryDirectory() as tmp:
            m = agent_cost.session_metrics(write(Path(tmp) / "s.jsonl", rows), SOCIAL)
        self.assertEqual(m["images"], 1)

    def test_row_flags_a_session_shared_with_another_unit(self):
        usage = {"type": "assistant", "requestId": "r1", "timestamp": "2026-12-18T08:00:00Z",
                 "message": {"usage": USAGE, "content": []}}
        talk = {"type": "user", "message": {"content": "gr-a-2026-12-18 " * 20 + "gr-b-2026-12-18 " * 60}}
        with tempfile.TemporaryDirectory() as tmp:
            path = write(Path(tmp) / "s.jsonl", [usage, talk])
            row = agent_cost.unit_row("social-lab", "gr-a-2026-12-18", [path], SOCIAL, 20, "post", "p", "")
        self.assertEqual(row["metrics"]["mixed_sessions"], 1)
        self.assertEqual(row["metrics"]["base_ctx"], 1102)

    def test_game_rules_split_raw_adb_from_the_lab_loop(self):
        rows = [{"type": "assistant", "requestId": "r1", "timestamp": "2026-12-18T08:00:00Z",
                 "message": {"usage": USAGE, "content": [bash("adb -s X shell input tap 500 900"),
                                                         bash("node run.mjs tower-of-saviors lab")]}}]
        with tempfile.TemporaryDirectory() as tmp:
            m = agent_cost.session_metrics(write(Path(tmp) / "s.jsonl", rows), GAMES)
        self.assertEqual((m["manual_phone"], m["script"]), (1, 1))

    def test_share_follows_mentions_among_worked_units(self):
        m = {"units": {"gr-a-2026-12-18": 60, "gr-b-2026-12-18": 20, "gr-c-2026-12-18": 2}}
        self.assertAlmostEqual(agent_cost.share(m, "gr-a-2026-12-18", 20), .75)
        self.assertAlmostEqual(agent_cost.share(m, "gr-b-2026-12-18", 20), .25)


class BudgetTest(unittest.TestCase):
    def test_repo_budget_overrides_the_default_and_each_breach_warns(self):
        limits = agent_cost.budgets(GAMES, CONFIG)
        self.assertGreater(limits["requests"], CONFIG["budgets"]["requests"])
        row = {"metrics": {"requests": limits["requests"] + 1, "images": 0, "mixed_sessions": 1}}
        out = agent_cost.warnings(row, limits)
        self.assertEqual(len(out), 2)
        self.assertTrue(any("one unit per session" in w for w in out))
        self.assertEqual(agent_cost.warnings({"metrics": {"requests": 1, "images": 0}}, limits), [])

    def test_heavy_start_and_growing_context_warn_with_the_fix(self):
        limits = {"base_ctx": 45000, "mean_ctx": 150000}
        out = agent_cost.warnings({"metrics": {"base_ctx": 55184, "mean_ctx": 192971}}, limits)
        self.assertEqual(len(out), 2)
        self.assertIn("claude-lab", out[0])
        self.assertEqual(agent_cost.warnings({"metrics": {"base_ctx": 33000, "mean_ctx": 120000}}, limits), [])


class FindSessionsTest(unittest.TestCase):
    def test_bare_number_does_not_match_a_game_unit(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            write(root / "p" / "noise.jsonl", [{"type": "user", "message": {"content": "max_tokens 2048 " * 30}}])
            hit = write(root / "p" / "sub" / "subagents" / "real.jsonl",
                        [{"type": "user", "message": {"content": "games/2048/play.mjs " * 30}}])
            self.assertEqual(agent_cost.find_sessions("2048", GAMES, 20, root), [hit])

    def test_rows_from_every_repo_file_are_read(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            write(out / "a.jsonl", [{"repo": "a"}])
            write(out / "b.jsonl", [{"repo": "b"}])
            self.assertEqual([r["repo"] for r in agent_cost.read_rows(out_dir=out)], ["a", "b"])
            self.assertEqual(agent_cost.read_rows("b", out_dir=out), [{"repo": "b"}])


if __name__ == "__main__":
    unittest.main()
