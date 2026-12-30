"""Tests for scripts/toolkit_sync.py. Synthetic repos in a temp dir; the real toolkit is never touched."""
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import toolkit_sync as ts  # noqa: E402
from lib import toolkit_publish as tp  # noqa: E402
from lib.corrections import CLASS, COMMENT, HEADING  # noqa: E402

CFG = {
    "copy": [{"from": "kit", "to": "skills/d/kit", "include": ["*.json"], "exclude": ["own.json"]}],
    "replace": [["by Owner", "by kit"]],
    "private_terms": ["owner", "secretcorp"],
    "review": {"hook.py": "hooks/hook.py", ".agents/skills/shared": "skills/shared"},
    "private_skills": ["mine"],
}


class ToolkitSyncTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root, self.toolkit = Path(tmp.name) / "repo", Path(tmp.name) / "toolkit"
        self.write("kit/tokens.json", '{"blue": 1}')
        self.write("kit/own.json", "secretcorp")
        self.write("hook.py", "v1")
        self.write(".agents/skills/shared/SKILL.md", "v1")
        self.write(".agents/skills/mine/SKILL.md", "x")
        self.lock = {}
        ts.acknowledge(self.root, CFG, self.lock, ["hook.py", ".agents/skills/shared"])
        self.sync()

    def write(self, rel, text):
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def sync(self, **kw):
        return ts.sync(self.root, self.toolkit, CFG, self.lock, **kw)

    @property
    def published(self):
        return self.toolkit / "skills/d/kit/tokens.json"

    def test_style_change_reaches_the_toolkit(self):
        self.write("kit/tokens.json", '{"blue": 2} by Owner')
        self.assertEqual(self.sync().copied, ["kit/tokens.json"])
        self.assertEqual(self.published.read_text(), '{"blue": 2} by kit')
        again = self.sync()
        self.assertEqual((again.copied, again.attention), ([], []))

    def test_excluded_file_is_never_published(self):
        self.assertFalse((self.toolkit / "skills/d/kit/own.json").exists())

    def test_private_term_blocks_the_copy(self):
        self.write("kit/tokens.json", "SecretCorp blue")
        self.assertIn("private term", self.sync().attention[0][1])
        self.assertEqual(self.published.read_text(), '{"blue": 1}')

    def test_edit_made_in_the_toolkit_is_not_overwritten(self):
        self.published.write_text("toolkit edit")
        self.write("kit/tokens.json", "new")
        self.assertIn("was edited there", self.sync().attention[0][1])
        self.assertEqual(self.published.read_text(), "toolkit edit")

    def test_check_writes_nothing(self):
        self.write("kit/tokens.json", "new")
        self.assertEqual(self.sync(write=False).copied, ["kit/tokens.json"])
        self.assertEqual(self.published.read_text(), '{"blue": 1}')

    def test_review_source_is_reported_until_acknowledged(self):
        self.write(".agents/skills/shared/SKILL.md", "v2")
        [(path, todo)] = self.sync().attention
        self.assertEqual(path, ".agents/skills/shared/SKILL.md")
        self.assertIn("toolkit/skills/shared/SKILL.md", todo)
        ts.acknowledge(self.root, CFG, self.lock, [".agents/skills/shared/"])
        self.assertEqual(self.sync().attention, [])

    def test_new_skill_needs_a_decision(self):
        self.write(".agents/skills/fresh/SKILL.md", "x")
        self.assertEqual([p for p, _ in self.sync().attention], [".agents/skills/fresh/SKILL.md"])

    def test_removed_source_is_reported(self):
        (self.root / "kit/tokens.json").unlink()
        self.assertIn("source is gone", self.sync().attention[0][1])

    def test_hook_blocks_only_for_files_this_session_changed(self):
        report = ts.Report(attention=[("hook.py", "port it")])
        self.assertIsNone(ts.hook_output(report, {"other.py"}))
        self.assertEqual(ts.hook_output(report, {"hook.py"})["decision"], "block")
        copied = ts.hook_output(ts.Report(copied=["kit/tokens.json"]), set())
        self.assertNotIn("decision", copied)
        self.assertIn("kit/tokens.json", copied["systemMessage"])


