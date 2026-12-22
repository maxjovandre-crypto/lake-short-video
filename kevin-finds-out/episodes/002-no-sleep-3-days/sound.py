# Sound cues for this episode. Runs inside mix.py, with its sound kit in scope.
def click(f=2200): t = tt(.03); return fade(np.sin(2*np.pi*f*t) * np.exp(-t*160) + .5*noise(.03) * np.exp(-t*220), .001, .005)
def snore(d=1.0):
    t = tt(d); x = np.maximum(0, np.sin(2*np.pi*np.cumsum(34 + 10*np.sin(np.pi*t/d))/SR)) ** 6 * noise(d)
    return fade(filt(x, [120, 1100], "band") * np.sin(np.pi*t/d), .02, .05) * 2.2
def honk(): t = tt(.32); return fade(np.tanh(3*(np.sin(2*np.pi*392*t) + np.sin(2*np.pi*494*t)))) * .35
def powerdown(d=.6): return whistle(d, 520, 60) * 1.6
def powerup(d=.3): return whistle(d, 120, 640) * 1.3
def baa(f=330): t = tt(.55); w = f*(1 + .06*np.sin(2*np.pi*8.5*t)); return fade(filt(np.tanh(4*np.sin(2*np.pi*np.cumsum(w)/SR)), [500, 1900], "band") * (.7+.3*np.sin(2*np.pi*8.5*t)), .03, .1) * .6
def theremin(d, f0=420):
    t = tt(d); f = f0 * 2 ** ((3*np.sin(2*np.pi*.45*t) + .35*np.sin(2*np.pi*6*t)) / 12); return fade(np.sin(2*np.pi*np.cumsum(f)/SR), .15, .15) * .22

# TV murmur in the dark
t = tt(L["setup"]["start"]); put(fx, filt(noise(L["setup"]["start"]), [300, 1400], "band") * (.05 + .05*np.abs(np.sin(9*t))*np.abs(np.sin(2.3*t))), 0, .8)
put(fx, bell(990, .8), L["onemore"]["end"] + .02, .3)
put(fx, whoosh(.3), L["setup"]["start"] - .2, 1); put(fx, theremin(C["rewind"] - L["setup"]["start"]), L["setup"]["start"], .9); put(fx, baa(300), L["setup"]["start"] + .9, .35)
put(fx, whistle(1.3, 300, 1700)[::-1] + .4*filt(noise(1.3), [900, 5000], "band") * np.abs(np.sin(2*np.pi*11*tt(1.3))), C["rewind"] - .05, .55)
for d in ["day1", "day2", "day3"]: put(fx, whoosh(.3), L[d]["start"] - .3, 1); put(fx, boom(.5), L[d]["start"] - .02, .35)
put(fx, filt(noise(1.9), [900, 2600], "band") * (.7+.3*np.sin(2*np.pi*9*tt(1.9))), L["day1"]["start"] + .1, .14)
e = L["amazing"]["start"] - .1 - C["cars"]; t = tt(e); put(fx, fade(filt(np.sign(np.sin(2*np.pi*np.cumsum(62 + 16*np.sin(2.7*t))/SR)), 420, "low"), .05, .05), C["cars"], .13)
put(fx, honk(), word("day1", "too") - .3, .6); put(fx, honk(), word("day1", "drive") + .3, .45)
put(fx, bell(1568, .6), L["amazing"]["start"] - .08, .25)
for i in range(3): put(fx, pop(190 - 15*i), L["shoe"]["end"] + .02 + .14*i, .6)
a, m = word("day2", "switching") + .15, word("day2", "microsleeps")
for p, q in [(a, a+.75), (m-.15, m+.55)]: put(fx, click(500), p, 1.2); put(fx, powerdown(), p, .7); put(fx, click(700), q, 1.2); put(fx, powerup(), q, .6)
n = word("day2", "a") + .15
for k in (n, n + 1.3): put(fx, snore(.75), k + .15, .5); put(fx, pop(700), k + .97, .4)
put(fx, powerdown(.35), L["bull"]["end"] + .02, .6)
t = tt(L["day3"]["start"] - C["blink"]); put(fx, fade(filt(noise(len(t)/SR)[:len(t)], [250, 900], "band") * (.6+.4*np.sin(2.1*t)), .1, .1), C["blink"] + .08, .28)
put(fx, snore(.55), C["blink"] + .1, .6); put(fx, pluck(196, .6, 6) + pluck(207, .6, 6), C["wake"], .7)
put(fx, theremin(L["heykev"]["start"] - L["day3"]["start"] - .2), L["day3"]["start"], .7)
for k, f, g in [("see", 320, .5), ("hear", 270, .6)]: put(fx, baa(f), word("day3", k) + .25, g)
put(fx, pop(300), L["heykev"]["start"] - .2, .7); put(fx, pluck(110, 1, 4) + pluck(116.5, 1, 4), L["knows"]["start"] - .3, .35)
put(fx, bell(2093, .5), L["lampno"]["end"] - .1, .35)
k = word("record", "for"); t = tt(2.2); put(fx, fade(filt(noise(2.2), [900, 5000], "band") * (rng.random(len(t)) > .55) * np.exp(-((t-.7)/.8)**2), .1, .3), k - .1, .3)
for i, x in enumerate([523, 659, 784, 1047]): put(fx, pluck(x, .4, 6), k + .08*i, .28)
put(fx, whoosh(.25), word("bed", "watching") - .45, .7); put(fx, whoosh(.25), word("bed", "go") - .2, .7)
put(fx, click(900), C["sleepAt"], 1.4)
for i in range(4): put(fx, snore(.95), C["sleepAt"] + .35 + 1.35*i, [.6, .45, .22, .22][i])
put(fx, pop(300), L["twist"]["start"] - .22, .6); put(fx, click(1500), C["off"], 2.2)

