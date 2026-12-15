"""Turn a post folder's 4:5 carousel pages into a 9:16 Reel with motion beats and synced sound effects.

Usage: python3 scripts/make_reel.py <post folder> [--hook "Zap fan lunch?|Save this"]
                                    [--layout "c s s s s s s e"] [--cta "先收藏，下次照着点"] [--no-sfx]

Reads <post>/images/0*.png (1080x1350, in order) and writes <post>/reel/reel.mp4 plus
<post>/reel/preview.png (contact sheet for review).

Layout letters, one per page (default: c, then s for every middle page, then e):
  c cover   punch-in with a flash
  s swap    whole page → zoom left (✗ stamp, shake, buzz) → pan right (✓ pop, sparkles, ding)
  l list    whole page → slow pan top to bottom (pages with a list instead of ✗/✓ plates)
  e end     zoom out + pulsing save CTA that points at Instagram's save button

v3 (2026-12-14, owner: v2 "still too boring"):
- the blurred page fills the whole frame instead of a flat mint background;
- a bigger page window, story-style progress segments under the hook;
- ✗/✓ become events: a stamp drops with a shake and red flash, the ✓ pops with sparkles;
- the first swap runs slower, later swaps faster, so the rhythm speeds up;
- whoosh / buzz / ding / pop sound effects are baked in at the beat times. In Instagram add a
  trending track on top and keep the original audio around 30-50 %. `--no-sfx` drops them.
v2 lessons kept: the page sits inside the Reels safe zone, one raw frame per output frame.
"""

from __future__ import annotations

import argparse
import math
import random
import struct
import subprocess
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"
FONT_BOLD_INDEX = 2  # Hiragino Sans GB W6
SIZE = (1080, 1920)
FPS = 30
SAMPLE_RATE = 22050
BG, INK, ACCENT = (228, 242, 232), (31, 61, 43), (255, 107, 74)
WRONG, RIGHT_C, GOLD, WHITE = (235, 72, 56), (46, 170, 90), (255, 196, 61), (255, 255, 255)

# Reels overlays: header on top, buttons down the right, caption + audio over the bottom.
SAFE = {"top": 250, "right": 1080 - 150, "bottom": 1920 - 520, "left": 40}
WINDOW = (40, 262, 880, 1100)  # x, y, width, height: 4:5 like the pages
RADIUS = 40
HOOK_Y, HOOK_MAX_W = 110, 1000
BAR_Y, BAR_H = 236, 8
CTA_Y = 0.91  # badge centre as a fraction of the window: covers the page's own save line
SLIDE = 0.18  # seconds of whip transition at the start of every page after the first

# Crop boxes in page fractions: (left, top, width); height == width because window and page are both 4:5.
FULL = (0.0, 0.0, 1.0)
DRIFT = (0.02, 0.02, 0.96)
LEFT = (0.0, 0.3, 0.62)
RIGHT = (0.38, 0.3, 0.62)
TOP = (0.12, 0.0, 0.76)
BOTTOM = (0.12, 0.24, 0.76)
COVER_IN = (0.0, 0.0, 0.86)  # anchored top-left: the headline must stay in the first frame
CLOSE_OUT = (0.04, 0.04, 0.92)


@dataclass(frozen=True)
class Beat:
    seconds: float
    start: tuple[float, float, float]
    end: tuple[float, float, float]
    event: str | None = None  # sound + visual effect that fires when the beat starts


def _swap(speed: float) -> list[Beat]:
    return [
        Beat(0.6 * speed, FULL, DRIFT, "whoosh"),
        Beat(0.2, DRIFT, LEFT),
        Beat(0.45 * speed, LEFT, LEFT, "wrong"),
        Beat(0.2, LEFT, RIGHT, "swish"),
        Beat(0.55 * speed, RIGHT, RIGHT, "right"),
    ]


BEATS = {
    "cover": [Beat(0.3, COVER_IN, FULL, "pop"), Beat(1.0, FULL, DRIFT)],
    "swap1": _swap(1.0),  # first swap: slow enough to read the rule
    "swap": _swap(0.75),
    "list": [Beat(0.5, FULL, FULL, "whoosh"), Beat(1.5, TOP, BOTTOM)],
    "end": [Beat(0.5, FULL, FULL, "whoosh"), Beat(2.0, FULL, CLOSE_OUT, "cta")],
}
LETTERS = {"c": "cover", "s": "swap", "l": "list", "e": "end"}


