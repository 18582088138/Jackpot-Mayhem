"""Render audition arrangements with NumPy, SciPy and FFmpeg. Chrome prints the optional game FX."""
import argparse
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from scipy.io import wavfile

from audition_instruments import Mix, SR


ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "assets/audio/auditions"


def stabs(mix, t, keys, instrument, gate, level, pan, room=.18):
    for j, key in enumerate(keys):
        mix.note(t + .005 * j, instrument, key, gate, level, pan + .08 * j, room)


def five_coins():
    beat = 60 / 116
    end = 64 * beat
    m = Mix(end + 1.65, 501)
    # Root, compact keyboard voicing, brass call. Answer phrases leave space for the bass.
    charts = [
        (38, [53, 60, 64, 69], [69, 72, 74, 77, 76]), (43, [53, 59, 62, 69], [74, 71, 69, 67]),
        (38, [53, 57, 60, 64], [65, 69, 72, 76, 74]), (33, [55, 61, 64, 70], [73, 70, 69, 64]),
        (34, [53, 57, 62, 65], [70, 74, 77, 81, 77]), (43, [53, 58, 62, 69], [77, 74, 70, 67]),
        (40, [55, 58, 62, 65], [67, 70, 74, 77, 76]), (33, [55, 61, 64, 70], [73, 70, 69, 67]),
    ]
    for b in range(16):
        root, chord, melody = charts[b % 8]
        if b == 15:
            root, chord, melody = 38, [53, 59, 62, 69], [77, 76, 74, 69]
        early_stop = b in (7, 15)
        def at(s):
            return (4 * b + s / 4 + (.042 if s % 2 == 1 else 0)) * beat
        for s in range(0, 16, 2):
            if early_stop and s >= 12:
                break
            m.hit(at(s), "open" if s == 14 and b % 2 else "hat", .14 if s % 4 else .09, .29)
            if s in (2, 6, 10, 14):
                m.hit(at(s + 1), "shaker", .10, -.42)
        for s in ([0, 7, 10] if b % 2 else [0, 6, 8, 14]):
            if not early_stop or s < 12:
                m.hit(at(s), "kick", .84 if s in (0, 8) else .62, room=.025)
        for s in (4, 12):
            if s == 12 and early_stop:
                continue
            m.hit(at(s) + .009, "snare", .64, -.07, .20)
            m.hit(at(s) + .019, "clap", .31, .19, .22)
        if b % 4 == 3:
            for s in (12, 13, 15):
                m.hit(at(s), "rim" if s != 15 else "tom", .27 + .065 * (s - 12), -.3 + (s - 12) * .16)
        next_root = charts[(b + 1) % 8][0] if b < 15 else 38
        for s, n, d, strength in [(0, root, 2.6, 1), (3, root + 12, 1.3, .81), (6, root + 7, 1.6, .9),
                                  (8, root, 2.5, .98), (11, root + 10, .8, .74), (14, next_root - 1, 1.3, .88)]:
            if not early_stop or s < 12:
                m.note(at(s), "finger", n, d * beat / 4, .75 * strength, 0, .025)
        for s in ([2, 6, 10] if early_stop else [2, 7, 10, 14]):
            stabs(m, at(s) + .006, chord, "piano", beat * .28, .147, -.42)
        rhythm = [(0, 2.4), (3, 1), (6, 2.4), (10, 1.1), (11.9, 2.8)] if b % 2 == 0 else [
            (1.8, 2.4), (5, 1.7), (8, 2.5), (11, 2.4)]
        for j, ((s, d), n) in enumerate(zip(rhythm, melody)):
            keyboard_reply = b in (5, 9, 13)
            m.note(at(s), "piano" if keyboard_reply else "brass", n, d * beat / 4, .59, .10, .24)
            if b >= 8 and j in (0, 3):
                m.note(at(s) + .012, "brass", n - 12, d * beat / 4, .24, -.16, .20)
        if b in (3, 7, 11, 15):
            for i, n in enumerate([69, 72, 74, 76, 81]):
                m.note(at(12) + i * beat / 5, "bell", n, .064, .23, -.32 + .16 * i, .23)
    m.hit(end, "kick", .78)
    m.note(end, "finger", 38, .38, .72, 0, .03)
    stabs(m, end, [53, 59, 64, 69, 74], "piano", .46, .20, -.25, .27)
    m.note(end, "brass", 74, .24, .53, .10, .25)
    return m.finish(.17, .57)


