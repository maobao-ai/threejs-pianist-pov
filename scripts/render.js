import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync, renameSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { serve } from "./serve.js";

const [job = "out/study", size = "1920", audio] = process.argv.slice(2);
const width = Number(size);
if (!Number.isInteger(width) || width % 32 || width < 320 || width > 3840)
  throw Error("Width must be 320..3840 in steps of 32");
const { frames, fps } = JSON.parse(readFileSync(resolve(job, "qa.json")));
const output = resolve(job, "pianist-pov.mp4"),
  temp = resolve(job, "encoding.mp4");
if (existsSync(output) || existsSync(temp))
  throw Error("Use a fresh job folder.");
const soundtrack = audio
  ? [
      "-protocol_whitelist",
      "file,pipe",
      "-i",
      resolve(audio),
      "-map",
      "0:v",
      "-map",
      "1:a:0",
      "-af",
      "apad",
      "-shortest",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
    ]
  : ["-an"];
execFileSync("ffmpeg", ["-version"]);

const server = serve(job);
await once(server, "listening");
let browser, encoder;
try {
  const args = [
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--disable-background-timer-throttling",
  ];
  if (process.platform === "win32") args.push("--use-angle=d3d11");
  browser = await chromium.launch({ channel: "chrome", headless: true, args });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.on("pageerror", (err) => console.error(err));
  await page.goto(
    `http://127.0.0.1:${server.address().port}/?film=1&w=${width}`,
  );
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 });

  encoder = spawn(
    "ffmpeg",
    [
      "-nostdin",
      "-v",
      "error",
      "-n",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-vcodec",
      "mjpeg",
      "-i",
      "pipe:0",
      ...soundtrack,
      "-c:v",
      "libx264",
      "-threads",
      "9",
      "-preset",
      "fast",
      "-crf",
      "15",
      "-pix_fmt",
      "yuv420p",
      "-g",
      "250",
      "-movflags",
      "+faststart",
      temp,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(encoder, "close");
  let pipeError;
  encoder.stdin.on("error", (err) => {
    pipeError = err;
  });
  await page.exposeFunction("saveImage", async (jpeg) => {
    if (pipeError) throw pipeError;
    if (!encoder.stdin.write(Buffer.from(jpeg, "base64")))
      await once(encoder.stdin, "drain");
  });
  for (let start = 0; start < frames; start += 40) {
    const end = Math.min(frames, start + 40);
    await page.evaluate(
      async ([start, end]) => {
        for (let f = start; f < end; f++) {
          await window.saveImage(
            window.draw(f).toDataURL("image/jpeg", 0.977).split(",")[1],
          );
        }
      },
      [start, end],
    );
    console.log(`${end}/${frames}`);
  }
  encoder.stdin.end();
  if ((await done)[0] !== 0) throw new Error("FFmpeg encoding failed");
  renameSync(temp, output);
} finally {
  encoder?.stdin.destroy();
  await browser?.close();
  server.close();
}
console.log("Finished:", output);
