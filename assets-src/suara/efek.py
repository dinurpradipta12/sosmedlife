"""Cuts, cleans and levels the recorded sounds, then packs them: one sprite for short effects, one loop per ambience.
Sources are cloned from GitHub into $SUARA (default /home/claude/suara); licences are listed in docs/08-suara.md.
Run: python3 assets-src/suara/efek.py -> public/suara/efek.mp3, public/suara/latar_*.mp3, src/content/suara.json"""
import json, os, subprocess, wave
import numpy as np
SR = 44100; ROOT = os.path.join(os.path.dirname(__file__), '../..'); OUT = ROOT + '/public/suara'; S = os.environ.get('SUARA', '/home/claude/suara'); K = S + '/kenney-interface-sounds/addons/kenney_interface_sounds/'; FC = S + '/fc/'; PZ = S + '/src/petz_'; BL = S + '/blanket/data/resources/sounds/'
def read(f, ch=1): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); return x if ch == 1 else x.reshape(-1, ch)
def band(x, lo, hi): n = len(x); F = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(F, 1)) ** 6) / (1 + (F / hi) ** 8), n)
def write(x, name, rate):
    w = '/tmp/_s.wav'; x = np.atleast_2d(x.T).T; f = wave.open(w, 'wb'); f.setnchannels(x.shape[1]); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); f.close(); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-codec:a', 'libmp3lame', '-b:a', rate, f'{OUT}/{name}.mp3'], check=True)
# name: (file, start, longest, loudness, low cut, pitch)
E = dict(
 tap=(K + 'click_003.wav', 0, .3, .2, 200, 1), open=(K + 'maximize_006.wav', 0, .6, .2, 150, 1), close=(K + 'minimize_006.wav', 0, .6, .2, 150, 1), place=(K + 'drop_002.wav', 0, .5, .26, 100, 1), pick=(K + 'select_002.wav', 0, .4, .2, 150, 1), warn=(K + 'error_004.wav', 0, .7, .22, 120, 1), pilih=(K + 'confirmation_001.wav', 0, 1, .22, 150, 1),
 tanah1=(FC + 'footstep_dirt_1.wav', None, .32, .16, 90, 1), tanah2=(FC + 'footstep_dirt_3.wav', None, .32, .16, 90, 1), tanah3=(FC + 'footstep_dirt_5.wav', None, .32, .16, 90, 1), rumput1=(FC + 'footstep_grass_light_step_1.wav', None, .3, .13, 200, 1), rumput2=(FC + 'footstep_grass_light_step_3.wav', None, .3, .13, 200, 1), rumput3=(FC + 'footstep_grass_light_step_5.wav', None, .3, .13, 200, 1), lantai1=(FC + 'footstep_dirt_7.wav', None, .16, .16, 60, .8), lantai2=(FC + 'footstep_dirt_5.wav', None, .16, .16, 60, .74),
 pintu=(FC + 'door_open_1.wav', None, .95, .24, 70, 1), tutup=(FC + 'door_close_1.wav', None, .7, .26, 60, 1), lemari=(FC + 'closet_door_open_1.wav', None, 1.3, .2, 90, 1), laci=(FC + 'wood_drawer_opened_1.wav', None, .9, .2, 90, 1), saklar=(FC + 'light_switch_on.wav', None, .18, .22, 200, 1), saklar2=(FC + 'light_switch_off.wav', None, .28, .22, 200, 1), kertas=(FC + 'paper_picked_up_1.wav', None, .7, .18, 200, 1), halaman=(FC + 'paper_picked_up_4.wav', None, .8, .18, 200, 1), sruput=(FC + 'sipping_1.wav', None, 1, .2, 200, 1), teguk=(FC + 'drinking_and_swallowing_1.wav', None, 1.5, .2, 120, 1), tuang=(FC + 'liquid_pouring_2.wav', .3, 1.8, .16, 150, 1), kain=(FC + 'clothes_ruffle_2.wav', .2, 1.3, .15, 150, 1), kain2=(FC + 'clothes_ruffle_1.wav', .2, 1.3, .14, 150, 1), ketik=(FC + 'typing_on_old_keyboard_2.wav', .1, 2.1, .13, 200, 1), gelas=(FC + 'glass_clink_2.wav', None, .55, .14, 400, 1), plung=(FC + 'object_dropped_in_water_2.wav', None, .9, .24, 100, 1), cipak=(FC + 'splash_small_2.wav', None, .7, .2, 150, 1), ketuk=(FC + 'door_knock_1.wav', None, 1, .24, 70, 1),
 meong1=(FC + 'meow_2.wav', None, .5, .2, 250, 1), meong2=(PZ + 'kitty_meow2.ogg', None, .95, .2, 250, 1), meong3=(FC + 'meow_3.wav', None, .5, .2, 250, 1), dengkur=(FC + 'cat_purring.wav', 4, 3.2, .17, 60, 1), kunyah=(FC + 'cat_eating.wav', 6, 2.2, .16, 200, 1), guguk=(PZ + 'puppy_bark_3.ogg', None, 1.1, .2, 200, 1.18), rengek=(PZ + 'puppy_moaning.ogg', None, .6, .17, 200, 1), cicit=(PZ + 'hamster_squeak.ogg', None, 1.1, .15, 400, 1.35), cicit2=(PZ + 'hamster_squeak.ogg', None, .7, .13, 400, 1.75), ayam=(PZ + 'rooster_crow.ogg', None, 2.3, .15, 250, 1))
