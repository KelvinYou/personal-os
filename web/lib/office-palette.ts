// Office town palette: the code side of docs/design/3d-scene-standard.md §4 "Office town parameters".
// tests/scene-standard.test.ts fails unless every hex here appears in that section and vice versa.

export const townPalette = { grass: "#a2b18a", paving: "#d4b59a", kerb: "#c3a383", trunk: "#8a6a4a", soil: "#79614e",
  pavers: ["#ebd6b8", "#e3c7a9", "#e9cfb1", "#dcbda1"], leaves: ["#6f8857", "#9aa166", "#64845f"],
  pine: ["#536d41", "#4d6a48", "#5d7a4c"], flowers: ["#ef925b", "#f2c94c", "#f4f1e6", "#d97a9b"], lamp: "#464d49", glow: "#fff0c8" };

/** Current static sky, background and fog colour. */
export const townSky = "#e8e6dc";

/** Planned time-of-day sky (docs/design/office-immersive-world.md, phase 3): local "HH:MM" → sky/fog colour.
 *  Not rendered yet; phase 3 interpolates these in the configured timezone and replaces `townSky`. */
export const townSkyAnchors: readonly { at: string; color: string }[] = [
  { at: "00:00", color: "#1c2740" },
  { at: "06:00", color: "#1c2740" },
  { at: "07:30", color: "#cfe3ee" },
  { at: "12:00", color: "#a9d2ea" },
  { at: "19:15", color: "#e8b996" },
  { at: "20:15", color: "#1c2740" },
];
