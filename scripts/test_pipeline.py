import json
import tempfile
import unittest
from pathlib import Path

import mido
import numpy as np
from inputs import load, normalize
from prepare import prepare


class Pipeline(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def test_tempo_and_pedal(self):
        song = mido.MidiFile(ticks_per_beat=480)
        track = song.add_track()
        track.extend(
            [
                mido.Message("note_on", note=51),
                mido.Message("control_change", control=64, value=127),
                mido.MetaMessage("set_tempo", tempo=1000000, time=480),
                mido.Message("note_off", note=51, time=480),
                mido.Message("control_change", control=64, value=0, time=240),
            ]
        )
        path = self.root / "example.mid"
        song.save(path)
        data = load(path)
        self.assertAlmostEqual(data["notes"][0]["duration"], 1.5)
        self.assertAlmostEqual(data["pedals"][-1]["t"], 2)
        prepare(path, self.root / "job", 24)
        scene = json.loads((self.root / "job/scene.json").read_text())
        self.assertFalse(scene["motion"][36])
        self.assertEqual(scene["motion"][35], [[51, 0.74]])

    def test_score(self):
        from music21 import chord, note, stream, tempo

        part = stream.Part()
        part.append(tempo.MetronomeMark(number=80))
        part.append(note.Note(55))
        part.append(chord.Chord([64, 67]))
        path = part.write("musicxml", fp=self.root / "study.musicxml")
        data = load(path)
        self.assertEqual([n["key"] for n in data["notes"]], [55, 64, 67])
        self.assertAlmostEqual(data["notes"][1]["t"], 0.75)
        prepare(path, self.root / "job")

    def test_hold(self):
        path = self.root / "input.json"
        job = self.root / "job"
        path.write_text(
            json.dumps(
                {
                    "notes": [
                        {"t": 0, "key": 60, "duration": 1, "digit": 1},
                        {"t": 0.3, "key": 64, "duration": 0.35},
                        {"t": 0.75, "key": 69, "duration": 0.25},
                    ]
                }
            )
        )
        prepare(path, job)
        report = json.loads((job / "qa.json").read_text())
        self.assertEqual(report["hands"][0]["contact_frames"], 0)
        pads = np.fromfile(job / "pad1.bin", "<f4").reshape(-1, 5, 3)
        self.assertEqual(len(pads), report["frames"])
        frames = json.loads((job / "scene.json").read_text())["motion"]
        depth = np.array([dict(row)[60] for row in frames[:30]])
        self.assertLess(depth[0], depth[1])
        self.assertAlmostEqual(depth.max(), 0.88)
        self.assertLess(np.max(abs(pads[:30, 0, 2] + depth)), 0.12)
        self.assertLess(np.max(abs(pads[:30, 0, 0])), 1)
        self.assertNotEqual(
            (job / "pose0.bin").read_bytes(), (job / "pose1.bin").read_bytes()
        )
        with self.assertRaises(FileExistsError):
            prepare(path, job)

    def test_impossible(self):
        for keys in [[20], [109], [61, 61], [60, 84], list(range(60, 66))]:
            with self.subTest(keys=keys), self.assertRaises(ValueError):
                data = {"notes": [{"t": 0, "key": k, "duration": 1} for k in keys]}
                notes, _ = normalize(data, 30, 60)
                from plan import choose
                from rig import X

                choose([dict(n, x=X[n["key"]]) for n in notes], 1, 30)


if __name__ == "__main__":
    unittest.main()
