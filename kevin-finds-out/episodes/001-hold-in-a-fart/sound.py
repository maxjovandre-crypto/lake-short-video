# Sound cues for this episode. Runs inside mix.py, with its sound kit in scope.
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
