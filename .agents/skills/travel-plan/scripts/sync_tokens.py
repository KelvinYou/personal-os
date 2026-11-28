#!/usr/bin/env python3
"""Generate the travel share palette from the Astryx neutral theme.

share.css is inlined verbatim into each trip page (offline on a phone abroad), so it cannot link
the Astryx stylesheet. Instead the three palette blocks (light, dark, no-JS dark) are generated
here with resolved values from web/node_modules/@astryxdesign/theme-neutral/dist/theme.css; the
rest of share.css only reads the travel aliases (--ink, --blue, ...). The glass values are kept
from the current share.css block. The print palette stays hand-written: it targets paper.

Usage: python3 sync_tokens.py          rewrite share.css in place
       python3 sync_tokens.py --check  exit 1 if share.css is out of date
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
SHARE = SKILL / "assets" / "share.css"
THEME = SKILL.parents[2] / "web" / "node_modules" / "@astryxdesign" / "theme-neutral" / "dist" / "theme.css"

# travel alias -> (Astryx token, alpha in light, alpha in dark); alpha None means opaque.
ALIASES = [
    ("bg", "color-background-body", None, None),
    ("card", "color-background-card", None, None),
    ("ink", "color-text-primary", None, None),
    ("muted", "color-text-secondary", None, None),
    ("line", "color-border", None, None),
    ("blue", "color-text-accent", None, None),
    ("wash", "color-text-accent", "4%", "8%"),
    ("ok", "color-text-success", None, None),
    ("ok-bg", "color-text-success", "4%", "5%"),
    ("warn", "color-text-warning", None, None),
    ("warn-bg", "color-text-warning", "2.5%", "6%"),
    ("red", "color-text-error", None, None),
    ("red-bg", "color-text-error", "4%", "7%"),
]
VERBATIM = ("glass", "glass-edge", "glass-shadow")
HEX = r"#[0-9a-fA-F]{3,8}"
PAIR = re.compile(rf"^light-dark\(\s*({HEX})\s*,\s*({HEX})\s*\)$")
BLOCKS = {
    "light": r"^:root\{color-scheme:light;[^}]*\}",
    "dark": r"^:root\[data-theme=dark\]\{[^}]*\}",
    "nojs": r":root:has\(#theme:checked\)\{[^}]*\}",
}


def theme_values(theme_css: str) -> dict[str, tuple[str, str]]:
    """First literal value per --color-* token, as (light, dark) hex."""
    out: dict[str, tuple[str, str]] = {}
    for name, raw in re.findall(r"--(color-[\w-]+):\s*([^;]+);", theme_css):
        value = raw.strip()
        if name in out:
            continue
        if m := PAIR.match(value):
            out[name] = (m.group(1), m.group(2))
        elif re.fullmatch(HEX, value):
            out[name] = (value, value)
    return out


def _glass(share_css: str, block: str) -> dict[str, str]:
    m = re.search(BLOCKS[block], share_css, flags=re.M)
    if not m:
        raise ValueError(f"share.css: palette block {block!r} not found")
    return dict(re.findall(r"--(glass[\w-]*):([^;}]+)", m.group(0)))


def declarations(values: dict[str, tuple[str, str]], glass: dict[str, str], theme: str) -> str:
    out = [f"color-scheme:{theme}"]
    for alias, token, a_light, a_dark in ALIASES:
        if token not in values:
            raise ValueError(f"Astryx theme has no literal --{token}")
        colour = values[token][0 if theme == "light" else 1]
        alpha = a_light if theme == "light" else a_dark
        out.append(f"--{alias}:{f'color-mix(in srgb,{colour} {alpha},transparent)' if alpha else colour}")
    out += [f"--{name}:{glass[name]}" for name in VERBATIM if name in glass]
    return ";".join(out)


def render(share_css: str, theme_css: str) -> str:
    values = theme_values(theme_css)
    light = declarations(values, _glass(share_css, "light"), "light")
    dark = declarations(values, _glass(share_css, "dark"), "dark")
    targets = [
        (BLOCKS["light"], ":root{" + light + "}"),
        (BLOCKS["dark"], ":root[data-theme=dark]{" + dark + "}"),
        (BLOCKS["nojs"], ":root:has(#theme:checked){" + dark + "}"),
    ]
    for pattern, replacement in targets:
        share_css, count = re.subn(pattern, lambda _: replacement, share_css, count=1, flags=re.M)
        if count != 1:
            raise ValueError(f"share.css: palette block {pattern!r} not found")
    return share_css


def main(argv: list[str]) -> int:
    if not THEME.exists():
        print("[Status: Critical] Astryx theme not installed; run `cd web && npm install`")
        return 1
    current = SHARE.read_text(encoding="utf-8")
    expected = render(current, THEME.read_text(encoding="utf-8"))
    if "--check" in argv:
        if current != expected:
            print("[Status: Warning] share.css palette differs from the Astryx neutral theme; run sync_tokens.py")
            return 1
        print("[Status: OK] share.css palette matches the Astryx neutral theme")
        return 0
    SHARE.write_text(expected, encoding="utf-8")
    print("share.css palette regenerated from the Astryx neutral theme")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
