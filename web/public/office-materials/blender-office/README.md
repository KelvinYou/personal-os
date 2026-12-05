# Office pavilions

The Blender scene contains the timber and plaster backdrops for the three open Office pavilions. The [building layout](../../../lib/office-building-layout.json) supplies the footprints used by the Blender build, terrace floors and collision system. The [shared colours](../../../lib/office-building-colors.json) match each facade to its terrace. The glTF batches the geometry by department using vertex colours.

Rebuild from the repository root with Blender 5.3:

```sh
make blender-build SCRIPT=scripts/blender/office_back_walls.py OUT=output/blender/office-back-walls.glb
python3 scripts/scene_assets.py import-built --glb output/blender/office-back-walls.glb --pack blender-office --model office-back-walls --alias townBackWalls --build-script scripts/blender/office_back_walls.py
```

The build also saves `output/blender/office-back-walls.blend` with each department in its own collection and the architectural parts available as individual objects. Persist layout changes in the shared layout file or the Blender build script so the next export reproduces them. `sources.json` records the exporter and asset hash.
