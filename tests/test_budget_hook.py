import json
import subprocess
import sys
import tempfile
import unittest
import uuid
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))
import agent_cost  # noqa: E402
import budget_hook  # noqa: E402


class BudgetHookTest(unittest.TestCase):
    def test_speaks_once_per_budget_step(self):
        limits = {"requests": 100, "images": 20}
        said, spoken = budget_hook.over({"requests": 101, "images": 5}, limits, {})
        self.assertEqual(len(said), 1)
        self.assertEqual(budget_hook.over({"requests": 150, "images": 5}, limits, spoken)[0], [])
        self.assertEqual(len(budget_hook.over({"requests": 200, "images": 21}, limits, spoken)[0]), 2)

    def run_hook(self, repo, transcript, session):
        event = json.dumps({"transcript_path": str(transcript), "session_id": session})
        return subprocess.run([sys.executable, str(SCRIPTS / "budget_hook.py"), repo], input=event,
                              capture_output=True, text=True)

    def test_each_lab_gets_its_own_budget_and_advice_and_a_broken_event_never_fails(self):
        for repo in ("social-lab", "game-script-lab"):
            rules = agent_cost.repo_rules(repo)
            n = agent_cost.budgets(rules)["requests"]
            with self.subTest(repo=repo), tempfile.TemporaryDirectory() as tmp:
                log, session = Path(tmp) / "s.jsonl", f"test-{uuid.uuid4()}"
                row = {"type": "assistant", "message": {"usage": {"output_tokens": 1}, "content": []}}
                log.write_text("\n".join(json.dumps({**row, "requestId": str(i)}) for i in range(n)))
                state = Path(tempfile.gettempdir()) / f"{repo}-budget-{session}.json"
                self.addCleanup(state.unlink, missing_ok=True)
                self.assertIn(rules["advice"]["requests"], self.run_hook(repo, log, session).stdout)
                self.assertEqual(self.run_hook(repo, log, session).stdout, "")
        for repo, log in (("social-lab", "/nonexistent"), ("no-such-repo", "/nonexistent")):
            done = self.run_hook(repo, log, "x")
            self.assertEqual((done.returncode, done.stdout), (0, ""))
