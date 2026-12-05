"""Synthesised score + SFX for the KM Fotografía motion ad (30 s, 120 BPM, numpy only).
Every hit is placed on the same timeline as src/main.js. Output: float32 stereo WAV-ready raw."""
import numpy as np, sys, wave

SR = 48000
DUR = 30.0
N = int(SR * DUR)
BPM = 120
BEAT = 60 / BPM
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)

def t_(d): return np.arange(int(d * SR)) / SR
def place(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N: return
    s = sig[: N - i] * gain
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(s)] += s * l * 1.41; R[i:i + len(s)] += s * r * 1.41
def place_st(sl, sr_, at, gain=1.0):
    i = int(at * SR); n = min(len(sl), N - i)
    L[i:i + n] += sl[:n] * gain; R[i:i + n] += sr_[:n] * gain
def note(m): return 440.0 * 2 ** ((m - 69) / 12)
def fft_filter(x, lo=None, hi=None, order=2):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if hi: g *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * g, len(x))
def env(n, a, d, sustain=0.0, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(t / max(a, 1e-4), 1.0)
    dec = np.exp(-np.maximum(t - a, 0) * curve / max(d, 1e-4))
    return e * (sustain + (1 - sustain) * dec)
def svf_sweep(x, f0, f1, q=0.7, shape='exp'):
    """time-varying state-variable band-pass (whooshes)"""
    n = len(x); y = np.zeros(n); low = band = 0.0
    k = np.linspace(0, 1, n)
    fc = f0 * (f1 / f0) ** k if shape == 'exp' else f0 + (f1 - f0) * k
    F = 2 * np.sin(np.pi * np.minimum(fc, SR / 6) / SR); damp = 1 / q
    for i in range(n):
        low += F[i] * band; high = x[i] - low - damp * band; band += F[i] * high; y[i] = band
    return y

# ------------------------------------------------------------------ music
CHORDS = [  # Fmaj9, Am7, Dm9, Bbmaj7(#11) — warm, optimistic, elegant
    [53, 57, 60, 64, 67], [57, 60, 64, 67, 71], [50, 57, 60, 64, 65], [46, 53, 57, 62, 64]]
ROOTS = [41, 45, 38, 46]

def pad_voice(freq, d):
    t = t_(d); s = np.zeros_like(t)
    for det in (-0.09, 0.0, 0.11):
        f = freq * 2 ** (det / 12)
        ph = 2 * np.pi * f * t + rng.uniform(0, 6.28)
        s += (2 * ((f * t + ph / 6.28) % 1) - 1) * 0.33  # saw
    return s

def pad(t0, t1, chord_idx, gain=0.06, bright=1800):
    d = t1 - t0
    sl = np.zeros(int(d * SR)); sr_ = np.zeros(int(d * SR))
    for j, m in enumerate(CHORDS[chord_idx]):
        v = pad_voice(note(m), d)
        if j % 2: sl += v * 0.8; sr_ += v * 1.0
        else: sl += v * 1.0; sr_ += v * 0.8
    e = env(len(sl), 0.35, d, sustain=1.0) * np.minimum(1, (d - np.arange(len(sl)) / SR) / 0.3).clip(0, 1)
    sl = fft_filter(sl, hi=bright) * e; sr_ = fft_filter(sr_, hi=bright) * e
    place_st(sl, sr_, t0, gain)

def pluck(freq, d=0.6, bright=1.0):
    t = t_(d)
    s = np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 9) + 0.2 * np.sin(6 * np.pi * freq * t) * np.exp(-t * 14)
    return s * env(len(t), 0.004, d, curve=6.0 / bright)

def kick():
    t = t_(0.45); f = 56 + 100 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 9.5) + 0.35 * fft_filter(rng.standard_normal(len(t)), lo=1500) * np.exp(-t * 180)
    return s

def clap():
    t = t_(0.35); n = rng.standard_normal(len(t)); e = np.zeros_like(t)
    for o in (0, 0.011, 0.022): e += np.exp(-np.maximum(t - o, 0) * 60) * (t >= o)
    e += 0.6 * np.exp(-t * 16)
    return fft_filter(n, lo=900, hi=6000) * e

