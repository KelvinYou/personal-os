# Reference-driven Blender scene workflow

[Status: OK] Working procedure · 2026-12-02

Use this workflow when building or refining a Blender scene from visual references, especially when the same art must work as a rendered image and as an interactive web scene. For runtime units, lighting conventions, and regression checks, consult the [3D scene standard](3d-scene-standard.md). For externally generated or sourced props, consult the [AI-assisted 3D asset workflow](../knowledge/ai-3d-asset-workflow.md).

## Choose how to drive Blender

| Method | Use it for | Record |
| --- | --- | --- |
| Blender Python (`bpy`) from the CLI | Repeating scene builds, rendering known cameras, generating batches of assets, and exporting reproducible outputs | Blender version, scene script or editable source, input assets, camera settings, and the command that produced the output |
| Blender MCP | Inspecting and adjusting an open scene with a person at the viewport | The connector used, the scene being edited, and the approved changes saved into the `.blend` or build script |

Use the CLI for a repeatable build and add MCP when live review would help. Verify Blender and any requested connector in the actual runtime before building. Builds go through `make blender-build`, not hand-typed Blender commands. [Blender command-line arguments](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html)

```sh
make blender-smoke                       # proves Blender, GLB export and validation on this machine
make blender-build SCRIPT=scripts/blender/<scene>.py OUT=output/blender/<scene>.glb
```

`scripts/blender_build.py` resolves Blender from `SCENE_BLENDER`, then `blender` on `PATH`, then `/Applications` or `$HOME/Applications/Blender.app`. It runs `--background --factory-startup --python-exit-code 1` so user preferences and add-ons cannot change the result and a Python error fails the build. The build script receives the output path after `--`, and a `.glb` or `.gltf` output must pass `gltf-transform validate` (pinned in the script). Build scripts live in `scripts/blender/`. Because `--factory-startup` resets rendering to CPU, every script that renders calls `preview_render()` or `final_render()` from `scripts/blender/quality.py`: Cycles on the GPU (Metal on Apple Silicon), adaptive sampling, OpenImageDenoise on the GPU, AgX view transform, 16-bit PNG. The first GPU render after installing or upgrading Blender compiles Metal kernels once (about 4 minutes on an M4 Pro); later renders start in seconds. Generated files go to the ignored `output/blender/` until approved. To ship an approved model to an office scene, run `python3 scripts/scene_assets.py import-built --glb output/blender/<name>.glb --pack <blender-pack> --model <name> --alias <alias> --build-script scripts/blender/<name>.py`. It requires embedded textures, a Blender generator and the standard's floor-centre pivot, then records the build script, exporter and hash in the pack's `sources.json` and registers the alias in `web/lib/office-assets.json`. Built models use their own pack and never mix into a third-party pack. Rebuilding and re-importing replaces the bytes; `scene_assets.py check` fails if a built GLB was edited by hand or its build script is gone.

### Optional tooling evaluated on 2026-12-02

