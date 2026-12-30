"""Six original background songs, written and synthesised here: nothing sampled, nothing to license.
Run: python3 assets-src/suara/musik.py  -> public/suara/lagu_*.mp3
Each file holds one full loop plus 0.4 s of its own beginning, so the game can loop it without a click (loop from 0.15 s for the exact length printed)."""
import json, os, subprocess, sys, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(__file__), '../../public/suara'); rng = np.random.default_rng(12)
hz = lambda n: 440 * 2 ** ((n - 69) / 12); T = lambda d: np.arange(int(d * SR)) / SR
def noise(d, lo, hi): n = int(d * SR); F = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); F *= 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6); x = np.fft.irfft(F, n); return x / np.abs(x).max()
NOTE = {}
def memo(f):
    def g(*a): k = (f.__name__, a); return NOTE.setdefault(k, None) if NOTE.get(k) is not None else NOTE.__setitem__(k, f(*a)) or NOTE[k]
    return g
@memo
def kalimba(n, d=1.6): t = T(d); f = hz(n); return np.minimum(t / .002, 1) * (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.4) + .22 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 26) + .1 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6))
@memo
def ep(n, d=2.4): t = T(d); f = hz(n); m = 1.5 * np.exp(-t * 5) + .22; return np.minimum(t / .004, 1) * np.minimum((d - t) / .15, 1) * np.exp(-t * 1.25) * (np.sin(2 * np.pi * f * t + m * np.sin(2 * np.pi * f * t)) + .1 * np.sin(2 * np.pi * f * 14 * t) * np.exp(-t * 30)) * (1 + .12 * np.sin(2 * np.pi * 4.2 * t))
@memo
def piano(n, d=3.2):
    t = T(d); f = hz(n); s = sum(a * np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t + k) * np.exp(-t * (.9 + k * .75 + (n - 50) * .03)) for k, a in enumerate((1, .52, .3, .16, .09, .05), 1)); th = noise(.03, 300, 2600); s[:len(th)] += th * .07 * np.exp(-T(.03) * 90)[:len(th)]; return np.minimum(t / .003, 1) * np.minimum((d - t) / .2, 1) * s
@memo
def pluck(n, d=2.0, bright=.5, body=1):
    f = hz(n); p = SR / f; N = int(p); b = rng.uniform(-1, 1, N); k = int(1 + (1 - bright) * 8); b = np.convolve(np.r_[b, b[:k]], np.ones(k) / k, 'valid')[:N]; b -= b.mean(); out = np.zeros(int(d * SR)); buf = b.copy(); g = .9965 if body else .989
    for i in range(0, len(out), N): m = min(N, len(out) - i); out[i:i + m] = buf[:m]; buf = g * (.5 * buf + .5 * np.roll(buf, 1))
    t = T(d); r = p / N; out = np.interp(np.arange(len(out)) / r if r else 0, np.arange(len(out)), out); return out / np.abs(out).max() * np.minimum(t / .002, 1) * np.minimum((d - t) / .1, 1)
