"""The travel share palette is generated from the Astryx neutral theme and must not drift."""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / ".agents" / "skills" / "travel-plan" / "scripts"))

import sync_tokens  # noqa: E402

THEME = """@scope ([data-astryx-theme="neutral"]) { :scope {
  --color-background-body: light-dark(#f1f1f1, #1b1b1b); --color-background-card: light-dark(#ffffff, #1b1b1b);
  --color-text-primary: var(--color-on-dark); --color-text-primary: light-dark(#000000, #ffffff);
  --color-text-secondary: light-dark(#474747, #9e9e9e); --color-border: #00000014;
  --color-text-accent: light-dark(#1b1b1b, #f1f1f1); --color-text-success: light-dark(#2f7d33, #90ca90);
  --color-text-warning: light-dark(#836700, #eec448); --color-text-error: light-dark(#c0262c, #ffaea7); } }"""
SHARE = (":root{color-scheme:light;--bg:#fff;--glass:rgba(255,255,255,.72)}\n"
         ":root[data-theme=dark]{color-scheme:dark;--bg:#000;--glass:rgba(32,36,44,.78)}\n"
         "body{color:var(--ink)}\n@media screen{:root:has(#theme:checked){color-scheme:dark}}\n")


class TravelTokenTests(unittest.TestCase):
    def test_share_css_matches_theme(self):
        self.assertTrue(sync_tokens.THEME.exists(), "Astryx theme missing; run `cd web && npm install`")
        current = sync_tokens.SHARE.read_text(encoding="utf-8")
        expected = sync_tokens.render(current, sync_tokens.THEME.read_text(encoding="utf-8"))
        self.assertEqual(current, expected, "run .agents/skills/travel-plan/scripts/sync_tokens.py")

    def test_render_resolves_aliases_per_theme(self):
        out = sync_tokens.render(SHARE, THEME)
        light, dark, rest, nojs = out.splitlines()[:4]
        self.assertIn("--bg:#f1f1f1", light)
        self.assertIn("--ink:#000000", light)  # var() references are skipped; first literal wins
        self.assertIn("--wash:color-mix(in srgb,#1b1b1b 4%,transparent)", light)
        self.assertIn("--glass:rgba(255,255,255,.72)", light)  # glass carried over from share.css
        self.assertIn("--bg:#1b1b1b", dark)
        self.assertIn("--blue:#f1f1f1", dark)
        self.assertIn("--line:#00000014", dark)  # a single value applies to both schemes
        self.assertIn("--glass:rgba(32,36,44,.78)", dark)
        self.assertEqual(rest, "body{color:var(--ink)}")
        self.assertIn("--blue:#f1f1f1", nojs)

    def test_missing_palette_block_fails(self):
        with self.assertRaises(ValueError):
            sync_tokens.render("body{}", THEME)

    def test_missing_theme_token_fails(self):
        with self.assertRaises(ValueError):
            sync_tokens.render(SHARE, "--color-border: #000;")


if __name__ == "__main__":
    unittest.main()
