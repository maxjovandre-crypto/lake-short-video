# Sound cues for this episode. Runs inside mix.py, with its sound kit in scope.
H = [L[g + str(i)] for g in "abcd" for i in (1, 2, 3)]
def breath(d=.34):  # the sharp "sss" that makes a huss a huss
    t = tt(d); return fade(filt(noise(d), [3200, 9500], "band") * np.interp(t, [0, .05, .5*d, d], [.15, .5, 1, 0]), .005, .08)
def thump(f=52): t = tt(.35); return fade(np.tanh(2.2*np.sin(2*np.pi*(f*t + 7*(1-np.exp(-t*28)))) * np.exp(-t*9)))
def rip(): t = tt(.38); return fade(filt(noise(.38), [900, 7000], "band") * (np.sin(2*np.pi*np.cumsum(np.linspace(60, 210, len(t)))/SR) > -.2) * np.linspace(1, .5, len(t)))
def tweet(f=2600): t = tt(.13); return fade(np.sin(2*np.pi*(f*t + 2200*t*t*np.sin(40*t)))) * .5
def boing(f=170): t = tt(.5); return fade(np.sin(2*np.pi*np.cumsum(f*(1+.5*np.exp(-t*5)*np.sin(2*np.pi*13*t)))/SR) * np.exp(-t*6))
def moo(d=.8): t = tt(d); return fade(filt(np.sign(np.sin(2*np.pi*np.cumsum(np.interp(t, [0, .2, d], [120, 165, 118]))/SR)), [180, 900], "band") * np.sin(np.pi*t/d)**.5, .05, .1)
def laugh(f): t = tt(1.0); return fade(filt(np.sign(np.sin(2*np.pi*f*(1+.1*np.sin(2*np.pi*4.8*t))*t)), [500, 1800], "band") * np.maximum(0, np.sin(2*np.pi*4.8*t))**1.5, .02, .1) * .5
def roar(d): t = tt(d); return fade(filt(noise(d), [40, 420], "band") * np.linspace(.4, 1.3, len(t)), .15, .1) * 1.6
def thunk(): t = tt(.2); return fade(np.sin(2*np.pi*130*t)*np.exp(-t*24) + .4*noise(.2)*np.exp(-t*70))

for i, h in enumerate(H):
    put(fx, breath(), h["start"] + .17, .85 if i < 9 else .6)
    if i < 9: put(fx, thump(56 - 2*i), h["start"], [.6, .6, .7, .7, .7, .8, .8, .9, .8][i])
    else: put(fx, pluck(1320, .15, 26), h["start"], .3)
put(fx, bell(784, .7), L["except"]["start"] - .05, .35)
for k in (0, .16, .3): put(fx, tweet(), C["birdAt"] - .35 + k, .55)
put(fx, thunk(), C["birdAt"], .35); put(fx, whistle(.42, 900, 260), C["fall"], .5); put(fx, boom(.9), C["fall"] + .4, .8)
for k in (0, .15): put(fx, tweet(3000), C["fall"] + .62 + k, .4)
for k in range(5): put(fx, tweet(900) * .5, L["mayor"]["start"] + .32*k, .22)
put(fx, whistle(.45, 520, 980), word("mayor", "stairs") - .1, .35)
for f, k in ((150, 0), (205, .06), (260, .12)): put(fx, laugh(f), L["laugh"]["start"] + k, .5)
put(fx, whistle(.35, 600, 160), word("laugh", "every") - .25, .35)
put(fx, rumble(.7), C["rip"] - .7, .5); put(fx, rip(), C["rip"], 1.0); put(fx, boing(), C["rip"] + .05, .5)
put(fx, boom(1.0), C["burst"], .9); put(fx, filt(noise(.6), [500, 3500], "band") * np.exp(-tt(.6)*7), C["burst"], .8)
put(fx, moo(), L["b1"]["start"] - .28, .45); put(fx, moo(.6), L["b3"]["start"] + .1, .5)
put(fx, roar(L["noshit"]["start"] - L["meteor"]["start"]), L["meteor"]["start"] - .1, .55); put(fx, boom(1.2), L["meteor"]["start"] - .1, .5)
put(fx, pluck(98, .8, 4) + pluck(104, .8, 4), L["noshit"]["end"] - .1, .5)
put(fx, roar(L["c1"]["start"] - L["jump"]["start"]), L["jump"]["start"], .35)
for k in range(4): put(fx, boing(210 + 30*k), L["cant"]["start"] + .1 + .24*k, .22)
put(fx, thunk(), word("cant", "town") + .33, .8)
put(fx, whoosh(.4), L["me"]["start"] - .35, .8); put(fx, boom(1.0), L["me"]["start"] - .05, .5)
put(fx, rumble(1.5), L["c1"]["start"], .4)
put(fx, boom(1.6), C["launch"] + .3, 1.2); put(fx, whistle(1.2, 220, 1900), C["launch"] + .1, .45); put(fx, filt(noise(1.6), [500, 5000], "band") * np.sin(np.pi*tt(1.6)/1.6), C["launch"] + .1, .3)
put(fx, boom(1.6), C["impact"], 1.5); put(fx, filt(noise(.5), [1200, 9000], "band") * np.exp(-tt(.5)*12), C["impact"], 1.1); put(fx, whistle(1.2, 1700, 380), C["impact"] + .1, .35); put(fx, bell(2637, 1.2), C["impact"] + 1.45, .4)
for k in range(3): put(fx, thump(60), L["now"]["start"] + .3 + .6*k, .6)
for k in range(5): put(fx, thunk(), word("jar", "open") + .16*k, .16)
put(fx, whoosh(.22), C["turnAt"], .7)