def hat(open_=False):
    t = t_(0.25 if open_ else 0.07); n = rng.standard_normal(len(t))
    return fft_filter(n, lo=7000) * np.exp(-t * (14 if open_ else 70))

def bass(freq, d):
    t = t_(d); s = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t)
    return s * env(len(t), 0.01, d, sustain=0.7) * np.minimum(1, (d - t) / 0.05).clip(0, 1)

# chord per bar (2 s)
for bar in range(15):
    t0 = bar * 2.0
    ci = bar % 4
    if t0 >= 26: ci = 0
    bright = 900 if t0 < 3 else (1400 if t0 >= 25 else 2200)
    pad(t0, min(t0 + 2.06, DUR), ci, gain=0.075 if t0 < 3 else 0.085, bright=bright)

# arpeggio plucks (16ths in groove, 8ths in intro & outro)
arp_pat = [0, 2, 4, 1, 3, 2, 4, 1]
step = BEAT / 2
for i in range(int(DUR / step)):
    t = i * step
    ci = int(t // 2) % 4 if t < 26 else 0
    m = CHORDS[ci][arp_pat[i % 8] % len(CHORDS[ci])] + 12
    if t < 2.9:
        if i % 2 == 0: place(pluck(note(m), 0.9), t + 0.05, 0.05, pan=-0.3 if i % 4 else 0.3)
        continue
    if 24.9 <= t < 25.6: continue
    g = 0.06 if t < 25 else 0.045
    place(pluck(note(m), 0.5, 0.8), t, g, pan=0.35 if i % 2 else -0.35)
    if 3 <= t < 24.9:  # 16th ghost
        place(pluck(note(m + 7), 0.25, 0.5), t + step / 2, g * 0.35, pan=-0.5 if i % 2 else 0.5)

# drums + bass: groove 3.0 → 24.9 (calm before the CTA), soft return 27.0 → 29
K = kick(); C = clap()
duck = np.ones(N)
for b in range(int(DUR / BEAT)):
    t = b * BEAT
    groove = 3.0 <= t < 24.9
    tail = 27.0 <= t < 29.0
    if not (groove or tail): continue
    if 12.5 <= t < 13.0 or 20.5 <= t < 21.0: continue  # air before whips
    place(K, t, 0.46 if groove else 0.3)
    i = int(t * SR); n = int(0.22 * SR)
    if i + n < N: duck[i:i + n] = np.minimum(duck[i:i + n], 0.45 + 0.55 * (np.arange(n) / n) ** 0.6)
    if b % 2 == 1: place(C, t, 0.22 if groove else 0.15, pan=0.05)
    place(hat(), t + BEAT / 2, 0.06, pan=0.25)
    if groove: place(hat(), t, 0.035, pan=-0.25)
    if groove and b % 4 == 3: place(hat(True), t + BEAT / 2, 0.05, pan=0.2)
    ci = int(t // 2) % 4 if t < 26 else 0
    place(bass(note(ROOTS[ci]), BEAT * 0.9), t, 0.11 if groove else 0.07)
L_music, R_music = L * duck, R * duck
L[:] = 0; R[:] = 0

# ------------------------------------------------------------------ SFX
def whoosh(d, f0, f1, q=1.2, gain=1.0, rev=False):
    n = rng.standard_normal(int(d * SR)); y = svf_sweep(n, f0, f1, q)
    t = np.arange(len(y)) / SR; e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.6
    if rev: e = (t / d) ** 2.2 * np.exp(-np.maximum(t - d * 0.92, 0) * 60)
    return y * e * gain
def riser(d, f0=300, f1=2400):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) * 0.25 + np.sin(ph * 1.5) * 0.12
    noise = svf_sweep(rng.standard_normal(len(t)), f0 * 2, f1 * 3, 0.9) * 0.9
    return (tone + noise) * (t / d) ** 2
def impact(gain=1.0, low=50):
    t = t_(2.2); f = low + 12 + 40 * np.exp(-t * 18); ph = 2 * np.pi * np.cumsum(f) / SR
    s = 0.7 * np.sin(ph) * np.exp(-t * 3.2) + 0.25 * np.sin(2 * ph) * np.exp(-t * 4) + 0.5 * fft_filter(rng.standard_normal(len(t)), hi=900) * np.exp(-t * 9)
    return s * gain
def shutter():
    t = t_(0.16); s = np.zeros_like(t)
    for o, g in ((0.0, 1.0), (0.055, 0.7)):
        tt = np.maximum(t - o, 0)
        s += g * (fft_filter(rng.standard_normal(len(t)), lo=2500, hi=9000) * np.exp(-tt * 260) * (t >= o)
                  + 0.5 * np.sin(2 * np.pi * 3100 * tt) * np.exp(-tt * 140) * (t >= o))
    return s
def tick(f=2200, d=0.08):
    t = t_(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * 60) + 0.4 * fft_filter(rng.standard_normal(len(t)), lo=3000) * np.exp(-t * 400)
def stamp(i):
    t = t_(0.45); f = 95 + i * 9 + 60 * np.exp(-t * 40); ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 14)
    slap = fft_filter(rng.standard_normal(len(t)), lo=400, hi=3500) * np.exp(-t * 55)
    ping = 0.18 * np.sin(2 * np.pi * note(72 + [0, 2, 4, 7, 12][i]) * t) * np.exp(-t * 7)
    return body * 0.9 + slap * 0.6 + ping
