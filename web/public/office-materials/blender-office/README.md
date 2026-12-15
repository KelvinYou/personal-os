# Office pavilions (frozen legacy asset)

The timber and plaster backdrops for the three open Office pavilions. The GLB was built in Blender before the repo moved 3D work to Sculta, and Blender tooling has since been removed. The file is frozen: `sources.json` (`origin: blender-legacy`) records its exporter, hash and the commit that holds its original build script (`git show f1e4fc2:scripts/blender/office_back_walls.py`).

The [building layout](../../../lib/office-building-layout.json) still drives the terrace floors and collisions. If a footprint changes, this GLB no longer matches it. Port the backdrops to a `scripts/sculta/` script, rebuild with `make sculta-build` and `scene_assets.py import-built` into a new pack, then retire this one.
