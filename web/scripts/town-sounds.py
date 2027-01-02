#!/usr/bin/env python3
"""Makes the town games' sounds (specs/town-games.md §5) out of nothing but arithmetic, so they are ours.

Usage: python3 scripts/town-sounds.py     (needs numpy and ffmpeg)
Writes src/sound/town.mp3 and src/sound/town-clips.ts, which says where each version of each sound starts.
Every random choice has a fixed seed: the same script makes the same sounds.
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 32000
OUT = Path(__file__).resolve().parents[1] / "src" / "sound"
rng = np.random.default_rng(1729)
# The one scale the town plays in (TG-42): C D E G A, two octaves from middle C.
SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.26, 783.99, 880.00]


def t(secs):
    return np.arange(int(SR * secs)) / SR


def vary(amount):
    return 1 + rng.uniform(-amount, amount)


def partials(freq, secs, parts, attack=0.002):
    """A struck thing: each partial (ratio, loudness, seconds to fade to a third)."""
    x = t(secs)
    out = sum(a * np.sin(2 * np.pi * freq * r * x + rng.uniform(0, 1)) * np.exp(-x / d) for r, a, d in parts)
    return out * np.minimum(1, x / attack)


def noise(secs, low, high):
    """Noise between two pitches."""
    n = int(SR * secs)
    f = np.fft.rfft(rng.normal(size=n))
    hz = np.fft.rfftfreq(n, 1 / SR)
    f *= 1 / (1 + (hz / high) ** 6) * (1 - 1 / (1 + (hz / low) ** 4))
    x = np.fft.irfft(f, n)
    return x / np.abs(x).max()


def band(x, low, high):
    """What there is of a sound between two pitches."""
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / SR)
    f *= 1 / (1 + (hz / high) ** 6) * (1 - 1 / (1 + (hz / low) ** 4))
    y = np.fft.irfft(f, len(x))
    return y / np.abs(y).max()


def fade(x, secs):
    k = np.arange(len(x)) / SR
    return x * np.exp(-k / secs)


def mix(*parts):
    """(start in seconds, sound) pairs, laid over each other."""
    n = max(int(s * SR) + len(x) for s, x in parts)
    out = np.zeros(n)
    for s, x in parts:
        i = int(s * SR)
        out[i : i + len(x)] += x
    return out


def slide(f0, f1, secs, wobble=0.0, rate=0.0):
    x = t(secs)
    f = f0 * (f1 / f0) ** (x / secs) * (1 + wobble * np.sin(2 * np.pi * rate * x))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def stone(step):
    """A ringing stone: a clear note, a stony knock, and a pitch that never changes between versions (TG-41)."""
    f = SCALE[step]
    k = vary(0.12)
    ring = partials(f, 1.5, [(1, 1, 0.42 * k), (2.76, 0.28 * vary(0.3), 0.12), (5.4, 0.12 * vary(0.4), 0.05), (2.0, 0.1, 0.2)])
    return mix((0, ring), (0, 0.25 * fade(noise(0.05, 700, 3500), 0.008)))


def cake():
    return mix(
        (0, fade(slide(150 * vary(0.12), 80, 0.22), 0.05)),
        (0, 0.35 * fade(noise(0.18, 150, 900 * vary(0.2)), 0.03)),
    )


def wobble():
    f = 300 * vary(0.1)
    return mix(*[(0.09 * i, 0.9**i * fade(slide(f, f * 0.72, 0.12), 0.05)) for i in range(4)])


def cherry():
    return mix((0, fade(slide(420 * vary(0.08), 1000, 0.07), 0.05)), (0.05, partials(1318.5, 0.5, [(1, 0.5, 0.12), (2, 0.1, 0.05)])))


def flap():
    gap = 0.085 * vary(0.12)
    return mix(*[(gap * i, (0.9 - 0.12 * i) * fade(noise(0.09, 180, 1300 * vary(0.15)), 0.03)) for i in range(5)])


def coo():
    f = 440 * vary(0.06)
    x1, x2 = slide(f, f * 1.12, 0.16, 0.02, 26), slide(f * 1.15, f * 0.92, 0.42, 0.025, 24)
    env = lambda x: x * np.sin(np.pi * np.arange(len(x)) / len(x)) ** 0.6
    return mix((0, 0.7 * env(x1)), (0.2, env(x2)))


def slice_():
    crunch = noise(0.2, 900, 4200 * vary(0.15)) * (0.4 + 0.6 * (rng.random(int(SR * 0.2)) > 0.6))
    return mix((0, 0.8 * fade(crunch, 0.06)), (0.09, 0.6 * fade(slide(190 * vary(0.1), 110, 0.12), 0.03)))


def bell():
    """A hand bell shaken: the notes G5 and E5, over and over."""
    hit = lambda f: partials(f, 1.2, [(1, 1, 0.5), (2.0, 0.45, 0.3), (3.01, 0.3, 0.16), (4.2, 0.16, 0.07)])
    gap = 0.13 * vary(0.06)
    return mix(*[(gap * i, 0.85**i * hit(SCALE[8 if i % 2 == 0 else 7])) for i in range(5)])


def peck():
    return mix(
        (0, fade(noise(0.05, 500, 2600 * vary(0.2)), 0.012)),
        (0.07 * vary(0.2), 0.8 * fade(slide(520 * vary(0.15), 300, 0.07), 0.02)),
    )


def tune(steps, gap, part):
    return mix(*[(gap * i, part(SCALE[s])) for i, s in enumerate(steps)])


def chime(f):
    return partials(f, 0.9, [(1, 0.8, 0.28), (3, 0.16, 0.09), (4.1, 0.08, 0.05)])


def dance(k):
    return tune([[5, 7, 8, 7, 9], [5, 6, 7, 8, 9], [7, 5, 7, 8, 9]][k], 0.12, chime)


def tick():
    return mix((0, fade(noise(0.04, 1200, 4500 * vary(0.15)), 0.004)), (0, 0.5 * partials(900 * vary(0.12), 0.05, [(1, 1, 0.01)])))


def cog():
    return mix(
        (0, 0.8 * partials(330 * vary(0.1), 0.3, [(1, 1, 0.05), (2.7, 0.5, 0.03), (5.1, 0.25, 0.015)])),
        (0.08, 0.6 * partials(470 * vary(0.1), 0.2, [(1, 1, 0.035), (2.7, 0.4, 0.02)])),
    )


def star(k):
    return tune([[5, 7, 8], [6, 8, 9], [5, 8, 9]][k], 0.09, chime)


def shine(k):
    """The whole slate rings, as a glass does."""
    f = [SCALE[5], SCALE[4], SCALE[8]][k]  # each with its fifth, which is in the scale too (TG-42)
    x = partials(f, 2.0, [(1, 0.7, 0.7), (1.5, 0.35, 0.6), (2, 0.5, 0.5), (3, 0.2, 0.35), (4, 0.1, 0.2)], 0.02)
    return x * (1 + 0.15 * np.sin(2 * np.pi * 5 * t(2.0)))


def sponge():
    n = int(SR * 0.5)
    sweep = np.abs(np.sin(np.pi * 2 * np.arange(n) / n)) ** 0.7
    return noise(0.5, 300, 1700 * vary(0.2)) * sweep


def quack(size):
    """A duck: a buzzy voice through a beak. The bigger the duck, the lower."""
    n = [2, 3, 2][size]
    f0 = [235, 330, 470][size] * vary(0.05)
    out = []
    for i in range(n):
        secs = 0.13 * vary(0.15) * [1.25, 1, 0.8][size]
        x = t(secs)
        f = f0 * (1.12 - 0.35 * x / secs)
        ph = 2 * np.pi * np.cumsum(f) / SR
        form = [1050, 1350, 1800][size]
        voice = sum(np.sin(k * ph) * np.exp(-(((k * f0 - form) / 700) ** 2)) + 0.25 * np.sin(k * ph) / k for k in range(1, 13))
        out.append((i * 0.17 * vary(0.08), voice * np.sin(np.pi * np.arange(len(x)) / len(x)) ** 0.5 * 0.85**i))
    return mix(*out)


def splash():
    drops = [(0.1 + 0.4 * rng.random(), 0.25 * fade(slide(700 * vary(0.4), 1500 * vary(0.3), 0.05), 0.015)) for _ in range(7)]
    return mix((0, fade(noise(0.6, 350, 2600 * vary(0.15)), 0.13)), *drops)


def pop():
    f = 380 * vary(0.25)
    return mix(*[(0.07 * i * vary(0.2), fade(slide(f * 1.18**i, f * 1.9 * 1.18**i, 0.055), 0.02)) for i in range(4)])


def bounce():
    return mix((0, fade(slide(210 * vary(0.2), 105, 0.12), 0.03)), (0, 0.3 * fade(noise(0.05, 200, 1200), 0.01)))


def tumble():
    return mix(*[(0.045 * i * vary(0.3), (0.9 - 0.05 * i) * bounce()) for i in range(12)])


def hop():
    return fade(slide(170 * vary(0.12), 430, 0.2, 0.05, 22), 0.08)


def bloom(step):
    """A flower's note, a soft bell with a breath of leaves (TG-41: only the breath differs)."""
    f = SCALE[5 + step]
    return mix((0.02, partials(f, 1.0, [(1, 1, 0.3), (2, 0.25, 0.16), (3.0, 0.08, 0.07)], 0.012)), (0, 0.16 * fade(noise(0.18, 1500, 5000 * vary(0.2)), 0.05)))


