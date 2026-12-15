"""Drive the owner's Android phone over adb for the xhs-curate-post skill.

Usage (coordinates are in the 369-px-wide preview that `shot` writes):
  python3 scripts/phone.py shot <out.png>          screenshot + 369-px preview
  python3 scripts/phone.py tap <x> <y>             tap in preview coordinates
  python3 scripts/phone.py type <text>             any text incl. Chinese/emoji/newlines (ADBKeyboard)
  python3 scripts/phone.py type-file <file>        same, from a UTF-8 file (captions)
  python3 scripts/phone.py clear                   clear the focused field (ADBKeyboard)
  python3 scripts/phone.py ui                      list on-screen labels + bounds (cheaper than a screenshot)
  python3 scripts/phone.py tap-text <regex>        wait for a label (or id:<regex>) and tap it
  python3 scripts/phone.py xhs-search <keyword>    open Xiaohongshu search results
  python3 scripts/phone.py push <file> [<dir>]     copy into the gallery (default Pictures/<parent folder>)

The phone never posts on its own: the owner presses Share / Publish.
"""

from __future__ import annotations

import re
import subprocess
import sys
import time
import urllib.parse
from dataclasses import dataclass
from pathlib import Path
from xml.etree import ElementTree

PREVIEW_WIDTH = 369
ADB_IME = "com.android.adbkeyboard/.AdbIME"
CHUNK = 10  # characters per broadcast; 20+ were dropped on X signup (2026-12-14)


def adb(*args: str, capture: bool = False) -> str:
    result = subprocess.run(["adb", *args], check=True, capture_output=True, text=not capture)
    return result.stdout


def screen_width() -> int:
    out = adb("shell", "wm", "size")  # "Physical size: 1080x2340"
    return int(out.strip().split()[-1].split("x")[0])


def scale(x: float, y: float, width: int) -> tuple[int, int]:
    factor = width / PREVIEW_WIDTH
    return int(x * factor), int(y * factor)


def shot(out: Path) -> None:
    out.write_bytes(subprocess.run(["adb", "exec-out", "screencap", "-p"], check=True, capture_output=True).stdout)
    subprocess.run(["sips", "-Z", "800", str(out)], check=True, capture_output=True)


def tap(x: float, y: float) -> None:
    px, py = scale(x, y, screen_width())
    adb("shell", "input", "tap", str(px), str(py))


BOUNDS = re.compile(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]")


@dataclass
class Node:
    text: str
    desc: str
    rid: str
    box: tuple[int, int, int, int]
    clickable: bool
    checked: bool
    selected: bool

    @property
    def center(self) -> tuple[int, int]:
        return (self.box[0] + self.box[2]) // 2, (self.box[1] + self.box[3]) // 2

    def label(self) -> str:
        return " | ".join(filter(None, [self.text, self.desc, self.rid and "id:" + self.rid]))


def parse_ui(xml: str) -> list[Node]:
    """uiautomator XML → nodes that carry a label or are clickable (text is far cheaper to read than a screenshot)."""
    found = []
    for n in ElementTree.fromstring(xml).iter("node"):
        m = BOUNDS.fullmatch(n.get("bounds", ""))
        if not m:
            continue
        node = Node(n.get("text", ""), n.get("content-desc", ""), n.get("resource-id", "").rsplit("/", 1)[-1],
                    tuple(map(int, m.groups())), n.get("clickable") == "true",
                    n.get("checked") == "true", n.get("selected") == "true")
        if node.text or node.desc or node.clickable:
            found.append(node)
    return found


def ui() -> list[Node]:
    for _ in range(3):  # dump fails while the screen animates ("could not get idle state")
        adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
        xml = subprocess.run(["adb", "exec-out", "cat", "/sdcard/ui.xml"], capture_output=True, text=True).stdout
        if xml.lstrip().startswith("<?xml"):
            return parse_ui(xml)
        time.sleep(1)
    raise RuntimeError("uiautomator dump failed")


