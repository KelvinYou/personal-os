"""Content readiness through the same validator used by the CLI and web projection."""
import tempfile
import unittest
import subprocess
import sys
import yaml
from pathlib import Path

from scripts.lib.content_lab import LabRecord, read_collection, read_item, validate_post


class ContentLabTests(unittest.TestCase):
    def test_owner_can_accept_without_optional_checks_and_stale_edits_do_not_win(self):
        from scripts.lib.content_lab import apply_command, ContentWriteError
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            post = root / "sample-2026-01-01"
            post.mkdir()
            (post / "post.md").write_text("# Synthetic\n")
            reviewed = apply_command(root, {"action": "review_content", "post_id": post.name, "expected_revision": None, "decision": "accepted"})
            self.assertEqual(reviewed.record.readiness.owner_review, "accepted")
            self.assertEqual(reviewed.record.stage, "ready")
            self.assertEqual(reviewed.record.readiness.factual, "unknown")
            self.assertEqual(reviewed.record.readiness.visual, "unknown")
            # A client changes the source after the browser loaded its revision.
            record = reviewed.record.model_dump(mode="json")
            record["experiment"]["hypothesis"] = "A new client edit"
            (post / "lab.yaml").write_text(yaml.safe_dump(record))
            with self.assertRaises(ContentWriteError) as context:
                apply_command(root, {"action": "review_content", "post_id": post.name, "expected_revision": reviewed.revision, "decision": "changes_requested"})
            self.assertEqual(context.exception.code, "record_changed")
            self.assertEqual(validate_post(post, root).experiment.hypothesis, "A new client edit")

    def test_invalid_result_does_not_change_the_file_and_cli_writes_use_the_same_validator(self):
        import json
        from scripts.lib.content_lab import apply_command
        repo = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            post = root / "sample-2026-01-01"
            post.mkdir()
            (post / "post.md").write_text("# Sample")
            command = {"action": "record_results", "post_id": post.name, "expected_revision": None,
                       "publication": {"platform": "xhs", "published_at": "2026-01-02T00:00:00Z", "url": "https://www.xiaohongshu.com/explore/sample"},
                       "measurement": {"platform": "xhs", "observed_at": "2026-01-01T00:00:00Z", "source": "Synthetic evidence", "views": 1}}
            with self.assertRaises(ValueError):
                apply_command(root, command)
            self.assertFalse((post / "lab.yaml").exists())
            command["measurement"]["observed_at"] = "2026-01-09T00:00:00Z"
            result = subprocess.run([sys.executable, str(repo / "scripts/content_lab.py"), "--root", str(root), "--apply", "--json"], input=json.dumps(command), capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout)
            value = json.loads(result.stdout)
            self.assertEqual(value["items"][0]["record"]["measurements"][0]["views"], 1)
            self.assertEqual(validate_post(post, root).stage, "published")

    def test_results_save_is_atomic_retryable_and_rejects_stale_edits(self):
        from scripts.lib.content_lab import apply_command, ContentWriteError
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            post = root / "sample-2026-01-01"
            post.mkdir()
            (post / "post.md").write_text("# Synthetic post\n")
            command = {"action": "record_results", "post_id": post.name, "expected_revision": None,
                       "publication": {"platform": "xhs", "published_at": "2026-01-01T00:00:00Z", "url": "https://www.xiaohongshu.com/explore/sample"},
                       "measurement": {"platform": "xhs", "observed_at": "2026-01-08T00:00:00Z", "source": "Synthetic dashboard capture", "traffic": "organic", "views": 0}}
            first = apply_command(root, command)
            self.assertEqual(first.record.measurements[0].views, 0)
            self.assertIsNone(first.record.measurements[0].saves)
            self.assertEqual(apply_command(root, command), first)
            with self.assertRaises(ContentWriteError) as context:
                apply_command(root, {**command, "measurement": {**command["measurement"], "observed_at": "2026-01-09T00:00:00Z"}})
            self.assertEqual(context.exception.code, "record_changed")
            self.assertEqual(validate_post(post, root), first.record)

    def test_timestamps_counts_and_readiness_cannot_invent_evidence(self):
        publication = {"platform": "xhs", "published_at": "2026-01-01T00:00:00Z", "url": "https://www.xiaohongshu.com/explore/sample"}
        measurement = {"observed_at": "2026-01-08T00:00:00Z", "source": "Private platform capture", "views": 0}
        record = LabRecord.model_validate({"stage": "published", "publication": publication, "measurements": [measurement]})
        self.assertEqual(record.measurements[0].views, 0)
        self.assertIsNone(record.measurements[0].saves)
        for change in [{"views": -1}, {"views": True}, {"views": "100"}, {"observed_at": "2025-12-31T00:00:00Z"}, {"observed_at": "2026-01-08T00:00:00"}]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                LabRecord.model_validate({"publication": publication, "measurements": [{**measurement, **change}]})
        with self.assertRaisesRegex(ValueError, "readiness"):
            LabRecord.model_validate({"stage": "ready"})

    def test_publications_are_per_platform_and_measurements_need_their_platform(self):
        from scripts.lib.content_lab import apply_command, ResultsCommand
        xhs = {"platform": "xhs", "published_at": "2026-01-01T00:00:00Z", "url": "https://www.xiaohongshu.com/explore/sample"}
        ig = {"platform": "instagram", "published_at": "2026-01-02T00:00:00Z", "url": "https://www.instagram.com/p/Sample_1/"}
        threads = {"platform": "threads", "published_at": "2026-01-02T00:00:00Z", "url": "https://www.threads.com/@sample.dev/post/Sample1"}
        m = {"observed_at": "2026-01-09T00:00:00Z", "source": "Synthetic insights", "views": 3}
        record = LabRecord.model_validate({"stage": "published", "publications": [xhs, ig, threads],
                                           "measurements": [{**m, "platform": "instagram", "shares": 1, "non_follower_reach": 2}, {**m, "platform": "threads"}]})
        self.assertEqual(record.publication_for("instagram").url, ig["url"])
        self.assertEqual(record.measurements[0].non_follower_reach, 2)
        for bad in [{"publications": [xhs, xhs]}, {"publications": [xhs], "measurements": [{**m, "platform": "threads"}]},
                    {"publications": [ig], "measurements": [{**m, "platform": "instagram", "observed_at": "2026-01-01T12:00:00Z"}]},
                    {"publications": [{**ig, "url": "https://www.instagram.com/sample.dev/"}]},
                    {"publications": [{**threads, "url": "https://www.xiaohongshu.com/explore/sample"}]}]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                LabRecord.model_validate(bad)
        with self.assertRaisesRegex(ValueError, "match"):
            ResultsCommand.model_validate({"action": "record_results", "post_id": "sample-2026-01-01", "expected_revision": None, "publication": ig, "measurement": {**m, "platform": "xhs"}})
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            post = root / "sample-2026-01-01"
            post.mkdir()
            (post / "post.md").write_text("# Synthetic post\n")
            (post / "lab.yaml").write_text(yaml.safe_dump({"schema_version": 1, "stage": "published", "publication": xhs,
                                                           "measurements": [{**m, "observed_at": "2026-01-08T00:00:00Z"}]}))
            legacy = validate_post(post, root)
            self.assertEqual([p.platform for p in legacy.publications], ["xhs"])
            self.assertEqual(legacy.measurements[0].platform, "xhs")
            revision = read_item(post, root).revision
            item = apply_command(root, {"action": "record_results", "post_id": post.name, "expected_revision": revision,
                                        "publication": ig, "measurement": {**m, "platform": "instagram"}})
            self.assertEqual(sorted(p.platform for p in item.record.publications), ["instagram", "xhs"])
            self.assertNotIn("publication:", (post / "lab.yaml").read_text())

    def test_symlink_escape_and_bad_images_are_rejected_and_cli_names_field(self):
        root_dir = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as tmp, tempfile.TemporaryDirectory() as other:
            root = Path(tmp)
            post = root / "sample-2026-01-01"
            post.mkdir()
            (post / "post.md").write_text("# Sample")
            (post / "publish.txt").write_text("Sample copy")
            (post / "lab.yaml").write_text(yaml.safe_dump({"stage": "ready", "readiness": {"factual": "passed", "visual": "passed", "owner_review": "accepted"}}))
            result = subprocess.run([sys.executable, str(root_dir / "scripts/content_lab.py"), "--root", str(root)], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout)
            (post / "images").mkdir()
            (post / "images/01-cover.png").write_bytes(b"not a PNG")
            with self.assertRaisesRegex(ValueError, "images"):
                validate_post(post, root)
            (post / "images/01-cover.png").write_bytes(b"\x89PNG\r\n\x1a\nsynthetic")
            self.assertEqual(validate_post(post, root).stage, "ready")
            (post / "lab.yaml").unlink()
            outside = Path(other) / "lab.yaml"
            outside.write_text("stage: research\n")
            (post / "lab.yaml").symlink_to(outside)
            with self.assertRaisesRegex(ValueError, "escaped"):
                validate_post(post, root)

    def test_generated_contract_is_current(self):
        root = Path(__file__).resolve().parents[1]
        result = subprocess.run([sys.executable, str(root / "scripts/export_content_lab_schema.py"), "--check"], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_legacy_and_unknown_are_preserved_while_bad_records_are_partial(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in ["legacy", "research", "bad"]:
                post = root / f"{name}-2026-01-01"
                post.mkdir()
                (post / "post.md").write_text("# Sample\n")
            (root / "research-2026-01-01/lab.yaml").write_text("schema_version: 1\nstage: research\n")
            (root / "bad-2026-01-01/lab.yaml").write_text("stage: published\n")
            collection, errors = read_collection(root)
            self.assertTrue(collection.partial)
            self.assertEqual(len(errors), 1)
            self.assertIn("publication", errors[0])
            records = {i.post_id: i.record for i in collection.items}
            self.assertIsNone(records["legacy-2026-01-01"])
            self.assertEqual(records["research-2026-01-01"].readiness.factual, "unknown")

    def test_owner_accepted_text_post_can_be_ready_without_images(self):
        with tempfile.TemporaryDirectory() as tmp:
            post = Path(tmp) / "sample-2026-01-01"
            post.mkdir()
            (post / "post.md").write_text("# Sample\n")
            (post / "publish.txt").write_text("Title: Sample\n")
            (post / "lab.yaml").write_text("""schema_version: 1
stage: ready
readiness:
  factual: passed
  visual: passed
  owner_review: accepted
""")
            self.assertEqual(validate_post(post, Path(tmp)).stage, "ready")
