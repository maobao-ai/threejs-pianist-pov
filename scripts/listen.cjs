// Local inference only. Use the graph shipped in the pinned npm package.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const tf = require("@tensorflow/tfjs");
const {
  BasicPitch,
  outputToNotesPoly,
  noteFramesToTime,
} = require("@spotify/basic-pitch");
async function transcribe(file) {
  const dir = path.join(
    __dirname,
    "../node_modules/@spotify/basic-pitch/model",
  );
  const { modelTopology, weightsManifest } = JSON.parse(
    fs.readFileSync(path.join(dir, "model.json")),
  );
  const buf = Buffer.concat(
    weightsManifest.flatMap((g) =>
      g.paths.map((p) => fs.readFileSync(path.join(dir, p))),
    ),
  );
  const model = tf.loadGraphModel(
    tf.io.fromMemory({
      modelTopology,
      weightSpecs: weightsManifest.flatMap((g) => g.weights),
      weightData: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length),
    }),
  );
  const audio = execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-v",
      "error",
      "-protocol_whitelist",
      "file,pipe",
      "-i",
      file,
      "-vn",
      "-ac",
      "1",
      "-ar",
      "22050",
      "-f",
      "f32le",
      "pipe:1",
    ],
    { maxBuffer: 22050 * 4 * 600 },
  );
  const pcm = new Float32Array(
    audio.buffer.slice(audio.byteOffset, audio.byteOffset + audio.length),
  );
  const frames = [],
    onsets = [];
  await new BasicPitch(model).evaluateModel(
    pcm,
    (f, o) => {
      frames.push(...f);
      onsets.push(...o);
    },
    () => {},
  );
  const events = noteFramesToTime(
    outputToNotesPoly(frames, onsets, 0.42, 0.3, 7, true, null, null, false),
  );
  const notes = events
    .map((n) => ({
      t: Math.max(0, n.startTimeSeconds),
      duration: n.durationSeconds,
      key: n.pitchMidi,
      velocity: Math.max(1, Math.min(127, Math.round(n.amplitude * 127))),
    }))
    .sort((a, b) => a.t - b.t);
  process.stdout.write(
    JSON.stringify({ estimated: true, duration: pcm.length / 22050, notes }),
  );
}
transcribe(process.argv[2]).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
