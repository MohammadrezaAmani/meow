# v28 changelog

## Ocean
- `sea27` dense sea grid (96×96) replaces the flat `plane` water draw; water is
  now an opaque horizontal sea (rotation −90°) instead of the old slab+wall trick.
- Vertex shader: four-directional swell displacement with analytic normals and
  distance-faded chop (`seaGrad27` / `seaGrad28`), driven by `uSeaAmp`.
- Fragment shader: 3 phase bands × 3 quantized slope-light steps (cel sea),
  noise-gated crest foam arcs, two-lobe sun glint, distance haze; `uSeaFoam`.
- Per-shot `seaState` (calm .38 → storm 1.12) drives amplitude, foam density and
  a new **ship rocking** system (`seaRock28`) that heaves/pitches/rolls every
  root object and tilts the actors standing on deck (`state.pitch/roll` wired
  into `characterGeometry`).
- Ship gains hull, keel and a waterline foam ring; storm shots get bow-spray
  burst objects (`bowSpray26`).

## Rain & lightning
- New world-space rain in the Three.js backend (`updateRain28`): LineSegments,
  camera-following 30×16×30 volume, wind slant, 3 depth layers, depth-tested.
  Driven by per-shot `s.rain { on, intensity, wind }` (falls back to a 2D rain
  fx layer if only that exists; 2D rain layers are filtered when 3D rain runs).
- Seeded lightning (`lightning28`) per shot: sky flash + uSunCol/uAmb kick.
- 2D `rain` fx type retuned (slanted, finer); speedlines bolder.

## Characters
- `idle` clip: breathing, weight shift, head drift, bent elbows, knee micro-flex.
- `talk` clip: bigger two-arm beats with wrist life, tone/intensity scaled;
  gesture-owns-limb logic so point/wave arms are not overruled.
- Hand pose system (`state.handPose`): point / fist / open / grip / talk —
  per-finger curl+length+spread, posed thumb, enlarged fist palm.
- Eye catchlights (gaze-tracked), bigger mouth (earlier teeth, more contrast),
  thicker brows with wider range, straw hat seated lower.

## Whale
- Surfacing animation (rise keys + roll), expanding foam, spray cones + foam
  mounds outside the flanks, expanding foam ring, retimed spout.
- Face on both flanks of rise/close/friend variants (eye, pupil, smile, brow).

## Direction
- Wider c1/c6a/c7a/c10a/c12 cameras; punch-POV c9 with 3D impact flash;
  shot-11 two-shot reframed; sunset sun moved behind the island (glint path).
- Removed bokeh/dust fx from sea shots; punch keeps impact+speedlines.

## Fixes
- PixiJS FX compositor: lazy canvas getter + guarded single init + clean retry
  (fixed renderer-less zombie that silently killed all screen FX).
- Character root matrix now accepts pitch/roll (deck tilt) without breaking
  the joint loop.
- Classic renderer: sea uniforms wired (`uSeaAmp`/`uSeaFoam`), precision-safe
  shared uniforms, same wave/foam/glint paint as the hybrid backend.
