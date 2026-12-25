import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.js';

const python = process.platform === 'win32' ? 'python' : 'python3';
const output = 'out/scene.mp4';
const frames = 1232;
mkdirSync('out', { recursive: true });
if (existsSync(output) || existsSync('out/pianist-pov.mp4')) {
  throw new Error('Move the previous MP4 files out of out/ before rendering again.');
}
execFileSync(python, ['-c', 'import cv2, numpy']);
execFileSync('ffmpeg', ['-version']);

const server = serve();
await once(server, 'listening');
let browser, encoder;
try {
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'];
  if (process.platform === 'win32') args.push('--use-angle=d3d11');
  browser = await chromium.launch({channel: 'chrome', headless: true, args});
  const page = await browser.newPage({viewport: {width: 1280, height: 720}});
  page.on('pageerror', err => console.error(err));
  await page.goto(`http://127.0.0.1:${server.address().port}/?film=1&w=1920&hand=C`);
  await page.waitForFunction(() => window.ready, null, {timeout: 90000});

  // The title pass copies the tail starting at a closed GOP on frame 500.
  encoder = spawn('ffmpeg', [
    '-nostdin', '-v', 'error', '-n', '-f', 'image2pipe', '-framerate', '30',
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-threads', '9',
    '-preset', 'fast', '-crf', '15', '-pix_fmt', 'yuv420p', '-g', '250',
    '-force_key_frames', 'expr:eq(n,500)', '-movflags', '+faststart', output
  ], {stdio: ['pipe', 'inherit', 'inherit']});
  const done = once(encoder, 'close');
  let pipeError;
  encoder.stdin.on('error', err => { pipeError = err; });
  await page.exposeFunction('saveImage', async jpeg => {
    if (pipeError) throw pipeError;
    if (!encoder.stdin.write(Buffer.from(jpeg, 'base64'))) await once(encoder.stdin, 'drain');
  });
  for (let start = 0; start < frames; start += 40) {
    const end = Math.min(frames, start + 40);
    await page.evaluate(async ([start, end]) => {
      for (let f = start; f < end; f++) {
        await window.saveImage(window.draw(f).toDataURL('image/jpeg', .977).split(',')[1]);
      }
    }, [start, end]);
    console.log(`${end}/${frames}`);
  }
  encoder.stdin.end();
  if ((await done)[0] !== 0) throw new Error('FFmpeg encoding failed');
} finally {
  encoder?.stdin.destroy();
  await browser?.close();
  server.close();
}
execFileSync(python, ['scripts/title_star.py'], {stdio: 'inherit'});
console.log('Finished: out/pianist-pov.mp4');