def kinds(count: int, layout: str | None = None) -> list[str]:
    if layout:
        letters = layout.split()
        if len(letters) != count or any(x not in LETTERS for x in letters):
            raise SystemExit(f"--layout needs {count} letters from c/s/l/e, got {layout!r}")
        names = [LETTERS[x] for x in letters]
    else:
        names = ["cover"] + ["swap"] * max(count - 2, 0) + (["end"] if count > 1 else [])
    if "swap" in names:
        names[names.index("swap")] = "swap1"
    return names


def page_seconds(kind: str) -> float:
    return sum(b.seconds for b in BEATS[kind])


def total_seconds(count: int, layout: str | None = None) -> float:
    return sum(page_seconds(k) for k in kinds(count, layout))


def starts_of(page_kinds: list[str]) -> list[float]:
    starts, clock = [], 0.0
    for kind in page_kinds:
        starts.append(clock)
        clock += page_seconds(kind)
    return starts


def events(page_kinds: list[str]) -> list[tuple[float, str]]:
    """(time, event) for every beat that carries one, in order."""
    out = []
    for kind, start in zip(page_kinds, starts_of(page_kinds)):
        clock = start
        for beat in BEATS[kind]:
            if beat.event:
                out.append((round(clock, 4), beat.event))
            clock += beat.seconds
    return out


def ease(p: float) -> float:
    p = min(max(p, 0.0), 1.0)
    return p * p * (3 - 2 * p)


def back_out(p: float) -> float:
    """Overshoot then settle: 0 → ~1.1 → 1."""
    p = min(max(p, 0.0), 1.0) - 1
    return 1 + 2.7 * p ** 3 + 1.7 * p ** 2


def box_at(kind: str, t: float) -> tuple[float, float, float]:
    """Crop box for a page `t` seconds after it starts."""
    for beat in BEATS[kind]:
        if t < beat.seconds:
            p = ease(t / beat.seconds)
            return tuple(a + (b - a) * p for a, b in zip(beat.start, beat.end))  # type: ignore[return-value]
        t -= beat.seconds
    return BEATS[kind][-1].end


def font(size: int) -> ImageFont.FreeTypeFont:
    if Path(FONT).exists():
        return ImageFont.truetype(FONT, size, index=FONT_BOLD_INDEX)
    return ImageFont.load_default(size)  # non-macOS: Latin only


# ---------- static layers ----------

def page_backdrop(page: Image.Image, hook: tuple[str, str]) -> Image.Image:
    """Blurred page filling 9:16, tinted toward the brand mint, window shadow and hook baked in."""
    scale = SIZE[1] / page.height
    big = page.resize((round(page.width * scale), SIZE[1]), Image.BILINEAR)
    left = (big.width - SIZE[0]) // 2
    canvas = big.crop((left, 0, left + SIZE[0], SIZE[1])).filter(ImageFilter.GaussianBlur(36))
    canvas = Image.blend(canvas, Image.new("RGB", SIZE, BG), 0.55)
    shadow = Image.new("L", SIZE, 0)
    x, y, w, h = WINDOW
    ImageDraw.Draw(shadow).rounded_rectangle((x + 6, y + 18, x + w + 6, y + h + 18), RADIUS, fill=110)
    canvas.paste(Image.new("RGB", SIZE, (20, 40, 28)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(22)))
    draw_hook(canvas, hook)
    return canvas


def draw_hook(canvas: Image.Image, hook: tuple[str, str]) -> None:
    """Two-part hook (second part in the accent colour) with a white outline, shrunk to fit."""
    draw = ImageDraw.Draw(canvas)
    parts = [(text, colour) for text, colour in zip(hook, (INK, ACCENT)) if text]
    if not parts:
        return
    size = 84
    while size > 40:
        f = font(size)
        widths = [draw.textlength(text, font=f) for text, _ in parts]
        if sum(widths) + 22 * (len(parts) - 1) <= HOOK_MAX_W:
            break
        size -= 4
    x = (SIZE[0] - sum(widths) - 22 * (len(parts) - 1)) / 2
    for (text, colour), width in zip(parts, widths):
        draw.text((x, HOOK_Y), text, font=f, fill=colour, stroke_width=6, stroke_fill=WHITE)
        x += width + 22


def rounded_mask() -> Image.Image:
    mask = Image.new("L", WINDOW[2:], 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *WINDOW[2:]), RADIUS, fill=255)
    return mask


