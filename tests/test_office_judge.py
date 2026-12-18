"""Agent board judge: what gets scored, digest hygiene, and output validation (no model calls)."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from lib.office import judge  # noqa: E402
from lib.schema import OfficeJudgeCfg  # noqa: E402

NOW = datetime.now(timezone.utc).replace(microsecond=0)
CFG = OfficeJudgeCfg(enabled=True, max_per_run=5, digest_chars=4000, rejudge_after_seconds=600)


def session(ident, attention="done", ago=5, **extra):
    at = (NOW - timedelta(minutes=ago)).isoformat()
    return {"session_id": ident, "parent_session_id": None, "launched_by": None, "attention": attention, "runtime": "claude", "title": ident,
            "model": "claude-opus-5-5", "usage": {"input": 1, "output": 2, "cache_read": 3, "cache_write": 4}, "cost_usd": 1.0,
            "subagents": [], "started_at": at, "last_event_at": at, **extra}


class JudgeTests(unittest.TestCase):
    def test_only_finished_top_level_sessions_from_today_are_pending(self):
        snap = {"sessions": [session("a"), session("w", attention="working"), session("sub", parent_session_id="a"),
                             session("run", launched_by="a"), session("old", ago=60 * 30)]}
        ids = [s["session_id"] for s in judge.pending(snap, {}, NOW, CFG)]
        self.assertIn("a", ids)
        self.assertFalse({"w", "sub", "run"} & set(ids))
        # Scored at the same last event: not pending again; resumed but scored recently: still not pending.
        done = {"a": {"last_event_at": snap["sessions"][0]["last_event_at"], "judged_at": NOW.isoformat()}}
        self.assertNotIn("a", [s["session_id"] for s in judge.pending(snap, done, NOW, CFG)])
        resumed = {"a": {"last_event_at": "earlier", "judged_at": (NOW - timedelta(seconds=CFG.rejudge_after_seconds + 1)).isoformat()}}
        self.assertIn("a", [s["session_id"] for s in judge.pending(snap, resumed, NOW, CFG)])

    def test_stale_score_from_an_earlier_day_is_refreshed_and_empty_sessions_are_skipped(self):
        old = session("old", ago=60 * 30)
        early = {"old": {"last_event_at": "scored before it resumed", "judged_at": (NOW - timedelta(days=2)).isoformat()}}
        self.assertIn("old", [s["session_id"] for s in judge.pending({"sessions": [old]}, early, NOW, CFG)])
        current = {"old": {"last_event_at": old["last_event_at"], "judged_at": NOW.isoformat()}}
        self.assertEqual(judge.pending({"sessions": [old]}, current, NOW, CFG), [])
        blank = session("blank", usage={"input": 0, "output": 0, "cache_read": 0, "cache_write": 0}, cost_usd=0)
        self.assertEqual(judge.pending({"sessions": [blank]}, {}, NOW, CFG), [])

    def test_run_drops_scores_of_empty_sessions(self):
        with TemporaryDirectory() as tmp:
            store = Path(tmp) / "judgements.json"
            judge.save(store, {"blank": {"value": 1}})
            blank = session("blank", usage={}, cost_usd=0)
            judge.run({"sessions": [blank]}, {}, store, CFG, lambda p, c: None, NOW)
            self.assertNotIn("blank", judge.load(store))

    def test_digest_reports_context_per_turn_not_summed_cache_reads(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "s.jsonl"
            turn = lambda ident, cached: {"type": "assistant", "message": {"id": ident, "usage": {"input_tokens": 10, "cache_read_input_tokens": cached, "cache_creation_input_tokens": 0}, "content": [{"type": "text", "text": "ok"}]}}
            # m2 is split over two records, as Claude Code writes a turn with several blocks.
            path.write_text("\n".join(json.dumps(r) for r in [turn("m1", 59990), turn("m2", 99990), turn("m2", 99990), turn("m3", 199990)]) + "\n")
            self.assertIn("median 100000, peak 200000 tokens over 3 turns", judge.digest("claude", path, 4000))
            codex = Path(tmp) / "c.jsonl"
            codex.write_text(json.dumps({"type": "event_msg", "payload": {"type": "token_count", "info": {"last_token_usage": {"input_tokens": 22000}}}}) + "\n")
            self.assertIn("median 22000, peak 22000 tokens over 1 turns", judge.digest("codex", codex, 4000))

    def test_prompt_takes_context_and_saving_limits_from_config(self):
        text = judge.prompt(CFG)
        self.assertIn(str(CFG.baseline_context_tokens), text)
        self.assertIn(str(CFG.long_context_tokens), text)
        self.assertIn(f"${CFG.min_saving_usd:.2f}", text)
        self.assertNotIn("{", text)

    def test_digest_keeps_owner_prompts_and_skips_injected_text(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "s.jsonl"
            records = [
                {"type": "user", "message": {"content": "Fix the login bug"}},
                {"type": "user", "message": {"content": "<system-reminder>secret harness text</system-reminder>"}},
                {"type": "user", "message": {"content": [{"type": "tool_result", "is_error": True, "content": "boom"}]}},
                {"type": "assistant", "message": {"content": [{"type": "text", "text": "Fixed it."}, {"type": "tool_use", "name": "Edit", "input": {}}]}},
            ]
            path.write_text("\n".join(json.dumps(r) for r in records) + "\n")
            text = judge.digest("claude", path, 4000)
        self.assertIn("OWNER: Fix the login bug", text)
        self.assertIn("AGENT: Fixed it.", text)
        self.assertIn("Edit×1", text)
        self.assertIn("failed tool results: 1", text)
        self.assertNotIn("secret harness text", text)

    def test_long_digests_keep_start_and_end(self):
        items = [f"item {i} " + "x" * 50 for i in range(40)]
        kept = judge._fit(items, 600)
        self.assertEqual(kept[0], items[0]); self.assertEqual(kept[-1], items[-1])
        self.assertTrue(any(k.startswith("[...") for k in kept))

    def test_model_output_is_validated_and_capped(self):
        self.assertIsNone(judge.valid({"value": 11, "savings": []}))
        self.assertIsNone(judge.valid({"value": "7", "savings": []}))
        out = judge.valid({"value": 7, "value_reason": "ok\nfine", "outcome": "x" * 500, "savings": ["a", "b", "c", "d"], "judge_cost_usd": 0.002})
        self.assertEqual((out["value_reason"], len(out["outcome"]), len(out["savings"])), ("ok fine", 200, 3))

    def test_run_stores_scores_privately_and_skips_failed_calls(self):
        with TemporaryDirectory() as tmp:
            src = Path(tmp) / "a.jsonl"; src.write_text(json.dumps({"type": "user", "message": {"content": "hi"}}) + "\n")
            store = Path(tmp) / "judgements.json"
            snap = {"sessions": [session("a"), session("b"), session("run", launched_by="a", cost_usd=0.5)]}
            seen = []
            def runner(prompt, cfg):
                seen.append(prompt)
                return {"value": 8, "value_reason": "good", "outcome": "done", "savings": []} if "Title: a" in prompt else None
            count = judge.run(snap, {"a": ("claude", src), "b": ("claude", src)}, store, CFG, runner, NOW)
            self.assertEqual(count, 1)
            self.assertIn("$0.50 in 1 codex exec runs", seen[0])
            self.assertEqual(judge.load(store)["a"]["value"], 8)
            self.assertNotIn("b", judge.load(store))
            self.assertEqual(store.stat().st_mode & 0o777, 0o600)


if __name__ == "__main__":
    unittest.main()
