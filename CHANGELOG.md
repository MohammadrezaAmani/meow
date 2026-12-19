# Changelog

## v24

- Added shot background and foreground plates with embedded PNG, JPEG and WebP, keyframed placement and opacity, and authored ground visibility.
- Added three original downloadable demo productions and a browser project library with independent checkpoints.
- Made new productions start with a clean 2D document and playhead. Added atomic checkpoint preservation when one browser tab supersedes another tab’s autosave.
- Added animatable camera roll and exposed transparent PNG rendering.
- Added soundtrack roles, stereo pan, fades, a stereo 48 kHz WAV master and separate WAV stems.
- Reused render surface dimensions between frame-batch frames. WebM preview now skips overdue frames on the audio clock and reports the number skipped.
- Fixed raw stylesheet text causing horizontal overflow and stopped the hidden 2D editor from handling 3D keyboard input.
- Added real Chrome regression coverage, sample renders and a performance measurement.
