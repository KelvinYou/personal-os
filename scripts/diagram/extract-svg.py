#!/usr/bin/env python3
"""Recover a diagram-kit spec from a baked SVG (bake-svg.mjs output) whose spec was lost.

    python3 scripts/diagram/extract-svg.py <baked.svg> [out.spec.json] [--alt=...] [--desc=...]

The baked SVG keeps the kit's own geometry: panels (rect rx=30 + ribbon/heading/pill title),
nodes (<g data-x data-y><use href="#…i-<icon>">) followed by their label and sub-line texts,
edges (path.arrow id="…edge-<id>") with explicit paths, edge labels, and step badges. The result
is a free-form spec (explicit paths, label positions) that re-renders the same picture; it does not
recover the original lanes/grid shorthand, animation phases beyond badge order, or stickies
(bare figures have none). Edge `kind`s are not recoverable either: every edge comes back as the
default (solid), so review kinds, icons and badges against the article before re-baking.
"""
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

NS = "{http://www.w3.org/2000/svg}"
KIT = Path(__file__).resolve().parent
TOKENS = json.loads((KIT / "tokens.json").read_text(encoding="utf-8"))
ICON_GEO = {m[0]: (int(m[1]), int(m[2])) for m in re.findall(r"^\s{4}(\w+): \{ hw: (\d+), ht: (\d+)", (KIT / "kit.js").read_text(encoding="utf-8"), re.M)}
FILL_TO_HUE = {h["fill"].lower(): name for name, h in TOKENS["hues"].items()}
TEXT_TO_HUE = {h["text"].lower(): name for name, h in TOKENS["hues"].items()}
BADGE_FILL = TOKENS["badge"]["fill"].lower()


def rich(el):
    """Text with tspans turned back into the kit's inline markup (`code`, **bold**)."""
    out = el.text or ""
    for t in el:
        inner = t.text or ""
        if t.get("font-family"):
            out += f"`{inner}`"
        elif t.get("font-weight") == "800":
            out += f"**{inner}**"
        else:
            out += inner
        out += t.tail or ""
    return out


def path_points(d):
    """Vertices of an M/L/H/V/C path (curve control points ignored except the end point)."""
    pts, x, y = [], 0.0, 0.0
    for cmd, args in re.findall(r"([MLHVC])([^MLHVC]*)", d):
        nums = [float(n) for n in re.findall(r"-?[\d.]+", args)]
        if cmd in "ML":
            x, y = nums[0], nums[1]
        elif cmd == "H":
            x = nums[0]
        elif cmd == "V":
            y = nums[0]
        elif cmd == "C":
            x, y = nums[-2], nums[-1]
        pts.append((x, y))
    return pts


