"""Offline narration (Kokoro) and audio mixing. Reads one JSON request on stdin."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
MADE = {"xm_teen": ("am_eric", 1.12)}  # our own voices: a Kokoro voice, raised in pitch without speeding it up

def speak(req):
    from kokoro_onnx import Kokoro
    k = Kokoro(f"{HERE}/models/kokoro-v1.0.int8.onnx", f"{HERE}/models/voices-v1.0.bin")
    for j in req["jobs"]:
        name, up = MADE.get(j["voice"], (j["voice"], 1))
        a, sr = k.create(j["say"], voice=name, speed=j["speed"], lang="en-gb" if name[0] == "b" else "en-us")
        if up != 1:
            f = f"asetrate={round(sr * up)},aresample={sr},atempo={1 / up}"
            a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", f, "-f", "f32le", "-"], input=a.astype("<f4").tobytes(), capture_output=True, check=True).stdout, "<f4")
        loud = np.flatnonzero(np.abs(a) > 0.004)  # trim silence so cues land on the first word
        if len(loud): a = a[max(0, loud[0] - 480): loud[-1] + 2400]
        tmp = j["out"] + ".tmp.wav"; sf.write(tmp, a, sr); os.replace(tmp, j["out"])
        print(json.dumps({"key": j["key"], "seconds": len(a) / sr}), flush=True)

def pad(n):
    """Soft generated chords, so there is no music licence to worry about."""
    out = np.zeros(n); L = SR * 10; t = np.arange(L + SR * 3) / SR
    for c, i in enumerate(range(0, n, L)):
        notes = [(130.8, 196, 246.9, 329.6), (110, 164.8, 261.6, 329.6), (87.3, 174.6, 220, 329.6), (98, 146.8, 246.9, 293.7)][c % 4]
        w = sum(np.sin(2 * np.pi * f * t + p) * (1 + .3 * np.sin(2 * np.pi * .13 * t + p)) / (1 + p * .5) for p, f in enumerate(notes)) / 4
        w *= np.minimum(1, t / 3) * np.clip((t[-1] - t) / 3, 0, 1); m = min(len(w), n - i); out[i:i + m] += w[:m]
    return out

def mix(req):
    n = int(req["dur"] * SR) + 1; v = np.zeros(n)
    for c in req["clips"]:
        a, _ = sf.read(c["file"]); i = int(c["start"] * SR); a = a[: n - i]; v[i:i + len(a)] += a
    v *= .8 / max(1e-6, np.abs(v).max())
    if req.get("mouth"):  # loudness 30 times a second, 0 to 1, for the presenter's lips
        e = np.array([np.sqrt(np.mean(v[i:i + SR // 30] ** 2)) for i in range(0, n - SR // 30 + 1, SR // 30)]); e = np.clip((e / max(1e-6, np.percentile(e, 94)) - .1) * 1.1, 0, 1)
        with open(req["mouth"], "w") as o: json.dump([round(float(x), 2) for x in e], o)
    if req["music"].get("on"):
        m = pad(n) * float(req["music"].get("volume", .05)); f = min(n, SR * 3); m[-f:] *= np.linspace(1, 0, f); v = v + m
    sf.write(req["out"], np.clip(v, -1, 1), SR, format="WAV")

{"speak": speak, "mix": mix}[sys.argv[1]](json.load(sys.stdin))
