"""Blockout of concept B (one roofless building, Lab across the back, Content Lab and Finance wings, inner courtyard).

Reference: data/reference/photo-editing/2026-12-10-office-redesign/cartoon-b-cutaway.png.
Purpose: check proportions and the overview camera before any detailing. Not wired into the web scene.
Web coordinates (x right, y up, +z toward the overview camera) map to Blender as (x, -z, y), like office_back_walls.py.
Pivot: the centre of the building footprint at floor level. +Z (web) is the front entrance.
Writes OUT (.glb), OUT.blend and OUT.png (preview render from the concept's camera).
"""
import math
import os
import sys
from pathlib import Path

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from quality import preview_render  # noqa: E402

WALL_H, WALL_T, LOW_H = 3.2, .3, 1.0
COLORS = {
    "grass": "#8fae62", "plinth": "#c99f78", "plaster": "#ead8bf", "timber": "#8a5d40",
    "glazing": "#e6b46f", "courtyard": "#d8c3a8", "path": "#c7ad8e",
    "labFloor": "#e2cfb5", "contentFloor": "#dcc0a8", "financeFloor": "#d9c7a6",
    "needs": "#f0b44c", "review": "#e8d6b0", "working": "#c9b99a", "done": "#b8a58a",
    "desk": "#b9875c", "screen": "#4f4a7a", "kiosk": "#a8764e", "awning": "#efe2cc",
    "foliage": "#6f9a4a", "trunk": "#6e4a33", "person": "#3f4a66", "skin": "#f1c9a5",
    "backdrop": "#f4efe6", "light": "#fff1d6",
}
_materials = {}