def stamp(kind: str, size: int = 230) -> Image.Image:
    """White disc with a thick red ✗ or green ✓ (drawn, so no font glyph is needed)."""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    colour = WRONG if kind == "wrong" else RIGHT_C
    d.ellipse((10, 10, size - 10, size - 10), fill=(255, 255, 255, 240), outline=colour, width=16)
    s, w = size, max(size // 9, 4)
    if kind == "wrong":
        d.line((s * .33, s * .33, s * .67, s * .67), fill=colour, width=w)
        d.line((s * .67, s * .33, s * .33, s * .67), fill=colour, width=w)
    else:
        d.line([(s * .28, s * .53), (s * .44, s * .68), (s * .73, s * .36)], fill=colour, width=w, joint="curve")
    return im


def cta_badge(text: str) -> Image.Image:
    """Coral pill: bookmark icon + text + arrow pointing right, toward Instagram's save button."""
    f = font(52)
    probe = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    tw = probe.textlength(text, font=f)
    w, h = int(tw) + 220, 112
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 70, h), h // 2, fill=ACCENT + (255,))
    d.polygon([(34, 26), (74, 26), (74, 88), (54, 72), (34, 88)], fill=WHITE)  # bookmark
    d.text((96, h / 2), text, font=f, fill=WHITE, anchor="lm")
    d.polygon([(w - 60, 30), (w - 8, h / 2), (w - 60, h - 30)], fill=ACCENT + (255,))  # arrow tip
    return im


@dataclass
class Assets:
    pages: list[Image.Image]
    kinds: list[str]
    starts: list[float]
    backdrops: list[Image.Image]
    mask: Image.Image
    stamps: dict[str, Image.Image]
    cta: Image.Image | None
    events: list[tuple[float, str]]


def prepare(pages: list[Image.Image], hook: tuple[str, str], layout: str | None = None, cta: str = "") -> Assets:
    page_kinds = kinds(len(pages), layout)
    return Assets(
        pages=pages,
        kinds=page_kinds,
        starts=starts_of(page_kinds),
        backdrops=[page_backdrop(p, hook) for p in pages],
        mask=rounded_mask(),
        stamps={"wrong": stamp("wrong"), "right": stamp("right")},
        cta=cta_badge(cta) if cta else None,
        events=events(page_kinds),
    )


# ---------- per frame ----------

def window_view(page: Image.Image, box: tuple[float, float, float]) -> Image.Image:
    left, top, width = box
    w, h = page.size
    crop = page.crop((round(left * w), round(top * h), round((left + width) * w), round((top + width) * h)))
    return crop.resize(WINDOW[2:], Image.BILINEAR)


def since(a: Assets, t: float, name: str, page_start: float) -> float | None:
    """Seconds since the latest `name` event on the current page, or None."""
    hits = [at for at, ev in a.events if ev == name and page_start - 1e-6 <= at <= t + 1e-6]
    return t - hits[-1] if hits else None


def shake(dt: float | None) -> tuple[int, int]:
    if dt is None or dt > 0.25:
        return 0, 0
    amp = 18 * (1 - dt / 0.25)
    return round(amp * math.sin(dt * 90)), round(amp * 0.5 * math.cos(dt * 70))


def paste_scaled(frame: Image.Image, im: Image.Image, centre: tuple[float, float], scale: float, alpha: float = 1) -> None:
    if scale <= 0.01 or alpha <= 0.01:
        return
    size = (max(1, round(im.width * scale)), max(1, round(im.height * scale)))
    piece = im.resize(size, Image.BILINEAR)
    if alpha < 1:
        piece.putalpha(piece.getchannel("A").point(lambda v: int(v * alpha)))
    frame.paste(piece, (round(centre[0] - size[0] / 2), round(centre[1] - size[1] / 2)), piece)