def sneeze():
    f = 420 * vary(0.08)
    breath = noise(0.42, 700, 3200) * np.linspace(0.05, 0.4, int(SR * 0.42)) ** 1.3
    voice = [(0.05 + 0.13 * i, 0.4 * fade(slide(f * 1.12**i, f * 1.25 * 1.12**i, 0.1), 0.05)) for i in range(3)]
    return mix((0, breath), *voice, (0.5, fade(noise(0.5, 900, 6000 * vary(0.15)), 0.09)), (0.5, 0.7 * fade(slide(f * 1.8, f * 0.8, 0.22), 0.06)))


def blocks():
    """Small wooden blocks, a crowd of them."""
    one = lambda: partials(1100 * vary(0.35), 0.08, [(1, 1, 0.014), (2.4, 0.4, 0.007)])
    return mix(*[(0.9 * rng.random() ** 1.1, (0.4 + 0.6 * rng.random()) * one()) for _ in range(26)])


def pack():
    return mix((0, partials(330 * vary(0.1), 0.2, [(1, 1, 0.04), (2.2, 0.5, 0.02)])), (0.09, 0.8 * partials(430 * vary(0.1), 0.18, [(1, 1, 0.035), (2.2, 0.4, 0.016)])))


def patter():
    return mix(*[(0.075 * i * vary(0.1), (0.7 + 0.3 * (i % 2)) * fade(noise(0.03, 1200, 3800 * vary(0.2)), 0.006)) for i in range(7)])


