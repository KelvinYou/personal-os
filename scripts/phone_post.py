"""Publish a curated post folder to Instagram, Threads and X on the owner's phone, driven by screen text.

Usage:
  python3 scripts/phone_post.py lint    <post>                      caption checks only (no phone)
  python3 scripts/phone_post.py stage   <post>                      push pages so the newest file is page 01
  python3 scripts/phone_post.py ig      <post> [--publish]
  python3 scripts/phone_post.py threads <post> [--topic Health] [--publish]
  python3 scripts/phone_post.py x       <post> [--publish]
  python3 scripts/phone_post.py all     <post> [--topic Health] [--publish]

Each flow checks itself (page count, caption text, AI label) and saves <post>/publish/<platform>.png just
before the final button. Without --publish it stops there (dry run); with it, it presses Share/Post. Reels stay manual (audio is picked by eye).

Post folder: images/0*.png (pages in order), caption-ig.txt, caption-threads.txt, x-1.txt, x-2.txt (X thread:
x-1 carries the first `x_images_per_post` pages, x-2 the rest). Limits come from thresholds.yaml `social_posts`.

Why screen text: one uiautomator dump (~2 s, a few hundred tokens) replaces a screenshot per tap, and it reads
selection order, toggles and the typed caption back exactly. Gallery order: every app lists the newest file
first, so `stage` pushes pages last-to-first, one second apart, into an album that holds only these pages.
"""

from __future__ import annotations

import argparse
import re
import sys
import time
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import phone  # noqa: E402
from lib.config import load_thresholds  # noqa: E402

IG, THREADS, X = "com.instagram.android", "com.instagram.barcelona", "com.twitter.android"
HANDLE_WITH_CJK = re.compile(r"@[A-Za-z0-9_.]+[^\x00-\x7f\s]")  # "@Peggy许解婕" links to an unrelated "@Peggy"
HASHTAG = re.compile(r"#\w+")


# ---------- caption lint ----------

def x_weight(text: str) -> int:
    """X counts CJK, full-width and emoji as 2, everything else as 1 (URLs are not expected here)."""
    weight = 0
    for ch in text:
        wide = unicodedata.east_asian_width(ch) in ("W", "F") or ord(ch) > 0xFFFF
        weight += 2 if wide else 1
    return weight


def lint_texts(texts: dict[str, str], pages: int, limits) -> list[str]:
    problems = []
    for name, text in texts.items():
        for hit in HANDLE_WITH_CJK.findall(text):
            problems.append(f"{name}: '{hit}' tags an unrelated account; credit without @")
    ig = texts.get("caption-ig.txt")
    if ig is not None:
        tags = len(HASHTAG.findall(ig))
        if tags > limits.ig_hashtags_max:
            problems.append(f"caption-ig.txt: {tags} hashtags > {limits.ig_hashtags_max}")
        if len(ig) > limits.ig_caption_max_chars:
            problems.append(f"caption-ig.txt: {len(ig)} chars > {limits.ig_caption_max_chars}")
    th = texts.get("caption-threads.txt")
    if th is not None and len(th) > limits.threads_max_chars:
        problems.append(f"caption-threads.txt: {len(th)} chars > {limits.threads_max_chars}")
    for name in ("x-1.txt", "x-2.txt"):
        if name in texts and x_weight(texts[name]) > limits.x_weighted_max:
            problems.append(f"{name}: weight {x_weight(texts[name])} > {limits.x_weighted_max}")
    if pages > limits.ig_carousel_max_images:
        problems.append(f"{pages} pages > IG carousel max {limits.ig_carousel_max_images}")
    if pages > 2 * limits.x_images_per_post and "x-1.txt" in texts:
        problems.append(f"{pages} pages need more than two X posts")
    return problems


def read_texts(post: Path) -> dict[str, str]:
    names = ("caption-ig.txt", "caption-threads.txt", "x-1.txt", "x-2.txt")
    return {n: (post / n).read_text(encoding="utf-8").strip("\n") for n in names if (post / n).exists()}


def pages_of(post: Path) -> list[Path]:
    pages = sorted((post / "images").glob("0*.png"))
    if not pages:
        raise SystemExit(f"no pages in {post / 'images'}")
    return pages


def lint(post: Path) -> list[str]:
    return lint_texts(read_texts(post), len(pages_of(post)), load_thresholds().social_posts)


# ---------- phone helpers ----------

def album_name(post: Path) -> str:
    number = re.search(r"-(\d{2})-", post.name)
    return f"GR{number.group(1) if number else post.name[:6]}pages"


def stage(post: Path) -> str:
    """Fresh album with only the pages; page 01 is pushed last so it is the newest everywhere."""
    album = album_name(post)
    folder = f"/sdcard/Pictures/{album}"
    phone.adb("shell", "rm", "-rf", folder)
    phone.adb("shell", "mkdir", "-p", folder)
    for page in reversed(pages_of(post)):
        target = f"{folder}/{page.name}"
        phone.adb("push", str(page), target)
        phone.adb("shell", "touch", target)
        phone.adb("shell", "am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", f"file://{target}")
        time.sleep(1.2)  # X's picker sorts by "taken on" to the second
    time.sleep(2)
    return album