def draw_progress(frame: Image.Image, a: Assets, i: int, local: float) -> None:
    """Story-style segments, one per page after the cover."""
    count = len(a.pages) - 1
    if count < 1:
        return
    d = ImageDraw.Draw(frame)
    x, _, w, _ = WINDOW
    gap = 8
    seg = (w - gap * (count - 1)) / count
    for k in range(count):
        x0 = x + k * (seg + gap)
        d.rounded_rectangle((x0, BAR_Y, x0 + seg, BAR_Y + BAR_H), BAR_H // 2, fill=(255, 255, 255))
        done = 1.0 if k < i - 1 else (local / page_seconds(a.kinds[i]) if k == i - 1 else 0.0)
        if done > 0:
            d.rounded_rectangle((x0, BAR_Y, x0 + max(seg * min(done, 1), BAR_H), BAR_Y + BAR_H), BAR_H // 2, fill=ACCENT)


def render_frame(t: float, a: Assets) -> Image.Image:
    end = a.starts[-1] + page_seconds(a.kinds[-1])
    t = min(t, end - 1e-6)
    i = max(j for j, start in enumerate(a.starts) if start <= t)
    kind, local, start = a.kinds[i], t - a.starts[i], a.starts[i]
    x, y, w, h = WINDOW
    sliding = i > 0 and local < SLIDE
    p = ease(local / SLIDE) if sliding else 1.0
    frame = Image.blend(a.backdrops[i - 1], a.backdrops[i], p) if sliding else a.backdrops[i].copy()

    wrong_dt, right_dt = since(a, t, "wrong", start), since(a, t, "right", start)
    dx, dy = shake(wrong_dt if (right_dt is None) else None)
    if kind == "cover":
        dx, dy = shake(local * 1.6) if local < 0.15 else (0, 0)
    view = window_view(a.pages[i], box_at(kind, local))
    if sliding:
        previous = window_view(a.pages[i - 1], BEATS[a.kinds[i - 1]][-1].end)
        frame.paste(previous, (round(x - p * SIZE[0]), y), a.mask)
        frame.paste(view, (round(x + (1 - p) * SIZE[0]), y), a.mask)
    else:
        frame.paste(view, (x + dx, y + dy), a.mask)

    d = ImageDraw.Draw(frame)
    centre = (x + w / 2 + dx, y + h * 0.2 + dy)
    if wrong_dt is not None and right_dt is None:
        swish = since(a, t, "swish", start)
        fade = 1 - min(swish / 0.12, 1) if swish is not None else 1
        paste_scaled(frame, a.stamps["wrong"], centre, 1.7 - 0.7 * ease(wrong_dt / 0.12), fade)
        if wrong_dt < 0.3:
            d.rounded_rectangle((x + dx, y + dy, x + w + dx, y + h + dy), RADIUS, outline=WRONG,
                                width=max(1, round(16 * (1 - wrong_dt / 0.3))))
    if right_dt is not None:
        paste_scaled(frame, a.stamps["right"], centre, back_out(right_dt / 0.25))
        if right_dt < 0.35:
            d.rounded_rectangle((x, y, x + w, y + h), RADIUS, outline=RIGHT_C,
                                width=max(1, round(14 * (1 - right_dt / 0.35))))
        if right_dt < 0.45:
            q = right_dt / 0.45
            for k in range(10):
                angle = k * math.pi / 5 + 0.3
                r = 120 + 190 * ease(q)
                dot = 16 * (1 - q)
                cx, cy = centre[0] + r * math.cos(angle), centre[1] + r * math.sin(angle)
                d.ellipse((cx - dot, cy - dot, cx + dot, cy + dot), fill=(RIGHT_C, GOLD, ACCENT)[k % 3])
    flash_at = 1 / FPS  # frame 0 stays clean: it is the feed thumbnail
    if kind == "cover" and flash_at <= local < flash_at + 0.12:
        frame = Image.blend(frame, Image.new("RGB", SIZE, WHITE), 0.45 * (1 - (local - flash_at) / 0.12))
    cta_dt = since(a, t, "cta", start)
    if a.cta is not None and cta_dt is not None:
        scale = back_out(cta_dt / 0.3) * (1 + 0.04 * math.sin(cta_dt * 9)) if cta_dt > 0.3 else back_out(cta_dt / 0.3)
        paste_scaled(frame, a.cta, (x + w / 2, y + h * CTA_Y), scale)
    draw_progress(frame, a, i, local)
    return frame


# ---------- sound ----------

def synth(evs: list[tuple[float, str]], seconds: float, seed: int = 7) -> list[float]:
    """Mono samples in [-1, 1]: whoosh / swish (filtered noise), buzz (✗), ding (✓), pop (cover), chime (CTA)."""
    rng = random.Random(seed)
    n = round(seconds * SAMPLE_RATE)
    out = [0.0] * n

    def add(at: float, length: float, sample) -> None:
        first = round(at * SAMPLE_RATE)
        for k in range(round(length * SAMPLE_RATE)):
            if 0 <= first + k < n:
                out[first + k] += sample(k / SAMPLE_RATE, k)

    for at, ev in evs:
        if ev in ("whoosh", "swish"):
            length, gain = (0.28, 0.45) if ev == "whoosh" else (0.18, 0.3)
            state = [0.0]

            def whoosh(tt, _k, length=length, gain=gain, state=state):
                cutoff = 0.04 + 0.5 * math.sin(math.pi * tt / length) ** 2
                state[0] += cutoff * (rng.uniform(-1, 1) - state[0])
                return gain * math.sin(math.pi * tt / length) * state[0] * 2.5
            add(max(at - 0.06, 0), length, whoosh)
        elif ev == "wrong":
            add(at, 0.24, lambda tt, _k: 0.22 * (1 if math.sin(2 * math.pi * (180 if tt < 0.11 else 150) * tt) > 0 else -1)
                * (1 - (tt % 0.12) / 0.12) * (tt % 0.12 < 0.1))
        elif ev == "right":
            add(at, 0.6, lambda tt, _k: 0.28 * math.exp(-tt * 7)
                * (math.sin(2 * math.pi * 1318 * tt) + 0.6 * math.sin(2 * math.pi * 1976 * tt * (tt > 0.07))))
        elif ev == "pop":
            add(at, 0.1, lambda tt, _k: 0.5 * math.exp(-tt * 30) * math.sin(2 * math.pi * (620 - 3600 * tt) * tt))
        elif ev == "cta":
            for j, f in enumerate((1046, 1318, 1568)):
                add(at + 0.08 * j, 0.5, lambda tt, _k, f=f: 0.18 * math.exp(-tt * 6) * math.sin(2 * math.pi * f * tt))
    peak = max((abs(v) for v in out), default=0)
    return [v / peak * 0.9 for v in out] if peak > 0.9 else out


def write_wav(samples: list[float], path: Path) -> None:
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SAMPLE_RATE)
        f.writeframes(b"".join(struct.pack("<h", round(max(-1, min(1, v)) * 32000)) for v in samples))


def ffmpeg_command(target: Path, audio: Path | None = None) -> list[str]:
    """Raw RGB frames on stdin, one per output frame (no -loop/zoompan: that multiplied v1's length)."""
    command = ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS),
               "-i", "-"]
    if audio:
        command += ["-i", str(audio), "-c:a", "aac", "-b:a", "128k", "-shortest"]
    return command + ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-profile:v", "high", "-crf", "18",
                      "-movflags", "+faststart", str(target)]


