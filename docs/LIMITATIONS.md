# Honest limitations — v26

## Anime frame release

- **Asset quality is the remaining gap.** Characters and environment props
  are still stylized low-poly primitives. v26 directs around them (closer
  framing, silhouettes, strong FX and grade) rather than replacing them —
  wide establishing shots remain the weakest frame type (~4/10 in VLM
  review), while directed close-ups and impact frames reach 6–7/10.
- **Clouds are screen-space.** The cloud field is computed in sky-quad
  coordinates, not world space, so extreme camera pitches can shift the
  cloud-to-horizon relationship; it is stable for normal shot cameras.
- **Sun glow needs the sun in frame.** The glow is a sky pass; it does not
  light the scene (that is the sun light's job) and is clipped when the sun
  is behind the camera.
- **The `impact` FX flash pulses continuously** while the layer is visible;
  the demos confine it to a 0.5 s cut. There is no per-layer time window yet.
- **Exposure stepping applies to actor state only** (unchanged from v25).

# Known limitations (honest inventory)

What is genuinely implemented vs. partial, as of v24. Nothing on this list is
mocked or fake — the gaps are gaps, not illusions of features.

## Rendering

- **Line art** is ink-based (colored, art-directed, with in-shader crease
  detection on WebGL2 via screen-space derivatives). It is not yet a full
  edge-buffer system: no per-material line-width curves, no selective line
  masks, no temporal line stabilizer beyond deterministic evaluation.
- **Compositor**: the art-direction system covers cel bands, ink, hatching,
  watercolor wash, paper, grain, contrast/saturation, and vignette-like edge
  ink. There is no depth-of-field pass, no motion blur, no bloom, no speed-line
  pass yet.
- **Water** is an animated plane with normal perturbation and transparency —
  no foam, no shore blending, no reflections.
- **Skies** are gradient + noise washes; no volumetric clouds, weather is
  limited to fog.

## Characters

- Base bodies are parametric (proportions, 5 hair silhouettes, 3 outfits,
  expression map, gaze, blink). Eyelids are a blink-scale of the eye quad,
  not articulated lid geometry; no eyelash line geometry, no teeth/tongue
  modeling (mouth interior is a shaded almond with a hint of lips).
- Anime hair is cap + bang locks + sheen band. No strand-level grooming, no
  hair simulation or collision.

## Animation

- Gait clips (idle/walk/run) are procedural with foot planting and arm swing;
  there is no graph editor for per-key bezier handles (camera/art keys have
  smooth/linear/hold), no animation layering or retargeting UI, and no motion
  capture import.

## Voice

- TTS generation depends on available engines: the browser's built-in speech
  synthesis works everywhere but is basic; higher-quality Kokoro/Piper-class
  models must be user-installed from the TTS Models panel (the app manages
  download, validation, activation, and caching — but ships no models).
  In the sandboxed verification environment no TTS voices are installed, so
  generation itself was not exercised; assignment, isolation guards, and
  envelope-based lip-sync with imported audio were.

## Persistence

- Autosave/recovery is IndexedDB-based with a single recovery slot per
  identity; there is versioned epoch guarding but no user-visible version
  history browser yet.

## UI

- Narrow screens: the 3D studio now fills the viewport with drawer panels
  (no page panning), but the tool stack is dense and some touch targets are
  tight; a purpose-built mobile layout (bottom sheets, pinch gestures beyond
  orbit/zoom) is not implemented.
- The 2D workspace below ~830px still uses a wide-scroll layout.

## Performance

- Verified smooth in software GL at small resolutions and by construction on
  GPU hardware; no on-device GPU profiling was possible in this environment
  (headless Chromium without GPU). The adaptive quality system and the
  deterministic frame-by-frame final renderer are the safety nets.

## Verification scope

- Real-browser screenshots were inspected for every workflow above, but no
  automated visual-difference regression (per-pixel baselines) exists yet —
  the render determinism test is the current guard.