- **Live viewport.** Blender Lab publishes a Blender add-on and a stdio MCP server that relays commands to the add-on. The community MCP for Blender documents Codex setup directly. For either connector, verify the client can list tools and inspect a disposable scene before using it on working files. Both expose Python execution in Blender. [Blender Lab source](https://projects.blender.org/lab/blender_mcp) · [Community Codex setup](https://github.com/ahujasid/mcp-for-blender#codex)
- **Tools with end-to-end test evidence.** `dcc-mcp-blender` runs real Blender E2E jobs for 4.5 and 5.2, including macOS arm64. That is useful evidence for its typed tools. The cited run does not establish Blender 5.3 compatibility. [Blender E2E run](https://github.com/dcc-mcp/dcc-mcp-blender/actions/runs/46634109446)
- **Focused skills with runtime tests.** `EL4CTEO/blender-skills` runs material and export tests in Blender 5.2.3 and 5.3.0, including glTF round-trips. Its hosted CI skips GPU-dependent renders. Review `blender-lighting-lookdev` for art passes and `blender-export-pipelines` with `blender-asset-qa` for delivery. Keep composition acceptance in the reference-matching workflow. [Skill catalog](https://www.skills.sh/el4cteo/blender-skills) · [Blender CI run](https://github.com/EL4CTEO/blender-skills/actions/runs/46716371566)

## From reference to final

1. **Read the reference and capture the baseline.** Open the approved image and the current scene, if one exists. Record the main focal point, foreground, visible side walls, shadows, and the framing that must hold at the target aspect ratios. Assign each additional reference a role such as material, lighting, or layout. Mark camera and dimensions inferred from the image as estimates.
2. **Block out the target cameras first.** Use simple geometry for walls, openings, floors, and the largest furniture. Match camera position, lens, crop, and major silhouettes before spending time on textures or detailing. Capture low-resolution stills from the actual render cameras. Inspect them against the references, identify the largest visible gap, and correct it before adding detail.
3. **Develop the look in passes.** Work through geometry and depth, material values, then key and local lighting. Refine one representative shelf, stair, or lamp before repeating it through a room. For animation, check a few meaningful frames and a short, cheap preview before committing to a full render. Keep the camera and output aspect ratio consistent across review passes unless the correction changes framing.
4. **Save the source and verify the output.** Save the editable `.blend` and any scripts and asset inputs needed to rebuild it. Keep the reference, baseline, corrected preview, and final captures with notes on Blender version, render engine, camera, dimensions, and revisions. Open and inspect the saved outputs. For interactive delivery, capture the result from the actual app route after loading and exercise the actions the scene supports.

## Web delivery options

| Output | Prepare in Blender | Check in the destination |
| --- | --- | --- |
| Real-time 3D | Export a representative module to `.glb` early. Use glTF-compatible PBR inputs and bake procedural material details to image textures where needed. Decide with the runtime how static lighting or AO is carried and keep lights that respond to interaction under app control. | Check orientation, scale, pivots, materials, texture loads, draw calls, and first-load cost in the browser. Recheck composition, collisions, and moving or changing seats on desktop and phone. |
| Layered 2.5D | Render the same composition in separable background and foreground layers. Provide the foreground alpha or occlusion mask and the camera-aligned floor and seat positions required by the web scene. | Check sprite scale and depth ordering as a character crosses furniture. Check taps, seat occupancy, rain, and changing light at the portrait crop. |
| Offline image or video | Render the approved camera and look from the saved scene. For video, render frames after the preview and assemble the sequence when appropriate. | Inspect the exported frames or playback at the intended aspect ratio and resolution. |

Blender's glTF exporter translates supported material node patterns. A custom shader or a baked light pass needs a defined texture or runtime mapping and a visual comparison after export. Measure the actual web scene on the target device before making performance claims. [Blender glTF export](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html) · [Cycles baking](https://docs.blender.org/manual/en/5.0/render/cycles/baking.html) · [Three.js glTF loading](https://threejs.org/manual/pages/load-gltf.html)

## Quiet Library example

Start from the approved portrait reference. Review two stills before detailed modelling, the rainy entry with both flanking bays visible and the interior overview with the high vault, walnut book wall, and pools of warm desk light. Use the same room and three seat anchors for the interactive 3D and 2.5D comparison. Compare the same focus and seating journey at desktop and phone widths. Record physical Android results when the XHS in-app test is available. Flexible focus plan: `~/Documents/dev/quiet-library/docs/design/quiet-library-flexible-focus.md`

The tutorial that prompted this workflow demonstrates CLI and live MCP control around 3:30, then reference-first and preview-first iteration around 8:15. These observations are based on the visible video frames. [Control methods](https://youtu.be/ATwBqOV5CyY?t=205) · [Preview workflow](https://youtu.be/ATwBqOV5CyY?t=495)