def chime(base=84, d=2.2):
    t = t_(d); s = np.zeros_like(t)
    for k, (r, a) in enumerate(((1, 1), (2.01, .5), (3.0, .3), (4.17, .2), (5.43, .12))):
        s += a * np.sin(2 * np.pi * note(base) * r * t + k) * np.exp(-t * (2.2 + k * 1.4))
    return s * env(len(t), 0.002, d, sustain=1.0)
def sparkle(at, n=10, gain=0.06):
    for k in range(n):
        place(chime(96 + int(rng.integers(0, 12)), 0.7), at + k * 0.035, gain * (1 - k / n), pan=rng.uniform(-.8, .8))
def pop():
    t = t_(0.18); f = 400 + 900 * np.exp(-t * 40); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 26)

# hook: shutter opens the iris
place(shutter(), 0.03, 0.55)
place(whoosh(0.9, 1800, 300, 0.9), 0.06, 0.32, pan=0.2)
place(riser(2.9, 200, 1400), 0.1, 0.10)
for i, ts in enumerate((0.4, 0.47, 0.54, 1.66, 1.73)): place(tick(3400 + i * 120, 0.04), ts, 0.04, pan=(-1) ** i * 0.3)
# 3.0 lavender reveal + drop
place(impact(0.55, 46), 3.0, 1.0)
place(whoosh(0.8, 400, 3500, 1.0, rev=True), 2.25, 0.35)
place(chime(77, 2.5), 3.0, 0.05, pan=-0.2)
# 5.45→6.0 zoom-through
place(whoosh(0.62, 250, 4500, 1.3, rev=True), 5.4, 0.55, pan=-0.1)
place(impact(0.35, 60), 6.0, 0.8)
place(whoosh(1.2, 4000, 600, 0.9), 6.6, 0.16, pan=0.5)   # glass sweep shimmer
place(chime(91, 1.6), 6.55, 0.035, pan=0.6)
# 8.6 blush→cream reveal, 9.35 cover opens, page flips
place(whoosh(0.9, 500, 2500, 0.8), 8.55, 0.25, pan=-0.3)
place(whoosh(0.9, 900, 300, 1.4), 9.4, 0.22, pan=0.4)
place(whoosh(0.6, 1500, 400, 1.6), 10.6, 0.2, pan=0.5); place(whoosh(0.6, 1500, 400, 1.6), 11.4, 0.2, pan=0.45)
for k in range(10): place(tick(3800 + k * 60, 0.03), 9.5 + k * 0.1, 0.03 * (1 - k / 12), pan=-0.4)   # counter ticks
# 12.72→13.0 whip pan to the flat lay
place(whoosh(0.5, 300, 6000, 1.6, rev=True), 12.52, 0.6, pan=-0.6)
place(whoosh(0.4, 5000, 500, 1.2), 13.0, 0.4, pan=0.6)
for k, ts in enumerate((12.96, 13.08, 13.2, 13.28, 13.36, 13.44, 13.51, 13.58, 13.62)):
    place(pop() * 0.6, ts + 0.09, 0.14, pan=(k % 3 - 1) * 0.5); place(tick(1200 + k * 80, 0.06), ts + 0.09, 0.04, pan=(k % 3 - 1) * 0.5)