# sleepy lo-fi: slow swung drums, warm chords, a music-box line. Leaves gaps for the jokes.
BPM = 82; q = 60 / BPM; midi = lambda n: 440 * 2 ** ((n - 69) / 12)
CH = [(41, [56, 60, 63, 67]), (46, [56, 62, 65, 68]), (39, [55, 58, 62, 65]), (44, [55, 60, 63, 67])]
MEL = [[72, 75, 79], [77, 74, 72], [70, 74, 77], [75, 72, 67]]
def kick(): t = tt(.28); return fade(np.sin(2*np.pi*(48*t + 5*(1-np.exp(-t*32)))) * np.exp(-t*13))
def rhodes(f, d): t = tt(d); return fade((np.sin(2*np.pi*f*t + 1.1*np.exp(-t*5)*np.sin(2*np.pi*f*2*t)) * (1+.12*np.sin(2*np.pi*4.5*t))) * np.exp(-t*1.4), .015, .1)
i, t0 = 0, 0.0
while t0 < T["duration"]:
    root, ch = CH[i % 4]
    for b_ in [0, 1.66, 2]: put(music, kick(), t0 + b_*q, .8)
    for b_ in [1, 3]: put(music, fade(filt(noise(.16), [900, 5200], "band") * np.exp(-tt(.16)*26)), t0 + b_*q, .5)
    for e in range(8): put(music, filt(noise(.05), 7000, "high") * np.exp(-tt(.05)*75), t0 + (e//2 + (.62 if e % 2 else 0))*q, .1 if e % 2 else .16)
    for b_, n in [(0, root), (1.66, root), (2.62, root+7)]: put(music, pluck(midi(n), .7, 4), t0 + b_*q, .55)
    for n in ch: put(music, rhodes(midi(n), 3.6*q), t0, .13); put(music, rhodes(midi(n), 1.2*q), t0 + 2.62*q, .07)
    for k_, n in enumerate(MEL[i % 4]): put(music, bell(midi(n + 12), 1.1), t0 + [0.62, 1.62, 3][k_]*q, .07)
    t0 += 4*q; i += 1
music *= 1.15
gate = np.ones(N); at = lambda a, z, g: gate.__setitem__(slice(max(0, int(a*SR)), int(z*SR)), g)
at(L["onemore"]["start"] - .05, L["onemore"]["end"] + .1, .25); at(L["setup"]["start"] - .1, L["day1"]["start"] - .05, .12)
at(L["shoe"]["start"] - .1, L["day2"]["start"] - .1, 0); at(L["bull"]["end"], L["day3"]["start"], 0)
at(L["day3"]["start"], L["heykev"]["start"] - .2, .25); at(L["heykev"]["start"] - .2, L["record"]["start"] - .1, 0); at(C["sleepAt"], T["duration"], 0)
music *= np.convolve(gate, np.ones(960)/960, "same")