def chirp(seed):  # a budgie, synthesised: a few quick sliding whistles
    r = np.random.default_rng(seed); out = np.zeros(int(.9 * SR)); t0 = 0
    for _ in range(4 + seed % 3):
        d = r.uniform(.045, .1); t = np.arange(int(d * SR)) / SR; a, b = r.uniform(2900, 4300), r.uniform(3000, 5200); f = a + (b - a) * (t / d) + 260 * np.sin(2 * np.pi * r.uniform(28, 44) * t); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** .7; i = int(t0 * SR); out[i:i + len(s)] += s[:len(out) - i]; t0 += d + r.uniform(.03, .09)
        if t0 > .75: break
    return out
def cut(f, start, longest, rms, lo, pitch):
    x = read(f); x = band(x, lo, 14000)
    if pitch != 1: x = np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
    e = np.sqrt(np.convolve(x ** 2, np.ones(220) / 220, 'same'))
    if start is None: i = max(0, int(np.argmax(e > e.max() * .12)) - 200)
    else: i = int(start * SR)
    x = x[i:i + int(longest * SR)]; e = e[i:i + len(x)]; last = len(e) - int(np.argmax(e[::-1] > e.max() * .02)); x = x[:min(len(x), last + 900)].copy(); n = min(len(x) // 3, int(.05 * SR)); x[-n:] *= np.linspace(1, 0, n) ** 1.5; m = min(60, len(x) // 8); x[:m] *= np.linspace(0, 1, m); loud = np.sort(np.abs(x))[-max(1, len(x) // 5):]; x *= rms / np.sqrt((loud ** 2).mean()); return np.tanh(x * 1.1) / 1.1
def main():
    os.makedirs(OUT, exist_ok=True); clips = {k: cut(*v) for k, v in E.items()}; clips.update({f'kicau{i}': chirp(i) * .3 for i in (1, 2, 3)}); at = {}; buf = [np.zeros(int(.1 * SR))]; pos = .1
    for k, x in clips.items(): at[k] = [round(pos, 4), round(len(x) / SR, 4)]; gap = np.zeros(int(.12 * SR)); buf += [x, gap]; pos += (len(x) + len(gap)) / SR
    write(np.concatenate(buf), 'efek', '80k'); print('efek', round(pos, 1), 'detik,', len(at), 'suara')
    L = {}
    for k, (f, a, d, rms, lo, hi) in dict(hujan=('rain', 10, 24, .1, 80, 9000), petir=('storm', 1, 21, .1, 40, 8000), burung=('birds', 20, 26, .06, 500, 11000), jangkrik=('summer-night', 6, 24, .06, 200, 10000), angin=('wind', .5, 12, .08, 60, 5000), air=('stream', 20, 20, .08, 150, 9000), kota=('city', 1, 20, .08, 60, 7000), kafe=('coffee-shop', .5, 14, .08, 90, 8000)).items():
        x = read(BL + f + '.ogg', 2); X = 2.0; i, n, c = int(a * SR), int(d * SR), int(X * SR); y = x[i:i + n + c]; y = np.stack([band(y[:, q], lo, hi) for q in (0, 1)], 1); w = np.sin(np.linspace(0, np.pi / 2, c))[:, None]; z = y[:n].copy(); z[:c] = y[:c] * w + y[n:n + c] * w[::-1]; z *= rms / np.sqrt((z ** 2).mean()); z = np.tanh(z * 1.2) / 1.2; write(np.r_[z, z[:int(.4 * SR)]], 'latar_' + k, '64k'); L[k] = round(n / SR, 5)
    songs = json.load(open(os.path.join(os.path.dirname(__file__), 'lagu.json'))); json.dump(dict(efek=at, latar=L, lagu=songs), open(ROOT + '/src/content/suara.json', 'w'), indent=0); print(L)
if __name__ == '__main__': main()