def coin(f=2100):
    f = f * vary(0.08)
    return partials(f, 0.4, [(1, 0.8, 0.05), (1.52, 0.6, 0.04), (2.63, 0.4, 0.025), (3.9, 0.2, 0.012)])


def gulp():
    f = 260 * vary(0.15)
    return mix((0, fade(slide(f, f * 0.45, 0.13), 0.05)), (0.09, 0.7 * fade(slide(f * 0.55, f * 1.1, 0.08), 0.03)))


def hiccup():
    f = 330 * vary(0.1)
    return mix((0, 0.5 * fade(slide(f, f * 0.8, 0.1), 0.05)), (0.14, fade(slide(f * 1.1, f * 2.6, 0.1), 0.05)), (0.24, 0.3 * fade(noise(0.06, 500, 2500), 0.015)))


def dime():
    return mix((0, coin(3000)), (0.09 * vary(0.2), 0.7 * coin(3150)), (0.16 * vary(0.2), 0.4 * coin(3050)))


def dollar():
    roll = [(0.16 + 0.11 * i * 0.86**i, 0.5 * 0.85**i * coin(1500)) for i in range(7)]
    return mix((0, partials(880, 1.3, [(1, 0.8, 0.35), (1.5, 0.35, 0.3), (2.76, 0.35, 0.15), (5.4, 0.12, 0.06)])), *roll)


def ribbit():
    f = 150 * vary(0.1)
    def croak(a, b, secs):
        x = t(secs)
        ph = 2 * np.pi * np.cumsum(a + (b - a) * x / secs) / SR
        buzz = sum(np.sin(k * ph) * np.exp(-(((k * a - 750) / 420) ** 2)) for k in range(1, 12))
        return buzz * (0.6 + 0.4 * np.sin(2 * np.pi * 42 * x)) * np.sin(np.pi * x / secs) ** 0.5
    return mix((0, 0.8 * croak(f, f * 1.15, 0.15)), (0.19, croak(f * 1.2, f * 1.75, 0.2)))


def bottle(step):
    """A glass bottle struck: rounder than a stone, with the air in it humming the same note."""
    f = SCALE[step]
    k = vary(0.12)
    glass = partials(f, 0.95, [(1, 1, 0.26 * k), (2.0, 0.3, 0.12), (3.01, 0.16 * vary(0.3), 0.07), (6.1, 0.1 * vary(0.4), 0.02)], 0.003)
    return mix((0, glass), (0, 0.12 * fade(noise(0.03, 2500, 7000), 0.006)))


