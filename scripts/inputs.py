"""Normalize supplied performances. Time is in seconds, MIDI key numbers are integers."""

import json
import math
import subprocess
from pathlib import Path


def midi(path):
    import mido

    song = mido.MidiFile(path)
    if song.type == 2 or song.ticks_per_beat <= 0:
        raise ValueError("Use type 0/1 MIDI with metrical timing")
    notes = []
    pedals = []
    live = {}
    t = 0
    for msg in song:
        t += msg.time
        if msg.type == "control_change" and msg.control == 64:
            pedals.append({"t": t, "channel": msg.channel, "value": msg.value})
        if msg.type not in ("note_on", "note_off"):
            continue
        ident = (msg.channel, msg.note)
        if msg.type == "note_on" and msg.velocity:
            if ident in live:
                raise ValueError(f"Overlapping note {msg.note} at {t:.3f}s")
            live[ident] = {
                "t": t,
                "key": msg.note,
                "velocity": msg.velocity,
                "channel": msg.channel,
            }
        elif ident in live:
            n = live.pop(ident)
            n["duration"] = t - n["t"]
            notes.append(n)
    if live:
        raise ValueError("MIDI has notes without a release")
    return {"notes": notes, "pedals": pedals, "duration": t}


def musicxml(path):
    from defusedxml import ElementTree
    from music21 import converter

    data = path.read_bytes()
    if ElementTree.fromstring(data).tag != "score-partwise":
        raise ValueError("Use uncompressed partwise MusicXML")
    score = converter.parseData(data.decode("utf-8-sig"), format="musicxml")
    score = score.expandRepeats().stripTies()
    result = []
    for event in score.flatten().secondsMap:
        obj = event["element"]
        if not (getattr(obj, "isNote", False) or getattr(obj, "isChord", False)):
            continue
        for p in obj.pitches:
            if p.ps != p.midi:
                raise ValueError(f"Unsupported pitch: {p}")
            result.append(
                {
                    "t": event["offsetSeconds"],
                    "duration": event["durationSeconds"],
                    "key": p.midi,
                    "velocity": obj.volume.velocity or 72,
                }
            )
    return {"notes": result}


def load(path):
    ext = path.suffix.lower()
    if ext == ".json":
        return json.loads(path.read_text(encoding="utf-8-sig"))
    if ext in (".mid", ".midi"):
        return midi(path)
    if ext in (".musicxml", ".xml"):
        return musicxml(path)
    if ext in (".mp3", ".wav"):
        return json.loads(
            subprocess.check_output(
                [
                    "node",
                    str(Path(__file__).with_name("listen.cjs")),
                    str(path.resolve()),
                ]
            )
        )
    raise ValueError(
        "For PDF/images, first follow references/score.md to produce checked MusicXML or JSON."
    )


def normalize(data, fps, split):
    notes = []
    last = {}
    for raw in data["notes"]:
        n = raw.copy()
        k = n["key"]
        t = n["t"]
        d = n["duration"]
        if type(k) != int or not 21 <= k <= 108:
            raise ValueError(f"Outside 88 keys: {k}")
        if not math.isfinite(t + d) or d <= 0 or t < 0:
            raise ValueError(f"Invalid timing: {n}")
        n.setdefault("velocity", 72)
        n.setdefault("hand", "L" if k < split else "R")
        if (
            n["hand"] not in ("L", "R")
            or n.get("digit", 1) not in range(1, 6)
            or not 1 <= n["velocity"] <= 127
        ):
            raise ValueError(f"Invalid hand, digit or velocity: {n}")
        n["start"] = round(t * fps)
        n["stop"] = max(n["start"] + 1, round((t + d) * fps))
        notes.append(n)
    if not notes:
        raise ValueError("No notes identified. Check the source before continuing.")
    notes.sort(key=lambda n: (n["start"], n["key"]))
    for n in notes:
        prev = last.get(n["key"])
        if prev:
            if prev["t"] + prev["duration"] > n["t"] + 1e-6:
                raise ValueError(f"Overlapping key {n['key']} at {n['t']}s")
            if n["start"] - prev["start"] < 2:
                raise ValueError("Repeated key needs higher FPS")
            prev["stop"] = min(prev["stop"], n["start"] - 1)
        last[n["key"]] = n
    end = max(max(n["stop"] for n in notes), math.ceil(data.get("duration", 0) * fps))
    if end > fps * 600:
        raise ValueError("Split performances longer than 10 minutes into sections")
    return notes, end + math.ceil(0.35 * fps)