def build(page_paths: list[Path], out: Path, hook: tuple[str, str], layout: str | None = None,
          cta: str = "", sfx: bool = True) -> float:
    out.mkdir(parents=True, exist_ok=True)
    pages = [Image.open(p).convert("RGB").resize((1080, 1350)) for p in page_paths]
    a = prepare(pages, hook, layout, cta)
    seconds = a.starts[-1] + page_seconds(a.kinds[-1])
    count = round(seconds * FPS)
    samples = sorted({round(count * f) for f in (0.03, 0.12, 0.17, 0.22, 0.5, 0.97)})
    previews = []
    with tempfile.TemporaryDirectory() as tmp:
        audio = None
        if sfx:
            audio = Path(tmp) / "sfx.wav"
            write_wav(synth(a.events, seconds), audio)
        process = subprocess.Popen(ffmpeg_command(out / "reel.mp4", audio), stdin=subprocess.PIPE, stderr=subprocess.PIPE)
        for n in range(count):
            frame = render_frame(n / FPS, a)
            process.stdin.write(frame.tobytes())
            if n in samples:
                previews.append(frame.resize((270, 480)))
        process.stdin.close()
        if process.wait() != 0:
            raise SystemExit(process.stderr.read().decode()[-2000:])
    sheet = Image.new("RGB", (270 * len(previews), 480))
    for k, im in enumerate(previews):
        sheet.paste(im, (270 * k, 0))
    sheet.save(out / "preview.png")
    return seconds


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("post", type=Path)
    parser.add_argument("--hook", default="去 pasar 前|先存这张", help="two parts split by |")
    parser.add_argument("--layout", help='one letter per page, e.g. "c s s s s s s e" (c/s/l/e)')
    parser.add_argument("--cta", default="先收藏，下次照着点", help="text on the closing save badge; empty to drop")
    parser.add_argument("--no-sfx", action="store_true", help="silent video (sound effects are on by default)")
    args = parser.parse_args()
    pages = sorted((args.post / "images").glob("0*.png"))
    if not pages:
        raise SystemExit(f"no pages in {args.post / 'images'}")
    hook = tuple(args.hook.split("|", 1)) if "|" in args.hook else (args.hook, "")
    seconds = build(pages, args.post / "reel", hook, args.layout, args.cta, not args.no_sfx)
    print(f"[Status: OK] {args.post / 'reel' / 'reel.mp4'} ({seconds:.1f} s, {len(pages)} pages)")


if __name__ == "__main__":
    main()
