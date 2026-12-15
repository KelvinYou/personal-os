"""xhs-curate-post helpers: Reel builder (make_reel.py), phone driver (phone.py), publisher + caption lint (phone_post.py)."""
from __future__ import annotations

import sys
import tempfile
import unittest
import urllib.parse
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import make_reel  # noqa: E402
import phone  # noqa: E402
import phone_post  # noqa: E402

from PIL import Image  # noqa: E402


class ReelTest(unittest.TestCase):
    def test_ffmpeg_reads_one_raw_frame_per_output_frame(self):
        command = make_reel.ffmpeg_command(Path("/tmp/reel.mp4"))
        self.assertNotIn("-loop", command)  # -loop + zoompan multiplied a 17 s reel into 269 s
        self.assertEqual(command[command.index("-i") + 1], "-")
        self.assertIn("rawvideo", command)

    def test_timeline_cover_swaps_end(self):
        self.assertEqual(make_reel.kinds(8), ["cover", "swap1"] + ["swap"] * 5 + ["end"])
        self.assertLess(make_reel.total_seconds(8), 16)  # owner: v1 (22 s) and v2 (17.6 s) were boring
        # rhythm speeds up: later swaps are shorter than the first
        self.assertLess(make_reel.page_seconds("swap"), make_reel.page_seconds("swap1"))

    def test_layout_letters(self):
        self.assertEqual(make_reel.kinds(4, "c l s e"), ["cover", "list", "swap1", "end"])
        with self.assertRaises(SystemExit):
            make_reel.kinds(4, "c s e")

    def test_events_fire_wrong_before_right_on_every_swap(self):
        evs = make_reel.events(make_reel.kinds(4))
        names = [e for _, e in evs]
        self.assertEqual(names[0], "pop")
        self.assertEqual(names.count("wrong"), 2)
        self.assertLess(names.index("wrong"), names.index("right"))
        self.assertEqual(names[-1], "cta")
        self.assertEqual([t for t, _ in evs], sorted(t for t, _ in evs))

    def test_sfx_is_bounded_and_audible(self):
        evs = make_reel.events(make_reel.kinds(3))
        samples = make_reel.synth(evs, make_reel.total_seconds(3))
        self.assertEqual(len(samples), round(make_reel.total_seconds(3) * make_reel.SAMPLE_RATE))
        self.assertLessEqual(max(abs(v) for v in samples), 1.0)
        self.assertGreater(max(abs(v) for v in samples), 0.1)

    def test_window_stays_inside_reels_safe_zone(self):
        x, y, w, h = make_reel.WINDOW
        safe = make_reel.SAFE
        self.assertGreaterEqual(x, safe["left"])
        self.assertGreaterEqual(y, safe["top"])
        self.assertLessEqual(x + w, safe["right"])  # v1 filled 1080 px and lost its edges
        self.assertLessEqual(y + h, safe["bottom"])
        self.assertAlmostEqual(w / h, 1080 / 1350)

    def test_swap_page_zooms_left_then_right(self):
        beats = make_reel.BEATS["swap1"]
        at_left = beats[0].seconds + beats[1].seconds + 0.1
        at_right = sum(b.seconds for b in beats[:4]) + 0.1
        self.assertEqual(make_reel.box_at("swap1", 0.0), make_reel.FULL)
        self.assertEqual(make_reel.box_at("swap1", at_left), make_reel.LEFT)
        self.assertEqual(make_reel.box_at("swap1", at_right), make_reel.RIGHT)

    def test_frame_is_vertical_with_page_in_window_and_filled_backdrop(self):
        page = Image.new("RGB", (1080, 1350), (0, 0, 0))
        assets = make_reel.prepare([page, page, page], ("Zap fan lunch?", "Save this"))
        frame = make_reel.render_frame(make_reel.page_seconds("cover") + 0.3, assets)
        x, y, w, h = make_reel.WINDOW
        self.assertEqual(frame.size, (1080, 1920))
        self.assertEqual(frame.getpixel((x + w // 2, y + h - 40)), (0, 0, 0))
        # the backdrop is the blurred page tinted toward mint, not flat mint and not the raw page
        corner = frame.getpixel((5, 1910))
        self.assertNotEqual(corner, make_reel.BG)
        self.assertNotEqual(corner, (0, 0, 0))

    def test_first_frame_is_clean_and_shows_the_cover_top_left(self):
        page = Image.new("RGB", (1080, 1350), (0, 0, 0))
        page.paste((255, 0, 0), (0, 0, 200, 200))  # stands in for the headline corner
        assets = make_reel.prepare([page, page], ("Hook", "now"))
        frame = make_reel.render_frame(0.0, assets)
        x, y, _, _ = make_reel.WINDOW
        self.assertEqual(frame.getpixel((x + 60, y + 60)), (255, 0, 0))  # no white flash, headline not cropped

    def test_build_writes_video_with_audio_and_preview(self):
        with tempfile.TemporaryDirectory() as tmp:
            pages = []
            for i, colour in enumerate([(200, 0, 0), (0, 200, 0)]):
                pages.append(Path(tmp) / f"0{i}.png")
                Image.new("RGB", (1080, 1350), colour).save(pages[-1])
            seconds = make_reel.build(pages, Path(tmp) / "reel", ("Hook", "now"), cta="Save")
            self.assertAlmostEqual(seconds, make_reel.page_seconds("cover") + make_reel.page_seconds("end"))
            self.assertGreater((Path(tmp) / "reel" / "reel.mp4").stat().st_size, 0)
            self.assertTrue((Path(tmp) / "reel" / "preview.png").exists())


class PhoneTest(unittest.TestCase):
    def test_preview_coordinates_scale_to_device(self):
        self.assertEqual(phone.scale(369, 100, 1080), (1080, 292))

    def test_text_is_sent_as_short_code_point_chunks(self):
        text = "GR的抗炎日记 Anti-Inflammatory 🥦"
        pieces = phone.chunks(text)
        self.assertTrue(all(len(p.split(",")) <= phone.CHUNK for p in pieces))
        decoded = "".join(chr(int(n)) for p in pieces for n in p.split(","))
        self.assertEqual(decoded, text)

    def test_xhs_search_uri_encodes_keyword(self):
        uri = phone.xhs_search_uri("抗炎饮食 教程")
        self.assertTrue(uri.startswith("xhsdiscover://search/result?keyword="))
        self.assertEqual(urllib.parse.unquote(uri.split("=", 1)[1]), "抗炎饮食 教程")
        self.assertNotIn(" ", uri)


UI_XML = """<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="0">
<node text="" resource-id="com.instagram.android:id/gallery_grid_item_thumbnail" content-desc="Selected media number 1 Photo thumbnail" clickable="true" checked="false" selected="false" bounds="[273,1456][538,1721]" />
<node text="Add AI label" resource-id="" content-desc="" clickable="false" checked="false" selected="false" bounds="[143,1961][389,2014]" />
<node text="" resource-id="" content-desc="" clickable="true" checked="true" selected="false" bounds="[893,1948][1036,2080]" />
<node text="" resource-id="" content-desc="" clickable="false" checked="false" selected="false" bounds="[0,0][10,10]" />
</hierarchy>"""


class PhonePostTest(unittest.TestCase):
    def setUp(self):
        self.limits = SimpleNamespace(ig_caption_max_chars=2200, ig_hashtags_max=5, ig_carousel_max_images=20,
                                      threads_max_chars=500, threads_max_images=20, x_weighted_max=280,
                                      x_images_per_post=4)

    def test_parse_ui_keeps_labelled_or_clickable_nodes(self):
        nodes = phone.parse_ui(UI_XML)
        self.assertEqual(len(nodes), 3)  # the unlabelled, unclickable node is dropped
        [thumb] = phone.match(nodes, "id:gallery_grid_item_thumbnail")
        self.assertEqual(thumb.center, (405, 1588))
        self.assertTrue(phone.match(nodes, "add ai label"))  # case-insensitive full match
        self.assertFalse(phone.match(nodes, "AI"))  # not a substring search
        self.assertTrue(nodes[2].checked)

    def test_lint_flags_ascii_handle_glued_to_chinese(self):
        texts = {"caption-ig.txt": "Inspired by XHS creator @Peggy许解婕 #a"}
        [problem] = phone_post.lint_texts(texts, 8, self.limits)
        self.assertIn("@Peggy许", problem)
        texts = {"caption-ig.txt": "Inspired by 小红书 @米苏解锁生活笔记 and Peggy许解婕"}  # pure-CJK @ links nowhere
        self.assertEqual(phone_post.lint_texts(texts, 8, self.limits), [])

    def test_lint_counts_ig_hashtags_and_threads_length(self):
        texts = {"caption-ig.txt": " ".join(f"#t{i}" for i in range(6)), "caption-threads.txt": "x" * 501}
        problems = phone_post.lint_texts(texts, 8, self.limits)
        self.assertEqual(len(problems), 2)

    def test_x_weight_counts_cjk_and_emoji_double(self):
        self.assertEqual(phone_post.x_weight("ab"), 2)
        self.assertEqual(phone_post.x_weight("抗炎"), 4)
        self.assertEqual(phone_post.x_weight("🥦"), 2)
        self.assertTrue(phone_post.lint_texts({"x-1.txt": "抗" * 141}, 4, self.limits))

    def test_album_name_uses_post_number(self):
        self.assertEqual(phone_post.album_name(Path("ig-antiinflam-02-zap-fan-traps-2026-12-14")), "GR02pages")


if __name__ == "__main__":
    unittest.main()