def launch(package: str) -> None:
    phone.adb("shell", "input", "keyevent", "224")  # wake
    phone.adb("shell", "monkey", "-p", package, "-c", "android.intent.category.LAUNCHER", "1")
    time.sleep(4)


def keyboard_shown() -> bool:
    out = phone.adb("shell", "dumpsys", "input_method")
    return "mInputShown=true" in out


def hide_keyboard() -> None:
    """Back only while the keyboard is up: Back on a bare composer opens a save-draft dialog."""
    if keyboard_shown():
        phone.adb("shell", "input", "keyevent", "4")
        time.sleep(1)


def type_caption(text: str) -> None:
    time.sleep(1.5)  # let the field take focus first, or the first chunk lands out of place
    phone.type_text(text)
    phone.adb("shell", "input", "keyevent", "62")  # trailing space closes hashtag suggestions
    time.sleep(0.5)
    hide_keyboard()


def visible(nodes: list[phone.Node]) -> list[phone.Node]:
    return [n for n in nodes if n.box[2] > n.box[0] and n.box[3] > n.box[1]]


def select_in_order(is_item, is_selected, expected: int) -> None:
    """Tap the first unselected item, re-read the screen, repeat: grids scroll and re-flow after each tap."""
    for _ in range(expected * 2):
        items = [n for n in visible(phone.ui()) if is_item(n)]
        todo = [n for n in items if not is_selected(n)]
        done = len(items) - len(todo)
        if done >= expected or not todo:
            break
        phone.tap_px(*todo[0].center)
        time.sleep(0.7)
    if done != expected:
        raise RuntimeError(f"selected {done} of {expected} pages")


def toggle_beside(label: str, on: bool = True) -> None:
    nodes = phone.ui()
    text = phone.match(nodes, label)[0]
    y = text.center[1]
    switch = [n for n in nodes if n.clickable and n.box[1] <= y <= n.box[3] and n.box[0] >= text.box[2]][0]
    if switch.checked != on:
        phone.tap_px(*switch.center)
        time.sleep(1)


def pick_album(album: str) -> None:
    """Album sheets show a few albums first; open "See all" and scroll until the staged album is on screen."""
    time.sleep(2)
    for attempt in range(6):
        nodes = visible(phone.ui())
        hits = phone.match(nodes, re.escape(album))
        if hits:
            phone.tap_px(*hits[-1].center)
            time.sleep(2)
            return
        see_all = phone.match(nodes, "See all")
        if see_all and attempt == 0:
            phone.tap_px(*see_all[0].center)
        else:
            phone.adb("shell", "input", "swipe", "540", "1800", "540", "800", "300")
        time.sleep(1.5)
    raise RuntimeError(f"album {album} not listed; run stage first")


def caption_matches(nodes: list[phone.Node], text: str) -> bool:
    """The field must *start* with the caption: a dropped first chunk once landed at the end (2026-12-14)."""
    head = text.strip().splitlines()[0][:25]
    return any(n.text.lstrip().startswith(head) for n in nodes)


def review_shot(post: Path, platform: str) -> Path:
    out = post / "publish" / f"{platform}.png"
    out.parent.mkdir(exist_ok=True)
    phone.shot(out)
    return out


# ---------- flows ----------

def post_ig(post: Path, album: str, publish: bool) -> str:
    pages = len(pages_of(post))
    caption = read_texts(post)["caption-ig.txt"]
    launch(IG)
    phone.tap_text("Profile")
    time.sleep(2)
    for _ in range(3):  # the create menu sometimes ignores a tap made while the profile is still loading
        phone.tap_text("Create new")
        try:
            phone.tap_text("Create new post", timeout=6)
            break
        except TimeoutError:
            continue
    else:
        raise RuntimeError("IG create menu did not open")
    phone.tap_text("id:gallery_folder_menu_tv")
    pick_album(album)
    button = phone.wait_for("id:multi_select_slide_button_alt")
    if not (button.checked or button.selected):
        phone.tap_px(*button.center)
        time.sleep(1)
    select_in_order(lambda n: n.rid == "gallery_grid_item_thumbnail", lambda n: n.desc.startswith("Selected"), pages)
    phone.tap_text("id:next_button_textview")
    phone.tap_text("Ratio", timeout=20)
    phone.tap_text("Portrait")
    phone.tap_text("id:bottom_sheet_done_button")
    time.sleep(1.5)
    phone.tap_text("id:media_thumbnail_tray_button")
    phone.tap_text("id:caption_input_text_view", timeout=20)
    time.sleep(1)
    type_caption(caption)
    if phone.match(phone.ui(), "OK"):
        phone.tap_text("OK")
    elif phone.match(phone.ui(), "Caption"):
        phone.tap_text("id:button_back|Back")
    time.sleep(1.5)
    toggle_beside("Add AI label", True)
    if not caption_matches(phone.ui(), caption):
        raise RuntimeError("IG caption not found on the share screen")
    shot = review_shot(post, "ig")
    if not publish:
        return f"staged on Share: {shot}"
    phone.tap_text("id:share_footer_button")
    time.sleep(4)
    if phone.match(phone.ui(), "Not now"):  # "Share this post to Facebook too?" would link the admin's personal profile
        phone.tap_text("Not now")
    phone.wait_for("Posting to .*|Home|Your story", timeout=30)
    return "shared"


