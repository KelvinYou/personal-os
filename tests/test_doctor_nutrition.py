from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import doctor  # noqa: E402


class NutritionParityTests(unittest.TestCase):
    def test_absent_dataset_is_expected(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(doctor, "ROOT", Path(tmp)):
            report = doctor.Report()
            doctor.check_nutrition_fields(report)
            self.assertEqual(report.rows[0][0], "expected")

    def test_present_drift_is_error(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(doctor, "ROOT", Path(tmp)):
            schema = Path(tmp) / "datasets/nutrition/schema.yaml"
            schema.parent.mkdir(parents=True)
            schema.write_text("food:\n  micronutrient_fields: [iron_mg]\n")
            report = doctor.Report()
            doctor.check_nutrition_fields(report)
            self.assertEqual(report.rows[0][0], "error")



class NotesRetrievalTests(unittest.TestCase):
    def test_absent_private_queries_are_expected(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(doctor, "ROOT", Path(tmp)):
            report = doctor.Report()
            doctor.check_notes_retrieval(report)
            self.assertEqual(report.rows[0][:2], ("expected", "Notes retrieval"))

    def test_missed_query_is_a_warning(self):
        header = "---\ntype: concept\nstatus: draft\nsummary: Sourdough starter feeding\nupdated: 2026-12-06\n---\n\n# Sourdough\n"
        with tempfile.TemporaryDirectory() as tmp, patch.object(doctor, "ROOT", Path(tmp)):
            notes = Path(tmp) / "data/notes"
            notes.mkdir(parents=True)
            (notes / "sourdough.md").write_text(header)
            (notes / "_queries.yaml").write_text(
                "- id: miss\n  query: Kubernetes pod scheduling\n  expected_paths:\n    - data/notes/k8s.md\n"
            )
            report = doctor.Report()
            doctor.check_notes_retrieval(report)
            self.assertEqual(report.rows[0][0], "warning")
            self.assertIn("make kb-notes-eval", report.rows[0][3])

if __name__ == "__main__":
    unittest.main()