for k, ts in enumerate((14.38, 14.5, 14.62, 14.74)): place(pop(), ts, 0.08, pan=(-1) ** k * 0.4)
# 16.15→17.0 dive into the card, 17.0 tangerine reveal
place(whoosh(0.85, 200, 3000, 1.1, rev=True), 16.15, 0.45)
place(impact(0.5, 52), 17.0, 1.0)
place(chime(79, 2.0), 17.02, 0.05)
# stamps on the beat
for i in range(5): place(stamp(i), 17.5 + i * 0.5 - 0.02, 0.5, pan=(i - 2) * 0.18)
sparkle(19.52, 14, 0.07)
place(pop(), 19.72, 0.12)
# 20.66→21.0 whip up to the cotizador
place(whoosh(0.5, 300, 6500, 1.7, rev=True), 20.5, 0.6, pan=0.3)
place(whoosh(0.4, 5500, 500, 1.2), 21.0, 0.4, pan=-0.3)
place(impact(0.3, 58), 21.0, 0.6)
for k in range(14): place(tick(2600 + k * 50, 0.03), 21.45 + k * 0.05, 0.025, pan=0.3)   # price roll
for k in range(4): place(pop() * 0.5, 21.35 + k * 0.08, 0.06, pan=-0.2 + k * .1)
place(tick(1800, 0.09), 22.43, 0.22); place(pop(), 22.45, 0.12)
for k in range(10): place(tick(3000 + k * 70, 0.03), 22.52 + k * 0.075, 0.02, pan=0.2)
place(tick(1600, 0.1), 23.83, 0.25); place(chime(88, 1.6), 23.9, 0.08); place(chime(95, 1.4), 23.98, 0.05)
# 24.72→25.22 iris closes, 25.3 opens (calm before CTA)
place(whoosh(0.5, 3000, 700, 1.0), 24.72, 0.25)
place(shutter(), 25.2, 0.5)
place(whoosh(0.8, 1600, 300, 0.9), 25.32, 0.22)
# 26.45 logo hit
place(whoosh(0.7, 200, 2500, 0.9, rev=True), 25.8, 0.3)
place(impact(0.75, 44), 26.45, 1.0)
place(chime(77, 3.0), 26.47, 0.08, pan=-0.15); place(chime(84, 3.0), 26.5, 0.06, pan=0.15)
sparkle(26.5, 10, 0.04)
place(pop(), 27.0, 0.12)
place(whoosh(0.9, 2500, 6000, 1.2), 28.2, 0.07, pan=0.5)  # CTA shimmer
L_sfx, R_sfx = L.copy(), R.copy()

# ------------------------------------------------------------------ space + master
def reverb_ir(d=2.4, seed=3):
    r = np.random.default_rng(seed); t = np.arange(int(d * SR)) / SR
    ir = r.standard_normal(len(t)) * np.exp(-t * 3.0); ir = fft_filter(ir, hi=5000); ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt(np.sum(ir ** 2))
def conv(x, ir):
    n = len(x) + len(ir); m = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
irL, irR = reverb_ir(seed=3), reverb_ir(seed=4)
mixL = L_music + L_sfx; mixR = R_music + R_sfx
wetL = conv(L_music * 0.6 + L_sfx * 0.35, irL); wetR = conv(R_music * 0.6 + R_sfx * 0.35, irR)
outL = fft_filter(mixL + wetL * 0.32, lo=32, order=3); outR = fft_filter(mixR + wetR * 0.32, lo=32, order=3)
t = np.arange(N) / SR
fade = np.clip((DUR - t) / 1.4, 0, 1) ** 1.5 * np.clip(t / 0.02, 0, 1)
outL *= fade; outR *= fade
peak = max(np.abs(outL).max(), np.abs(outR).max())
outL = np.tanh(outL / peak * 1.2) * 0.89; outR = np.tanh(outR / peak * 1.2) * 0.89
st = np.stack([outL, outR], 1)
pcm = (st * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote', sys.argv[1], f'{N / SR:.2f}s')
