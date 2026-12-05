"""Guards the diagram kit contract: tokens are complete and every example spec only uses defined icons/hues."""
import json
import re
from pathlib import Path

KIT = Path(__file__).resolve().parents[1] / "scripts" / "diagram"
TOKENS = json.loads((KIT / "tokens.json").read_text(encoding="utf-8"))
ICONS = set(re.findall(r"^\s{4}(\w+): \{ hw:", (KIT / "kit.js").read_text(encoding="utf-8"), re.M))


def test_tokens_have_required_groups():
    for key in ("canvas", "ink", "fonts", "stroke", "title", "text", "badge", "hues", "icon", "anim", "export"):
        assert key in TOKENS, key
    for name, hue in TOKENS["hues"].items():
        assert {"fill", "line", "ribbon", "text", "token"} <= hue.keys(), name
    assert (TOKENS["stroke"]["dashPeriod"] * 2) % 1 == 0
    # seamless loop: dash speed must advance a whole number of dash periods per 0.5 s step
    assert (TOKENS["anim"]["dashSpeed"] * 0.5) % TOKENS["stroke"]["dashPeriod"] == 0


def test_example_specs_use_defined_icons_hues_and_edges():
    specs = list((KIT / "examples").glob("*.spec.json")) + list((KIT / "components").glob("*.spec.json"))
    assert specs
    for path in specs:
        spec = json.loads(path.read_text(encoding="utf-8"))
        ids = {n["id"] for n in spec.get("nodes", [])}
        for node in spec.get("nodes", []):
            assert node["icon"] in ICONS, f"{path.name}: unknown icon {node['icon']}"
        for panel in spec.get("panels", []):
            assert panel["hue"] in TOKENS["hues"], f"{path.name}: unknown hue {panel['hue']}"
        for edge in spec.get("edges", []):
            assert edge["from"] in ids and edge["to"] in ids, f"{path.name}: edge {edge['id']} has unknown endpoint"


def test_lane_specs_use_defined_icons_hues_and_flows():
    for path in [*(KIT / "examples").glob("*.spec.json"), *(KIT / "components").glob("*.spec.json")]:
        spec = json.loads(path.read_text(encoding="utf-8"))
        if "lanes" not in spec:
            continue
        lanes = {lane["id"] for lane in spec["lanes"]}
        for lane in spec["lanes"]:
            assert lane.get("hue", "blue") in TOKENS["hues"], f"{path.name}: unknown hue {lane.get('hue')}"
        ids = set()
        for event in spec["events"]:
            ids.add(event["id"])
            assert event["lane"] in lanes, f"{path.name}: event {event['id']} in unknown lane"
            assert event["icon"] in ICONS, f"{path.name}: unknown icon {event['icon']}"
        for flow in spec.get("flows", []):
            assert flow["from"] in ids and flow["to"] in ids, f"{path.name}: flow {flow} has unknown endpoint"


def test_icon_library_is_not_empty():
    assert len(ICONS) >= 20


def test_makefile_exposes_diagram_targets():
    makefile = (KIT.parents[1] / "Makefile").read_text(encoding="utf-8")
    assert "\ndiagram:" in makefile and "\ndiagram-check:" in makefile


def test_post_specs_only_use_defined_icons():
    for path in (KIT.parents[1] / "data" / "posts").glob("*/diagrams/*.spec.json"):
        spec = json.loads(path.read_text(encoding="utf-8"))
        for node in spec.get("nodes", []):
            assert node["icon"] in ICONS, f"{path}: unknown icon {node['icon']}"
