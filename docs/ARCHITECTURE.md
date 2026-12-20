# KOMA Studio architecture — v25

## Layer map

```
┌────────────────────────────────────────────────────────────────────┐
│ Application layer (unchanged data model since v7)                  │
│  project → assets → model definitions / parts · shots → actors,    │
│  cameras, lights · keyframes · actions/poses · undo history ·      │
│  project archives (.koma.zip) · voice studio · 2D workspace model  │
└───────────────┬───────────────────────────────────┬────────────────┘
                │ addDraw() draw list               │ layer stack
┌───────────────▼───────────────┐   ┌───────────────▼────────────────┐
│ 3D: KOMA3 hybrid backend      │   │ 2D: KOMA2P PixiJS 8 viewport   │
│ (Three.js r160, embedded)     │   │ (embedded) + classic Canvas2D  │
│  pooled meshes + cached       │   │  sprites for cached cels,      │
│  BufferGeometry               │   │  worlds, images; GPU grade;    │
│  GPU skinning (bone uniforms) │   │  GPU particles; scratch-raster │
│  GPU morph (delta attributes) │   │  for procedural characters;    │
│  KomaAnimeMaterial (ported    │   │  editor marks on an overlay    │
│  v24 anime shader, verbatim)  │   │  canvas; classic renderer is   │
│  shadow pass → depth RT + PCF │   │  the deterministic export path │
│  instancing for shared mats   │   │                                │
│  billboards (world-space 2D)  │   │                                │
└───────────────┬───────────────┘   └───────────────┬────────────────┘
                │ Three canvas (alpha)               │ Pixi canvas (alpha)
┌───────────────▼───────────────────────────────────▼────────────────┐
│ Hybrid compositor: 3D canvas → overlay canvas → Pixi FX canvas     │
│ (all GPU surfaces; export composites the same stack; screen-space   │
│ FX are deterministic functions of (seed, i, t) for bit-stable      │
│ paused frames and reproducible exports)                            │
└────────────────────────────────────────────────────────────────────┘
                ↕ fallback at any time
┌────────────────────────────────────────────────────────────────────┐
│ Classic renderer (v24 custom WebGL + software rasterizer)          │
│  selectable backend, A/B benchmark baseline, WebGL1 + CPU fallback │
└────────────────────────────────────────────────────────────────────┘
```

## Key v25 mechanisms

- **Draw-list adapter.** The application still calls `addDraw()` exactly as in
  v24. The hybrid backend keys pooled `THREE.Mesh` entries by
  `(objectId, partId, geoName, slot)` with per-frame duplicate detection, so
  the migration needed no changes to scene evaluation.
- **Geometry cache.** `GEO` entries map to cached `BufferGeometry`, rebuilt
  only when the entry identity or `rev` changes (in-place `dynamicGeo` updates
  bump `rev`). Unreferenced geometries are disposed.
- **Material recycle pool.** Materials are recycled by shader-variant key
  (skin bone-count × morph × outline × depth) instead of disposed — disposing
  evicts Three's compiled programs, and shot changes would otherwise trigger a
  recompile storm (the bug that originally wedged playback across cuts).
- **GPU skinning.** `skinMesh()` computes per-bone matrices `T[b] =
  inv(PM)·J[b]·bind[b]` on the CPU (cheap) and uploads them as `uBones`;
  vertices carry 4-influence `skinIndex/skinWeight` attributes. Zero-weight
  vertices point at an identity extra bone. The CPU path survives as
  `skinMeshCPU25` for picking/editing/software/OBJ export and is verified
  vertex-exact by a regression test.
- **GPU morph.** Morph deltas ride as `aMorph0..7` attributes; weights as
  uniforms; `KOMA_FLAT` computes flat normals from screen-space derivatives,
  matching the CPU `calcFlatNormals` output.
- **Camera bridge.** `camFor()` now also returns the projection matrix and
  view matrix separately; the backend assigns them to a `THREE.Camera` with
  auto-updates off, so Three renders through exactly the app's `vp`.
- **Viewport sync.** The app sizes stage canvases directly (resize/export);
  the backend re-syncs `renderer.setSize` whenever the internal viewport
  drifts from the buffer — the bug behind the original "zoomed-in crop".
- **Anime exposure.** `stateActor()` quantizes actor time to 24/12/8 steps
  per second when a shot sets `exposure`; cameras and subtitles sample
  continuous time.

## Verification hooks

`window.KomaCel` exposes the engine for the suites (`_skinCPU`, `_morph`,
`_morphCPU`, `_shot`, `_cmd`, `_GEO`, `_cvs`…), `window.KOMA3.debug()`
returns live backend internals (camera matrices, pooled/instanced counts,
renderer info), and `?selftest=1` / `?bench=N` run the suites headlessly.
