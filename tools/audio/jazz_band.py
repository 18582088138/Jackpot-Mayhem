"""Offline audition band using the host's GM DLS instruments. Only the finished mix is exported."""
from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path
import struct

import numpy as np

from audition_instruments import Mix, SR


def chunks(data):
    pos = 0
    while pos + 8 <= len(data):
        tag, length = struct.unpack_from("<4sI", data, pos)
        part = data[pos + 8:pos + 8 + length]
        if tag == b"LIST":
            tag, part = bytes(part[:4]), part[4:]
        yield pos, tag, part
        pos += 8 + length + (length & 1)


def fields(data):
    return {tag: part for _, tag, part in chunks(data)}


@dataclass
class Region:
    lo: int
    hi: int
    root: int
    cents: int
    loop: tuple
    rate: int
    pcm: np.ndarray


@lru_cache(maxsize=1)
def instruments():
    path = Path(os.environ.get("GM_DLS", Path(os.environ.get("SystemRoot", "C:/Windows")) / "System32/drivers/gm.dls"))
    data = memoryview(path.read_bytes())
    if bytes(data[8:12]) != b"DLS ":
        raise ValueError(f"Expected a General MIDI DLS collection: {path}")
    collection = fields(data[12:])
    table = collection[b"ptbl"]
    size, count = struct.unpack_from("<II", table)
    offsets = struct.unpack_from(f"<{count}I", table, size)
    waves = {pos: fields(wave) for pos, _, wave in chunks(collection[b"wvpl"])}
    patches = {}
    for _, _, inst in chunks(collection[b"lins"]):
        inst = fields(inst)
        _, bank, program = struct.unpack_from("<III", inst[b"insh"])
        regions = []
        for _, _, region in chunks(inst[b"lrgn"]):
            reg = fields(region)
            lo, hi = struct.unpack_from("<HH", reg[b"rgnh"])
            wave_id, = struct.unpack_from("<I", reg[b"wlnk"], 8)
            wav = waves[offsets[wave_id]]
            sample = reg.get(b"wsmp", wav[b"wsmp"])
            header, root, cents, _, _, loops = struct.unpack_from("<IHhiII", sample)
            loop = struct.unpack_from("<II", sample, header + 8) if loops else ()
            fmt, channels, rate, _, _, bits = struct.unpack_from("<HHIIHH", wav[b"fmt "])
            if (fmt, channels, bits) != (1, 1, 16):
                raise ValueError("The audition bank requires 16-bit mono PCM regions")
            regions.append(Region(lo, hi, root, cents, loop, rate, np.frombuffer(wav[b"data"], dtype="<i2")))
        patches[bank, program] = regions
    return patches


# GM program, stereo position, release time. Timing and articulation are set per phrase.
SEATS = {
    "trumpet": (56, .09, .055), "mute": (59, -.12, .050), "bone": (57, .23, .075),
    "alto": (65, -.22, .065), "tenor": (66, -.36, .070), "bari": (67, .33, .075),
    "clarinet": (71, -.10, .065), "tuba": (58, -.07, .070),
    "piano": (0, -.39, .17), "banjo": (105, .43, .059), "guitar": (26, .44, .046),
    "bass": (32, -.025, .085),
    "electricBass": (33, 0, .053), "popBass": (37, 0, .042),
}
DRUMS = {
    "kick": (36, 0, .33), "snare": (38, -.13, .23), "stick": (37, -.20, .15),
    "hat": (42, .37, .085), "pedal": (44, .36, .13), "open": (46, .33, .22),
    "ride": (51, .35, .46), "bell": (53, .29, .42), "splash": (55, -.30, .60),
    "crash": (49, -.28, .83), "tom": (47, -.16, .29), "floor": (43, .21, .38),
    "wood": (76, -.48, .14), "block": (77, .38, .17),
}


def sample_note(bank, program, pitch, gate, release, detune=0, scoop=0, fall=0):
    reg = next(r for r in instruments()[bank, program] if r.lo <= pitch <= r.hi)
    t = np.arange(round((gate + release) * SR)) / SR
    cents = reg.cents + detune + scoop * np.exp(-t / .031)
    if fall:
        cents = cents + fall * np.clip((t - max(.03, gate - .115)) / .14, 0, 1) ** 1.55
    step = reg.rate / SR * 2 ** ((pitch - reg.root + cents / 100) / 12)
    pos = np.cumsum(step) - step[0]
    if reg.loop and reg.loop[1]:
        start, length = reg.loop
        pos = np.where(pos >= start, start + (pos - start) % length, pos)
    i = pos.astype(np.int64)
    frac = pos - i
    # A fractional sample immediately before the loop boundary interpolates back to the loop head.
    j = i + 1
    if reg.loop:
        start, length = reg.loop
        j = np.where(j == start + length, start, j)
    pcm = reg.pcm
    x = (pcm[np.minimum(i, len(pcm)-1)] * (1-frac) + pcm[np.minimum(j, len(pcm)-1)] * frac) * (i < len(pcm))
    envelope = np.minimum(1, t / .0017) * np.exp(-np.maximum(t - gate, 0) * 6.5 / release)
    # Region peaks vary across key zones. Retain the attack/body ratio within each note.
    return (x * envelope / max(2600, np.max(np.abs(pcm.astype('f'))))).astype('f')


class Band(Mix):
    def play(self, t, seat, pitch, gate, level, *, scoop=0, fall=0):
        program, pan, release = SEATS[seat]
        x = sample_note(0, program, pitch, gate, release, self.rng.uniform(-4, 4), scoop, fall)
        if seat in ("bass", "electricBass", "popBass"):
            self.add("bass", t, x, level, pan, .05)
        else:
            self.add("music", t, x, level, pan, .20)

    def kit(self, t, piece, level, kit=32):
        note, pan, gate = DRUMS[piece]
        x = sample_note(0x80000000, kit, note, gate, .064, self.rng.uniform(-12, 12))
        self.add("drums", t, x, level, pan, .18 if piece in ("snare", "tom", "floor") else .09)
        if piece == "kick":
            self.kicks.append(t)

    def chord(self, t, seat, keys, gate, level):
        for j, key in enumerate(keys):
            self.play(t + .004 * j, seat, key, gate, level * (1 - .045 * j))
