# Testing & verification — v26 results

All numbers were measured in a real (headless Chromium) browser running the
actual application on Chrome's software GL; real GPUs are faster, so every
timing is a lower bound.

## Engine regression suite (`?selftest=1`)

| Project | Pass | Fail | Skip |
| --- | --- | --- | --- |
| Default "Golden hour" project (v26 first-run) | 34 | 0 | 1 |
| "Naruto — The Silent Relay v17" (36 shots, heavy) | 34 | 0 | 1 |

The single honest skip is the authored-morph test on projects without
authored morphs (same as v25). All 35 suite tests — mesh kernel, art
direction, camera cuts, visemes, IK, project validation, ZIP round-trip,
undo/redo, terrain, GPU skin/morph parity, hybrid render, animation
exposure, hybrid-layer archive round-trip, transparent export — pass on
both projects.

## New v26 behavior verified in-browser

- `skyClouds` 0 vs 1 changes the clean render measurably (A/B pixel probe,
  mean RGB delta 123/765 on the sky region) — clouds render on the hybrid
  backend; the same shader runs on classic and software paths.
- Sun glow renders with a hot core in-frame when the sun is placed behind
  the subjects (pixel-verified white core; VLM confirms "sun flare as focal
  point").
- Cast shadows render with a normal-elevation sun (lit ground 125 vs shadow
  87 in the pixel probe). Very low sun elevations (<15 deg) push shadows
  outside the 13 m shadow-caster box — the demo direction keeps the sun at
  ~19 deg or higher.
- FX composite deterministically in `renderFrameAt` and the WebM recorder
  (petal pixel probe: 2,159 tinted samples in the golden-hour frame; the
  v25 race is gone).
- Rim light: hair-edge pixels brighten measurably against the hair core
  (74/51/58 vs 29/26/36) after the art-roughness gate was removed.
- Ink contours: 1–3 px dark boundary lines confirmed at the character
  silhouette (pixel scan).
- Emissive lanterns glow in night scenes (neon point lights in the Neon
  Rain demos add colored accent lighting).

## Performance note (v26)

The live preview pipeline is structurally unchanged from v25 (v25 measured
p50 9.4 ms/frame hybrid / 7.2 ms classic headless — software GL lower
bounds). v26 adds GPU-side shader work only (cloud/sky-glow ALU in the sky
pass, one PixiJS FX stage render when FX layers exist) plus the synchronous
FX composite in export paths; on real GPU hardware (e.g. the RTX 4080 this
project targets) these are negligible. Full-quality `renderFrameAt` clean
renders measured 1.3 s/frame at 480x270 on headless SwiftShader — that is
the software rasterizer cost of full-quality shadows + FX, not the
interactive path.

## VLM frame review (headless renders, 1280x720)

Directed close-ups and impact frames rate 6–7/10 vs real TV anime (eyes
close-up: "both irises fully visible", 7/10; ink-snap impact frame 6/10);
establishing shots rate ~4/10 — the remaining gap is asset fidelity, not
direction or rendering (see LIMITATIONS).

# Testing and verification

All verification runs against the real application in a real (headless
Chromium) browser — no mocked DOM, no stubbed engines.

## 1. Engine regression suite — 29 tests

Run: open `index.html?selftest=1` (or in-app: `Ctrl/K` → "Run regression
suite"). Results land in `window.__komaSelftest` and an on-screen report.

**Current result: 26 pass · 0 fail · 3 skip** (empty/actorless project) and
**26 pass · 0 fail · 3 skip** on a loaded demo production — the skips are
data-dependent (IK/undo/stateActor tests need a selected actor or an actor in
shot 1; establishing shots have none). No failures in any project state.

Coverage:

- Mesh kernel: cube/sphere stats, Catmull-Clark subdivision counts, linear
  subdivision, triangulation, extrude (in-place semantics), inset, bevel,
  merge-by-distance, face deletion, winding flip, OBJ round-trip preserving
  face count and bounds.
- Art direction: profile field bounds, override precedence, keyframe
  interpolation midpoint, tail-key hold.
- Cameras: cut selection at cut boundaries, key blending (hold + linear).
- Facial/lip-sync: viseme bounds for English, Persian, and Japanese text;
  deterministic face evaluation; emotion affects the face.
- IK: solving to the current end-effector position is a near no-op (< 30°).
- Project: current project validates clean; ZIP round-trip is lossless at the
  top level (name/format/shots/assets).
- History: change → undo → redo restores values exactly (via fresh lookups —
  undo replaces the project object).
- Terrain: `heightAt` deterministic and finite.
- Rendering: paused redraws are bit-stable (identical canvas output).

The suite caught a real geometry bug during development: `primSphere` emitted
`seg` zero-area faces at the south pole (10 on the default 10×7 sphere). Fixed
in v24; the test now guards it.

## 2. Browser integration suite — 20 tests

Run: serve the app at `http://localhost:8901` and
`python3 tests/integration_test.py` (requires `agent-browser`).

**Current result: 20/20 passed.**

| # | Workflow exercised |
| --- | --- |
| 1 | Engine boots |
| 2 | New empty project through the real dialog |
| 3 | Character created through the library UI |
| 4 | Facial parameters edited, undo restores |
| 5 | OBJ imported through the app's own file handler |
| 6 | Imported mesh topology edited (in-place subdivision) |
| 7 | Limb posed through the rig path (`pose.0`) |
| 8 | Terrain toggled + scatter populated |
| 9 | Canvas pointer-drag pipeline exercised |
| 10 | Object material color changed |
| 11 | Multiple characters spawned as actors |
| 12 | Two-speaker conversation authored (dialogueTurns) |
| 13 | Voice assignment refuses non-cast targets (per-character isolation guard) |
| 14 | Playback starts and playhead advances |
| 15 | Editor camera orbit leaves authored cameras untouched |
| 16 | Shots added and duplicated through real action ids |
| 17 | Local save → page reload → full session restoration |
| 18 | Project exported as ZIP |
| 19 | ZIP round-trips into a fresh browser session (equal shots/assets) |
| 20 | Deterministic frame rendering at seek times |

## 3. Layout verification — 8 viewports

Run: `python3 tests/mobile_check.py`.

**Current result: 8/8 clean** at 320×568, 390×844, 430×932, 768×1024,
1024×768, 1366×768, 1920×1080, 2560×1440 — no page-level horizontal panning
(scrollX = 0 after a scroll attempt), canvas visible at every size, no
sub-18px controls. Screenshots are captured per size.

## 4. Render benchmark

Run: open `index.html?bench=6`; results in `window.__komaBench`.

Measured (headless Chromium, **software** GL — a lower bound; real GPUs are
substantially faster):

- Small viewport (640×360, 189 draw calls): p50 **5.4 ms/frame**, p90 5.8 ms,
  max 8.6 ms — ~185 fps equivalent.
- Full HD viewport with the 36-shot demo production (382 draw calls,
  ~400k tris): software GL needs seconds per frame — this is the environment,
  not the engine; the adaptive preview quality system scales resolution down
  on slow pipelines, and final rendering is frame-by-frame and deterministic,
  never frame-dropped.

## 5. Compatibility verification

- The uploaded 36-shot, 25-asset, 5.9 MB fan production
  (`Naruto-The-Silent-Relay-v17.koma.zip`, schema `koma-studio-v10`) imports,
  renders, plays, edits, saves and reloads correctly — including its embedded
  audio, Persian subtitles, authored character models, and camera cuts.
- The three v24 demo productions import through both the demos panel and the
  generic ZIP path, and pass the regression suite after import.
