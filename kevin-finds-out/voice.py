"""Script -> voices. Writes build/voice.wav and build/timing.json. Usage: voice.py EPISODE_DIR MODEL_DIR"""
import json, sys, pathlib, numpy as np, soundfile as sf, sherpa_onnx as so
from scipy.signal import resample
ep, m = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
HERE = pathlib.Path(__file__).resolve().parent
# If a run prints "OOV word skipped", the voice silently dropped that word: add it to lib/lexicon-extra.txt
# sid = Kokoro speaker, pitch > 1 = squeakier
CAST = {"narrator": dict(sid=16, speed=1.12, pitch=1.0),   # am_michael
        "kevin":    dict(sid=18, speed=0.95, pitch=1.17),  # am_puck
        "date":     dict(sid=3,  speed=1.0,  pitch=1.0),
        "lamp":     dict(sid=26, speed=1.0,  pitch=0.92),
        "story":    dict(sid=18, speed=1.0,  pitch=1.13),   # Kevin telling the story, fast
        "huss":     dict(sid=11, speed=0.95, pitch=1.1),   # Kevin, out of breath
        "dave":     dict(sid=11, speed=1.0,  pitch=0.9),
        "mayor":    dict(sid=25, speed=1.1,  pitch=1.08)}   # af_heart
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
    kokoro=so.OfflineTtsKokoroModelConfig(model=str(m/"model.onnx"), voices=str(m/"voices.bin"),
        tokens=str(m/"tokens.txt"), data_dir=str(m/"espeak-ng-data"), dict_dir=str(m/"dict"),
        lexicon=f"{m}/lexicon-us-en.txt,{HERE}/lib/lexicon-extra.txt"), num_threads=4)))
SR, out, t, timing = 48000, [], 0.0, []
for l in json.loads((ep/"script.json").read_text())["lines"]:
    c = CAST[l["who"]]
    a = tts.generate(l["text"], sid=c["sid"], speed=c["speed"])
    x = np.array(a.samples)
    loud = np.where(np.abs(x) > 0.012)[0]
    x = x[max(0, loud[0]-600): loud[-1]+1800]
    x = resample(x, int(len(x) * SR / a.sample_rate / c["pitch"]))
    x *= 0.13 / np.sqrt(np.mean(x[np.abs(x) > 0.02]**2))
    x = np.tanh(x * 1.3) / 1.3
    d = len(x) / SR
    # caption timing: share the line out by word length, longer after punctuation
    ws = l["text"].split()
    w = np.array([len(k) + 2 + (4 if k[-1] in ".,!?" else 0) for k in ws], float)
    w[-1] = len(ws[-1]) + 2
    at = t + d * np.concatenate([[0], np.cumsum(w)]) / w.sum()
    timing.append(dict(id=l["id"], who=l["who"], text=l["text"], start=round(t, 3), end=round(t+d, 3),
                       words=[[k, round(at[i], 3), round(at[i+1], 3)] for i, k in enumerate(ws)]))
    out += [x, np.zeros(int(l["gap"] * SR))]
    t += d + int(l["gap"] * SR) / SR
(ep/"build").mkdir(exist_ok=True)
sf.write(ep/"build/voice.wav", np.concatenate(out), SR)
json.dump(dict(duration=round(t, 3), lines=timing), open(ep/"build/timing.json", "w"), indent=1)
for l in timing: print(l["start"], l["end"], l["who"], l["text"])
print("total", t)