def glug():
    f = 330 * vary(0.22)
    return mix((0, fade(slide(f, f * 1.7, 0.07), 0.03)), (0.05, 0.5 * fade(slide(f * 1.2, f * 1.9, 0.06), 0.02)))


def windup():
    return mix(*[(0.06 * i, 0.8 * fade(noise(0.03, 1400, 4200 * vary(0.2)), 0.006)) for i in range(9)])


def pea():
    return mix((0, fade(noise(0.07, 700, 3000 * vary(0.25)), 0.02)), (0, 0.4 * fade(slide(500 * vary(0.2), 380, 0.05), 0.015)))


def peg():
    f = 1250 * vary(0.2)
    return partials(f, 0.06, [(1, 1, 0.012), (2.3, 0.35, 0.006)])


def cluck():
    f = 520 * vary(0.08)
    def one(a, secs):
        x = t(secs)
        ph = 2 * np.pi * np.cumsum(a * (1 + 0.35 * np.sin(np.pi * x / secs))) / SR
        return sum(np.sin(k * ph) / k**0.8 for k in range(1, 7)) * np.sin(np.pi * x / secs) ** 0.7
    n = int(rng.integers(2, 4))
    return mix(*[(0.13 * i * vary(0.1), 0.7 * one(f * vary(0.05), 0.07)) for i in range(n)], (0.13 * n, one(f * 1.45, 0.2)))


def chalk():
    n = int(SR * 1.0)
    rub = noise(1.0, 1800, 5200 * vary(0.1)) * (0.5 + 0.5 * np.abs(np.sin(np.pi * 4.5 * np.arange(n) / n)))
    return rub * np.minimum(1, np.arange(n) / (0.04 * SR))


def slide_tile():
    n = int(SR * 0.13)
    env = np.sin(np.pi * np.arange(n) / n) ** 0.6
    f = 900 * vary(0.25)
    return mix((0, 0.6 * noise(0.13, f * 0.6, f * 3.2) * env), (0.11, 0.8 * clack()))


def clack():
    f = 780 * vary(0.15)
    return mix((0, partials(f, 0.09, [(1, 1, 0.016), (2.7, 0.5, 0.009), (4.6, 0.25, 0.005)])), (0, 0.5 * fade(noise(0.03, 1200, 6000), 0.006)))


def mix_up():
    at, out = 0, []
    for i in range(7):
        out.append((at, (0.6 + 0.4 * (i % 2)) * slide_tile()))
        at += 0.1 * vary(0.15)
    return mix(*out)


def water(secs, low=420, high=1500):
    """Water running: many small bubbles, each a chirp, over a soft rush."""
    out = [(0, 0.35 * noise(secs, 500, 3500) * np.minimum(1, np.arange(int(SR * secs)) / 900))]
    at = 0.0
    while at < secs - 0.05:
        f = float(rng.uniform(low, high))
        d = float(rng.uniform(0.03, 0.06))
        out.append((at, float(rng.uniform(0.3, 0.8)) * fade(slide(f, f * 1.5, d), d / 3)))
        at += float(rng.uniform(0.018, 0.05))
    y = mix(*out)
    n = int(SR * 0.08)
    y[-n:] *= np.linspace(1, 0, n)
    return y


def meow():
    x = t(0.55)
    f = 520 * vary(0.1) * (1 + 0.42 * np.sin(np.pi * x / 0.55) ** 0.8 - 0.12 * x / 0.55)
    ph = 2 * np.pi * np.cumsum(f) / SR
    open_ = 700 + 900 * np.sin(np.pi * x / 0.55)
    y = sum(np.sin(k * ph) * np.exp(-(((k * f - open_) / 700) ** 2)) for k in range(1, 9))
    return y * np.sin(np.pi * x / 0.55) ** 0.6


def bleat():
    secs = 0.5
    x = t(secs)
    f = 330 * vary(0.08) * (1 + 0.045 * np.sin(2 * np.pi * 13 * x)) * (1 - 0.1 * x / secs)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) * np.exp(-(((k * 330 - 1300) / 800) ** 2)) for k in range(1, 12))
    return y * (0.65 + 0.35 * np.sin(2 * np.pi * 13 * x)) * np.minimum(1, x / 0.03) * np.minimum(1, (secs - x) / 0.12)


def creak():
    secs = 0.26 * vary(0.2)
    x = t(secs)
    f = 95 * vary(0.2) * (1 + 0.6 * x / secs)
    ticks = np.maximum(0, np.sin(2 * np.pi * np.cumsum(f) / SR)) ** 14
    return band(ticks, 500, 2600) * np.sin(np.pi * x / secs)


