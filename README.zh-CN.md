# Three.js Pianist POV

[English](README.md) · [日本語](README.ja.md) · **简体中文**

透过小女孩的眼睛，看她一镜到底弹完这 41 秒。她用指尖拨动小圣诞树，双手移向琴键。小树越转越慢，直到第 39.8 秒，最后一个和弦落下，它也刚好停住。

## 在浏览器中预览

准备好 Node.js 20 或更高版本，以及支持 WebGL 2 的浏览器。在项目根目录运行：

```sh
npm ci
npm start
```

打开[本地预览](http://127.0.0.1:4173/) 即可自动播放。点击画面或按空格键可暂停、继续，播放结束后用同样的操作重播。

浏览器实时显示三维场景。导出时还会加上小树旋转的运动模糊、从树顶星星飘出的金色薄雾和中英文片名。

## 导出无声 MP4

先安装 Google Chrome、支持 `libx264` 的 FFmpeg 和 Python 3.10 或更高版本。建议用 Python 虚拟环境安装合成所需的依赖。在 macOS 和 Linux 上，请将下面的 `python` 换成 `python3`。

```sh
python -m pip install -r requirements.txt
npm run render
```

导出脚本会自行启动本地服务，先把 1,232 帧画面渲染为 `out/scene.mp4`，再合成片头，生成 **`out/pianist-pov.mp4`**。成片为 1920 × 1080、30 fps，时长约 41.07 秒，不含音轨。

再次导出前，请先将两个 MP4 移出 `out/` 目录。如果只想调整片头，保留 `out/scene.mp4`，移走成片后运行 `python scripts/title_star.py` 即可。

## 场景是怎么做的

| 文件 | 可以从这里了解什么 |
| --- | --- |
| `src/scene.js` | 第一人称视线移动、琴身漆面倒影、琴键下沉、皮肤着色和指尖接触阴影。 |
| `assets/Pianist_Soft.glb` | 带贴图的手部模型。场景在运行时结合 `weights.bin` 和左右手的 `pose` 文件驱动骨骼，单独打开 GLB 看到的是静态手模。 |
| `src/tree.js`、`src/spin.mjs` | 如何生成树上的装饰，以及小树被拨动后，如何在摩擦和空气阻力的作用下逐渐停稳。 |
| `src/phone.js`、`src/player.js` | 手机建模，以及如何用 Canvas 绘制动态播放器界面。 |
| `scripts/render.js`、`scripts/title_star.py` | 如何用 Chrome 逐帧渲染，再让片头特效跟随树顶星星移动。 |

想看清某一帧的手势，可以打开[逐帧模式](http://127.0.0.1:4173/?film=1&w=1920)，在浏览器开发者控制台执行 `window.draw(301)`。帧号从 0 到 1231。

[制作教程和资源下载：Maobao AI](https://maobaoai.com)
