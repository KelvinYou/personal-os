"""Filing a research proposal as a Social Lab post idea: public data only. Synthetic fixture only.

Chart rendering moved to ~/Documents/dev/social-lab (tests/test_post_chart.py there)."""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from lib.wealth.research import Proposal, ResearchError, load_rules, read_snapshot  # noqa: E402
from lib.wealth.research_post import file_post_idea, public_data  # noqa: E402

FIXTURE = ROOT / "tests" / "fixtures" / "finance_research" / "kl-buy-vs-rent-demo.yaml"
TODAY = date(2026, 11, 9)


def proposal() -> Proposal:
    return Proposal.model_validate(yaml.safe_load(FIXTURE.read_text()))


class PostIdeaTest(unittest.TestCase):
    def test_public_data_never_carries_owner_derived_values(self):
        p = proposal()
        data = public_data(p, load_rules(), TODAY)
        for key in p.post.owner_derived:
            self.assertNotEqual(data["inputs"][key], p.inputs.model_dump()[key])

    def test_post_reusing_recorded_values_is_invalid(self):
        raw = yaml.safe_load(FIXTURE.read_text())
        raw["post"]["public_inputs"]["rent_monthly"] = raw["inputs"]["rent_monthly"]
        with self.assertRaises(ValueError):
            Proposal.model_validate(raw)

    def test_filing_needs_acceptance_creates_a_valid_idea_once(self):
        rules = load_rules()
        with tempfile.TemporaryDirectory() as tmp:
            research, posts = Path(tmp) / "research", Path(tmp) / "posts"
            research.mkdir(); posts.mkdir()
            (research / "p.yaml").write_text(FIXTURE.read_text())
            view = read_snapshot(research, TODAY, rules, "private", posts).proposals[0]
            with self.assertRaises(ResearchError) as early:
                file_post_idea(view, rules, TODAY, posts)
            self.assertEqual(early.exception.code, "proposal_not_accepted")
            accepted = view.model_copy(update={"status": "accepted"})
            post_id = file_post_idea(accepted, rules, TODAY, posts)
            folder = posts / post_id
            self.assertEqual(yaml.safe_load((folder / "lab.yaml").read_text())["stage"], "idea")  # schema lives in Social Lab
            self.assertEqual(json.loads((folder / "sources/research-data.json").read_text())["proposal_id"], view.proposal.id)
            self.assertIn("## Must avoid", (folder / "post.md").read_text())
            self.assertEqual(read_snapshot(research, TODAY, rules, "private", posts).proposals[0].post_id, post_id)
            with self.assertRaises(ResearchError) as again:
                file_post_idea(accepted, rules, date(2026, 11, 10), posts)
            self.assertEqual(again.exception.code, "post_exists")


if __name__ == "__main__":
    unittest.main()