def fling():
    f = 260 * vary(0.1)
    return mix((0, fade(slide(f, f * 4.4, 0.45), 0.3)), (0, 0.4 * noise(0.35, 700, 4000) * np.hanning(int(SR * 0.35))))


def thump():
    f = 120 * vary(0.15)
    return mix((0, fade(slide(f, f * 0.55, 0.18), 0.05)), (0, 0.5 * fade(noise(0.06, 150, 1100), 0.015)))


def boing():
    x = t(0.32)
    f = 230 * vary(0.15)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.55 * np.exp(-x / 0.09) * np.cos(2 * np.pi * 17 * x))) / SR
    return (np.sin(ph) + 0.35 * np.sin(2 * ph)) * np.exp(-x / 0.1)


def cloth():
    n = int(SR * 0.11)
    return noise(0.11, 900 * vary(0.2), 4200 * vary(0.2)) * np.hanning(n) ** 0.7


def snap():
    f = 1500 * vary(0.15)
    return mix((0, partials(f, 0.05, [(1, 1, 0.009), (1.9, 0.4, 0.006)])), (0.035, 0.8 * partials(f * 1.35, 0.06, [(1, 1, 0.012), (2.1, 0.3, 0.006)])))


def button():
    f = 2100 * vary(0.15)
    return mix(*[(0.07 * i * 0.8**i, 0.6**i * partials(f * vary(0.04), 0.04, [(1, 1, 0.008), (2.6, 0.4, 0.004)])) for i in range(4)])


def card():
    n = int(SR * 0.16)
    return mix((0, 0.8 * noise(0.16, 1500, 7000) * np.hanning(n)), (0.13, 0.7 * fade(noise(0.02, 1000, 5000), 0.004)))


def stitch():
    return mix(*[(0.075 * i, (0.6 + 0.4 * (i % 2)) * fade(noise(0.045, 1600 + 500 * (i % 2), 4200), 0.012)) for i in range(12)])


def voice(f0, bend, secs, form, wide, n=12, shake=(0, 0)):
    """Something with a throat: a buzz at a pitch that bends, through a mouth of one size."""
    x = t(secs)
    f = f0 * bend(x / secs) * (1 + shake[0] * np.sin(2 * np.pi * shake[1] * x))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) * (np.exp(-(((k * f0 - form) / wide) ** 2)) + 0.12 / k) for k in range(1, n))
    return y * np.minimum(1, x / 0.015) * np.minimum(1, (secs - x) / 0.05)


def gull():
    """Two or three mews, each falling."""
    f = 760 * vary(0.12)
    n = int(rng.integers(2, 4))
    one = lambda i: voice(f * (1.06 - 0.05 * i), lambda u: 1.25 - 0.4 * u**0.7, 0.2 * vary(0.12), 2100, 900, 8)
    return mix(*[(0.23 * i * vary(0.06), 0.9**i * one(i)) for i in range(n)])


def crow():
    """Cock-a-doodle-doo."""
    f = 560 * vary(0.07)
    parts, at = [], 0.0
    for a, b, secs in [(0.8, 1.0, 0.13), (1.05, 1.1, 0.1), (1.15, 1.3, 0.13), (1.55, 1.0, 0.62)]:
        parts.append((at, voice(f, lambda u, a=a, b=b: a + (b - a) * u, secs, 1700, 800, 10, (0.02, 24))))
        at += secs + 0.03
    return mix(*parts)


def buoy(which):
    """A bell buoy: the nearer one low, the farther one a fifth higher."""
    f = [SCALE[0], SCALE[3]][which]
    return mix((0, partials(f, 1.5, [(1, 1, 0.5 * vary(0.1)), (2.02, 0.5, 0.35), (2.98, 0.4, 0.2), (4.2, 0.2 * vary(0.3), 0.08)])), (0, 0.15 * fade(noise(0.04, 900, 4000), 0.008)))


def whale():
    """A breath as big as a house, and a long word after it."""
    x = t(1.5)
    f = 130 * vary(0.08) * (1 + 0.5 * np.sin(np.pi * x / 1.5) ** 1.5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    song = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * x / 1.5) ** 0.7
    return mix((0, 0.6 * fade(noise(0.9, 300, 3200), 0.28)), (0.7, 0.8 * song))


def clap():
    one = lambda: fade(noise(0.06, 800, 3400 * vary(0.2)), 0.011)
    return mix((0, one()), (0.17 * vary(0.08), 0.9 * one()))