class PublishTests(unittest.TestCase):
    """Against a temporary clone with a local bare remote."""
    CFG = {"branch": "main", "author_email": "bot@example.invalid"}

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.remote, self.repo = Path(tmp.name) / "remote.git", Path(tmp.name) / "toolkit"
        subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(self.remote)], check=True)
        subprocess.run(["git", "init", "-q", "-b", "main", str(self.repo)], check=True)
        for args in (["config", "user.email", "bot@example.invalid"], ["config", "user.name", "Bot"],
                     ["config", "commit.gpgsign", "false"], ["remote", "add", "origin", str(self.remote)]):
            self.git(*args)
        self.write("skills/a/x.json", "{}")
        self.write("skills/b/own.md", "v1")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "base")
        self.git("push", "-q", "-u", "origin", "main")
        self.lock = {"pending": ["skills/a/x.json"]}
        self.write("skills/a/x.json", '{"v": 2}')

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], check=True, capture_output=True, text=True).stdout

    def write(self, rel, text):
        path = self.repo / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def publish(self, hold=(), **cfg):
        return tp.publish(self.repo, {**self.CFG, **cfg}, self.lock, [re.compile("secretcorp", re.I)], set(hold))

    def remote_head(self):
        return self.git("ls-remote", "origin", "main").split()[0]

    def test_pushes_only_synced_files_and_keeps_the_owners_staged_work(self):
        self.write("skills/b/own.md", "half done")
        self.git("add", "skills/b/own.md")
        ok, message = self.publish()
        self.assertTrue(ok, message)
        self.assertEqual(self.git("show", "--name-only", "--format=%s", "HEAD").split("\n\n"),
                         ["chore(sync): update a", "skills/a/x.json\n"])
        self.assertEqual(self.remote_head(), self.git("rev-parse", "HEAD").strip())
        self.assertEqual(self.git("diff", "--cached", "--name-only").strip(), "skills/b/own.md")
        self.assertIsNone(self.publish())

    def test_refuses_without_committing(self):
        before = self.git("rev-parse", "HEAD")
        self.assertIn("user.email", self.publish(author_email="else@example.invalid")[1])
        self.assertIn("not on release", self.publish(branch="release")[1])
        self.write("skills/a/x.json", '{"by": "SecretCorp"}')
        self.assertIn("private term", self.publish()[1])
        self.write("skills/a/x.json", "{broken")
        self.assertIn("does not parse", self.publish()[1])
        self.assertIsNone(self.publish(hold=["skills/a/x.json"]))
        self.assertEqual(self.git("rev-parse", "HEAD"), before)
        self.assertEqual(self.lock["pending"], ["skills/a/x.json"])

    def test_never_pushes_commits_it_did_not_make(self):
        self.write("skills/b/own.md", "v2")
        self.git("commit", "-q", "-m", "mine", "--", "skills/b/own.md")
        self.assertIn("did not make", self.publish()[1])

    def test_failed_push_is_retried(self):
        hook = self.remote / "hooks/pre-receive"
        hook.parent.mkdir(exist_ok=True)
        hook.write_text("#!/bin/sh\nexit 1\n")
        hook.chmod(0o755)
        self.assertIn("committed but not pushed", self.publish()[1])
        hook.unlink()
        ok, message = self.publish()
        self.assertTrue(ok, message)
        self.assertNotIn("unpushed", self.lock)
        self.assertEqual(self.remote_head(), self.git("rev-parse", "HEAD").strip())

    def test_ack_picks_up_the_whole_skill_and_nothing_else(self):
        changed = {"hooks/hook.py", "hooks/README.md", "README.md", "skills/b/own.md"}
        self.assertEqual(ts.ported_files(CFG, ["hook.py"], changed), changed - {"skills/b/own.md"})
        self.assertEqual(ts.ported_files(CFG, ["hook.py"], {"README.md"}), set())


class RealConfigTests(unittest.TestCase):
    def test_config_paths_exist_and_every_skill_is_decided(self):
        cfg = yaml.safe_load((ROOT / ts.CONFIG).read_text(encoding="utf-8"))
        for source in [*(e["from"] for e in cfg["copy"]), *cfg["review"]]:
            self.assertTrue((ROOT / source).exists(), source)
        self.assertEqual(ts.undecided_skills(ROOT, cfg), [])


class DocCorrectionLogTests(unittest.TestCase):
    """Corrections about documents must also reach the doc-writing skill, where writers read them."""
    DOC_CLASSES = {"visual-explainer-quality", "docs-bluf", "doc-writing"}
    SKILL = ROOT / ".agents/skills/doc-writing"

    def test_every_classified_document_correction_is_in_the_log(self):
        log = (self.SKILL / "references/corrections.md").read_text(encoding="utf-8")
        for name in ("archive.md", "pending.md"):
            text = COMMENT.sub("", (ROOT / "reports/corrections" / name).read_text(encoding="utf-8"))
            heads = list(HEADING.finditer(text))
            for i, head in enumerate(heads):
                body = text[head.end(): heads[i + 1].start() if i + 1 < len(heads) else len(text)]
                cls = CLASS.search(body)
                if cls and cls.group(1) in self.DOC_CLASSES:
                    self.assertIn(head.group(1), log, f"{head.group(2)}: add it to doc-writing/references/corrections.md")

    def test_rules_cite_existing_rows(self):
        rows = re.findall(r"^\| (C\d+) \|", (self.SKILL / "references/corrections.md").read_text(encoding="utf-8"), re.M)
        cited = set(re.findall(r"C\d{2}", (self.SKILL / "SKILL.md").read_text(encoding="utf-8")))
        self.assertEqual(len(rows), len(set(rows)))
        self.assertEqual(set(rows), cited)


if __name__ == "__main__":
    unittest.main()