def material(name, emission=0.0):
    key = (name, emission)
    if key not in _materials:
        mat = bpy.data.materials.new(f"{name}{' glow' if emission else ''}")
        mat.use_nodes = True
        shader = mat.node_tree.nodes["Principled BSDF"]
        rgb = tuple((int(COLORS[name][i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
        shader.inputs["Base Color"].default_value = (*rgb, 1)
        shader.inputs["Roughness"].default_value = .85
        if emission:
            shader.inputs["Emission Color"].default_value = (*rgb, 1)
            shader.inputs["Emission Strength"].default_value = emission
        _materials[key] = mat
    return _materials[key]


def box(name, x, z, w, d, h, color, y=0.0, bevel=.04, glow=0.0):
    """Axis-aligned box in web coordinates; (x, z) is the footprint centre, y the bottom."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y + h / 2))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = w, d, h
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new("Soft edges", "BEVEL")
        mod.width, mod.segments = bevel, 2
    obj.data.materials.append(material(color, glow))
    return obj


def cylinder(name, x, z, r, h, color, y=0.0, glow=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=h, location=(x, -z, y + h / 2))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material(color, glow))
    return obj


def sphere(name, x, z, r, y, color):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r, location=(x, -z, y))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material(color))
    return obj


def wall_x(name, x0, x1, z, gaps=(), h=WALL_H, windows=True):
    """Wall running along x at depth z; gaps are (x_centre, width) door openings."""
    edges = sorted([(x0, x0)] + [(c - w / 2, c + w / 2) for c, w in gaps] + [(x1, x1)])
    for (_, a), (b, _) in zip(edges, edges[1:]):
        if b - a > .05:
            box(name, (a + b) / 2, z, b - a, WALL_T, h, "plaster")
            if windows and b - a > 2.5 and h >= WALL_H:
                box(f"{name} window", (a + b) / 2, z, b - a - 1.2, WALL_T + .06, 1.1, "glazing", y=1.2, bevel=.02, glow=.6)
    for c, w in gaps:
        if h >= WALL_H:
            box(f"{name} lintel", c, z, w + .2, WALL_T + .04, .45, "timber", y=h - .45)


def wall_z(name, x, z0, z1, gaps=(), h=WALL_H, windows=True):
    edges = sorted([(z0, z0)] + [(c - w / 2, c + w / 2) for c, w in gaps] + [(z1, z1)])
    for (_, a), (b, _) in zip(edges, edges[1:]):
        if b - a > .05:
            box(name, x, (a + b) / 2, WALL_T, b - a, h, "plaster")
            if windows and b - a > 2.5 and h >= WALL_H:
                box(f"{name} window", x, (a + b) / 2, WALL_T + .06, b - a - 1.2, 1.1, "glazing", y=1.2, bevel=.02, glow=.6)


def pillar(x, z, h=WALL_H + .3):
    box("Pillar", x, z, .55, .55, h, "plaster")
    cylinder("Pillar lamp", x, z + .32, .12, .3, "light", y=2.2, glow=4)


def desk(x, z, w=1.4, d=.7, color="desk", glow=0.0):
    box("Desk", x, z, w, d, .75, color, glow=glow)
    box("Laptop", x, z - .1, .45, .3, .03, "screen", y=.75, bevel=.01)


def person(x, z):
    cylinder("Person body", x, z, .22, .7, "person", y=.45)
    sphere("Person head", x, z, .2, 1.32, "skin")


def tree(x, z, scale=1.0):
    cylinder("Trunk", x, z, .22 * scale, 2.2 * scale, "trunk")
    for dx, dy, dz, r in ((0, 2.9, 0, 1.3), (.8, 2.6, .3, .9), (-.7, 2.7, -.3, .95), (.1, 3.5, .2, .9)):
        sphere("Canopy", x + dx * scale, z + dz * scale, r * scale, dy * scale, "foliage")


def build_shell():
    box("Grass", 0, 0, 52, 35, .3, "grass", y=-.6, bevel=.3)
    box("Plinth", 0, -1, 45, 30, .3, "plinth", y=-.3, bevel=.12)
    # Floors
    box("Lab floor", 0, -10, 28, 10, .02, "labFloor", bevel=0)
    for i, zone in enumerate(("needs", "review", "working", "done")):
        box(f"Zone floor {zone}", -10.5 + i * 7, -10.5, 6.4, 8, .03, zone, y=.02, bevel=.05)
    box("Content floor", -17, 3, 10, 16, .02, "contentFloor", bevel=0)
    box("Finance floor", 17, 3, 10, 16, .02, "financeFloor", bevel=0)
    box("Courtyard", 0, 3, 24, 16, .03, "courtyard", bevel=0)
    box("Courtyard ring path", 0, 3.5, 12, 7, .02, "path", y=.03, bevel=.6)
    # Outer walls: Lab back, wing outer sides and fronts, courtyard front (low, with steps)
    wall_x("Lab back wall", -14, 14, -15)
    wall_z("Lab west wall", -14, -15, -5, windows=False)
    wall_z("Lab east wall", 14, -15, -5, windows=False)
    wall_x("Content back wall", -22, -14, -5)
    wall_x("Finance back wall", 14, 22, -5)
    wall_z("Content outer wall", -22, -5, 11)
    wall_z("Finance outer wall", 22, -5, 11)
    wall_x("Content front wall", -22, -12, 11)
    wall_x("Finance front wall", 12, 22, 11)
    wall_x("Courtyard front wall", -12, 12, 11, gaps=((0, 4),), h=LOW_H, windows=False)
    for i in range(4):
        box("Entry step", 0, 11.6 + i * .45, 4, .45, .3 - i * .08, "plaster", y=-.3, bevel=.03)
    for x in (-2.3, 2.3):
        pillar(x, 11, h=2.0)
    # Inner walls: Lab colonnade onto the courtyard, wing walls with doors
    # Low colonnade so the overview camera sees into the Lab (the concept's cutaway read).
    wall_x("Lab courtyard wall", -14, 14, -5, gaps=((-7, 2.2), (0, 3), (7, 2.2)), h=LOW_H, windows=False)
    for x in (-12, -8.4, -5.6, -1.7, 1.7, 5.6, 8.4, 12):
        pillar(x, -5)
    box("Colonnade beam", 0, -5, 28, .45, .35, "timber", y=WALL_H)
    wall_z("Content courtyard wall", -12, -5, 11, gaps=((3, 2.2),))
    wall_z("Finance courtyard wall", 12, -5, 11, gaps=((3, 2.2),))
    for x, z in ((-22, -5), (22, -5), (-22, 11), (22, 11), (-14, -15), (14, -15), (-12, 11), (12, 11)):
        pillar(x, z)


def build_lab():
    # Needs you: four amber desks
    for dx in (-1, 1):
        for dz in (-1.2, 1.2):
            desk(-10.5 + dx * 1.6, -11 + dz, glow=.8, color="needs")
    # Ready for review: one long table and a wall screen
    box("Review table", -3.5, -10, 3.6, 1.4, .75, "desk")
    box("Review screen", -3.5, -14.75, 2.6, .1, 1.4, "screen", y=1.4, glow=.3)
    for dx in (-1, 1):
        person(-3.5 + dx * 1.1, -8.9)
    # Working stations: two rows of three
    for row, z in enumerate((-12.5, -9.5)):
        for col in range(3):
            x = 1.4 + col * 2.1
            desk(x, z, w=1.6)
            person(x, z + .8)
    # Done shelf
    box("Done shelf", 10.5, -14.4, 5.6, .7, 2.6, "timber")
    for row in range(3):
        for col in range(5):
            box("Done box", 8.4 + col * 1.05, -14.1, .7, .45, .5, "awning", y=.3 + row * .8, bevel=.03)


def build_wings():
    # Content Lab: backdrop, ring light, storyboard wall, table
    box("Photo backdrop", -18.5, -3.8, 3.2, .1, 2.8, "backdrop", y=.1)
    cylinder("Ring light stand", -16, -2.6, .05, 1.6, "timber")
    bpy.ops.mesh.primitive_torus_add(major_radius=.45, minor_radius=.06, location=(-16, 2.6, 1.9), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(material("light", 4))
    box("Storyboard wall", -21.7, 1, .1, 3.5, 1.6, "awning", y=1.1)
    box("Content table", -17.5, 5, 2.8, 1.2, .75, "desk")
    for dx in (-.8, .8):
        person(-17.5 + dx, 6)
    # Finance: two research desks and wall screens
    for i, z in enumerate((0, 4)):
        desk(17.5, z, w=2.4, d=.9)
        person(17.5, z + .9)
    for z in (-2, 1.5):
        box("Finance screen", 21.75, z, .1, 2.6, 1.4, "screen", y=1.5, glow=.4)


def build_courtyard():
    box("Coffee kiosk", -5, -.5, 3.6, 1.6, 1.1, "kiosk")
    box("Kiosk awning", -5, -.5, 4, 2, .12, "awning", y=2.4)
    for dx in (-1.6, 1.6):
        cylinder("Awning post", -5 + dx, -.5, .06, 1.3, "timber", y=1.1)
    for dx in (-1, 0, 1):
        cylinder("Kiosk stool", -5 + dx, .9, .22, .6, "timber")
    box("Host desk", 5, 1, 3, 1.1, 1.0, "kiosk", bevel=.3)
    person(5, -.1)
    cylinder("Central planter", 0, 4, 1.6, .6, "plaster")
    sphere("Planter shrub", 0, 4, 1.2, .9, "foliage")
    for dx in (-2.3, 2.3):
        box("Bench", dx, 6.2, 1.6, .5, .45, "timber")
    for x, z in ((-23.5, -13), (23.5, -13), (-24, 9.5), (24, 9.5)):
        tree(x, z)
    for x in (-8, -4, 4, 8):
        sphere("Front shrub", x, 12.2, .6, .2, "foliage")


def stage_preview():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Dusk")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.32, .27, .52, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .9
    scene.world = world
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), 0, math.radians(-35)))
    sun = bpy.context.object
    sun.data.color, sun.data.energy, sun.data.angle = (1, .86, .62), 3.2, math.radians(6)
    # Overview camera matching the concept: front, elevated, slight perspective.
    bpy.ops.object.camera_add(location=(0, -36, 46))
    cam = bpy.context.object
    cam.data.lens = 40
    target = bpy.data.objects.new("Camera target", None)
    scene.collection.objects.link(target)
    target.location = (0, -.5, 0)
    track = cam.constraints.new("TRACK_TO")
    track.target, track.track_axis, track.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"
    scene.camera = cam


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_shell()
    build_lab()
    build_wings()
    build_courtyard()
    stage_preview()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))
    preview_render(width=1664, height=936)
    bpy.context.scene.render.filepath = str(out.with_suffix(".png"))
    bpy.ops.render.render(write_still=True)
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_apply=True)


build(Path(sys.argv[sys.argv.index("--") + 1]).resolve())
