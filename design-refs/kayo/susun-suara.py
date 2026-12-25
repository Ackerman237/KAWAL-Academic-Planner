"""Susun jalur suara dua animasi maskot. argumen: root proyek. Bahan: assets/sounds (CC0) + sintesis."""
import os, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt
R = 22050; P = os.path.dirname(os.path.abspath(__file__)); S = sys.argv[1] + '/assets/sounds/'
rng = np.random.default_rng(7)
def load(n):
    with wave.open(S + n + '.wav') as w: d = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    d = d - d.mean(); i = np.nonzero(np.abs(d) > .05 * np.abs(d).max())[0][0]; d = d[max(0, i - 40):]
    return d / np.abs(d).max()
SRC = {n: load(n) for n in ['bubble-tap', 'bubble-warn', 'marimba-tap', 'marimba-done', 'kaca-done', 'soft-tap']}
def pitch(d, semi):  # geser nada dengan mengubah kecepatan
    k = 2 ** (semi / 12); return np.interp(np.arange(0, len(d) - 1, k), np.arange(len(d)), d)
def cut(d, sec, tail=.06):
    d = d[:int(sec * R)].copy(); n = min(len(d), int(tail * R)); d[len(d) - n:] *= np.linspace(1, 0, n) ** 2; return d
def lp(d, f): return sosfilt(butter(2, f, 'low', fs=R, output='sos'), d)
def bp(d, a, b): return sosfilt(butter(2, [a, b], 'band', fs=R, output='sos'), d)
def T(sec): return np.arange(int(sec * R)) / R
def sweep(f0, f1, sec, vib=0, rate=0):  # nada meluncur, bulat dan lembut
    t = T(sec); f = f0 * (f1 / f0) ** (t / sec) * (1 + vib * np.sin(2 * np.pi * rate * t)); ph = 2 * np.pi * np.cumsum(f) / R
    return np.sin(ph) + .18 * np.sin(2 * ph)
def env(d, a, tail):
    n = len(d); e = np.ones(n); i, j = int(a * R), int(tail * R); e[:i] = np.linspace(0, 1, i); e[n - j:] *= np.linspace(1, 0, j) ** 1.6; return d * e
def boing(f, sec=.2): return env(sweep(f, f * 2.1, sec, .05, 26), .006, sec * .8)
def whoosh(sec, a=350, b=1900):
    n = rng.normal(size=int(sec * R)); m = np.sin(np.pi * np.linspace(0, 1, len(n)) ** .7) ** 2; d = bp(n, a, b); return d / np.abs(d).max() * m
