# Quiet Library flexible focus plan

[Status: Warning] Draft for review · 2026-12-02

**Production target.** A reader can start a focus block independently of seating, move around one library, and complete the same visit after a background or reload event. Review the interaction in the [local mock demo](http://127.0.0.1:5173/demo.html). The demo uses the existing 3D academy with a real in-page clock and mock readers and notes. Its visit is held in memory. The production design below defines what must be durable and how the default route would be promoted.

## 1. Context

Test whether readers can settle into the academy more comfortably when choosing a seat and starting focus are independent. The lofi.town desktop walkthrough verified that the same timer kept running while walking, sitting, and changing scenes. Quiet Library already has a `?walk=1` prototype with separate seat and duration controls. It permits exploration and seat changes before focus, while the default route opens with a fixed composition and guides the reader through a paper slip before starting. [Hands-on review](../analysis/lofi-town-hands-on-2026-12-02.md) · [Product plan](../plans/healing-library.md)

## 2. Scope

| Order | Change | Reader experience |
| --- | --- | --- |
| 1 | Flexible timed focus | Enter the academy, choose 25, 50, or 90 minutes or a custom whole-minute duration from 1 to 180, and start from the overview, an aisle, or a seat. Walk, sit or change seats during the same focus block. Open the paper slip from a seat when ready. |
| 2 | Open-ended focus | Add one option alongside the duration presets. End it with the same finish button and note card. Show a quiet, non-numeric active indicator. |
| 3 | Two-layer ambience trial | Add independent rain and soft fireplace levels for evaluation. Enable sound through an explicit gesture, remember levels locally, and let the reader mute both quickly. Evaluate this separately from the movement comparison. |
| Later | Real occupancy | Keep the existing XHS Phase 0 decision gate and validate real desk occupancy in the phase already defined in the product plan. |

Public sessions, chat, avatars with identity, rewards, and additional rooms sit outside this iteration. The academy art direction and the fixed entry composition are the reference for both variants.

## 3. Proposed design

```text
Overview / walk / sit input ──> Position and seat [MODIFIED]
                                          │
Start / finish controls ─────> Visit flow [MODIFIED] ──> Paper slips and exit
                                          │
                                          └──> Wall-clock session [MODIFIED]
                                                      │
                                                      └──> Versioned local storage [NEW]
```

`visit-flow.ts` owns session start and finish. `free-walk-prototype.ts` owns navigation input and view switching. Clock state and the player's current seat can change independently. Use the existing academy scene, named seats, camera views, and routed movement. Keep the overview as the first interior view in the experiment and expose first-person movement on demand. One-tap seat selection provides a complete path on touch, with keyboard and reduced-motion support.

| Action or event | Expected behaviour |
| --- | --- |
| Start from the overview, from an aisle, or while seated | Start one clock from the chosen duration. Duplicate taps keep the original start time. The default duration in the experiment is 25 minutes. |
| Stand or choose another seat during focus | Stay in the same focus session. Transfer the player lamp to the new seat after sitting and clear the previous active lamp. Keep the current duration, start time and one-time scene events. The duration becomes editable again on the next visit. |
| Read a paper slip during focus | Open the existing reading interaction from a seat. The timer keeps running. Closing the slip returns to the current seat and focus controls. |
| Expiry or early finish while walking, seated, reading or changing seats | End once, cancel the active transition, close the reader card if open, and show the existing optional note card. A seated finish can dim that desk lamp. An unseated finish uses a direct route to the shelf or exit from the current safe position. |
| Lock, background or reload | Calculate time from the saved wall-clock start. Resume at the last settled seat, or at the safe overview position if standing. If a timed block expired while away or was already ended, resume at its pending note card. Open-ended focus stays active until explicitly finished. |

### State and persistence

Today `machine.ts` allows `start` from `reading` and `finish` from `focus`. Keep a single transition for each of those effects and gate positional changes and slip visibility independently. Read the running timer in `session.ts`, independent of the render rate. Timed sessions keep their fractional progress and existing timed scene cues. Open-ended focus has no completion fraction and uses idle ambience. Suppress duplicate writes and disregard animation callbacks after focus ends.

`store.ts` currently stores a required seat and a preset duration for the default route. Give the production candidate its own local storage key with a mode (`timed` or `open`), an optional settled seat, a start time, the existing fast-mode flag, and a bounded integer duration for timed sessions. Save a standing position as an empty seat. On finish, persist the pending note state so a reload cannot reactivate a completed session. Save or skip the note and clear that state in the same write. Preserve the existing default key and record format. A malformed record or mismatched test flag returns the reader to entry. A blocked store keeps the current visit in memory. Remember ambience levels separately from playback state so returning to the app stays silent until an explicit gesture.

For production, version the record and give each session a stable ID. Persist `active` and `pending-note` states explicitly, including an end timestamp for a pending note. A reload reads that state before binding the controls. Coordinate writes through a single tab owner and reflect changes in other tabs. Where the browser cannot guarantee that ownership, make the other tab a read-only view of the active visit or offer an independent in-memory visit. Test two tabs trying to start and dismiss the same visit. On promotion, read a valid active legacy record and carry forward the existing note and last seat. The legacy route remains the rollback entry while the new reader accepts both record formats.

### Scene choice

For the proposed Blender scene and 2.5D comparison, use the [reference-driven Blender workflow](blender-scene-workflow.md).

| Direction | What it can do well | What it costs |
| --- | --- | --- |
| Current 3D academy with overview-first controls | Tall arches, spatial depth and moving through the room. Reuses the approved room, chibi figures and seat routes. | Mobile framing, occlusion, legibility and WebGL performance need continuous checking. |
| Original illustrated 2.5D library | A locked composition gives the book walls, staircase and lamps clear silhouettes. Depth-sorted sprites, rain and light overlays preserve the feeling of a place. A floor plan or tap-to-walk works with one touch. | Requires original artwork, walkable masks, occlusion layers, and portrait-specific composition work. Performance and readability still need measuring. |

Use the 3D demo to settle the interaction first. For the visual decision, compare one original 2.5D room with the same three seats and a shared focus flow. Use the approved academy references for the tall walnut shelves, high arches and warm pools of light. Compare recognition of the room and seats at phone width, time to start, and observed mobile responsiveness. Treat production scene choice as a product decision informed by those results.

## 4. Delivery and verification

1. **Record the baseline.** Capture entry and the three seat views on `/` and `?walk=1`. In the experiment, add independent start and finish, movement during focus, and the optional slip. Check camera clipping, safe seat routes, and equivalent access via the overview. Keep the existing seated low-render-rate behaviour when the scene is still.
2. **Verify the timed path across interruptions.** Start before sitting, pick the window, open a slip, move to the communal table, background or reload, and check that the original start time and correct remaining progress survive. Exercise expiry mid-walk, reload after early finish, duplicate start/finish, an invalid custom duration, and the blocked-storage fallback. Run the fixed-route visits for entry, reading, note screening, resume, and exit, including the clearly labelled `?demo=1` behaviour.
3. **Add and verify open-ended focus.** Confirm manual finish while seated and while walking, successful local resume, and no automatic finish after backgrounding. Match the current digit-free focus display. Then run the separate audio trial and verify both volume controls, mute, and restored levels without autoplay or a network dependency.
4. **Compare the two experiences.** Run the existing typecheck, lint, unit, build, Playwright and size scripts. Capture desktop and emulated touch at 1440, 390 and 320 px, with reduced motion checked. Inspect both initial and door-open frames for complete side walls and balanced framing. Watch for controls that cover seats or the mobile keyboard, and for camera or lamp jumps while changing seats. Fix visible failures and repeat the affected journey. The physical mid-range Android check in the XHS browser stays deferred and is required before making claims about real-device thermal or load performance. [3D acceptance guidance](3d-scene-standard.md#5-acceptance-for-each-3d-change)

## 5. Trade-offs and decision

Always-on first-person walking gives readers more room to explore and adds input and framing work before they can sit. The existing fixed route preserves the quickest one-tap entrance. The proposed experiment starts in the overview, keeps direct seat selection, and adds walking when the reader asks for it. Compare time from entry to the start of focus, whether readers can switch seats and find the slip without help, and which mode they would choose for a second visit. Use the existing Phase 1 target of five testers completing a visit unprompted before considering a default change.

**Open decisions after testing.** Choose the default illustration or scene approach after seeing both at phone width. Choose whether walking appears on demand or remains a separate mode after readers try the same flow in both. Use the physical Android result and the existing Phase 0 gate before promoting a default. The mock lives at `/demo.html`, `?walk=1` remains the earlier walking prototype, and `/` serves the existing baseline.