def match(nodes: list[Node], pattern: str) -> list[Node]:
    """`id:<regex>` matches the resource id; anything else matches text or content-desc (full match, case-insensitive)."""
    if pattern.startswith("id:"):
        rx = re.compile(pattern[3:])
        return [n for n in nodes if rx.fullmatch(n.rid)]
    rx = re.compile(pattern, re.IGNORECASE)
    return [n for n in nodes if rx.fullmatch(n.text) or rx.fullmatch(n.desc)]


def wait_for(pattern: str, timeout: float = 15) -> Node:
    deadline = time.time() + timeout
    while True:
        hits = match(ui(), pattern)
        if hits:
            return hits[0]
        if time.time() > deadline:
            raise TimeoutError(f"not on screen after {timeout:.0f} s: {pattern}")
        time.sleep(1)


def tap_px(x: int, y: int) -> None:
    adb("shell", "input", "tap", str(x), str(y))


def tap_text(pattern: str, timeout: float = 15) -> Node:
    node = wait_for(pattern, timeout)
    tap_px(*node.center)
    return node


def chunks(text: str, size: int = CHUNK) -> list[str]:
    """Code-point lists for ADB_INPUT_CHARS. X drops a whole long broadcast silently, so send short pieces."""
    return [",".join(str(ord(c)) for c in text[i:i + size]) for i in range(0, len(text), size)]


def type_text(text: str) -> None:
    """Switch to ADBKeyboard, send the text in chunks, always switch back to the owner's keyboard.

    Tap the field after switching if the cursor disappears: the IME switch can drop focus.
    """
    previous = adb("shell", "settings", "get", "secure", "default_input_method").strip()
    adb("shell", "ime", "set", ADB_IME)
    try:
        time.sleep(2)  # the IME switch can move the cursor; 1 s let the first chunk land at the wrong place
        for line_no, line in enumerate(text.split("\n")):
            if line_no:
                adb("shell", "input", "keyevent", "66")  # Enter
            for piece in chunks(line):
                adb("shell", "am", "broadcast", "-a", "ADB_INPUT_CHARS", "--eia", "chars", piece)
                time.sleep(0.4)
        time.sleep(1)
    finally:
        if previous and previous != ADB_IME:
            adb("shell", "ime", "set", previous)


def clear() -> None:
    previous = adb("shell", "settings", "get", "secure", "default_input_method").strip()
    adb("shell", "ime", "set", ADB_IME)
    try:
        time.sleep(1)
        adb("shell", "am", "broadcast", "-a", "ADB_CLEAR_TEXT")
    finally:
        if previous and previous != ADB_IME:
            adb("shell", "ime", "set", previous)


def xhs_search_uri(keyword: str) -> str:
    return "xhsdiscover://search/result?keyword=" + urllib.parse.quote(keyword)


def xhs_search(keyword: str) -> None:
    # The URI is single-quoted for the device shell, otherwise '&' and '?' break it.
    adb("shell", f"am start -a android.intent.action.VIEW -d '{xhs_search_uri(keyword)}'")


def push(file: Path, folder: str | None = None) -> str:
    target = f"/sdcard/Pictures/{folder or file.parent.name}/{file.name}"
    adb("shell", "mkdir", "-p", target.rsplit("/", 1)[0])
    adb("push", str(file), target)
    adb("shell", "am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", f"file://{target}")
    return target


def main(argv: list[str]) -> None:
    if not argv:
        raise SystemExit(__doc__)
    command, rest = argv[0], argv[1:]
    if command == "shot":
        shot(Path(rest[0]))
    elif command == "tap":
        tap(float(rest[0]), float(rest[1]))
    elif command == "type":
        type_text(" ".join(rest))
    elif command == "type-file":
        type_text(Path(rest[0]).read_text(encoding="utf-8").strip("\n"))
    elif command == "ui":
        for node in ui():
            print(node.box, "C" if node.clickable else " ", "✓" if node.checked or node.selected else " ", node.label())
    elif command == "tap-text":
        print(tap_text(" ".join(rest)).label())
    elif command == "clear":
        clear()
    elif command == "xhs-search":
        xhs_search(" ".join(rest))
    elif command == "push":
        print(push(Path(rest[0]), rest[1] if len(rest) > 1 else None))
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