# hard-hitting training beat: distorted bass, claps, cowbell. Drops out for the punchlines.
BPM = 132; q = 60 / BPM; midi = lambda n: 440 * 2 ** ((n - 69) / 12)
def kick808(n, d): t = tt(d); return fade(np.tanh(2.6*np.sin(2*np.pi*(midi(n)*t + 3.5*(1-np.exp(-t*40)))) * np.exp(-t*2.6)), .002, .04)
def cow(n): t = tt(.24); f = midi(n); return fade(filt(np.sign(np.sin(2*np.pi*f*t)) + np.sign(np.sin(2*np.pi*f*1.482*t)), [500, 4200], "band") * np.exp(-t*13))
def clap(): return fade(filt(noise(.18), [900, 5500], "band") * np.exp(-tt(.18)*20))
BASS = [29, 29, 32, 27]; COW = [65, 65, 68, 65, 72, 70, 68, 63]
i, t0 = 0, 0.0
while t0 < T["duration"]:
    n = BASS[i % 4]
    for b_, d in [(0, .5), (.75, .3), (1.5, .45), (2.5, .5), (3.25, .3)]: put(music, kick808(n, d), t0 + b_*q, .85)
    for b_ in (1, 3): put(music, clap(), t0 + b_*q, .75)
    for e in range(16): put(music, filt(noise(.035), 8000, "high") * np.exp(-tt(.035)*95), t0 + e*q/4, .2 if e % 4 == 2 else .1)
    for e, c in enumerate(COW):
        if (e + i) % 5 != 4: put(music, cow(c + (0 if i % 4 < 2 else 3 if i % 4 == 2 else -2)), t0 + e*q/2, .17)
    t0 += 4*q; i += 1
gate = np.ones(N); at = lambda a, z, g: gate.__setitem__(slice(max(0, int(a*SR)), int(z*SR)), g)
at(L["dave"]["start"], C["birdAt"] - .1, .7); at(C["birdAt"] - .1, L["mayor"]["start"] - .1, 0)
at(C["rip"], L["day50"]["start"] - .1, 0); at(L["meteor"]["start"] - .1, L["c1"]["start"], .25); at(L["noshit"]["start"] - .1, L["jump"]["start"], 0); at(L["cant"]["end"], L["c1"]["start"] - .1, 0)
at(L["c1"]["start"], C["launch"], .35); at(C["impact"], C["impact"] + .3, 0); at(L["jar"]["start"] - .1, H[9]["start"], 0)
for h in H: gate[int((h["start"]-.03)*SR):int((h["end"]-.05)*SR)] *= .4  # the huss always wins
music *= np.convolve(gate, np.ones(480)/480, "same")
