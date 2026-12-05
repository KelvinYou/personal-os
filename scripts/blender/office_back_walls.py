"""Build the open-backdrop pavilions for the three Office departments."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
LAYOUT = ROOT / "web/lib/office-building-layout.json"
COLORS = ROOT / "web/lib/office-building-colors.json"


def painted_material():
    material = bpy.data.materials.new("Painted plaster, timber and glazing")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .88
    paint = material.node_tree.nodes.new("ShaderNodeVertexColor")
    paint.layer_name = "Paint"
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    return material


def build_pavilion(department, area, colors, material):
    collection = bpy.data.collections.new(department)
    bpy.context.scene.collection.children.link(collection)
    back = area["z"] - area["depth"] / 2
    left = area["x"] - area["width"] / 2
    width = area["width"]
    gate_x = area.get("gateX")
    accent = colors[department]

    def panel(name, x, y, z, w, h, d, color, bevel=.045):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y))
        panel = bpy.context.object
        panel.name = name
        panel.dimensions = w, d, h
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        edge = panel.modifiers.new("Soft edges", "BEVEL")
        edge.width = bevel
        edge.segments = 1
        bpy.ops.object.modifier_apply(modifier=edge.name)
        paint = panel.data.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="CORNER")
        rgb = tuple(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
        for corner in paint.data:
            corner.color_srgb = (*rgb, 1)
        panel.data.materials.append(material)
        for owner in list(panel.users_collection):
            owner.objects.unlink(panel)
        collection.objects.link(panel)

    full, remainder = divmod(width, 4)
    bays = [4] * full + ([2] if remainder else [])
    for bay_width in bays:
        x = left + bay_width / 2
        if x == gate_x:
            panel("Entry lintel", x, 4.36, back, bay_width, 1.28, .5, accent)
            for side in (-1, 1):
                panel("Entry post", x + side * 1.65, 1.86, back, .7, 3.72, .54, colors["timber"])
        else:
            panel("Plaster wall", x, 2.45, back, bay_width, 4.9, .5, colors["plaster"])
            panel("Painted base", x, .55, back + .28, bay_width, 1.1, .12, accent)
            panel("Window frame", x, 2.75, back + .29, bay_width - .84, 1.95, .17, colors["timber"])
            for side in (-1, 1):
                pane_width = (bay_width - 1.14) / 2
                panel("Window pane", x + side * (pane_width / 2 + .055), 2.75, back + .39,
                      pane_width, 1.65, .07, colors["glazing"], .025)
            panel("Window sill", x, 1.76, back + .35, bay_width - .62, .15, .36, colors["plaster"])
            if department == "content":
                panel("Studio awning", x, 3.87, back + .55, bay_width - .32, .14, .71, accent)
            if department == "finance":
                panel("Stone window header", x, 3.83, back + .33, bay_width - .58, .17, .25, colors["plaster"])
        panel("Timber upright", left + .09, 2.45, back + .28, .18, 4.9, .19, colors["timber"], .025)
        left += bay_width

    center = area["x"]
    panel("Right timber upright", left - .09, 2.45, back + .28, .18, 4.9, .19, colors["timber"], .025)
    panel("Painted fascia", center, 4.75, back + .29, width, .52, .28, accent)
    panel("Roof beam", center, 5.09, back + .24, width, .22, 1.57, colors["timber"])
    panel("Roof cap", center, 5.28, back + .10, width, .18, 1.79, colors["roof"])
    for x in range(1, width, 2):
        panel("Exposed rafter", center - width / 2 + x, 4.98, back + .62, .16, .16, .88, colors["timber"], .02)
    if gate_x is not None:
        panel("Lab entry crown", gate_x, 5.56, back + .14, 5.1, .37, 1.71, accent)
        panel("Entry crown coping", gate_x, 5.80, back + .14, 5.2, .13, 1.82, colors["roof"])
        panel("Canopy above the gate", gate_x, 4.03, back + .64, 4.6, .22, 1.42, colors["timber"])
    elif department == "finance":
        panel("Finance raised parapet", center, 5.56, back, 8.4, .40, .79, accent)
        panel("Parapet coping", center, 5.81, back, 8.6, .14, .88, colors["plaster"])
    return collection


def batch_wall(collection):
    bpy.ops.object.select_all(action="DESELECT")
    for part in collection.objects:
        part.select_set(True)
        bpy.context.view_layer.objects.active = part
    bpy.ops.object.join()
    wall = bpy.context.object
    wall.name = f"Back wall - {collection.name}"
    return wall


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    layout = json.loads(LAYOUT.read_text())
    colors = json.loads(COLORS.read_text())
    material = painted_material()
    collections = [build_pavilion(name, area, colors, material) for name, area in layout.items()]
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix(".blend")))

    walls = [batch_wall(collection) for collection in collections]
    bpy.context.view_layer.update()
    corners = [wall.matrix_world @ Vector(corner) for wall in walls for corner in wall.bound_box]
    lower = Vector(map(min, zip(*corners)))
    upper = Vector(map(max, zip(*corners)))
    pivot = (lower + upper) / 2
    pivot.z = lower.z
    origin = bpy.data.objects.new("OfficeWorldOrigin", None)
    bpy.context.collection.objects.link(origin)
    origin.location = -pivot
    origin["officeBuildingLayout"] = json.dumps(layout, sort_keys=True, separators=(",", ":"))
    origin["officeBuildingColors"] = json.dumps(colors, sort_keys=True, separators=(",", ":"))
    for wall in walls:
        wall.location -= pivot
    bpy.ops.export_scene.gltf(
        filepath=str(out), export_format="GLB", export_extras=True,
        export_vertex_color="NAME", export_vertex_color_name="Paint",
        export_meshopt_compression_enable=True,
    )


build(Path(sys.argv[sys.argv.index("--") + 1]).resolve())
