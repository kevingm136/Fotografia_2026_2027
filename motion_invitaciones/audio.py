"""Synthesised soundtrack (120 BPM) + SFX for the 15 s invitation ad.
Original, royalty-free: generated here with numpy. Output: audio.wav (48 kHz stereo)."""
import numpy as np, wave

SR = 48000
DUR = 46.0
N = int(SR * DUR)
rng = np.random.default_rng(3)
L = np.zeros(N); R = np.zeros(N)
BEAT = 0.5  # 120 BPM


def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2) * 1.414
    R[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2) * 1.414


def env(n, a, d):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    e *= np.exp(-np.arange(n) / (d * SR)); return e


def lp(x, a):  # simple one-pole low-pass, a in (0,1)
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y


def note(f, dur, kind='pad'):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'pad':
        s = sum(np.sin(2 * np.pi * f * m * t + d) / m ** 1.6 for m, d in [(1, 0), (2, .3), (3, .7), (4, 1.1)])
        s += 0.5 * np.sin(2 * np.pi * f * 1.004 * t)
        e = np.minimum(1, t / 0.35) * np.minimum(1, (dur - t) / 0.4).clip(0)
        return s * e
    if kind == 'pluck':
        s = sum(np.sin(2 * np.pi * f * m * t) / m ** 2 for m in (1, 2, 3, 5))
        return s * env(n, 0.003, 0.22)
    if kind == 'bell':
        s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t)
        return s * env(n, 0.002, 0.6)


def mtof(m): return 440 * 2 ** ((m - 69) / 12)


def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.16)


def hat():
    n = int(0.06 * SR); x = rng.standard_normal(n); x = x - lp(x, 0.35)
    return x * env(n, 0.0005, 0.018)


def snap():
    n = int(0.25 * SR); x = rng.standard_normal(n); x = x - lp(x, 0.08)
    return x * env(n, 0.001, 0.06)


def whoosh(dur=0.45, up=True):
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n)
    sweep = np.linspace(0.02, 0.35, n) if up else np.linspace(0.35, 0.02, n)
    y = np.zeros(n); acc = 0.0
    for i in range(n):
        acc += sweep[i] * (x[i] - acc); y[i] = acc
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    if up: shape = shape * np.clip(t / dur * 1.6, 0, 1)
    return y * shape * 2.2


def hit(f=55):
    n = int(1.4 * SR); t = np.arange(n) / SR
    b = np.sin(2 * np.pi * (f + 60 * np.exp(-t * 18)) * t) * env(n, 0.001, 0.45)
    nz = rng.standard_normal(n); nz = lp(nz, 0.15) * env(n, 0.001, 0.05)
    return b + nz * 0.8


def click():
    n = int(0.03 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 2400 * t) * env(n, 0.0003, 0.006) + rng.standard_normal(n) * env(n, 0.0002, 0.003) * .5


def shimmer(base=88):
    n = int(1.2 * SR); out = np.zeros(n)
    for k, m in enumerate([base, base + 4, base + 7, base + 12, base + 16]):
        s = note(mtof(m), 1.2 - k * 0.06, 'bell'); i = int(k * 0.045 * SR)
        out[i:i + len(s)] += s[: n - i] * 0.5
    return out


def paper():
    n = int(0.35 * SR); x = rng.standard_normal(n); x = x - lp(x, 0.2)
    am = (1 + np.sin(np.arange(n) / SR * 2 * np.pi * 37)) / 2
    return x * am * np.sin(np.pi * np.arange(n) / n) * 0.6


# ---------------- Music ----------------
# D major, I – vi – IV – V  (D, Bm, G, A), 2 bars of 4 beats = 4 s per chord pair -> 1 chord per 2 s
chords = [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]]
bass = [38, 35, 31, 33]
mus_L = np.zeros(N); mus_R = np.zeros(N)
saveL, saveR = L.copy(), R.copy()
for ci in range(23):
    t0 = ci * 2.0
    if t0 >= 40.0: break
    ch = chords[ci % 4]
    for j, m in enumerate(ch):
        add(note(mtof(m), 2.1, 'pad'), t0, 0.045, pan=(-0.5 + j / 3))
    add(note(mtof(bass[ci % 4]), 1.9, 'pad'), t0, 0.09)
    # arpeggio plucks on 8ths
    for k in range(8):
        tt = t0 + k * 0.25
        if (35.0 <= tt < 40.0 or tt < 3.5) and k % 2: continue
        m = ch[[0, 2, 1, 3, 2, 1, 3, 2][k]] + 12
        add(note(mtof(m), 0.4, 'pluck'), tt, 0.05, pan=0.35 if k % 2 else -0.35)
