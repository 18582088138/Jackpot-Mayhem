"""Original pitched instruments, percussion and stereo mix for the BGM sketches."""
from functools import lru_cache

import numpy as np
from scipy import signal


SR = 44100
TAU = 2 * np.pi


def filtered(x, cutoff, kind):
    return signal.sosfilt(signal.butter(2, cutoff, btype=kind, fs=SR, output="sos"), x)


def band_noise(rng, size, low, high):
    return filtered(rng.normal(0, 1, size), [low, high], "bandpass")


def sweep(t, high, low, decay):
    return np.sin(TAU * (low * t + (high - low) * decay * (1 - np.exp(-t / decay))))


def pitched(name, midi, gate, seed):
    rng = np.random.default_rng(seed)
    release = {"piano": .26, "bell": .38, "reed": .13, "brass": .095,
               "chip": .083, "guitar": .12, "string": .080}.get(name, .065)
    t = np.arange(int((gate + release) * SR)) / SR
    f = 440 * 2 ** ((midi - 69) / 12)
    p = TAU * f * t
    attack = .003
    if name == "finger":
        # String pickup position gives the bass a muted, hollow upper register.
        x = sum(np.sin(p * h) * np.sin(h * .63) / h ** .85 * np.exp(-t * (2.3 + h * 1.6))
                for h in range(1, 13))
        x += .16 * band_noise(rng, len(t), 550, 2000) * np.exp(-t * 77)
    elif name == "piano":
        x = np.zeros_like(t)
        for h, v in enumerate([1, .48, .34, .12, .16, .09, .055, .035], 1):
            partial = p * h * (1 + .00014 * h * h)
            x += v * (np.sin(partial) + .46 * np.sin(partial * 1.0022)) * np.exp(-t * (1.9 + h * 1.7))
        x += .17 * band_noise(rng, len(t), 1200, 4100) * np.exp(-t * 90)
    elif name == "brass":
        attack = .016
        phase = p - TAU * f * .0014 * (1 - np.exp(-t / .025)) + .14 * np.sin(TAU * 5.6 * t) * np.minimum(t * 3, 1)
        bloom = (1 - np.exp(-t / .018)) * (.22 + .78 * np.exp(-t / .18))
        x = np.sin(phase) + .60 * np.sin(2 * phase) + bloom * sum(
            (1.6 / h) * (np.sin(h * phase) + .25 * np.sin(h * phase * 1.003))
            for h in range(3, 10))
        x *= 1 - .23 * np.minimum(t / .21, 1)
    elif name == "chip":
        # A moving pulse width, a quieter square an octave down and a little pitch vibrato.
        phase = p + .085 * np.sin(TAU * 5.8 * t) * np.minimum(t * 5, 1)
        width = .25 + .09 * np.sin(TAU * 1.8 * t)
        x = sum(np.sin(np.pi * h * width) / h * np.cos(phase * h)
                for h in range(1, min(17, int(14500 / f)) + 1))
        x += .19 * np.sin(phase / 2)
        x *= .70 + .30 * np.exp(-12 * t)
    elif name == "reese":
        x = .91 * np.sin(p) + .28 * np.sin(2 * p)
        for h in range(2, 13):
            x += .54 / h * (np.sin(h * p * .996) + np.sin(h * p * 1.004)) * np.exp(-t * (1 + h * .6))
        x = np.tanh(1.35 * x)
    elif name == "reed":
        attack = .026
        phase = p + .21 * np.sin(TAU * 4.6 * t) * np.minimum(t * 4, 1)
        x = (np.sin(phase) + .58 * np.sin(3 * phase) + .18 * np.sin(5 * phase) +
             .27 * np.sin(2 * phase * 1.0018)) * (.89 + .11 * np.sin(TAU * 3.8 * t))
        x += .12 * band_noise(rng, len(t), 1700, 3800) * np.exp(-t * 40)
    elif name in ("guitar", "string"):
        x = np.zeros_like(t)
        for h in range(1, 19):
            x += np.sin(p * h * (1 + .000026 * h * h)) * np.sin(.44 * h) / h * np.exp(-t * (2.2 + .95 * h))
        x += .17 * band_noise(rng, len(t), 780, 3400) * np.exp(-t * 77)
        if name == "guitar":
            x = filtered(np.tanh(2.4 * x), 3900, "lowpass")
    elif name == "bell":
        x = sum(v * np.sin(p * h) * np.exp(-t * d) for h, v, d in
                [(1, .85, 4.2), (2, .36, 7), (3.01, .18, 9), (4.08, .25, 17), (5.5, .11, 22)])
    else:
        raise ValueError(name)
    envelope = np.minimum(1, t / attack) * np.exp(-np.maximum(t - gate, 0) * 6 / release)
    return (x * envelope / max(.5, np.max(abs(x)))).astype('f')