def squeak():
    f = 1650 * vary(0.08)
    n = int(rng.integers(2, 4))
    return mix(*[(0.12 * i, fade(slide(f, f * 1.5, 0.08), 0.045)) for i in range(n)])


def beep(step):
    """AST-3R's own two notes. Each step is an echo, half as loud as the one before (main keeps it so)."""
    one = lambda f, secs: (np.sin(2 * np.pi * f * t(secs)) + 0.2 * np.sin(4 * np.pi * f * t(secs))) * np.hanning(int(SR * secs)) ** 0.4
    x = mix((0, one(SCALE[7], 0.1)), (0.12, one(SCALE[9], 0.15)))
    return x if step == 0 else mix((0, x), (0.03, 0.5 * x), (0.07, 0.3 * x))


def sigh():
    x = noise(0.55, 350, 1500 * vary(0.15)) * np.sin(np.pi * (np.arange(int(SR * 0.55)) / (SR * 0.55)) ** 0.6)
    return mix((0, 0.5 * x), (0.04, 0.8 * voice(190 * vary(0.06), lambda u: 1.3 - 0.55 * u, 0.42, 650, 420, 7)))


def split():
    """Something soft comes in two."""
    f = 240 * vary(0.15)
    return mix((0, 0.8 * fade(slide(f, f * 2.3, 0.12, 0.1, 30), 0.06)), (0.1, fade(slide(f * 2.6, f * 1.5, 0.06), 0.02)), (0.1, 0.25 * fade(noise(0.07, 300, 1800), 0.02)))


def drip():
    f = 620 * vary(0.18)
    return mix((0, 0.3 * fade(noise(0.05, 400, 1800), 0.012)), (0.05, fade(slide(f, f * 2, 0.07), 0.025)))


def ding():
    return partials(SCALE[9] * 2, 1.3, [(1, 1, 0.4 * vary(0.1)), (2.4, 0.35, 0.16), (3.8, 0.2 * vary(0.3), 0.06)])


def purr():
    x = t(1.1)
    return noise(1.1, 90, 520) * (0.25 + 0.75 * np.maximum(0, np.sin(2 * np.pi * 24 * vary(0.06) * x)) ** 2) * np.sin(np.pi * x / 1.1) ** 0.5


def fish():
    f = 300 * vary(0.2)
    return mix((0, fade(noise(0.06, 250, 1700 * vary(0.2)), 0.014)), (0, 0.6 * fade(slide(f, f * 0.6, 0.07), 0.02)))


# (name, how many versions, loudness, maker). What is heard more often never has fewer versions (TS-38).
def baa():
    """What a black sheep says: a bleat a good deal lower, and in no hurry."""
    secs = 0.62
    return voice(165 * vary(0.06), lambda u: 1.12 - 0.22 * u, secs, 820, 620, 16, (0.05, 11)) * (0.65 + 0.35 * np.sin(2 * np.pi * 11 * t(secs)))


def yawn():
    """A mouth that opens wide, and shuts again."""
    return mix((0, 0.8 * voice(290 * vary(0.05), lambda u: 0.8 + 0.75 * np.sin(np.pi * u**0.7) - 0.25 * u, 1.05, 900, 700, 9)), (0.1, 0.25 * fade(noise(0.8, 500, 2200), 0.4)))


def steam():
    """A puff let out of something that strains."""
    x = noise(0.7, 1400, 6500 * vary(0.1))
    return x * np.minimum(1, t(0.7) / 0.03) * np.exp(-t(0.7) / 0.22)


def munch():
    """Two crisp bites of a leaf."""
    one = lambda: fade(noise(0.09, 700 * vary(0.2), 3000 * vary(0.2)), 0.022)
    return mix((0, one()), (0.11 * vary(0.1), 0.8 * one()))


def strike():
    """The bell in the tower, once."""
    return mix((0, partials(SCALE[0] * 1.0, 1.6, [(0.5, 0.7, 0.8), (1, 1, 0.6 * vary(0.08)), (1.2, 0.35, 0.4), (2, 0.5, 0.3), (3.01, 0.25, 0.12)])), (0, 0.12 * fade(noise(0.03, 900, 3500), 0.007)))


def hello(i):
    """AST-3R's own beep, when it is tapped: two soft tones, the second a little higher."""
    f = [587.33, 659.26, 523.25][i % 3] * vary(0.01)
    one = lambda g, n: slide(g * 0.97, g, n) * np.hanning(int(SR * n)) ** 0.35
    a, b = one(f, 0.11), one(f * 1.335, 0.16)
    return mix((0, a), (0, 0.18 * np.tanh(3 * a)), (0.13, b), (0.13, 0.18 * np.tanh(3 * b)))


