# Three.js Pianist POV

**English** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

A 41-second piano performance seen through the pianist's eyes, in one continuous shot. A fingertip sets a miniature tree spinning. Watch it slow down as the hands move across the keyboard. It stops on the last chord, at 39.8 seconds.

## Preview

Use Node.js 20+ and a WebGL 2 browser. Run these commands from the project directory:

```sh
npm ci
npm start
```

Open [localhost:4173](http://127.0.0.1:4173/). Click the canvas or press Space to pause, resume, or replay. The preview plays the 3D scene in real time. The export adds motion blur, a trail of golden mist, and the bilingual opening title.

## Export a silent MP4

Install Google Chrome, FFmpeg with `libx264`, and Python 3.10+ on your machine. Use a Python virtual environment for the compositing dependencies. On macOS and Linux, use `python3` in place of `python` below.

```sh
python -m pip install -r requirements.txt
npm run render
```

The renderer starts its own local server. It renders 1,232 frames into `out/scene.mp4`, then composites the title into **`out/pianist-pov.mp4`** (1920 x 1080, 30 fps, 41.07 seconds, no audio track). Move both files out of `out/` before another run. To redo just the title, move the final MP4 and run `python scripts/title_star.py`.

## How the shot works

| File | What to look for |
| --- | --- |
| `src/scene.js` | Camera path, lacquer reflections, key travel, skin shading and fingertip contact shadows. |
| `assets/Pianist_Soft.glb` | The textured hand mesh. The scene builds the rig at runtime using `weights.bin` and the two `pose` files. Opening the GLB alone shows a static hand. |
| `src/tree.js`, `src/spin.mjs` | Procedural ornaments and the spin curve, from the initial push through friction and drag to rest. |
| `src/phone.js`, `src/player.js` | Phone geometry and the animated canvas texture on its display. |
| `scripts/render.js`, `scripts/title_star.py` | Frame capture in Chrome and the star-tracked title pass. |

To inspect a pose, open [frame mode](http://127.0.0.1:4173/?film=1&w=1920) and call `window.draw(301)` in the browser console. Frame numbers start at zero and end at 1231.

[Tutorials and downloads at Maobao AI](https://maobaoai.com)