# final resolve chord at the logo
for j, m in enumerate([50, 62, 66, 69, 74, 78]):
    add(note(mtof(m), 5.5, 'pad'), 40.1, 0.05, pan=(-0.6 + j / 4))
add(shimmer(86), 40.2, 0.22)
# drums: build from 2.0, calm (no drums) 11.0–13.0
for b in range(int(DUR / BEAT)):
    t = b * BEAT
    if t < 3.5 or 35.0 <= t: continue
    add(kick(), t, 0.55)
    if b % 2 == 1: add(snap(), t, 0.10)
    add(hat(), t + 0.25, 0.10, pan=0.3)
    add(hat(), t, 0.05, pan=-0.3)
musL, musR = L - saveL, R - saveR
L[:] = 0; R[:] = 0

# ---------------- SFX (lead visual impact by ~2 frames) ----------------
lead = 2 / 30
add(whoosh(0.4), 0.0, 0.35)
add(hit(48), 0.42 - lead, 0.55)
add(paper(), 1.55, 0.35)
add(paper(), 1.95, 0.25, pan=0.2)
add(whoosh(0.5), 2.2, 0.4)
add(shimmer(91), 4.9, 0.1)
for i in range(3): add(paper(), 7.6 + i * 0.12, 0.25, pan=(-0.5 + i * 0.5))
add(shimmer(91), 10.5, 0.1)
for c in (11.6, 14.3):
    add(whoosh(0.42), c - 0.36, 0.7, pan=-0.4)
add(hit(40), 12.85 - lead, 0.6); add(snap(), 12.85 - lead, 0.25)
add(click(), 14.8, 0.5); add(click(), 15.4, 0.5)
add(click(), 17.4, 0.9); add(whoosh(0.35), 17.55, 0.35)
for c in (22.7, 24.15, 25.7, 27.25, 28.35): add(whoosh(0.35, up=False), c - 0.2, 0.18)
add(click(), 24.35, 0.4)
add(click(), 29.4, 0.9)
add(note(mtof(93), 0.6, 'bell'), 29.5, 0.25); add(note(mtof(100), 0.6, 'bell'), 29.58, 0.2)
add(whoosh(0.4), 30.05, 0.55)
add(note(mtof(88), 0.5, 'bell'), 30.95, 0.3); add(note(mtof(95), 0.7, 'bell'), 31.05, 0.25)
add(click(), 32.35, 0.6); add(whoosh(0.4), 32.3, 0.3)
add(whoosh(0.4), 34.85, 0.6)
add(shimmer(88), 35.85, 0.16, pan=0.3); add(shimmer(90), 36.55, 0.16, pan=-0.3)
add(whoosh(0.6, up=False), 37.2, 0.3)
add(whoosh(0.4), 39.65, 0.6)
add(hit(44), 40.25 - lead, 0.75)
add(click(), 41.45, 0.6)
sfxL, sfxR = L.copy(), R.copy()

import subprocess
VO = [(1, 0.3), (2, 3.9), (3, 7.6), (4, 14.3), (5, 18.3), (6, 28.6), (7, 35.3), (8, 40.4)]
voL = np.zeros(N)
for i, t0 in VO:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'vo/vo{i}.mp3', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    v = np.frombuffer(raw, np.int16).astype(float) / 32768
    j = int(t0 * SR); v = v[: N - j]; voL[j:j + len(v)] += v
# smooth envelope of the voice -> duck the music bed under it
envv = np.abs(voL); k = int(0.25 * SR)
envv = np.convolve(envv, np.ones(k) / k, mode='same')
envv = np.clip(envv / (envv.max() * 0.25), 0, 1)
duck = 1 - 0.62 * envv
fade = np.ones(N); fs = int(44.6 * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
vo_gain = 1.0 / max(1e-6, np.abs(voL).max()) * 0.95
outL = (musL * duck * 0.7 + sfxL * (1 - 0.35 * envv)) * fade * 0.55 + voL * vo_gain
outR = (musR * duck * 0.7 + sfxR * (1 - 0.35 * envv)) * fade * 0.55 + voL * vo_gain
pk = max(np.abs(outL).max(), np.abs(outR).max())
outL, outR = outL / pk * 0.89, outR / pk * 0.89
data = (np.stack([outL, outR], 1) * 32767).astype(np.int16)
with wave.open('audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
print('audio.wav', data.shape[0] / SR, 's')
