# Reference-driven Sculta scene workflow

[Status: OK] Working procedure · 2026-12-15 (replaces the Blender workflow)

Use this workflow when building or refining a 3D scene or asset from visual references, especially when the same art must work as a rendered image and as an interactive web scene. For runtime units, lighting conventions, and regression checks, consult the [3D scene standard](3d-scene-standard.md). For externally generated or sourced props, consult the [AI-assisted 3D asset workflow](../knowledge/ai-3d-asset-workflow.md).

## Why Sculta

[Sculta](https://github.com/wrong-nebula/sculta) is a headless polyhedral modelling engine built for agents: a ~1 MB Rust binary (or the `sculta-3d` npm package) that evaluates a declarative `Sculta-Pipe` script into a watertight mesh and exports `.glb`, `.png` previews and `.svg` blueprints. No GUI, no Python runtime, no GPU. Every build is a text script, so diffs, reviews and rebuilds stay in git. Licence GPL-3.0-or-later; it is used as an external tool, and the GLBs it writes are owner assets. Blender is no longer used in this repo.

## Drive Sculta

| Method | Use it for | Record |
| --- | --- | --- |
| CLI via `make sculta-build` | Every repeatable build, preview render and export | The `.sculta` script in `scripts/sculta/`, its input layout/colour files and the command |
| Sculta MCP (`npx -y -p sculta-3d sculta-mcp`: `eval`, `inspect`, `tx`, `export`) | Iterating on a part interactively inside an agent session | Copy the approved script into `scripts/sculta/` and rebuild through make |

```sh
make sculta-smoke                                   # proves Sculta, GLB export and validation on this machine
make sculta-build SCRIPT=scripts/sculta/<scene>.sculta OUT=output/sculta/<scene>.glb RENDER=output/sculta/<scene>.png
```

`scripts/sculta_build.py` resolves Sculta from `SCENE_SCULTA`, then `sculta` on `PATH`, then the pinned `npx --yes sculta-3d@<version>` (version in the script). Native install: `curl -fsSL https://raw.githubusercontent.com/wrong-nebula/sculta/main/scripts/install.sh | sh`. It runs `eval --strict --scene`: a Boolean that would need to move a tool vertex rolls back and fails the build (exit 3), and every named part is exported. A `.glb` or `.gltf` output must pass `gltf-transform validate` (pinned in the script). `RENDER=` adds a four-view studio PNG for review. Language reference: `npx -y sculta-3d spec`. Use `sculta lint --json` for contact and intersection checks between parts and `sculta inspect <file>` for invariants.

Sculta is Z-up in the script; its GLB export converts to glTF +Y up and records `sculta_yup` in the asset extras. Put the floor at `z = 0` (`align_z0(0)`) and centre the footprint on the origin so the import passes the standard's pivot rule. Colour comes from `mat(name, color=..., roughness=...)` PBR factors; `unwrap()` adds UVs when a texture is needed.

Generated files go to the ignored `output/sculta/` until approved. To ship an approved model to an office scene, run `python3 scripts/scene_assets.py import-built --glb output/sculta/<name>.glb --pack <sculta-pack> --model <name> --alias <alias> --build-script scripts/sculta/<name>.sculta`. It requires embedded textures, a `sculta` generator and the standard's floor-centre pivot, then records the build script, exporter and hash in the pack's `sources.json` and registers the alias in `web/lib/office-assets.json`. Built models use their own pack and never mix into a third-party pack. Rebuilding and re-importing replaces the bytes; `scene_assets.py check` fails if a built GLB was edited by hand or its build script is gone.

Legacy: `web/public/office-materials/blender-office/office-back-walls.glb` predates Sculta. It is frozen (`origin: blender-legacy`, hash-checked, source in commit `f1e4fc2`). Port it to Sculta the next time the office footprints change.

## From reference to final

1. **Read the reference and capture the baseline.** Open the approved image and the current scene, if one exists. Record the main focal point, foreground, visible side walls, shadows, and the framing that must hold at the target aspect ratios. Assign each additional reference a role such as material, lighting, or layout. Mark camera and dimensions inferred from the image as estimates.
2. **Block out the target cameras first.** Use `box`/`cyl` primitives for walls, openings, floors, and the largest furniture. Match camera position, lens, crop, and major silhouettes before spending time on textures or detailing. Capture low-resolution stills with `RENDER=` and from the actual web camera. Inspect them against the references, identify the largest visible gap, and correct it before adding detail.
3. **Develop the look in passes.** Work through geometry and depth, material values, then key and local lighting in the web runtime (Sculta carries no lights). Refine one representative shelf, stair, or lamp before repeating it through a room. For animation, check a few meaningful frames and a short, cheap preview before committing to a full render. Keep the camera and output aspect ratio consistent across review passes unless the correction changes framing.
4. **Save the source and verify the output.** Save the `.sculta` script and any asset inputs needed to rebuild it. Keep the reference, baseline, corrected preview, and final captures with notes on Sculta version, camera, dimensions, and revisions. Open and inspect the saved outputs. For interactive delivery, capture the result from the actual app route after loading and exercise the actions the scene supports.

## Web delivery options

| Output | Prepare in Sculta | Check in the destination |
| --- | --- | --- |
| Real-time 3D | Export a representative module to `.glb` early. Use glTF-compatible PBR inputs and bake procedural material details to image textures where needed. Decide with the runtime how static lighting or AO is carried and keep lights that respond to interaction under app control. | Check orientation, scale, pivots, materials, texture loads, draw calls, and first-load cost in the browser. Recheck composition, collisions, and moving or changing seats on desktop and phone. |
| Layered 2.5D | Render the same composition in separable background and foreground layers. Provide the foreground alpha or occlusion mask and the camera-aligned floor and seat positions required by the web scene. | Check sprite scale and depth ordering as a character crosses furniture. Check taps, seat occupancy, rain, and changing light at the portrait crop. |
| Offline image or video | Sculta renders studio previews only. Capture lit stills or frames from the web scene (`make scene-preview`) and assemble video from those. | Inspect the exported frames or playback at the intended aspect ratio and resolution. |

Sculta exports PBR factor materials (`mat`) and LSCM UVs (`unwrap()`). A custom shader or a baked texture needs a defined runtime mapping and a visual comparison after export. Measure the actual web scene on the target device before making performance claims. [Sculta](https://github.com/wrong-nebula/sculta) · [Three.js glTF loading](https://threejs.org/manual/pages/load-gltf.html)

## Quiet Library example

Start from the approved portrait reference. Review two stills before detailed modelling, the rainy entry with both flanking bays visible and the interior overview with the high vault, walnut book wall, and pools of warm desk light. Use the same room and three seat anchors for the interactive 3D and 2.5D comparison. Compare the same focus and seating journey at desktop and phone widths. Record physical Android results when the XHS in-app test is available. Flexible focus plan: `~/Documents/dev/quiet-library/docs/design/quiet-library-flexible-focus.md`
