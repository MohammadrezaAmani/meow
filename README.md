# KOMA CEL · Studio v28 — «نهنگِ طوفان» (The Storm Whale)

Single-file 3D anime production studio (`index.html`, ~3 MB, zero install —
open in any modern browser). v28 is a **storm-and-sea quality release**:
the ocean, the rain, the ship and the character performance were rebuilt
around the original 12-shot pirate episode.

## What v28 fixes (vs v27)

### The sea (was: a flat blue plane)
- **Real wave displacement** in the vertex shader (four directional swells,
  distance-faded chop) on a dedicated 96×96 sea grid — visible swells,
  moving crests, an undulating silhouette.
- **Cel-shaded ocean paint**: three phase bands × three quantized slope-light
  steps — flat anime color steps instead of a gradient; white foam arcs ride
  the crests (noise-gated, sea-state driven).
- **Sun glint path** (two-lobe specular) so sunsets lay a reflection road
  across the water.
- **Horizon haze** — the sea melts into the sky band instead of a razor line.
- The ship **rides the swell**: every object and actor in a shot with
  `seaState > 0` heaves, pitches and rolls on a seeded sea motion, and the
  deck tilts under the crew's feet.
- She is a **boat, not a raft**: hull + keel below the waterline, white foam
  ring at the waterline, bow-spray bursts during the storm.

### The rain (was: vertical screen-space confetti)
- **World-space 3D rain** rendered in the Three.js backend: ~500–2600
  wind-slanted streaks in a camera-following volume, three depth layers with
  parallax, depth-tested against the scene. Screen-space 2D rain is retired
  from the episode (the fx type remains, retuned, for user scenes).
- **Lightning**: seeded flash schedule per shot — sky flash + sun/ambient
  kick + occasional double-strike.

### The characters (was: dead faces, stiff limbs)
- **Living idle**: breathing, slow weight shifts, head drift, never-straight
  elbows, micro knee flex — no more mannequin rest pose.
- **Talk gestures with readable beats**: both arms, wrist motion, tone-scaled
  amplitude; a pointing arm is never overruled by the talk layer.
- **Articulated hands**: point / fist / open / grip / talk finger poses
  (curled vs extended fingers, posed thumb), enlarged fist during punches.
- **Faces**: anime eye catchlights, wider mouth with earlier teeth and more
  contrast, thicker and more expressive brows, seated hat.

### The whale (was: a featureless capsule)
- The mountain **surfaces**: a 1.15 s rise with a roll, expanding foam
  ellipse, spray plumes + foam mounds outside the flanks, expanding foam
  ring, blowhole spout timed after the breach.
- **A face on every flank** — big glossy eye, smile line, brow ridge — on the
  rise, close (punch) and friend variants.

### Direction & pipeline fixes
- Wider establishing/storm/arrival cameras so the ocean gets screen time;
  punch shot reframed to a punch-POV with a 3D impact flash + bolder manga
  speedlines.
- Fixed a race that could leave the PixiJS FX compositor renderer-less
  (lazy canvas creation + guarded init + clean retry).
- Removed the accidental "bokeh/dust" overlays that read as bubbles at sea.
- Sunset finishes with the sun dropping behind the island.

## Run
Open `index.html` (Chrome/Edge/Firefox, WebGL2). Press **▶ Play episode**.
The bundled episode is «نهنگِ طوفان» — 12 shots, Persian dialogue, 1:26.

Extra demos live in `demos/` (storm-whale · crimson-vow · neon-rain ·
sakura-classroom) — open them from the studio's demo gallery.

## Engine
Hybrid renderer (Three.js) + classic WebGL2 toon renderer fallback + software
rasterizer, GPU skinning, shadow mapping, per-surface art direction
(anime / ink / watercolor / …), time-domain Persian/English viseme lip-sync,
seeded natural blinking, gaze direction, KomaPhysics-free procedural ocean.