@memo
def flute(n, d): t = T(d); f = hz(n); v = 1 + .006 * np.sin(2 * np.pi * 5 * t) * np.minimum(t / .35, 1); ph = 2 * np.pi * np.cumsum(f * v) / SR; e = np.minimum(t / .07, 1) * np.minimum((d - t) / .12, 1); return e * (np.sin(ph) + .16 * np.sin(2 * ph) + .06 * np.sin(3 * ph)) + e * noise(d, 1800, 5000) * .035
@memo
def pad(ns, d): t = T(d); e = np.minimum(t / .7, 1) * np.minimum((d - t) / .7, 1); return e * sum(np.sin(2 * np.pi * hz(n) * (1 + c) * t + i) + .22 * np.sin(4 * np.pi * hz(n) * (1 + c) * t) for n in ns for i, c in enumerate((-.0016, .0017))) / len(ns) / 2
@memo
def bass(n, d=.5): t = T(d); f = hz(n); return np.minimum(t / .008, 1) * np.minimum((d - t) / .06, 1) * (np.sin(2 * np.pi * f * t) + .28 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5)) * np.exp(-t * .9)
def kick(): t = T(.28); return np.sin(2 * np.pi * (46 * t + 90 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 14)
def snare(): t = T(.2); return (noise(.2, 900, 5200) * np.exp(-t * 26) + .4 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 32)) * .8
def hat(d=.05): t = T(d); return noise(d, 6500, 13000) * np.exp(-t * (3.4 / d))
def clap(): t = T(.16); return noise(.16, 1000, 5200) * (np.exp(-t * 34) + .6 * np.exp(-((t - .013) ** 2) / .00002)) * .7
class Song:
    def __init__(s, bpm, bars, beats=4): s.b = 60 / bpm; s.n = int(round(bars * beats * s.b * SR)); s.beats = beats; s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2)); s.len = s.n / SR
    def put(s, bar, beat, x, g=1, pan=0, wet=.25, late=0):
        i = int(((bar * s.beats + beat) * s.b + late) * SR) % s.n; L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); idx = (np.arange(len(x)) + i) % s.n; y = np.stack([x * L, x * R], 1) * g; np.add.at(s.dry, idx, y); np.add.at(s.wet, idx, y * wet)
    def save(s, name, room=1.6, tone=5200, rms=.085):
        n = int(room * SR); t = T(room); F = np.fft.rfftfreq(s.n, 1 / SR); y = np.zeros_like(s.dry)
        for c in range(2): h = np.zeros(s.n); h[:n] = noise(room, 180, tone) * np.exp(-t * 6.9 / room) * np.minimum(t / .012, 1); h /= np.sqrt((h ** 2).sum()); y[:, c] = s.dry[:, c] + np.fft.irfft(np.fft.rfft(s.wet[:, c] * .8 + s.wet[:, 1 - c] * .2) * np.fft.rfft(h), s.n)
        for c in range(2): Y = np.fft.rfft(y[:, c]); Y *= 1 / (1 + (32 / np.maximum(F, 1)) ** 4) / (1 + (F / 12500) ** 4); y[:, c] = np.fft.irfft(Y, s.n)
        y *= rms / np.sqrt((y ** 2).mean()); y = np.tanh(y * 1.05) / 1.05; pk = np.abs(y).max(); y *= min(1, .89 / pk); y = np.r_[y, y[:int(.4 * SR)]]; w = f'/tmp/{name}.wav'
        with wave.open(w, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-codec:a', 'libmp3lame', '-b:a', '80k', f'{OUT}/lagu_{name}.mp3'], check=True); print(name, round(s.len, 4), 'detik, puncak', round(pk, 2)); return round(s.len, 5)
def tune(s, bar, line, play, g, pan=0, wet=.35, up=0):
    """line: 'beat:note:length ...' per bar, separated by |"""
    for i, b in enumerate(line.split('|')):
        for w in b.split(): t, n, d = w.split(':'); s.put(bar + i, float(t), play(int(n) + up, float(d)), g, pan, wet, rng.uniform(-.006, .008))
def kopi():  # lo-fi, slow and warm
    s = Song(76, 16); C = [(53, 60, 64, 67, 69), (52, 59, 62, 67, 69), (50, 57, 60, 65, 69), (55, 58, 62, 65, 69), (53, 60, 64, 67, 69), (45, 60, 64, 67, 71), (50, 57, 60, 65, 72), (48, 58, 62, 64, 69)]
    for b in range(16):
        c = C[b % 8]
        for k, n in enumerate(c[1:]): s.put(b, 0, ep(n, 3.0), .17, -.3 + k * .2, .3, k * .012); s.put(b, 2.5, ep(n, 1.4), .1, -.3 + k * .2, .3, k * .01)
        s.put(b, 0, bass(c[0] - 12, .9), .24, 0, .03); s.put(b, 2.5, bass(c[0] - 12 + (7 if b % 2 else 0), .5), .16, 0, .03)
        for k in (0, 2.5): s.put(b, k, kick(), .32, 0, .03)
        for k in (1, 3): s.put(b, k, snare(), .2, .1, .18, .012)
        for k in range(8): s.put(b, k * .5 + (.09 if k % 2 else 0), hat(), .055 if k % 2 else .035, .35, .08)
    A = '0:76:1 1.5:74:.5 2:72:1.5|0.5:71:1 2:67:1.5|0:69:.75 1:72:.75 2:77:1.5|1:76:.5 1.5:74:.5 2.5:70:1.2|0:76:1 1.5:77:.5 2:79:1.5|0.5:76:.5 1:71:1 2.5:72:1|0:69:1 1:72:.5 1.5:74:.5 2:72:1.5|0:70:1 1.5:67:2'
    tune(s, 0, A, lambda n, d: kalimba(n, 1.8), .2, .25); tune(s, 8, A, lambda n, d: flute(n - 12, d * s.b * .95), .075, -.2, .5); tune(s, 8, '2.5:84:1||3:81:1||2.5:84:1||3:81:1|', lambda n, d: kalimba(n, 1.8), .1, .4)
    x = noise(s.len, 1400, 7000) * .012 * (rng.random(s.n) > .9994).astype(float); v = noise(s.len, 200, 5000) * .006; s.dry += np.stack([v, np.roll(v, 999)], 1); k = np.where(rng.random(s.n) > .99993)[0]
    for i in k: j = np.arange(60); s.dry[(i + j) % s.n] += (np.exp(-j / 9) * rng.uniform(.02, .06))[:, None]
    return s.save('kopi', 1.3, 4200)
def taman():  # waltz for a lake: nylon guitar and flute
    s = Song(96, 24, 3); C = [(48, 55, 60, 64), (45, 57, 60, 64), (41, 57, 60, 65), (43, 55, 59, 65), (48, 55, 60, 67), (52, 55, 59, 64), (41, 57, 60, 65), (43, 55, 62, 65)]
    for b in range(24):
        c = C[b % 8]
        for k, n in enumerate((c[0], c[1], c[2], c[3], c[2], c[1])): s.put(b, k * .5, pluck(n + (0 if k else 0), 2.2, .45), .3 if k == 0 else .19, -.25, .28, rng.uniform(0, .008))
        s.put(b, 0, pad((c[1], c[2], c[3]), 3 * s.b + .9), .06, 0, .4); s.put(b, 1, hat(.04), .02, .4, .1); s.put(b, 2, hat(.04), .02, .4, .1)
    A = '0:76:2 2:74:1|0:72:3|0:69:1 1:72:1 2:77:1|0:74:3|0:79:2 2:77:1|0:76:2 2:71:1|0:72:1 1:77:1 2:76:1|0:74:3'; B = '0:84:2 2:83:1|0:81:3|0:77:1 1:81:1 2:84:1|0:83:2 2:79:1|0:79:1.5 1.5:81:.5 2:79:1|0:76:3|0:77:1 1:76:1 2:72:1|0:72:3'
    f = lambda n, d: flute(n, d * s.b * .97); tune(s, 0, A, f, .11, .2, .5); tune(s, 8, B, f, .095, .2, .5); tune(s, 16, A, lambda n, d: kalimba(n, 2.2), .2, .25, .45); tune(s, 16, '0:64:2|0:60:3|0:65:3|0:62:3|0:67:3|0:64:3|0:65:3|0:59:3', f, .06, -.2, .5)
    for b in range(0, 24, 4): s.put(b, 2.5, kalimba(91, 1.5), .05, .6, .7); s.put(b, 2.75, kalimba(96, 1.5), .04, -.5, .7)
    return s.save('taman', 2.0, 5200)
def malam():  # night city: pads and kalimba
    s = Song(64, 16); C = [(45, 57, 60, 64, 71), (41, 57, 60, 64, 67), (48, 55, 59, 64, 67), (43, 55, 59, 62, 69)] * 2 + [(38, 57, 60, 65, 69), (43, 55, 59, 65, 71), (40, 55, 59, 62, 67), (45, 57, 60, 64, 72), (41, 57, 60, 64, 69), (43, 59, 62, 65, 69), (48, 55, 60, 64, 71), (40, 56, 59, 62, 68)]
    for b in range(16):
        c = C[b]; s.put(b, 0, pad(c[1:], 4 * s.b + 1.2), .3, 0, .45); s.put(b, 0, bass(c[0], 1.9), .2, 0, .08); s.put(b, 2.5, bass(c[0] + 7, 1.0), .1, 0, .08)
        for k, i in enumerate((1, 3, 2, 4, 3, 2, 4, 3)): s.put(b, k * .5, kalimba(c[i] + 12, 1.9), .15 if k % 4 == 0 else .1, [-.4, .4][k % 2], .55, rng.uniform(0, .012))
        if b % 2: s.put(b, 3, noise(.9, 5000, 11000) * np.sin(np.pi * T(.9) / .9) ** 2, .012, .5, .5)
    tune(s, 0, '1:84:2|2:83:1.5|1:79:2 3:76:1|1:81:2.5|1:84:1 2:88:2|1.5:84:2|1:83:2|2:81:1.5|0:77:1.5 2:81:1.5|1:83:2.5|0:79:1.5 2:78:1|1:76:2.5|0:81:1.5 2:84:1.5|1:86:2|0:88:1 1:84:1 2:83:1.5|1:80:2.5', lambda n, d: ep(n, d * s.b + 1), .1, .1, .6)
    return s.save('malam', 2.8, 4200)
def semangat():  # working mood: ukulele, claps, whistle
    s = Song(112, 16); C = [(48, 60, 64, 67, 72), (43, 59, 62, 67, 71), (45, 60, 64, 69, 72), (41, 60, 65, 69, 72)] * 3 + [(41, 60, 65, 69, 72), (43, 59, 62, 67, 71), (48, 60, 64, 67, 72), (43, 59, 65, 67, 71)]
    for b in range(16):
        c = C[b]
        for k, g in ((0, .16), (1, .13), (1.5, .1), (2.5, .13), (3, .14), (3.5, .1)):
            for i, n in enumerate(c[1:] if k in (0, 1, 3) else c[:0:-1]): s.put(b, k, pluck(n, .9, .75, 0), g, -.25, .18, i * .009)
        s.put(b, 0, bass(c[0] - 12 if c[0] > 44 else c[0], .45), .2, 0, .02); s.put(b, 1.5, bass(c[0] + (7 if c[0] < 44 else -5), .3), .13, 0, .02); s.put(b, 2, bass(c[0] - 12 if c[0] > 44 else c[0], .4), .17, 0, .02)
        for k in range(4): s.put(b, k, kick(), .24 if k % 2 == 0 else 0, 0, .02)
        for k in (1, 3): s.put(b, k, clap(), .2, .15, .2)
        for k in range(8): s.put(b, k * .5, hat(.045), .045 if k % 2 else .025, .4, .06)
    A = '0:76:.5 .5:79:.5 1:84:1 2.5:83:.5 3:79:1|0:74:.5 .5:79:.5 1:83:1.5 3:79:.5|0:76:.5 .5:81:.5 1:84:1 2.5:86:.5 3:84:.5|0:81:1 1.5:79:.5 2:77:1.5'; W = lambda n, d: flute(n, d * s.b * .9)
    tune(s, 0, A, lambda n, d: kalimba(n, 1.0), .2, .2, .25); tune(s, 4, A, W, .095, .2, .3); tune(s, 8, A, lambda n, d: kalimba(n, 1.0), .2, .2, .25); tune(s, 8, A, lambda n, d: W(n - 5 if n in (84, 79) else n - 4, d), .045, -.3, .3)
    tune(s, 12, '0:84:.5 .5:81:.5 1:77:1 2:81:.5 2.5:84:1|0:83:.5 .5:79:.5 1:74:1 2:79:1.5|0:76:.5 .5:79:.5 1:84:.5 1.5:88:1.5|0:86:.5 .5:83:.5 1:79:1 2.5:77:.5 3:74:.8', W, .1, .2, .3)
    return s.save('semangat', .9, 6000)
def hujan():  # piano by a wet window
    s = Song(68, 16); C = [(41, 53, 57, 60, 64), (40, 52, 55, 59, 62), (38, 53, 57, 60, 65), (43, 53, 58, 62, 65), (41, 53, 57, 60, 67), (45, 52, 55, 60, 64), (46, 53, 58, 62, 65), (48, 52, 58, 60, 67)]
    for b in range(16):
        c = C[b % 8]; s.put(b, 0, piano(c[0], 3.6), .26, -.2, .3)
        for k, i in enumerate((1, 2, 3, 4, 3, 2, 3, 4)): s.put(b, k * .5, piano(c[i], 2.4), .1 if k else .13, -.12, .32, rng.uniform(0, .016))
        s.put(b, 0, pad(c[1:4], 4 * s.b + 1.2), .045 if b < 8 else .08, 0, .5)
    tune(s, 0, '0:72:1.5 2:76:1.5|0.5:74:1 2:71:1.5|0:69:1 1:72:1 2:77:1.5|1:74:2.5|0:72:1.5 2:79:1.5|0.5:76:2|0:77:1 1:74:1 2:70:1.5|0:72:3|0:84:1.5 2:81:1.5|0.5:79:1 2:76:1.5|0:77:1 1:81:1 2:84:1.5|1:82:1 2:79:1.5|0:81:1.5 2:79:1|0.5:76:1 2:72:1.5|0:74:1 1:77:1 2:74:1|0:72:3.4', lambda n, d: piano(n, 3), .24, .15, .4)
    return s.save('hujan', 2.4, 4600)
def main_():  # the title waltz: music box
    s = Song(84, 16, 3); C = [(53, 57, 60, 65), (50, 57, 62, 65), (46, 58, 62, 65), (48, 58, 60, 64), (53, 57, 60, 69), (57, 60, 64, 69), (46, 58, 62, 67), (48, 55, 60, 64)]
    for b in range(16):
        c = C[b % 8]; s.put(b, 0, kalimba(c[0], 2), .26, -.1, .35)
        for k in (1, 2):
            for n in c[1:]: s.put(b, k, kalimba(n, 1.4), .08, -.25, .35, rng.uniform(0, .006))
        s.put(b, 0, pad(c[1:], 3 * s.b + 1), .1, 0, .5)
    A = '0:81:1 1:84:1 2:89:1|0:86:2 2:84:1|0:82:1 1:86:1 2:89:1|0:88:2 2:84:1|0:81:1 1:84:1 2:93:1|0:91:1 1:88:1 2:84:1|0:86:1 1:82:1 2:79:1|0:84:3'
    tune(s, 0, A, lambda n, d: kalimba(n, 2.2), .22, .2, .5); tune(s, 8, A, lambda n, d: kalimba(n, 2.2), .2, .2, .5); tune(s, 8, '0:69:3|0:65:3|0:70:3|0:67:3|0:72:3|0:69:3|0:70:3|0:67:3', lambda n, d: flute(n, d * s.b * .95), .06, -.2, .5)
    return s.save('kotak', 2.2, 6500)
if __name__ == '__main__': os.makedirs(OUT, exist_ok=True); json.dump({k: f() for k, f in dict(kopi=kopi, taman=taman, malam=malam, semangat=semangat, hujan=hujan, kotak=main_).items()}, open(os.path.join(os.path.dirname(__file__), 'lagu.json'), 'w'))