def seg_dist(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay
    t = 0 if dx == dy == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def extract(svg_path):
    root = ET.parse(svg_path).getroot()
    vb = [float(v) for v in root.get("viewBox").split()]
    kids = [k for k in root if k.tag not in (NS + "style", NS + "defs", NS + "title", NS + "desc")]
    panels, ribbons, nodes, edges, loose_text, badges = [], [], [], [], [], []
    depth = any(k.get("class") == "dg-shadow" for k in kids)
    i = 0
    while i < len(kids):
        k, tag = kids[i], kids[i].tag[len(NS):]
        cls = k.get("class") or ""
        if tag == "rect" and k.get("rx") == "30" and "dg-shadow" not in cls:
            panels.append({"x": float(k.get("x")), "y": float(k.get("y")), "w": float(k.get("width")), "h": float(k.get("height")), "hue": FILL_TO_HUE.get((k.get("fill") or "").lower(), "blue")})
        elif tag == "polygon" and k.get("stroke-width") == "14":  # pentagon ribbon
            x0, y0 = (float(v) for v in k.get("points").split()[0].split(","))
            ribbons.append(("ribbon", x0 - 8, y0 + 20))
        elif tag == "rect" and k.get("rx") == "26":  # pill title centred on the top border
            ribbons.append(("pill", float(k.get("x")) + float(k.get("width")) / 2, float(k.get("y")) + 26))
        elif tag == "path" and "arrow" in cls and (k.get("id") or "").find("edge-") >= 0:
            edges.append({"id": k.get("id").split("edge-", 1)[1], "path": k.get("d")})
        elif tag == "g" and k.get("data-x") is not None:
            use = k.find(NS + "use")
            icon = use.get("href").rsplit("i-", 1)[1]
            n = {"x": float(k.get("data-x")), "y": float(k.get("data-y")), "icon": icon, "texts": []}
            j = i + 1
            while j < len(kids) and kids[j].tag == NS + "text" and (kids[j].get("fill") or "").lower() in ("#161616", "") and kids[j].get("font-size") != "21":
                n["texts"].append(kids[j])
                j += 1
            nodes.append(n)
            i = j
            continue
        elif tag == "text":
            loose_text.append(k)
        elif tag == "g" and k.get("transform", "").startswith("translate"):
            circ = k.find(f"{NS}g/{NS}circle")
            if circ is not None and (circ.get("fill") or "").lower() == BADGE_FILL:
                x, y = (float(v) for v in re.findall(r"-?[\d.]+", k.get("transform"))[:2])
                badges.append({"x": x, "y": y, "n": k.find(f"{NS}g/{NS}text").text})
        i += 1

    # panel titles: ribbon/pill shapes give the anchor, the white text beside them the words; else a heading
    white = [t for t in loose_text if (t.get("fill") or "").lower() in ("#fff", "#ffffff")]
    for p in panels:
        p["title"] = ""
        for kind, rx, ry in ribbons:
            if kind == "ribbon" and abs(rx - p["x"]) < 2 and abs(ry - p["y"]) < 2:
                t = min(white, key=lambda t: math.hypot(float(t.get("x")) - (p["x"] + 30), float(t.get("y")) - (p["y"] + 14)))
                p["title"] = t.text
            if kind == "pill" and abs(rx - (p["x"] + p["w"] / 2)) < 2 and abs(ry - p["y"]) < 2:
                t = min(white, key=lambda t: math.hypot(float(t.get("x")) - rx, float(t.get("y")) - (p["y"] + 10)))
                p["title"], p["style"] = t.text, "pill"
        if not p["title"]:
            heads = [t for t in loose_text if abs(float(t.get("x")) - (p["x"] + 30)) < 2 and abs(float(t.get("y")) - (p["y"] + 47)) < 2]
            if heads:
                p["title"], p["style"] = heads[0].text, "heading"

    # nodes: label + sub lines, positions relative to the icon
    spec_nodes = []
    for idx, n in enumerate(nodes):
        node = {"id": f"n{idx + 1}", "icon": n["icon"], "x": round(n["x"]), "y": round(n["y"])}
        if n["texts"]:
            lab, subs = n["texts"][0], n["texts"][1:]
            node["label"] = rich(lab)
            node["labelSize"] = int(float(lab.get("font-size")))
            if lab.get("text-anchor") == "start":
                node["side"], node["textDx"] = "right", round(float(lab.get("x")) - n["x"])
            else:
                node["labelDy"] = round(float(lab.get("y")) - n["y"])
            if subs:
                node["sub"] = [rich(s) for s in subs]
                node["subSize"] = int(float(subs[0].get("font-size")))
        spec_nodes.append(node)

    def nearest_node(pt):
        def gap(n):
            hw, ht = ICON_GEO.get(n["icon"], (65, 55))
            return math.hypot(max(abs(pt[0] - n["x"]) - hw, 0), max(abs(pt[1] - n["y"]) - (ht + 140 if pt[1] > n["y"] else ht), 0))
        return min(spec_nodes, key=gap)["id"]

    for e in edges:
        pts = path_points(e["path"])
        e["from"], e["to"] = nearest_node(pts[0]), nearest_node(pts[-1])
        e["_pts"] = pts

    # edge labels: the coloured 21px texts, given to the nearest line
    for t in loose_text:
        if t.get("font-size") != "21" or (t.get("fill") or "").lower() in ("#fff", "#ffffff"):
            continue
        p = (float(t.get("x")), float(t.get("y")) - 7)
        e = min(edges, key=lambda e: min(seg_dist(p, a, b) for a, b in zip(e["_pts"], e["_pts"][1:])) if len(e["_pts"]) > 1 else 1e9)
        e["label"], e["labelAt"] = rich(t), [float(t.get("x")), float(t.get("y")), t.get("text-anchor") or "start"]
        hue = TEXT_TO_HUE.get((t.get("fill") or "").lower())
        if hue:
            e["hue"] = hue

    # badges: node badges sit at the icon's top-left, edge badges at the path midpoint
    by_id = {n["id"]: n for n in spec_nodes}
    for b in badges:
        # exact slot first; icons whose geometry changed since baking (e.g. the redrawn bell) fall back to the nearest node up-left of the badge
        exact = [n for n in spec_nodes if abs(b["x"] - (n["x"] - ICON_GEO.get(n["icon"], (65, 55))[0] - 10)) < 3 and abs(b["y"] - (n["y"] - ICON_GEO.get(n["icon"], (65, 55))[1] + 5)) < 3]
        near = sorted((n for n in spec_nodes if n["x"] > b["x"] and n["y"] > b["y"] and "step" not in n), key=lambda n: math.hypot(n["x"] - b["x"], n["y"] - b["y"]))
        target = exact[0] if exact else (near[0] if near and math.hypot(near[0]["x"] - b["x"], near[0]["y"] - b["y"]) < 120 else None)
        if target is None:
            print(f"warning: badge {b['n']} at {b['x']},{b['y']} matches no node", file=sys.stderr)
            continue
        target["step"] = int(b["n"]) if b["n"].isdigit() else b["n"]
    for n in spec_nodes:
        if isinstance(n.get("step"), int):
            n["phase"] = n["step"] - 0.5
    for e in edges:
        to = by_id[e["to"]]
        if "phase" in to:
            e["phase"] = to["phase"]
        del e["_pts"]

    spec = {"bare": True, "crop": True, "canvas": {"w": max(1000, math.ceil(vb[0] + vb[2])), "h": math.ceil(vb[1] + vb[3])}}
    if depth:
        spec["depth"] = True
    spec["panels"] = panels
    spec["nodes"] = spec_nodes
    spec["edges"] = edges
    return spec


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    opts = dict(a[2:].split("=", 1) for a in argv if a.startswith("--") and "=" in a)
    spec = extract(args[0])
    if opts.get("alt"):
        spec = {"alt": opts["alt"], **({"desc": opts["desc"]} if opts.get("desc") else {}), **spec}
    out = json.dumps(spec, indent=1, ensure_ascii=False) + "\n"
    if len(args) > 1:
        Path(args[1]).parent.mkdir(parents=True, exist_ok=True)
        Path(args[1]).write_text(out, encoding="utf-8")
    else:
        sys.stdout.write(out)


if __name__ == "__main__":
    main(sys.argv[1:])
