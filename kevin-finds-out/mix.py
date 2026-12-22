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

bt = word("hook", "betrayed")
put(fx, fart(.42, 150, 190, 12, 1), bt + .30, .55); put(fx, whoosh(.25), bt - .12, .8)
put(fx, whistle(.9, 500, 1150), L["hold"]["start"] + .1, .25); put(fx, whoosh(.6), L["gas"]["start"] - .5, 1)
for i, w in enumerate(["nitrogen", "hydrogen", "carbon", "methane"]): put(fx, pop(330 * 1.19**i), word("gas", w) - .06, .5)
put(fx, whoosh(.8), word("gas", "flammable") - .1, 1.1)
put(fx, whistle(.6, 300, 900), L["balloon"]["start"] - .05, .5); put(fx, filt(noise(1.3), [1500, 5000], "band") * .12, word("balloon", "hot"), .8)
put(fx, rumble(.7), word("notfine", "bloated") - .1, .5); put(fx, fart(.25, 210, 260, 14, 2), word("notfine", "hell"), .3)
for i in range(6): put(fx, heart(), L["blood"]["start"] + .75 * i, .8)
for i in range(3): put(fx, pop(500 + 90*i), word("blood", "soaks") + .3*i, .35)
put(fx, pop(900), L["what"]["start"] - .05, .5)
put(fx, filt(noise(2.4), [500, 2600], "band") * np.sin(np.pi*tt(2.4)/2.4) * .3, word("lungs", "breathe"), .9); put(fx, filt(noise(1.9), [400, 2000], "band") * .16, L["mouth"]["start"] + .35, .9)
put(fx, bell(1318), L["relax"]["end"] + .02, .22)
put(fx, rumble(.95), L["relax"]["end"] + .2, 1.1); put(fx, whistle(.5, 260, 620), C["boom"] - .5, .5)
def launch(at, seed, f):
    put(fx, boom(), at, .85); put(fx, fart(1.7, f, f*.62, 8, seed), at, 1.15)
    put(fx, boom(.8), at + .33, .5); put(fx, filt(noise(.9), [1500, 7000], "band") * np.exp(-tt(.9)*6), at + .33, .5)
launch(C["boom"], 3, 92); put(fx, whistle(.75, 700, 1700), C["out"], .35)
put(fx, whistle(.85, 1500, 380), C["land"] - .88, .4); put(fx, boom(.7), C["land"], .75); put(fx, fart(.2, 120, 90, 9, 5), C["land"] + .42, .5)
launch(C["boom2"], 9, 128)

# cheesy date-night bossa; stops dead for the reveal and the explosion
BPM = 118; q = 60 / BPM; midi = lambda n: 440 * 2 ** ((n - 69) / 12)
CH = [(45, [57, 60, 64, 67]), (50, [57, 60, 65, 66]), (43, [55, 59, 62, 66]), (48, [55, 59, 64, 67])]
i = 0; t0 = 0.0
while t0 < T["duration"]:
    root, ch = CH[i % 4]
    for beat, n in [(0, root), (1.5, root+7), (2, root+7), (3.5, root+12)]: put(music, pluck(midi(n), .55, 5), t0 + beat*q, .5)
    for beat in [0, 1, 2.5, 3.5]:
        for n in ch: put(music, pluck(midi(n), .3, 11), t0 + beat*q, .13)
    for e in range(8): put(music, filt(noise(.05), 6500, "high") * np.exp(-tt(.05)*70), t0 + e*q/2, .12 if e % 2 else .2)
    for beat in [1, 2.5]: put(music, fade(np.sin(2*np.pi*1750*tt(.03)) * np.exp(-tt(.03)*120)), t0 + beat*q, .2)
    for beat, k in [(.5, 0), (1.75, 2), (3, 1)]: put(music, bell(midi(ch[(k+i) % 4] + 12), .8), t0 + beat*q, .09)
    t0 += 4*q; i += 1
gate = np.ones(N); at = lambda a, z, g: gate.__setitem__(slice(int(a*SR), int(z*SR)), g)
at(bt + .15, L["hold"]["start"], 0); at(L["relax"]["end"], L["normal"]["start"], 0); at(L["twist"]["end"], T["duration"], 0)
music *= np.convolve(gate, np.ones(960)/960, "same")

voice, _ = sf.read(b/"voice.wav"); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
env = np.convolve(np.abs(voice), np.ones(7200)/7200, "same"); duck = 1 - .55 * np.clip(env / .04, 0, 1)
mix = voice * 1.0 + fx * .34 * (1 - .35*np.clip(env/.04, 0, 1)) + music * .17 * duck
mix = np.tanh(mix * 1.1); mix[-int(.04*SR):] *= np.linspace(1, 0, int(.04*SR))
sf.write(b/"mix.wav", np.stack([mix, mix], 1), SR)
out = ep/f"{ep.name}.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", str(b/"parts.txt"), "-i", str(b/"mix.wav"), "-c:v", "libx264", "-preset", "medium", "-crf", "19",
  "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(out)], check=True)
print(out)