@lru_cache(maxsize=None)
def drum(name, variant):
    rng = np.random.default_rng(2301 + variant * 911 + 29 * sum(map(ord, name)))
    seconds = {"kick": .36, "breakKick": .22, "stomp": .55, "snare": .22, "breakSnare": .16,
               "clap": .22, "hat": .09, "open": .34, "ride": .62, "crash": 1.1,
               "shaker": .12, "rim": .13, "wood": .14, "tom": .42, "floor": .6}[name]
    t = np.arange(int(seconds * SR)) / SR
    drift = 1 + (variant - 1) * .023
    if name in ("kick", "breakKick", "stomp"):
        low = {"kick": 53, "breakKick": 61, "stomp": 45}[name]
        tail = {"kick": .086, "breakKick": .060, "stomp": .132}[name]
        x = sweep(t, 168 * drift, low, .027) * np.exp(-t / tail)
        x += .50 * sweep(t, 880, 118, .009) * np.exp(-t * 100)
        if name == "stomp":
            x += .43 * band_noise(rng, len(t), 160, 1500) * np.exp(-t * 13)
    elif name in ("snare", "breakSnare", "clap"):
        noise = band_noise(rng, len(t), 760 if name == "snare" else 1170, 9000)
        if name == "clap":
            x = noise * sum(np.where(t >= s, np.exp(-np.maximum(t - s, 0) / d), 0)
                            for s, d in [(0, .003), (.010, .003), (.019, .008), (.031, .042)])
        else:
            x = (.86 * sweep(t, 285 * drift, 171, .015) * np.exp(-t * 31)
                 + .25 * np.sin(TAU * 327 * t) * np.exp(-t * 51)
                 + noise * np.exp(-t * (23 if name == "snare" else 35)))
    elif name in ("hat", "open", "ride", "crash", "shaker"):
        metallic = np.sin(TAU * 3154 * t) * np.sin(TAU * 5173 * drift * t) * .37
        noise = band_noise(rng, len(t), 4400 if name != "crash" else 2400, 14800)
        x = (metallic + noise) * np.exp(-t / (seconds * .22))
        if name == "ride":
            x += .34 * np.sin(TAU * 2281 * drift * t) * np.exp(-t * 10)
        if name == "shaker":
            x = noise * np.minimum(1, t * 64) * np.exp(-t * 34)
    else:
        f = {"rim": 736, "wood": 515, "tom": 123, "floor": 82}[name] * drift
        x = sweep(t, f * 1.54, f, .023) * np.exp(-t / (seconds * .22))
        x += .45 * np.sin(TAU * f * 1.55 * t) * np.exp(-t / (seconds * .17))
        x += .39 * band_noise(rng, len(t), 950, 3300) * np.exp(-t * 70)
    x *= np.minimum(1, t * 1500) * np.minimum(1, (seconds - t) * 150)
    return (x / np.max(abs(x))).astype('f')


class Mix:
    def __init__(self, seconds, seed):
        shape = (int(seconds * SR), 2)
        self.tracks = {k: np.zeros(shape, 'f') for k in ('drums', 'bass', 'music', 'send')}
        self.rng = np.random.default_rng(seed)
        self.kicks = []

    def add(self, bus, time, x, level, pan=0, room=0):
        offset = round(time * SR)
        if offset < 0 or offset >= len(self.tracks[bus]):
            return
        x = x[:len(self.tracks[bus]) - offset]
        angle = (np.clip(pan, -1, 1) + 1) * np.pi / 4
        pair = (x * level)[:, None] * np.array([np.cos(angle), np.sin(angle)])
        self.tracks[bus][offset:offset + len(x)] += pair
        if room:
            self.tracks['send'][offset:offset + len(x)] += room * pair

    def note(self, time, name, pitch, gate, level, pan=0, room=.15, echo=0):
        x = pitched(name, pitch, gate, self.rng.integers(2**31))
        bus = 'bass' if name in ('finger', 'reese') else 'music'
        self.add(bus, time, x, level, pan, room)
        if echo:
            self.add(bus, time + echo, x, level * .19, .52, .17)
            self.add(bus, time + 2 * echo, x, level * .075, -.55, .20)

    def hit(self, time, name, level, pan=0, room=.08):
        x = drum(name, int(self.rng.integers(3)))
        self.add('drums', time, x, level, pan, room)
        if name in ('kick', 'breakKick', 'stomp'):
            self.kicks.append(time)

    def finish(self, duck, room_length):
        bass, music, drums, send = (self.tracks[k] for k in ('bass', 'music', 'drums', 'send'))
        curve = np.ones(len(bass), 'f')
        t = np.arange(int(.28 * SR)) / SR
        recovery = 1 - np.exp(-t * 17) * duck
        for hit in self.kicks:
            start = round(hit * SR)
            view = curve[start:start + len(t)]
            np.minimum(view, recovery[:len(view)], out=view)
        t = np.arange(int(room_length * SR)) / SR
        wet = np.zeros_like(send)
        for ch in range(2):
            ir = band_noise(self.rng, len(t), 280, 4200) * np.exp(-t * 7.1 / room_length)
            ir[:int((.016 + .008 * ch) * SR)] = 0
            ir /= np.linalg.norm(ir)
            ir[int((.037 + .012 * ch) * SR)] += .48
            wet[:, ch] = signal.oaconvolve(send[:, ch] + .26 * send[:, 1-ch], ir, mode='full')[:len(send)]
        y = drums + bass * curve[:, None] + music * (.72 + .28 * curve[:, None]) + .42 * wet
        return y.astype('f')
