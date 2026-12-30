"""Shared skill files are edited in agent-toolkit only; a local edit or a missed sync fails here."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from scripts import sync_toolkit as sync

ROOT = Path(__file__).resolve().parents[1]


class SyncToolkitTest(unittest.TestCase):
    def test_shared_files_match_the_toolkit(self):
        # Without ../agent-toolkit (CI, a fresh clone) --check prints a warning that nothing was compared.
        run = subprocess.run([sys.executable, str(ROOT / "scripts/sync_toolkit.py"), "--check"], capture_output=True, text=True)
        print(run.stdout.strip())
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)

    def test_edits_and_extra_files_are_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            toolkit, local = Path(tmp, "toolkit"), Path(tmp, "local")
            for source, target in sync.SHARED.items():
                for base, name in ((toolkit, source), (local, target)):
                    path = base / name
                    path = path / "a.mjs" if source.endswith("interactive") else path
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_text("same")
            self.assertEqual(sync.differing(toolkit, local), [])
            (local / "scripts/diagram/kit.js").write_text("edited here")
            (local / "scripts/diagram/interactive/extra.mjs").write_text("only here")
            found = {path.name: want for path, want in sync.differing(toolkit, local)}
            self.assertEqual(found, {"kit.js": b"same", "extra.mjs": None})

    def test_interactive_kit(self):
        test = ROOT / "scripts/diagram/interactive/interactive.test.mjs"
        run = subprocess.run(["node", "--test", str(test)], capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
