# Phase Zero audit — v23 baseline (conducted in a real browser)

Method: the deployed application was loaded in headless Chromium via
agent-browser at desktop and mobile viewports; the uploaded 36-shot fan
production was imported through the real UI; workflows were driven through
real clicks/inputs; screenshots were inspected; engine internals were probed
through the public `KomaCel` API. Every issue below lists root cause, fix
status in v24, and how it is now guarded.

## P1

| Issue | Reproduction | Root cause | v24 status |
| --- | --- | --- | --- |
| Black viewport after project import while paused | Import any `.koma.zip` → viewport stays black until an interaction; stats show draws executing and `toDataURL` proves the framebuffer has content | Canvas drawing-buffer resize + single-draw schedule; some compositors drop the first presented frame after a buffer resize | **Fixed** — present-keepalive burst after `resize()`/`loadProject()`; verified by import→screenshot without interaction |
| `primSphere` emits degenerate faces | `meshOps.primSphere(.5,10,7)` → 10 zero-area faces (south pole fan duplicates the collapsed pole ring) | Pole fan added a pole vertex + fan on top of a ring that already collapses to the pole; the cap was already closed by the quad row | **Fixed** — redundant fan removed; regression test guards face counts and OBJ round-trip geometry |
| Fake UI control: hair "Highlights" color | Set Highlights on any character — no visual change | `hairHi` stored in schema and editable in UI, never consumed by any shader | **Fixed** — `uHairHi` uniform + per-lock sheen band applied after the art pass; visible on base-body and authored characters |

## P2

| Issue | Root cause | v24 status |
| --- | --- | --- |
| Sky banding (visible tonal steps) | Sky shader dithered only when the art profile's grain field was non-zero; the default anime profile has grain = 0 | **Fixed** — constant ordered dither always applied |
| Primitive vegetation ("blob" trees, cone grass) | Tree = cylinder + 4 spheres; grass = single cone | **Upgraded** — 7-lobe canopy with id-seeded variation, tapered trunk + branches, shaded under-mass; 3-blade grass tufts; deterministic |
| Raw floats in inspector (`-1.2000000000000002` overflowing inputs) | Values bound with full precision | **Fixed** — display rounded to 3 decimals, data untouched |
| Page-level horizontal panning under the 3D studio on narrow screens | Legacy 2D shell enforces `min-width: 830px` below 760px; the fixed 3D overlay sits on top while the page scrolls | **Fixed** — `overflow: clip` on the shell while the studio is visible (MutationObserver-synced class); 8-viewport verification passes |
| No in-app regression/benchmark harness | — | **Added** — 29-test engine suite, 20-test integration suite, benchmark mode, all wired into the UI (command palette) |
| Letterboxed dead space / detached zoom buttons on non-16:9 viewports | Intentional master-aspect letterboxing (composition must not change with viewport) — kept; margins improved by the narrow-screen fix | **Kept by design**, documented |

## P3

| Issue | v24 status |
| --- | --- |
| Shot chips / status texts truncated at narrow widths | Partially addressed by the narrow-screen layout; remaining truncation documented in LIMITATIONS |
| Camera bar shows chapter name next to shot counter | Kept (it is the chapter label); documented |
| Hint bar overlaps scene content in watch mode | Not changed in this pass; documented |

## Verified-working baseline (no regression)

Session autosave/restore across reloads; import/export of the 36-shot
`koma-studio-v10` archive with embedded audio and Persian subtitles; watch
mode playback with camera cuts; undo/redo semantics (snapshot swap — reference
invalidation documented); per-character voice assignment guards; OBJ import
through the app's file handler; deterministic paused rendering.