def neon_chase():
    beat = 60 / 168
    end = 96 * beat
    m = Mix(end + 1.45, 777)
    roots = [30, 30, 38, 40, 30, 33, 38, 37]
    harmony = [[57, 61, 68], [57, 61, 64], [57, 62, 66], [56, 59, 64],
               [57, 61, 66], [57, 61, 64], [57, 62, 66], [56, 59, 65]]
    hooks = [
        [(0, 73, 3), (5, 76, 1), (7, 78, 5.6), (14, 73, 1.2)],
        [(2, 69, 3), (7, 71, 1.7), (10, 73, 3.8)],
        [(0, 74, 3.5), (6, 73, 1.8), (9, 69, 4.8)],
        [(1, 71, 4.5), (8, 68, 3), (13, 64, 1.7)],
        [(0, 73, 2), (3, 76, 1.4), (6, 78, 3), (11, 81, 2.8)],
        [(1, 80, 3), (6, 76, 2), (10, 73, 4)],
        [(0, 74, 4.5), (7, 78, 2.4), (11, 76, 2.8)],
        [(0, 73, 3), (5, 71, 1.5), (8, 68, 3.4), (13, 65, 2)],
    ]
    for b in range(24):
        k = b % 8
        root = roots[k]
        at = lambda s: (4 * b + s / 4) * beat
        breakdown = 8 <= b <= 10
        for s in ([0, 11] if breakdown else ([0, 7, 10] if b % 2 == 0 else [0, 6, 11])):
            m.hit(at(s), "breakKick", .94 if s == 0 else .78, room=.018)
        for s in ([8] if breakdown else [4, 12]):
            m.hit(at(s) + .002, "breakSnare", .84, -.05, .20)
            m.hit(at(s) + .011, "clap", .22, .24, .12)
        if not breakdown:
            for s in ([3, 9, 15] if b % 2 else [7, 10]):
                m.hit(at(s) + .006, "breakSnare", .15 if s != 15 else .25, .26)
        for s in range(0, 16, 4 if breakdown else 2):
            m.hit(at(s), "ride" if b >= 16 and s % 4 == 2 else "hat", .15 if s % 4 else .11, .40)
            if b >= 12 and s in (6, 14):
                m.hit(at(s + 1), "hat", .105, -.29)
        if k == 7 or b == 11:
            for s, name in [(10, "tom"), (13, "breakSnare"), (14, "tom"), (15, "breakSnare")]:
                m.hit(at(s), name, .35 + .033 * (s - 10), -.42 + .14 * (s - 10))
        if b in (0, 12, 16):
            m.hit(at(0), "crash", .34, -.33, .32)
        bass_line = [(0, 0, 5.7), (7, 0, 1.3), (10, 7, 2), (13, 12, 2)]
        if b % 2:
            bass_line = [(0, 0, 3.1), (5, 12, 1.2), (7, 0, 4.4), (13, -1, 2.2)]
        if breakdown:
            bass_line = [(0, 0, 9.2), (12, 7, 3)]
        for s, shift, d in bass_line:
            m.note(at(s), "reese", root + shift, beat * d / 4, .70, 0, .015)
        for s in ([0] if breakdown else [2, 10]):
            stabs(m, at(s), harmony[k], "reed", beat * (1.35 if breakdown else .29), .13, -.47, .28)
        for s, n, d in hooks[k]:
            m.note(at(s), "bell" if breakdown else "chip", n, beat * d / 4,
                   .50 if breakdown else .47, -.12, .13, echo=beat * .75)
        if b >= 12 and b % 2:
            for s, j in [(2, 0), (6, 1), (9, 2), (14, 1)]:
                m.note(at(s), "bell", harmony[k][j] + 12, .085, .20, .42, .20)
    m.hit(end, "breakKick", .84)
    m.hit(end, "crash", .28, .28, .25)
    m.note(end, "reese", 30, .46, .72, 0, .035)
    m.note(end, "chip", 78, .41, .46, -.10, .24, echo=beat * .75)
    return m.finish(.39, .76)


