# Three.js Pianist POV

English · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

Turn a piano part into a first-person performance. This Codex skill and standalone CLI plan the fingering, animate two hands and 88 keys, and render a continuous shot in Chrome with Three.js. The hand mesh and skin weights are included.

![A chord in the included study, with the optional spinning tree](examples/preview.jpg)

## Try it

For Codex, place this repository at `~/.codex/skills/threejs-pianist-pov-skill` with [SKILL.md](SKILL.md) at its root. Start a new session and ask:

> Use $threejs-pianist-pov-skill to render my attached piano MIDI at 1080p. Check the fingerings and show me any questionable frames.

For the CLI, use Python 3.12 in an activated virtual environment, Node.js 20+, Chrome with WebGL2, FFmpeg with libx264 and ffprobe. Run from the repository root:

```sh
python -m pip install -r requirements.txt
npm ci --include=dev --ignore-scripts
python scripts/prepare.py examples/study.json out/study --tree
node scripts/render.js out/study 1920
```

Open `out/study/pianist-pov.mp4`. For a live preview, run `npm start -- out/study`, open the printed local URL and click or press Space to pause. Give each new take its own output directory. Run `python scripts/test_pipeline.py` for regression tests.

## Your own performance

```sh
python scripts/prepare.py part.mid out/take1 --fps 30 --split 60
node scripts/render.js out/take1 1920
```

Use a piano-only MIDI, uncompressed partwise MusicXML or [event JSON](references/score.md). Notes below the split go left by default. Override `hand` and `digit` per note in JSON. The tree is optional: `--tree` starts it in motion and stops it at the last attack.

For a recording, extract and check the estimated notes **before** rendering:

```sh
python scripts/prepare.py piano.wav out/draft --extract
python scripts/prepare.py out/draft/input.json out/take2
node scripts/render.js out/take2 1920 piano.wav
```

MP3/WAV transcription uses Spotify Basic Pitch locally. Mixed audio and pedal tails may produce extra notes. PDF and sheet images require [prior transcription](references/score.md); no optical recognition engine is bundled. Export is silent unless you supply synchronized audio. The renderer does not synthesize MIDI.

Inspect `contacts.json` for finger assignments and `qa.json` for possible misses or close wrists. Crossed hands, rapid leaps and dense chords need visual review. The solver rejects more than five simultaneous notes or spans over 17 cm per hand. The GLB supplies the mesh; `weights.bin` and the generated poses drive it at runtime.
