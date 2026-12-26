# Three.js 第一人称钢琴演奏

[English](README.md) · [日本語](README.ja.md) · 简体中文

给一段钢琴演奏，生成第一人称、一镜到底的 MP4。这个 Codex Skill 也可以独立运行：它根据新曲目规划指法，驱动双手和 88 个琴键，在 Chrome 中用 Three.js 渲染灯光、指腹阴影与琴盖倒影。仓库包含手部 GLB 和配套蒙皮权重。

![示例练习的末和弦，开启可选的旋转树](examples/preview.jpg)

## 用 Codex 创作

把整个仓库放到 `~/.codex/skills/threejs-pianist-pov-skill`，确保 [SKILL.md](SKILL.md) 位于该目录第一层。新开会话，附上文件，例如：

> 用 $threejs-pianist-pov-skill 把我上传的钢琴 MIDI 做成第一人称演奏，导出 1080p MP4。检查指法，把可能穿键的帧列给我。

## 命令行快速体验

准备已激活的 Python 3.12 虚拟环境、Node.js 20+、支持 WebGL2 的 Chrome、带 libx264 的 FFmpeg 和 ffprobe。在仓库根目录运行：

```sh
python -m pip install -r requirements.txt
npm ci --include=dev --ignore-scripts
python scripts/prepare.py examples/study.json out/study --tree
node scripts/render.js out/study 1920
```

成片在 `out/study/pianist-pov.mp4`。运行 `npm start -- out/study`，打开终端显示的本地地址，点击画面或按空格可暂停和继续。每个版本请使用新输出目录。回归测试：`python scripts/test_pipeline.py`。

## 换成自己的素材

```sh
python scripts/prepare.py part.mid out/take1 --fps 30 --split 60
node scripts/render.js out/take1 1920
```

可直接输入钢琴 MIDI、未压缩的 partwise MusicXML 或[音符 JSON](references/score.md)。默认低于 60 的音归左手，可在 JSON 里逐音指定 `hand`（L/R）和 `digit`（1 为拇指，5 为小指）。默认不显示树；加 `--tree` 时，树从开场旋转，减速至最后一次落键停住。

MP3、WAV 先用本地 Spotify Basic Pitch 转录，校对 `out/draft/input.json` 后再运行后两条命令：

```sh
python scripts/prepare.py piano.wav out/draft --extract
python scripts/prepare.py out/draft/input.json out/take2
node scripts/render.js out/take2 1920 piano.wav
```

混音、人声和踏板余音可能造成误识别。PDF、乐谱图片需先识谱、校对，再转成 MusicXML 或 JSON，未内置自动识谱引擎。渲染时可附加已对齐的录音；不传录音则输出静音视频，不会自动合成 MIDI 音色。

`contacts.json` 记录每个音的手指与时间，`qa.json` 标出疑似触键偏差和手腕过近的帧。单手同时超过五音或跨度超过 17 厘米会报错。交叉手、快速跳跃和密集和弦仍需目视检查。GLB 是网格，运行时需要 `weights.bin` 和生成的骨骼姿态共同驱动。
