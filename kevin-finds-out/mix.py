"""Voice + synthesised sound effects + music -> final mp4. Usage: mix.py EPISODE_DIR"""
import json, sys, pathlib, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; rng = np.random.default_rng(7)
ep = pathlib.Path(sys.argv[1]); b = ep/"build"
T = json.loads((b/"timing.json").read_text()); C = json.loads((b/"cues.json").read_text())["cues"]
L = {l["id"]: l for l in T["lines"]}; N = int(T["duration"] * SR)
word = lambda i, w: next(x[1] for x in L[i]["words"] if x[0].lower().startswith(w))
tt = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, f, k: sosfilt(butter(2, np.array(f) / (SR / 2), k, output="sos"), x)
noise = lambda d: rng.standard_normal(int(d * SR))
fx, music = np.zeros(N), np.zeros(N)
def put(bus, x, at, g=1.0):
    i = max(0, int(at * SR)); n = min(len(x), len(bus) - i)
    if n > 0: bus[i:i+n] += x[:n] * g
def fade(x, a=.004, r=.02):
    n, m = int(a*SR), int(r*SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def whoosh(d=.35):
    t = tt(d); return fade(filt(noise(d), [500, 4000], "band") * np.sin(np.pi * t / d) ** 2) * .5
def pop(f=420): t = tt(.12); return fade(np.sin(2*np.pi*(f*t + f*3*t*t)) * np.exp(-t*28))
def fart(d=1.0, f0=95, f1=60, wob=9, seed=0):
    t = tt(d); r = np.random.default_rng(seed)
    f = np.interp(t, [0, .1*d, .6*d, d], [f0*.8, f0*1.25, f0, f1]) * (1 + .12*np.sin(2*np.pi*wob*t) + .05*np.interp(t, np.linspace(0, d, 40), r.standard_normal(40)))
    ph = np.cumsum(f) / SR; flap = np.maximum(0, np.sin(2*np.pi*ph)) ** 5          # lips slapping
    x = flap * (.7 + .5*r.standard_normal(len(t))) + .5*np.tanh(4*np.sin(2*np.pi*ph))*flap
    x = filt(x, [70, 1500], "band") + .8*filt(x, [280, 620], "band")
    return fade(np.tanh(x*2.2) * np.interp(t, [0, .03, .8*d, d], [0, 1, .85, 0])) * .8
def boom(d=1.4):
    t = tt(d); return np.tanh(2*(np.sin(2*np.pi*(38*t + 14*(1-np.exp(-t*9)))) * np.exp(-t*3.2) + .6*filt(noise(d), 900, "low")*np.exp(-t*5))) * .9
def rumble(d): t = tt(d); return fade(filt(noise(d), [50, 160], "band") * (.6+.4*np.sin(2*np.pi*13*t)) * np.linspace(.4, 1.6, len(t)), .05) * 2.4
def whistle(d, f0, f1): t = tt(d); return fade(np.sin(2*np.pi*np.cumsum(np.linspace(f0, f1, len(t)))/SR + .8*np.sin(2*np.pi*7*t)), .03, .05) * .3
def bell(f, d=1.2): t = tt(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*2.76*f*t)*np.exp(-t*6)) * np.exp(-t*4)
def pluck(f, d=.5, k=7): t = tt(d); return fade((np.sin(2*np.pi*f*t) + .35*np.sin(4*np.pi*f*t) + .12*np.sin(6*np.pi*f*t)) * np.exp(-t*k))
def heart(): t = tt(.16); x = np.sin(2*np.pi*55*t) * np.exp(-t*20); return np.concatenate([x, np.zeros(int(.09*SR)), x*.7])

# each episode has its own cue sheet
exec(compile((ep/"sound.py").read_text(), str(ep/"sound.py"), "exec"))

voice, _ = sf.read(b/"voice.wav"); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
env = np.convolve(np.abs(voice), np.ones(7200)/7200, "same"); duck = 1 - .55 * np.clip(env / .04, 0, 1)
mix = voice * 1.0 + fx * .34 * (1 - .35*np.clip(env/.04, 0, 1)) + music * .17 * duck
mix = np.tanh(mix * 1.1); mix[-int(.04*SR):] *= np.linspace(1, 0, int(.04*SR))
sf.write(b/"mix.wav", np.stack([mix, mix], 1), SR)
out = ep/f"{ep.name}.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", str(b/"parts.txt"), "-i", str(b/"mix.wav"), "-c:v", "libx264", "-preset", "medium", "-crf", "19",
  "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.8:level=false", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(out)], check=True)
print(out)