def post_threads(post: Path, album: str, topic: str, publish: bool) -> str:
    caption = read_texts(post)["caption-threads.txt"]
    pages = len(pages_of(post))
    launch(THREADS)
    phone.tap_text("Create")
    phone.wait_for("id:new_thread_screen_composer")
    time.sleep(1)
    type_caption(caption)
    phone.tap_text("id:new_thread_screen_gallery_button")
    phone.tap_text("Recents", timeout=20)
    pick_album(album)
    select_in_order(lambda n: n.rid == "gallery_picker_grid_item_container" and bool(n.desc),
                    lambda n: " selected." in n.desc, pages)
    phone.tap_text("Done")
    time.sleep(3)
    phone.adb("shell", "input", "swipe", "540", "500", "540", "1500", "300")  # composer scrolls; topic is at the top
    time.sleep(1)
    phone.tap_text(r"Add a topic\s*")
    time.sleep(1.5)
    phone.type_text(topic)  # ADBKeyboard: `input text` cannot type Chinese topics like 美食
    time.sleep(3)
    hits = [n for n in phone.match(phone.ui(), re.escape(topic)) if n.rid == "ig_text"]
    phone.tap_px(*hits[0].center)
    time.sleep(2)
    hide_keyboard()
    phone.tap_text("More options")
    time.sleep(1.5)
    if phone.match(phone.ui(), "Add AI label"):
        phone.tap_text("Add AI label")
        time.sleep(1.5)
        phone.tap_text("More options")  # reopen: the menu is the only reliable place to read the label state
        time.sleep(1.5)
    if not phone.match(phone.ui(), "Remove AI label"):
        raise RuntimeError("Threads AI label missing")
    phone.adb("shell", "input", "keyevent", "4")  # close the menu
    time.sleep(1.5)
    nodes = phone.ui()
    if not caption_matches(nodes, caption):
        raise RuntimeError("Threads caption not found in the composer")
    shot = review_shot(post, "threads")
    if not publish:
        return f"staged on Post: {shot}"
    phone.tap_text("Post")
    time.sleep(10)
    return "posted"


def x_attach(start: int, count: int) -> None:
    phone.tap_text("Photos")
    time.sleep(3)
    items = [n for n in visible(phone.ui()) if n.desc.startswith("Photo taken on")]
    for node in items[start:start + count]:
        phone.tap_px(*node.center)
        time.sleep(0.6)
    chosen = [n for n in visible(phone.ui()) if n.desc.startswith("Photo taken on") and n.selected]
    if len(chosen) != count:
        raise RuntimeError(f"X picker selected {len(chosen)} of {count}")
    phone.tap_text("id:button_add")
    time.sleep(3)


def post_x(post: Path, publish: bool) -> str:
    texts = read_texts(post)
    per = load_thresholds().social_posts.x_images_per_post
    pages = len(pages_of(post))
    launch(X)
    # The compose button has no label; it is the floating button above the tab bar.
    width = phone.screen_width()
    phone.tap_px(int(width * 0.888), int(2020 * width / 1080))
    phone.wait_for("What’s happening\\?|What's happening\\?")
    time.sleep(1)
    phone.type_text(texts["x-1.txt"])
    phone.adb("shell", "input", "keyevent", "62")
    x_attach(0, min(per, pages))
    if pages > per:
        phone.tap_text("Add a post")
        time.sleep(2)
        phone.type_text(texts["x-2.txt"])
        x_attach(per, pages - per)
    nodes = phone.ui()
    if not caption_matches(nodes, texts["x-1.txt"]):
        raise RuntimeError("X post 1 text missing")
    shot = review_shot(post, "x")
    if not publish:
        return f"staged on Post all: {shot}"
    phone.tap_text("Post all|Post")
    time.sleep(15)
    return "posted"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("command", choices=["lint", "stage", "ig", "threads", "x", "all"])
    parser.add_argument("post", type=Path)
    parser.add_argument("--publish", action="store_true")
    parser.add_argument("--topic", default="Health")
    args = parser.parse_args()
    problems = lint(args.post)
    for p in problems:
        print(f"[lint] {p}")
    if args.command == "lint":
        raise SystemExit(1 if problems else 0)
    if problems:
        raise SystemExit("fix the captions first")
    album = stage(args.post) if args.command in ("stage", "all") else album_name(args.post)
    if args.command == "stage":
        print(f"[Status: OK] staged album {album}")
        return
    results = {}
    if args.command in ("ig", "all"):
        results["ig"] = post_ig(args.post, album, args.publish)
    if args.command in ("threads", "all"):
        results["threads"] = post_threads(args.post, album, args.topic, args.publish)
    if args.command in ("x", "all"):
        results["x"] = post_x(args.post, args.publish)
    for platform, result in results.items():
        print(f"[Status: OK] {platform}: {result}")


if __name__ == "__main__":
    main()
