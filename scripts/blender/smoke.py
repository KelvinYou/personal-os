"""Minimal Blender build: one cube exported as GLB. Proves the CLI and glTF path work.

Run via `make blender-smoke`; the output path arrives as the last argument after `--`.
"""
import sys

import bpy

out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))  # Blender is Z-up; base on the floor at the origin
bpy.ops.object.transform_apply(location=True)  # bake into vertices so the GLB has no node offset
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB')