def closing_bell():
    beat = 60 / 104  # Dotted quarter, two pulses per 6/8 bar.
    end = 56 * beat
    m = Mix(end + 1.72, 1313)
    roots = [40, 41, 40, 35, 36, 38, 41, 35]
    chords = [[55, 59, 64], [53, 57, 60], [52, 55, 59], [54, 57, 63],
              [52, 55, 60], [53, 57, 62], [53, 57, 60], [54, 57, 63]]
    calls = [
        [(0, 71, 2.3), (2.5, 72, .42), (3, 71, 1.5), (5, 67, .7)],
        [(0, 69, 2.55), (3, 65, 2.3)], [(0, 67, 1.7), (2, 65, .85), (3, 64, 2.4)],
        [(0, 63, 3.8), (4.5, 66, .6), (5.3, 71, .6)],
        [(0, 72, 2), (2.5, 76, .4), (3, 79, 2)], [(0, 77, 2.4), (3, 74, 2.4)],
        [(0, 72, 1.8), (2, 69, .8), (3, 65, 2.3)], [(0, 66, 2.4), (3, 63, 1.5), (5, 59, .75)],
    ]
    for b in range(28):
        k = b % 8
        root = roots[k]
        at = lambda pulse: (2 * b + pulse / 3) * beat
        bare = 12 <= b <= 14
        for s in ([0] if bare else [0, 3]):
            m.hit(at(s), "stomp" if s == 0 else "floor", .91 if s == 0 else .69, .02, .26)
        if not bare:
            m.hit(at(3) + .014, "snare", .43, -.22, .44)
        for s in ([2, 5] if bare else [1, 2, 4, 5]):
            m.hit(at(s) + .009, "wood" if s in (2, 5) else "shaker", .19 if s == 5 else .125, -.42 if s < 3 else .40, .27)
        if b % 4 == 3:
            for s, name in [(3.6, "tom"), (4.3, "rim"), (5, "floor")]:
                m.hit(at(s), name, .42, (s - 4.3) * .5, .38)
        # A low picked riff alternates an open pedal and the flattened second.
        riff = [(0, root, 1.7), (2, root + 7, .69), (3, root, 1.2), (4.5, root + 12, .53), (5.4, root + 7, .52)]
        if bare:
            riff = [(0, root, 3), (4, root + 7, 1)]
        for s, n, d in riff:
            m.note(at(s), "guitar", n, d * beat / 3, .58, -.23, .16)
            if b >= 16:
                m.note(at(s) + .009, "string", n + 7, d * beat / 3, .31, .42, .21)
        m.note(at(0), "finger", root - 12, beat * 1.45, .65, 0, .045)
        for s in ([3] if bare else [1, 4]):
            stabs(m, at(s), chords[k], "reed", beat * .39, .136, -.42, .38)
        for s, n, d in calls[k]:
            m.note(at(s), "bell" if bare else "reed", n, beat * d / 3, .49, .13, .37)
            if b >= 20 and s == 0:
                m.note(at(s) + .009, "reed", n - 12, beat * d / 3, .29, -.18, .32)
        if b % 4 in (0, 3):
            m.note(at(0), "bell", 52 if b % 4 == 0 else 47, .73, .37, -.32, .58)
        if b in (8, 16, 24):
            m.hit(at(0), "crash", .37, .40, .46)
    m.hit(end, "stomp", .92, room=.34)
    m.note(end, "guitar", 40, .51, .65, -.16, .23)
    m.note(end, "bell", 64, .91, .65, -.09, .68)
    stabs(m, end + .014, [47, 52, 55], "reed", .60, .20, .06, .44)
    return m.finish(.20, 1.28)


TRACKS = [
    ("A-five-coins", "五币开摇", five_coins),
    ("B-neon-chase", "霓虹追牌", neon_chase),
    ("C-closing-bell", "闭园钟声", closing_bell),
]


def encode(mix, title, filename, take, work, dest):
    mix *= .16 / np.sqrt(np.mean(mix ** 2))
    if take is not None:
        start = 16 * SR
        mix[start:start + len(take)] += take
    mix = np.tanh(mix * 1.2) / 1.2
    mix[-SR // 4:] *= np.linspace(1, 0, SR // 4)[:, None]
    source = work / (filename + ".wav")
    wavfile.write(source, SR, mix.astype('f'))
    target = "loudnorm=I=-15:TP=-1.6:LRA=9"
    base = ["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", str(source)]
    check = subprocess.run(base + ["-af", target + ":print_format=json", "-f", "null", "-"],
                           check=True, capture_output=True, text=True, encoding="utf8", errors="replace")
    stats = json.loads(re.search(r'\{\s*"input_i".*?\}', check.stderr, re.S).group())
    measured = ":".join(f"measured_{key}={stats['input_' + key.lower()]}" for key in ("I", "TP", "LRA", "thresh"))
    subprocess.run(base + ["-loglevel", "error", "-af", target + ":" + measured + ":offset=" + stats["target_offset"] + ":linear=true",
                           "-ar", str(SR), "-c:a", "libmp3lame", "-q:a", "1", "-metadata", "title=" + title,
                           "-metadata", "album=头奖狂潮 · BGM 试听", str(dest / (filename + ".mp3"))], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dest", type=Path, default=DEST)
    parser.add_argument("--collection", choices=("original", "jazz", "brass"), default="original",
                        help="Jazz and brass use the host GM sound bank (GM_DLS). Brass previews are pure music.")
    parser.add_argument("--music-only", action="store_true", help="Export clean music without the audition effects.")
    args = parser.parse_args()
    tracks = TRACKS
    if args.collection == "jazz":
        from jazz_arrangements import TRACKS as jazz_tracks
        tracks = jazz_tracks
    elif args.collection == "brass":
        from brass_arrangements import TRACKS as brass_tracks
        tracks = brass_tracks
    args.dest.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="jackpot-audition-") as tmp:
        work = Path(tmp)
        take = None
        if not args.music_only and args.collection != "brass":
            raw = work / "game.pcm"
            subprocess.run(["node", str(Path(__file__).with_name("render-audition-effects.mjs")), str(raw)], check=True)
            take = np.fromfile(raw, dtype="<i2").reshape(-1, 2).astype('f') / 32768
        for filename, title, compose in tracks:
            mix = compose()
            encode(mix, title, filename, take, work, args.dest)
            print(f"{filename}: {len(mix) / SR:.1f}s", flush=True)
