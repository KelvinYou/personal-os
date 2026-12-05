import json
import unittest

from scripts.scene_assets import ROOT, glb_document, model_info


class OfficeBackWalls(unittest.TestCase):
    def test_export_matches_the_live_town_layout(self):
        layout = json.loads((ROOT / "web/lib/office-building-layout.json").read_text())
        colors = json.loads((ROOT / "web/lib/office-building-colors.json").read_text())
        registry = json.loads((ROOT / "web/lib/office-assets.json").read_text())
        data = (ROOT / "web/public/office-materials" / registry["townBackWalls"]).read_bytes()
        document = glb_document(data)
        nodes = {node["name"]: node for node in document["nodes"]}
        origin = nodes["OfficeWorldOrigin"]
        self.assertEqual(json.loads(origin["extras"]["officeBuildingLayout"]), layout)
        self.assertEqual(json.loads(origin["extras"]["officeBuildingColors"]), colors)
        self.assertEqual(model_info(data)["draws"], len(layout))

        for department, area in layout.items():
            with self.subTest(department=department):
                wall = nodes[f"Back wall - {department}"]
                primitive, = document["meshes"][wall["mesh"]]["primitives"]
                self.assertIn("COLOR_0", primitive["attributes"])
                position = document["accessors"][primitive["attributes"]["POSITION"]]
                offset = wall["translation"][0] - origin["translation"][0]
                self.assertAlmostEqual(position["min"][0] + offset, area["x"] - area["width"] / 2, places=4)
                self.assertAlmostEqual(position["max"][0] + offset, area["x"] + area["width"] / 2, places=4)
