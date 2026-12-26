# Preparing a performance

`python scripts/prepare.py INPUT DRAFT --extract` writes an editable `DRAFT/input.json` without solving hands. The result is not an accuracy certificate. Work on a copy. For example:

```json
{
  "duration": 1.5,
  "notes": [
    {"t": 0.15, "duration": 0.7, "key": 50, "hand": "L", "digit": 4},
    {"t": 0.15, "duration": 0.3, "key": 64, "velocity": 80, "hand": "R"}
  ]
}
```

`t` is the onset in seconds from zero. Note `duration` ends when the finger releases, not when a pedal tail decays. `key` is MIDI 21–108. Optional `hand` is L/R; `digit` is 1 (thumb) to 5 (little finger) on either hand. An omitted digit is solved automatically. `velocity` is 1–127 (default 72). Top-level `duration` sets a minimum timeline before the 0.35 s release tail. MIDI CC64 events stay in `pedals`, not the key animation. Event start/stop frames use zero-based, half-open intervals. The tree stops at the last onset, not the last release.

## Paper scores and images

1. Inspect only the supplied pages, in order, at readable resolution. For PDF use a local PDF viewer or rasterizer. If an optical music recognition tool is already available, export uncompressed MusicXML. Otherwise read clear short passages visually into event JSON. There is no bundled OMR engine.
2. Check both staves, clefs, accidentals, key changes, pickup bars, ties, rests, tuplets, simultaneous voices, repeats and alternate endings. Map beat lengths to seconds using the marked tempo changes. For missing tempo, choose and disclose a provisional tempo or request the desired speed. Do not invent obscured notes.
3. Compare durations per measure and pitches against each page. Keep printed hand/finger indications as explicit overrides in JSON. Inspect MusicXML repeat expansion and ties; grace notes may require explicit durations. For a matching recording, align the events to the recorded attacks before rendering.

## Hard passages

The default hand split is by pitch, not staff or channel. Assign `hand` manually when voices cross the split. Check simultaneous voices and overlapping holds before adding `digit`. Five concurrent contacts and 17 cm span are the single-hand limits; physical feasibility within them is not guaranteed. Use 60 fps for rapid repeats. The solver reserves one visible release frame between repeated attacks. Split jobs longer than 10 minutes. For an impossible arrangement report the time and ask before simplifying it.

The contact test compares the estimated finger pad with the intended key surface. It flags vertical error over 1.2 mm and possible edge contacts. `contact_frames` counts finger-frames, not distinct frames. `close_wrists` is a horizontal proximity warning, not a collision detector. Hidden geometry, fast transitions, fingering choices and transcription need visual or musical review.
