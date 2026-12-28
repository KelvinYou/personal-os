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

    def test_every_post_account_and_web_script_is_recognised(self):
        rows = [{"type": "assistant", "requestId": "r1", "message": {"usage": USAGE, "content": [
            bash("node scripts/xhs_web_publish.mjs data/posts/dagong-a-2026-12-26"),
            bash("python3 scripts/prereview.py data/posts/dagong-a-2026-12-26")]}}]
        with tempfile.TemporaryDirectory() as tmp:
            m = agent_cost.session_metrics(write(Path(tmp) / "s.jsonl", rows), SOCIAL)
        self.assertEqual((m["script"], m["units"]), (2, {"dagong-a-2026-12-26": 2}))

    def test_share_follows_mentions_among_worked_units(self):
        m = {"units": {"gr-a-2026-12-18": 60, "gr-b-2026-12-18": 20, "gr-c-2026-12-18": 2}}
        self.assertAlmostEqual(agent_cost.share(m, "gr-a-2026-12-18", 20), .75)
        self.assertAlmostEqual(agent_cost.share(m, "gr-b-2026-12-18", 20), .25)

    def test_a_request_belongs_to_the_unit_its_calls_work_on(self):
        listing = {"type": "user", "message": {"content": "gr-old-2026-12-18 " * 500}}
        rows = [listing, *(turn(f"a{i}", "2026-12-18T08:00:00Z") for i in range(10)),
                *(turn(f"b{i}", "2026-12-18T09:00:00Z", bash("python3 scripts/gate.py data/posts/gr-a-2026-12-18")) for i in range(15)),
                *(turn(f"c{i}", "2026-12-18T10:00:00Z", bash("cat data/posts/gr-old-2026-12-18/post.md")) for i in range(7))]
        with tempfile.TemporaryDirectory() as tmp:
            m = agent_cost.session_metrics(write(Path(tmp) / "s.jsonl", rows), SOCIAL)
        self.assertEqual(m["spent"], {"gr-a-2026-12-18": 27 * 1112})   # not the talk long before it; reading an old post is part of the work
        self.assertEqual(agent_cost.share(m, "gr-old-2026-12-18", 20), 0)

    def test_a_pinned_codex_session_is_counted_once_per_new_total(self):
        def usage(total, last):
            use = lambda n: {"input_tokens": n, "cached_input_tokens": n // 2, "output_tokens": 10, "total_tokens": n + 10}
            return {"type": "event_msg", "payload": {"type": "token_count", "info": {"total_token_usage": use(total), "last_token_usage": use(last)}}}
        rows = [{"type": "session_meta", "payload": {}},
                {"type": "response_item", "payload": {"type": "custom_tool_call", "name": "exec", "input": "ls"}},
                usage(100, 100), usage(100, 100), usage(300, 200)]
        with tempfile.TemporaryDirectory() as tmp:
            path = write(Path(tmp) / "rollout-x.jsonl", rows)
            x = agent_cost.unit_row("social-lab", "hook-training", [path], SOCIAL, 20, "training", "p", "", pinned=True)["metrics"]
        self.assertEqual((x["tokens"], x["cache_read"], x["requests"], x["tool_calls"]), (320, 150, 2, 1))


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


def edit(path: str, new: str, old: str = "") -> dict:
    return {"type": "tool_use", "name": "Edit", "input": {"file_path": path, "old_string": old, "new_string": new}}


def turn(rid: str, at: str, *blocks: dict) -> dict:
    return {"type": "assistant", "requestId": rid, "timestamp": at, "message": {"usage": USAGE, "content": list(blocks)}}


CASES = {"unit_pattern": r"demo-tests/scenarios/([a-z-]+)/", "manual": r"adb\b[^|;&]*\binput\b",
         "manual_tools": r"^mcp__playwright__browser_", "script": r"\bpnpm\s+e2e\b", "case_files": r"/scenarios/",
         "case_pattern": r"\bTC_[A-Z0-9]+(?:_[A-Z0-9]+)+\b", "projects": "*work*", "task": "cases", "default_policy": "p"}
PAY = "/w/demo-tests/scenarios/pay/a.spec.ts"


class NewCaseTest(unittest.TestCase):
    def test_new_ids_come_from_case_files_and_skip_ids_that_were_only_moved(self):
        rows = [turn("r1", "2026-12-20T08:00:00Z", edit(PAY, "TC_PAY_ONE TC_PAY_OLD", "TC_PAY_OLD"),
                     edit("/w/demo-tests/docs/notes.md", "TC_PAY_DOC"),
                     {"type": "tool_use", "name": "mcp__playwright__browser_click", "input": {}})]
        with tempfile.TemporaryDirectory() as tmp:
            m = agent_cost.session_metrics(write(Path(tmp) / "s.jsonl", rows), CASES)
        self.assertEqual(m["case_ids"], {"pay": ["TC_PAY_ONE"]})
        self.assertEqual(m["manual_phone"], 1)

    def test_sync_gives_each_case_to_its_first_session_and_is_repeatable(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "projects"
            write(root / "x-work" / "bbb.jsonl", [turn("r2", "2026-12-21T08:00:00Z", edit(PAY, "TC_PAY_ONE TC_PAY_TWO"))])
            write(root / "x-work" / "aaa.jsonl", [turn("r1", "2026-12-20T08:00:00Z", edit(PAY, "TC_PAY_ONE TC_PAY_GIT"))])
            write(root / "x-work" / "aaa" / "subagents" / "agent-1.jsonl",
                  [turn("r3", "2026-12-20T08:05:00Z", edit(PAY, "TC_PAY_SUB"))])
            write(root / "other" / "ccc.jsonl", [turn("r4", "2026-12-20T08:00:00Z", edit(PAY, "TC_PAY_ELSE"))])
            known = lambda rules, before: {"TC_PAY_GIT"}
            rows = agent_cost.sync_rows("demo", CASES, [], root, 0, known)
            self.assertEqual([(r["sessions"][0], r["unit"], r["case_ids"]) for r in rows],
                             [("aaa", "pay", ["TC_PAY_ONE", "TC_PAY_SUB"]), ("bbb", "pay", ["TC_PAY_TWO"])])
            self.assertEqual(rows[0]["metrics"]["new_cases"], 2)
            self.assertEqual(rows[0]["metrics"]["tokens_per_case"], 1112)
            self.assertEqual(rows[0]["at"], "2026-12-20T08:00:00Z")
            self.assertEqual(agent_cost.sync_rows("demo", CASES, rows, root, 0, known), [])

    def test_a_session_still_being_written_waits_for_the_next_sync(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "projects"
            write(root / "x-work" / "aaa.jsonl", [turn("r1", "2026-12-20T08:00:00Z", edit(PAY, "TC_PAY_ONE"))])
            self.assertEqual(agent_cost.sync_rows("demo", CASES, [], root, 60, lambda *a: set()), [])


class PrivateRepoTest(unittest.TestCase):
    def test_private_rules_are_merged_and_their_rows_stay_in_the_private_folder(self):
        with tempfile.TemporaryDirectory() as tmp:
            private = Path(tmp) / "agent_cost.json"
            private.write_text(json.dumps({"repos": {"demo": CASES}}))
            config = agent_cost.load_config(private=private)
        self.assertIn("social-lab", config["repos"])
        self.assertTrue(config["repos"]["demo"]["private"])
        self.assertEqual(agent_cost.out_file("demo", config).parent, agent_cost.PRIVATE_OUT_DIR)
        self.assertEqual(agent_cost.out_file("social-lab", config).parent, agent_cost.OUT_DIR)


if __name__ == "__main__":
    unittest.main()
