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

def board(events, n):
    """Marker, eraser and magnet sounds: filtered noise shaped by the hand speed of each stroke."""
    rng = np.random.default_rng(11); out = np.zeros(n + SR)
    def band(lo, hi, m=SR * 8):
        f = np.fft.rfft(rng.standard_normal(m)); q = np.fft.rfftfreq(m, 1 / SR); w = 1 / (1 + (lo / np.maximum(q, 1)) ** 6) / (1 + (q / hi) ** 6); a = np.fft.irfft(f * w, m); return a / a.std()
    hiss, body, felt = band(2200, 7000), band(500, 1500), band(250, 1400)
    cut = lambda a, m: a[(i := int(rng.integers(0, len(a) - m))): i + m]
    for e in events:
        loud = min(1.2, max(.35, e.get("z", 1)) ** .5); i = int(e["t"] * SR)
        if e["type"] in ("stroke", "write", "dash", "tap"):
            m = max(int(.03 * SR), int(e["dur"] * SR)); m = min(m, 6 * SR); u = np.linspace(0, 1, m); v = (1 - .8 * np.cos(2 * np.pi * u)) / 1.8
            x = (cut(hiss, m) * (.5 + .4 * v) + cut(body, m) * .4) * v ** .8 * np.minimum(1, u * m / SR / .005) * np.minimum(1, (1 - u) * m / SR / .012)
            if e["type"] == "stroke" and e["len"] > 260 and rng.random() < .2:  # a short squeak on some long strokes
                k = int(min(.12, m / SR / 2) * SR); s = np.arange(k) / SR; j = int(rng.uniform(.2, .45) * m); x[j:j + k] += .35 * np.sin(2 * np.pi * np.cumsum(rng.uniform(1500, 2300) * (1 + .03 * np.sin(2 * np.pi * 10 * s))) / SR) * np.sin(np.pi * np.arange(k) / k) ** 1.5
            x *= .022 if e["type"] == "write" else .028
        elif e["type"] == "erase":
            m = int(e["dur"] * SR); u = np.linspace(0, 1, m); x = cut(felt, m) * (.45 + .55 * np.abs(np.sin(np.pi * u * 6))) * np.minimum(1, u * 20) * np.minimum(1, (1 - u) * 12) * .045
        elif e["type"] == "magnet":
            s = np.arange(int(.4 * SR)) / SR; big = e.get("big", 0); x = sum(a * np.sin(2 * np.pi * f * s) * np.exp(-s / d) for f, d, a in [(830, .06, .3), (1370, .045, .22), (2210, .03, .14), (140, .09 + .06 * big, .8 + .5 * big)]); x[:120] += cut(hiss, 120) * np.linspace(.5, 0, 120); x *= .1 + .12 * big
        else: continue
        out[i:i + len(x)] += (x * loud)[: max(0, len(out) - i)]
    return out[:n]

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
    if req.get("board"): v = v + board(req["board"], n)
    sf.write(req["out"], np.clip(v, -1, 1), SR, format="WAV")

{"speak": speak, "mix": mix}[sys.argv[1]](json.load(sys.stdin))
