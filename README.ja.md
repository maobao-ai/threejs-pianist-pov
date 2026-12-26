# Three.js ピアノ演奏者の視点

[English](README.md) · 日本語 · [简体中文](README.zh-CN.md)

ピアノの演奏データから、奏者の目線でワンカットの MP4 を作る Codex スキルです。CLI 単体でも使えます。曲ごとに運指を計算し、両手と 88 鍵、指先の影やピアノの反射を Three.js で描画します。手の GLB とスキニング用ウェイトを同梱しています。

![サンプルの最後の和音。回転するツリーはオプションです](examples/preview.jpg)

## Codex で使う

リポジトリを `~/.codex/skills/threejs-pianist-pov-skill` に置き、直下に [SKILL.md](SKILL.md) があることを確認します。新しいセッションでファイルを添付し、次のように依頼します。

> $threejs-pianist-pov-skill を使って、添付したピアノ MIDI を奏者視点の 1080p MP4 にしてください。運指を確認し、不自然なフレームを教えてください。

## CLI で試す

Python 3.12 の仮想環境を有効にし、Node.js 20 以上、WebGL2 対応の Chrome、libx264 を含む FFmpeg と ffprobe を用意します。リポジトリ直下で実行してください。

```sh
python -m pip install -r requirements.txt
npm ci --include=dev --ignore-scripts
python scripts/prepare.py examples/study.json out/study --tree
node scripts/render.js out/study 1920
```

出力は `out/study/pianist-pov.mp4` です。`npm start -- out/study` で表示されるローカル URL を開くと、クリックまたはスペースキーで再生と一時停止を切り替えられます。テイクごとに新しい出力先を指定してください。テストは `python scripts/test_pipeline.py` で実行できます。

## 自分の演奏を使う

```sh
python scripts/prepare.py part.mid out/take1 --fps 30 --split 60
node scripts/render.js out/take1 1920
```

ピアノ用 MIDI、非圧縮の partwise MusicXML、[音符 JSON](references/score.md) を読み込めます。初期設定では MIDI 60 未満が左手です。JSON では音ごとに `hand`（L/R）と `digit`（親指が 1、小指が 5）を指定できます。`--tree` を付けると、冒頭から回っているツリーが最後の打鍵で止まります。

MP3 と WAV は Spotify Basic Pitch でローカル採譜します。最初のコマンドで作った `out/draft/input.json` を確認してから、残りを実行します。

```sh
python scripts/prepare.py piano.wav out/draft --extract
python scripts/prepare.py out/draft/input.json out/take2
node scripts/render.js out/take2 1920 piano.wav
```

歌声や残響は誤認識の原因になります。PDF や楽譜画像は事前に採譜・校正して MusicXML または JSON に変換してください。画像認識エンジンは同梱していません。同期済みの録音を指定しない場合、動画は無音です。MIDI の音源合成は行いません。

運指は `contacts.json`、打鍵位置や手首の接近に関する警告は `qa.json` で確認できます。片手で同時に 6 音以上、または幅が 17 cm を超える場合はエラーになります。手の交差、速い跳躍、密集した和音は目視でも確認してください。GLB はメッシュで、動かすには `weights.bin` と生成したポーズが必要です。
