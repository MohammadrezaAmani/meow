# Studio internals and verification

## Runtime and project format

`index.html` contains an independent canvas-based 2D editor and a 3D engine. The 3D engine has scene evaluation, mesh and skin operations, material and style resolution, WebGL shading with a software fallback, camera evaluation, playback and an inspector. Changes that use the command system validate the updated production before creating an undo entry. Edition-specific caches and play state are distinct from the serialized production.

The portable KOMA v10 ZIP uses a DEFLATE-compressed `project.json` with 3D project data, a 2D document, playback settings and a table of embedded media. A shot’s optional `plates` map contains `background` and `foreground` entries. Each stores the image, its name, base placement and a sorted list of timed keys. Offsets are fractions of the frame. Scale starts at cover size. Base values apply before keyframing and the existing interpolation rules hold the first and last keyed values outside their interval. `groundVisible` controls the 3D floor in camera view. `roll` is an optional base and keyed camera value in degrees. Soundtrack tracks can store a role, pan from -1 to 1, and fade lengths in seconds.

Previous KOMA formats continue through the existing validators and migrations. Files without plates, camera roll or audio automation use the legacy defaults. The two supplied scenario archives are used for compatibility tests. Voice models are installed separately using the model manager. Generated and imported voice recordings are included in ZIPs. For offline use, install and activate the intended model before disconnecting. Browser and model support still varies.

The active session and view remain in the existing IndexedDB recovery store. Database version 3 adds two stores for checkpoint metadata and payloads. Switching away from an edited production creates a checkpoint, and a competing tab's displaced save moves into a checkpoint in the same transaction that writes the new active save. Checkpoints retain the complete 2D and 3D payload, but are specific to the browser profile and origin. Save ZIP is the portable backup.

## Authoring and exports

- Use director view to evaluate plates in the authored aspect ratio. A plate can be a painted background, a transparent foreground overlay or a matte painting combined with scene geometry. Orbits show the modeled environment for editing. JPEG, PNG and WebP imports are limited to 20 MiB and 16 megapixels per image.
- Place the playhead before opening the compositor. Position the plate and choose **Key at playhead**. Repeat at a second time to animate the offset, size or opacity. A plate covers the frame at scale 1. Smaller sizes expose the sky or the underlying image. Backgrounds are drawn in the sky pass. Foregrounds are drawn before titles and subtitles.
- Use cut cameras and camera keys for shots. Select the camera in the outliner, edit Roll and record a camera key. The preview camera remains independent from the export camera.
- Use **Soundtrack → Edit clip** to assign a role, set timing, pan and fades. Dialogue clips stay assigned to their own actors. The WAV master applies dynamics and music ducking. The stems ZIP contains only roles with audio and leaves master compression and ducking to the downstream mix.
- Use episode PNG batches for exact frames when the renderer cannot sustain real-time capture. Transparent PNG excludes the sky/background while keeping the foreground plate and scene geometry. It uses the software renderer. WebM is a time-based preview and reports skipped frames. A cancelled PNG batch can produce a partial ZIP with its exact frame range.

## Audit and regression mapping

| Priority | Observed issue and root cause | Change and regression evidence |
| --- | --- | --- |
| P0 | A new 3D project carried the previous 2D workspace and playhead. Both lived outside the replaced project object. | A new production resets both documents and playback position. Browser test creates, names, reloads and compares state. |
| P0 | Multiple tabs wrote one recovery key. Opening another production also superseded the old active recovery. | IndexedDB checkpoints cover project switches and retain displaced saves atomically. Two-tab and fresh-session browser tests check backing data. |
| P1 | The rolled camera field had no effect on the projection. | Camera evaluation and the camera gizmo use the rolled local up axis. The rendered-pixel regression checks change and undo. |
| P1 | The WebM catch-up loop rendered every overdue frame and could run beyond the scheduled sound. | Preview samples the clock and reports skipped frames. Exact PNG batches use fixed time steps. Browser checks read the resulting WebM, WAV and PNG sequence ZIP. |
| P1 | Offscreen batch renders reallocated the editor’s render buffers for each frame. | Batches reuse the target dimensions and restore the editor dimensions once. |
| P2 | 3D shots had no image plates. The soundtrack editor exposed timing and gain through sequential prompts. | Added two compositing passes and a soundtrack form. Browser checks cover plate import, keying, undo, render pixels, track import, mixing and archive round trips. |
| P3 | A stylesheet outside a style element became body text, expanding the 320px document to 640px. The hidden 2D editor also received global shortcuts. | Corrected the document structure and only route 2D keyboard shortcuts to the visible workspace. Chrome checks the eight viewport widths and a touch workflow. |

## Performance sample

The desktop headless Chrome 157 run used WebGL2 through SwiftShader on an Intel Core i9-13900K. On the fantasy demo, twelve 640×360 frame evaluations measured 265.5 ms median and 279.8 ms p95, including canvas readback/copy and viewport restoration. At 1366×768 the instrumented preview reported 11 FPS median across ten cadence samples. These measurements include software GPU emulation. The 30 FPS preview target was missed in this configuration and needs separate testing on hardware-accelerated desktops and physical mobile devices.

## Known limits

This milestone builds on the existing engine. The examples use short scenes, simplified rigs and synthetic voices. Japanese anime episode quality remains an artistic and engineering goal.

- The 3D timeline sequences shots. Season, episode and sequence nesting, a unified graph editor and richer track operations remain open.
- OBJ geometry and KOMA packs are supported. General GLTF/GLB, VRM, FBX, skeletal animation retargeting and advanced deformation interchange remain open.
- The compositor uses two screen-space image plates. Depth mattes, arbitrary layer stacks, defocus, motion blur and production render passes remain open.
- Surface styles, terrain, limited topology and sculpt editing, built-in rigs, and lip timing are inherited capabilities with partial coverage. Advanced facial topology, hair dynamics, motion authoring, lip alignment and environment construction need further development.
- Browser ZIPs and renders are in-memory. Frame ranges, decoded plate pixels and audio output have memory limits. Transitions, long-session memory stability, high-detail crowds and native mobile performance have yet to be verified.
- Automated checks cover the workflows listed here. Cross-browser parity, optional voice engines and other artist pipelines remain unverified.