def thud(semi=0, sec=.3):
    t = T(sec); b = np.sin(2 * np.pi * (62 * 2 ** (semi / 12) * t + 5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 15); d = cut(pitch(SRC['bubble-warn'], semi), sec); o = b * .8; o[:len(d)] += d * .6; return env(o, .002, .08)
def pop(semi=0): return cut(pitch(SRC['bubble-tap'], semi), .16)
def wood(semi=0): return cut(pitch(SRC['marimba-tap'], semi), .16)
# nada marimba asli dicari frekuensinya, lalu disetel ke tangga nada yang sama
m = SRC['marimba-done']; sp = np.abs(np.fft.rfft(m[:8192] * np.hanning(min(8192, len(m[:8192]))), 32768)); BASE = np.argmax(sp) * R / 32768
def mar(midi, sec=.7): return cut(pitch(m, 12 * np.log2(440 * 2 ** ((midi - 69) / 12) / BASE)), sec, .3)
def stretch(): return env(sweep(210, 640, .22, .03, 30), .01, .1)
def track(sec): return np.zeros(int(sec * R))
def put(tr, at, d, g):
    i = int(at * R); d = d[:max(0, len(tr) - i)]; tr[i:i + len(d)] += d * g
def word(tr, leap, land):
    put(tr, leap, boing(230, .2), .16); put(tr, leap + .04, whoosh(.5), .16); put(tr, land, wood(-3), .3)
    for i, n in enumerate([72, 76, 79, 84, 88]): put(tr, land + (0 if i == 0 else .05 + i * .06), mar(n, .9), .26 if i else .32)
    put(tr, land + .42, cut(SRC['kaca-done'], 1.4, .6), .16)

# ---- 1. buka pertama
a = track(10.7)
for t, f in [(.08, 240), (.6, 270)]: put(a, t, boing(f), .15)
for t in (.5, 1.0): put(a, t, pop(-6), .22); put(a, t, thud(6, .16), .12)
put(a, 1.14, boing(250, .3), .24); put(a, 1.4, env(sweep(980, 330, .31, .02, 11), .05, .05), .1)
put(a, 1.72, thud(-2, .42), .75); put(a, 1.73, wood(-9), .5); put(a, 1.8, wood(-5), .16)
put(a, 1.88, boing(180, .16), .1); put(a, 2.2, thud(3, .22), .3)
put(a, 2.24, env(sweep(430, 390, .92, .11, 6.4 / (2 * np.pi) * 2), .12, .25), .075)
for i, n in enumerate([91, 88, 93, 86, 91, 88]): put(a, 2.3 + i * .145, cut(mar(n, .3), .3, .2), .085)
for i in range(6): put(a, 3.12 + i * .055, wood(4 + (i % 2) * 3), .11)
put(a, 3.6, pop(7), .1); put(a, 3.72, boing(290, .22), .15); put(a, 4.12, pop(-4), .24); put(a, 4.12, thud(7, .15), .1)
def talk(tr, at, notes, gap=.115):  # celoteh pendek mengikuti suku kata
    for i, n in enumerate(notes):
        f = 440 * 2 ** ((n - 69) / 12); put(tr, at + i * gap, env(lp(sweep(f * .92, f * 1.07, .09), 2600), .008, .05), .13)
put(a, 4.08, pop(4), .14); talk(a, 4.18, [76, 72, 74, 79, 84], .13)
put(a, 4.5, mar(84, .8), .14); put(a, 5.5, pop(3), .14); talk(a, 5.6, [72, 74, 76, 79, 77, 76, 79, 81]); put(a, 6.62, mar(79, .8), .12); put(a, 6.7, mar(84, .9), .12)
put(a, 7.4, stretch(), .15); put(a, 7.58, pop(0), .26)
word(a, 8.03, 8.6); put(a, 9.63, whoosh(.6, 300, 1300), .1)

# ---- 2. cerita
b = track(24.6)
for t, f in [(.2, 230), (.82, 250), (1.36, 270)]: put(b, t, boing(f), .13)
for t in (.68, 1.22, 1.74): put(b, t, pop(-6), .2)
LAND = [2.5, 2.86, 3.2, 3.5, 3.86]
for i, t in enumerate(LAND):
    put(b, t - .34, env(whoosh(.34, 300, 1500), .02, .02), .09); put(b, t, thud([2, 0, 4, 3, -3][i], .34), .42 + .05 * i); put(b, t, wood([-4, -7, -1, -2, -9][i]), .22)
at = 5.0
for k, o in enumerate([4, 0, 3, 2, 1, 4, 3, 0, 4, 1, 2, 0, 3, 4]):
    put(b, at, pop([5, 2, -1, 0, -4][o] + k * .35), .2 + .006 * k); at += .3 + (.17 - .3) * k / 13
t = 4.9  # detak jam makin panik lalu mendadak diam
while t < 7.36: put(b, t, wood(9 if int(t * 50) % 2 else 6), .05 + .07 * (t - 4.9) / 2.5); t += .42 - .33 * (t - 4.9) / 2.5
put(b, 7.4, thud(-5, .6), .8); put(b, 7.4, whoosh(.8, 250, 2400), .3); put(b, 7.42, boing(220, .32), .16)
for i, n in enumerate([84, 91, 88, 96]): put(b, 7.62 + i * .09, mar(n, 1.1), .1)
ARR = [9.3, 9.54, 9.78, 10.02, 10.26]
for i, t in enumerate(ARR): put(b, t - .3, env(whoosh(.3, 400, 1800), .02, .02), .06); put(b, t, wood(-5 + 2 * i), .26); put(b, t, thud(8, .14), .12)
put(b, 9.42, boing(260), .11); put(b, 10.0, pop(-3), .14)
HOP = [10.95, 11.7, 12.35, 12.9, 13.35]
for i, t in enumerate(HOP):  # tiap centang naik satu anak tangga
    put(b, t, pop(-4), .16); put(b, t + .04, mar([72, 74, 76, 79, 84][i], .9), .32)
    if i: put(b, t - [0, .42, .37, .3, .25][i], boing(280 + 15 * i, .15), .08)
put(b, 13.72, boing(230, .3), .15); put(b, 13.8, whoosh(.5, 300, 1500), .1); put(b, 14.35, thud(-4, .45), .7); put(b, 14.35, wood(-9), .25)
for k in range(5): put(b, 14.72 + k * .17, env(whoosh(.36, 350, 1500), .02, .02), .05); put(b, 15.16 + k * .17, pop(-7 + 2 * k), .32)
put(b, 15.87, boing(300, .16), .1); put(b, 15.87, whoosh(.35, 900, 5000), .14)
for i, n in enumerate([79, 84, 88, 91]): put(b, 15.9 + i * .07, mar(n, 1), .2)
for i in range(9): put(b, 15.95 + i * .07 + rng.random() * .03, pop(10 + rng.integers(0, 6)), .05)
put(b, 16.85, stretch(), .15); put(b, 17.02, pop(0), .26)
word(b, 17.95, 18.52); put(b, 19.55, pop(-3), .16); put(b, 20.18, boing(330, .16), .09); put(b, 20.5, pop(-5), .17)
# sapaan pertama di atas tombol; putaran berikutnya sengaja tanpa bunyi
put(b, 22.55, boing(330, .16), .09); put(b, 22.97, pop(-3), .15); talk(b, 23.05, [76, 72, 74, 79, 84], .13); put(b, 23.4, mar(84, .8), .11)

for name, tr in (('pertama', a), ('cerita', b)):
    wet = np.zeros_like(tr)  # ruang tipis supaya tidak kering
    for d, g in ((.031, .16), (.053, .11), (.089, .07)): i = int(d * R); wet[i:] += tr[:-i] * g
    o = tr + lp(wet, 3000); o = np.tanh(o * 1.1) / 1.1; o *= .5 / np.abs(o).max(); o[-int(.1 * R):] *= np.linspace(1, 0, int(.1 * R))
    with wave.open(f'{P}/suara-{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((o * 32767).astype('<i2').tobytes())
    q = int(.25 * R); print(name, f'marimba dasar {BASE:.0f} Hz', 'puncak/0,25 dtk:', ' '.join(f'{np.abs(o[i:i + q]).max() * 100:.0f}' for i in range(0, len(o), q)))