def knock():
    """Knuckles on a wooden door, lightly."""
    f = 190 * vary(0.08)
    return mix((0, partials(f, 0.2, [(1, 1, 0.035), (1.62, 0.5, 0.025), (2.9, 0.25, 0.014)])), (0, 0.3 * fade(noise(0.05, 500, 2400), 0.008)))


def laugh(i):
    """A small crowd, or one of them, laughing: soft vowels that fall."""
    out = []
    for v in range(1 + i % 2 * 2):
        f0, at = rng.uniform(240, 420), rng.uniform(0, 0.12)
        for k in range(5):
            n = 0.1
            f = f0 * (1 - 0.05 * k) * vary(0.02)
            x = t(n)
            tone = sum(a * np.sin(2 * np.pi * f * h * x) for h, a in ((1, 1), (2, 0.55), (3, 0.3), (4, 0.12)))
            out.append((at + k * 0.145, tone * np.hanning(len(x)) * (1 - 0.12 * k)))
    return mix(*out)


def cheer():
    """Everybody at once: a short rising hooray, and a few hands."""
    out = [(0, 0.3 * noise(0.9, 500, 2600) * np.hanning(int(SR * 0.9)))]
    for v in range(5):
        f = rng.uniform(260, 520)
        y = slide(f, f * 1.22, 0.75, 0.01, 6)
        out.append((rng.uniform(0, 0.08), (y + 0.4 * np.tanh(2 * y)) * np.hanning(len(y)) * 0.5))
    for _ in range(9):
        out.append((rng.uniform(0.15, 0.85), 0.35 * fade(noise(0.05, 900, 4000), 0.012)))
    return mix(*out)


def foam(i):
    """Suds coming up: a run of tiny bubbles."""
    out = []
    for k in range(7 + i % 3):
        f = rng.uniform(420, 1100)
        y = slide(f, f * 1.5, 0.07)
        out.append((k * 0.045 + rng.uniform(0, 0.02), y * np.hanning(len(y)) * rng.uniform(0.5, 1)))
    return mix(*out)


SOUNDS = [
    ("stone", 30, 0.5, lambda i: stone(i // 3)),
    ("tick", 10, 0.2, lambda i: tick()),
    ("cake", 8, 0.55, lambda i: cake()),
    ("peck", 8, 0.35, lambda i: peck()),
    ("slice", 6, 0.45, lambda i: slice_()),
    ("cog", 6, 0.4, lambda i: cog()),
    ("wobble", 4, 0.35, lambda i: wobble()),
    ("flap", 4, 0.35, lambda i: flap()),
    ("sponge", 3, 0.3, lambda i: sponge()),
    ("cherry", 3, 0.4, lambda i: cherry()),
    ("coo", 3, 0.35, lambda i: coo()),
    ("bell", 3, 0.4, lambda i: bell()),
    ("star", 3, 0.4, star),
    ("shine", 3, 0.35, shine),
    ("dance", 3, 0.4, dance),
    ("quack", 15, 0.4, lambda i: quack(i // 5)),
    ("bounce", 10, 0.4, lambda i: bounce()),
    ("bloom", 15, 0.45, lambda i: bloom(i // 3)),
    ("patter", 6, 0.22, lambda i: patter()),
    ("splash", 5, 0.35, lambda i: splash()),
    ("pop", 5, 0.35, lambda i: pop()),
    ("hop", 4, 0.4, lambda i: hop()),
    ("blocks", 4, 0.4, lambda i: blocks()),
    ("pack", 4, 0.45, lambda i: pack()),
    ("tumble", 4, 0.45, lambda i: tumble()),
    ("sneeze", 3, 0.4, lambda i: sneeze()),
    ("bottle", 24, 0.45, lambda i: bottle(i // 3)),
    ("peg", 10, 0.13, lambda i: peg()),
    ("pea", 8, 0.22, lambda i: pea()),
    ("coin", 8, 0.28, lambda i: coin()),
    ("gulp", 8, 0.4, lambda i: gulp()),
    ("glug", 8, 0.35, lambda i: glug()),
    ("hiccup", 4, 0.4, lambda i: hiccup()),
    ("dime", 4, 0.3, lambda i: dime()),
    ("ribbit", 4, 0.4, lambda i: ribbit()),
    ("cluck", 4, 0.3, lambda i: cluck()),
    ("windup", 3, 0.25, lambda i: windup()),
    ("chalk", 2, 0.16, lambda i: chalk()),
    ("dollar", 2, 0.4, lambda i: dollar()),
    ("slide", 8, 0.28, lambda i: slide_tile()),
    ("clack", 6, 0.3, lambda i: clack()),
    ("cloth", 8, 0.16, lambda i: cloth()),
    ("snap", 8, 0.26, lambda i: snap()),
    ("stream", 6, 0.22, lambda i: water(0.55)),
    ("fill", 6, 0.22, lambda i: water(0.55, 600, 2100)),
    ("creak", 8, 0.16, lambda i: creak()),
    ("thump", 5, 0.45, lambda i: thump()),
    ("boing", 6, 0.32, lambda i: boing()),
    ("button", 4, 0.24, lambda i: button()),
    ("card", 4, 0.2, lambda i: card()),
    ("meow", 4, 0.3, lambda i: meow()),
    ("bleat", 4, 0.28, lambda i: bleat()),
    ("fling", 3, 0.3, lambda i: fling()),
    ("mix", 2, 0.3, lambda i: mix_up()),
    ("stitch", 2, 0.22, lambda i: stitch()),
    # Port Myriad's and Halflife Hollow's. They come last, so that the ones above stay as they were.
    ("gull", 6, 0.26, lambda i: gull()),
    ("crow", 3, 0.32, lambda i: crow()),
    ("buoy", 6, 0.4, lambda i: buoy(i // 3)),
    ("whale", 2, 0.45, lambda i: whale()),
    ("clap", 4, 0.4, lambda i: clap()),
    ("squeak", 3, 0.24, lambda i: squeak()),
    ("beep", 10, 0.4, lambda i: beep(i // 2)),
    ("sigh", 3, 0.26, lambda i: sigh()),
    ("split", 8, 0.34, lambda i: split()),
    ("drip", 8, 0.34, lambda i: drip()),
    ("ding", 5, 0.34, lambda i: ding()),
    ("purr", 3, 0.22, lambda i: purr()),
    ("fish", 8, 0.26, lambda i: fish()),
    # Evenwheel's.
    ("baa", 3, 0.28, lambda i: baa()),
    ("yawn", 2, 0.24, lambda i: yawn()),
    ("steam", 4, 0.2, lambda i: steam()),
    ("munch", 6, 0.26, lambda i: munch()),
    ("strike", 3, 0.4, lambda i: strike()),
    # The pranks', in every town.
    ("hello", 6, 0.3, lambda i: hello(i)),
    ("knock", 8, 0.5, lambda i: knock()),
    ("laugh", 4, 0.24, lambda i: laugh(i)),
    ("cheer", 3, 0.32, lambda i: cheer()),
    ("foam", 6, 0.24, lambda i: foam(i)),
]


def main():
    # A blip near the start, as in effects.mp3: browsers disagree about the silence an mp3 begins with.
    head = np.zeros(int(SR * 0.29))
    head[int(SR * 0.1) : int(SR * 0.1) + 40] = 0.7
    out, at, clips = [head], len(head), {}
    for name, n, loud, make in SOUNDS:
        clips[name] = []
        for i in range(n):
            x = make(i)
            x = x / np.abs(x).max() * loud * 0.75
            if name == "beep":
                x = x / 2 ** (i // 2)  # an echo is half as loud as what it echoes
            k = min(len(x), int(SR * 0.03))
            x[-k:] *= np.linspace(1, 0, k)
            clips[name].append((round(at / SR, 4), round(len(x) / SR, 4)))
            pad = np.zeros(int(SR * 0.09))
            out += [x, pad]
            at += len(x) + len(pad)
    pcm = np.clip(np.concatenate(out), -1, 1).astype("<f4").tobytes()
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
         "-c:a", "libmp3lame", "-b:a", "64k", "-bitexact", str(OUT / "town.mp3")],
        input=pcm, check=True,
    )
    body = "\n".join(
        f"  {name}: [\n" + "".join(f"    [{a}, {b}],\n" for a, b in v) + "  ]," for name, v in clips.items()
    )
    (OUT / "town-clips.ts").write_text(
        "// Written by scripts/town-sounds.py: where each version of each of the town games' sounds starts in town.mp3, and\n"
        "// how long it is, in seconds. Edit the script, not this file.\n"
        f"export const TOWN_CLIPS = {{\n{body}\n}} as const satisfies Readonly<Record<string, readonly (readonly [start: number, length: number])[]>>\n"
    )
    print(f"{sum(len(v) for v in clips.values())} sounds, {at / SR:.1f} s")


if __name__ == "__main__":
    main()
