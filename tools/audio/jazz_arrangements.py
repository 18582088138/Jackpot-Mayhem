"""Three playable variations on the A–C–D–F–E head from Five Coins."""
from dataclasses import dataclass

from jazz_band import Band


@dataclass
class Bar:
    band: Band
    start: float
    beat: float
    swing: float

    def time(self, eighth):
        beats, side = divmod(eighth, 2)
        offset = min(side, 1) * self.swing + max(side - 1, 0) * (1 - self.swing)
        return self.start + (beats + offset) * self.beat

    def note(self, seat, slot, key, length, vel, **articulation):
        t = self.time(slot)
        jitter = self.band.rng.uniform(-.004, .005)
        self.band.play(max(0, t + jitter), seat, key, self.time(slot + length) - t, vel, **articulation)

    def phrase(self, seat, notes, vel, shift=0):
        for j, (slot, key, length) in enumerate(notes):
            self.note(seat, slot, key + shift, length, vel * (1 if j == 0 or length > 1 else .88))

    def hit(self, slot, name, vel, kit=32):
        self.band.kit(self.time(slot), name, vel, kit)

    def comp(self, seat, slot, keys, length, vel):
        t = self.time(slot)
        self.band.chord(t, seat, keys, self.time(slot + length) - t, vel)


# Concert pitches. Bass roots and close right-hand voicings are independent.
CHANGES = {
    "Dm": (38, [53, 57, 60, 64]), "G9": (43, [53, 57, 59, 62]),
    "Gm": (43, [53, 58, 62, 69]), "A7": (33, [55, 58, 61, 64]),
    "Bb": (34, [53, 57, 62, 65]), "Eø": (40, [55, 58, 62, 65]),
    "C6": (36, [52, 57, 60, 67]), "F9": (41, [51, 55, 57, 60]),
    "Eb": (39, [55, 58, 60, 65]), "D7": (38, [54, 57, 60, 63]),
    "Cm": (36, [51, 55, 58, 62]), "F#°": (42, [51, 57, 60, 66]),
}
HEAD = [
    [(0, 69, 1.35), (1.5, 72, .42), (2, 74, 1.45), (4, 77, .75), (5, 76, 2.2)],
    [(1, 74, .72), (2, 71, 1.1), (4.5, 69, .85), (6, 67, 1.45)],
    [(0, 65, .65), (1, 69, .72), (2, 72, 1.5), (5, 76, .65), (6, 74, 1.5)],
    [(1, 73, 1.5), (3, 70, .7), (4, 69, 2.35)],
]


def brass_hit(bar, slot, chord, vel, length=.60, fall=0):
    for seat, key, offset, weight in [
        ("bone", chord[0], .026, .77), ("tenor", chord[1], .013, .65),
        ("trumpet", chord[-1] + 12, 0, .82),
    ]:
        bar.note(seat, slot + offset, key, length, vel * weight, fall=fall)


def roll(bar, start, end, voices=("snare",), low=.18, high=.65, kit=32):
    """Evenly spaced strokes in real time inside a swung phrase."""
    n = max(2, round((end - start) * 2))
    t0, t1 = bar.time(start), bar.time(end)
    for j in range(n):
        stress = 1 if j % 2 == 0 else .72
        bar.band.kit(t0 + j * (t1 - t0) / n, voices[j % len(voices)],
                     (low + (high - low) * j / (n - 1)) * stress, kit)


def ride_and_walk(bar, root, chord, next_root, index, loud):
    for s in (0, 2, 3, 4, 6, 7):
        bar.hit(s, "ride", (.34 if s in (2, 6) else .19) * loud)
    for s in (2, 6):
        bar.hit(s, "pedal", .40 * loud)
        bar.hit(s + .022, "snare" if index % 2 else "stick", .45 * loud)
    bar.hit(0, "kick", .55 * loud)
    bar.hit(4, "kick", .43 * loud)
    third = (chord[0] - root) % 12
    steps = [root, root + third, root + 7, next_root + (1 if index % 2 else -1)]
    if index % 4 == 2:
        steps[1:3] = [root + 12, root + 7]
    for j, n in enumerate(steps):
        bar.note("bass", 2*j, n, 1.78, .83 * (1 if j in (0, 2) else .83))


def lucky_seven_swing():
    beat = 60 / 174
    chart = ("Dm G9 Dm A7 Bb Gm Eø A7 Dm G9 C6 F9 Bb Gm Eø A7 "
             "Dm G9 Eø A7 Dm G9 Bb A7 Gm Eø A7 Dm").split()
    m = Band(len(chart)*4*beat + 1.2, 715)
    reed_soli = [
        [(0, 62, 2.5), (3, 65, .8), (4, 69, 1.35), (6, 72, 1.65)],
        [(0, 71, 2.4), (3, 69, .78), (4, 65, 1.7), (6, 62, 1.4)],
        [(1, 64, .8), (2, 67, 1.7), (4, 69, .9), (5, 71, .8), (6, 72, 1.58)],
        [(0, 75, 2.4), (3, 72, .65), (4, 69, 2.75)],
    ]
    for i, symbol in enumerate(chart):
        bar = Bar(m, i*4*beat, beat, .63)
        root, chord = CHANGES[symbol]
        next_root = CHANGES[chart[(i+1) % len(chart)]][0]
        # The pianist and drummer trade two-bar phrases against actual holes in the ensemble.
        if 16 <= i < 20:
            if i < 18:
                bar.note("bass", 0, root, 2.8, .76)
                bar.hit(0, "kick", .44)
                bar.comp("piano", 0, chord, .75, .29)
                bar.phrase("piano", HEAD[i-16], .75, 0 if i == 16 else 12)
            else:
                for s in (0, 2.75, 4.5):
                    bar.hit(s, "kick", .73)
                    bar.hit(s+.1, "snare", .75)
                roll(bar, 5, 8, ("tom", "snare", "floor"), .32, .88)
            continue
        if i in (7, 15, 27):
            for s in (0, 3):
                brass_hit(bar, s, chord, .69, .73, -95)
                bar.note("bass", s, root, .8, .9)
                bar.hit(s, "kick", .77)
            if i != 27:
                roll(bar, 5.5, 8, ("snare", "snare", "tom"))
            else:
                bar.note("bone", 5, 57, 1.9, .58, fall=-350)
            continue
        ride_and_walk(bar, root, chord, next_root, i, 1.10 if i >= 20 else .95)
        for s in (2, 6):
            bar.comp("guitar", s + .035, chord[:3], .45, .18)
        for s in ((1, 5) if i % 2 else (3, 6.5)):
            bar.comp("piano", s, chord, .58, .23)
        if i in (0, 8, 20, 24):
            bar.hit(0, "splash", .52)
        if 8 <= i < 16:
            notes = reed_soli[i % 4]
            bar.phrase("tenor", notes, .67)
            bar.phrase("alto", notes, .27, 12)
            if i % 2:
                brass_hit(bar, 6.9, chord, .51)
        else:
            notes = HEAD[i % 4]
            bar.phrase("trumpet", notes, .74, 5 if i in (4, 22) else 0)
            if i >= 20:
                for seat, offset in (("alto", .27), ("bone", .35)):
                    bar.phrase(seat, notes, offset, -12 + (5 if i == 22 else 0))
                brass_hit(bar, 7, chord, .68, .8, -130)
            elif i % 2:
                bar.note("bari", 6.5, root+12, .6, .48)
                bar.note("tenor", 7.2, chord[2], .58, .41)
    end = Bar(m, len(chart)*4*beat, beat, .63)
    brass_hit(end, 0, [53, 59, 64, 62], .78, 2.1)
    end.note("bass", 0, 38, 2.2, .83)
    end.hit(0, "crash", .52)
    return m.finish(.13, .71)


def ticket_parade():
    beat = 60 / 148
    chart = ("Gm D7 Gm G9 Cm F9 Bb D7 Eb Eb Gm Gm Cm F#° D7 D7 "
             "Gm D7 Gm G9 Cm F#° D7 Gm").split()
    m = Band(len(chart)*4*beat + 1.25, 781)
    clarinet = [
        HEAD[0], [(0, 76, 1.6), (2, 73, .75), (3, 70, .72), (4, 69, 2.65)],
        [(0, 74, 1.45), (2, 77, .75), (3, 76, .63), (4, 74, 1.5), (6, 69, .8), (7, 65, .67)],
        [(0, 69, 2.6), (3, 71, .73), (4, 74, 2.5)],
    ]
    slide = [
        [(0, 55, 2.6), (3, 58, .7), (4, 62, 2.4)], [(1, 65, .7), (2, 63, 2.7), (6, 58, 1.5)],
        [(0, 55, 1.3), (2, 58, .8), (3, 62, .7), (4, 65, 2.8)], [(0, 66, 3.2), (5, 62, 2.55)],
    ]
    for i, symbol in enumerate(chart):
        bridge = 8 <= i < 16
        bar = Bar(m, i*4*beat, beat, .51 if bridge else .595)
        root, keys = CHANGES[symbol]
        if not bridge:
            for s, n in [(0, root+12), (4, root+19)]:
                bar.note("tuba", s, n, 1.25, .70, scoop=-38)
                bar.hit(s, "kick", .57)
            for s in (2, 6):
                bar.comp("banjo", s, keys, .59, .25)
            for s, vel in ((1.5, .20), (2, .50), (3.5, .23), (5, .33), (6, .69), (7.5, .22)):
                bar.hit(s, "snare", vel)
            bar.hit(3, "wood", .35)
            bar.hit(7, "block", .29)
            if i % 4 == 3:
                roll(bar, 6, 8, ("snare",), .18, .65)
            notes = clarinet[i % 4]
            lead = "trumpet" if i >= 16 and i % 2 == 0 else "clarinet"
            bar.phrase(lead, notes, .67, 5)
            if i >= 16:
                bar.phrase("clarinet" if lead == "trumpet" else "mute", slide[i % 4], .40, 12)
            if i % 2 == 0:
                bar.note("bone", 6, root+19, 1.7, .52, fall=-270)
            else:
                bar.note("bone", 0, root+12, 1.2, .53, scoop=-120)
        else:
            # A straight 3+3+2 middle strain; the slide takes over the clarinet's call.
            for s, interval in ((0, 0), (3, 7), (6, 12)):
                bar.note("bass", s, root+interval, 1.4, .77)
                bar.hit(s, "kick" if s != 3 else "stick", .61)
            for s in (1, 4, 6.5):
                bar.comp("banjo", s, keys[:3], .48, .24)
                bar.hit(s, "wood", .20)
            for j, (s, n, d) in enumerate(slide[i % 4]):
                bar.note("bone", s, n, d, .72, scoop=-145 if j == 0 else -30, fall=-210 if j == 2 else 0)
            if i % 2:
                for s, n in ((5.4, 74), (6.2, 77), (7, 79)):
                    bar.note("clarinet", s, n, .59, .49)
        if i in (7, 15, 23):
            bar.hit(4, "splash", .52)
            bar.note("trumpet", 4, keys[-1]+12, .52, .55)
            roll(bar, 6.5, 8, ("snare", "stick"), .28, .72)
    end = Bar(m, len(chart)*4*beat, beat, .60)
    end.hit(0, "kick", .82)
    end.note("tuba", 0, 43, 1.7, .74)
    end.note("clarinet", 0, 79, 1.55, .67)
    end.comp("banjo", 0, [55, 58, 62, 64], 1.15, .26)
    return m.finish(.13, .61)


def encore_chase():
    fast, waltz = 60/192, 60/144
    bar_seconds = 4*fast  # The slow triple bars occupy the same time as a fast four.
    m = Band(32*bar_seconds + 1.45, 798)
    chart = ("Dm A7 Dm G9 Bb Gm Eø A7 Dm A7 Eø A7 "
             "Dm Gm C6 F9 Bb Eø A7 A7 Dm G9 Dm A7 Bb Gm Eø A7 Gm Eø A7 Dm").split()
    waltz_song = [
        [(0, 69, 2.7), (3, 72, .7), (4, 74, 1.65)], [(0, 77, 3.2), (4, 76, 1.6)],
        [(0, 72, 1.7), (2, 71, .7), (3, 69, .7), (4, 67, 1.5)], [(0, 69, 4.5)],
    ]
    for i, symbol in enumerate(chart):
        triple = 12 <= i < 20
        bar = Bar(m, i*bar_seconds, waltz if triple else fast, .515 if triple else .58)
        root, keys = CHANGES[symbol]
        # The band re-enters a semitone high, then drops back into D minor for the tag.
        shift = int(20 <= i < 28)
        root += shift
        keys = [n+shift for n in keys]
        if triple:
            bar.note("bass", 0, root, 2.75, .76)
            bar.hit(0, "kick", .46, 40)
            for s in (2, 4):
                bar.comp("piano", s, keys, .84, .22)
                bar.hit(s, "snare", .37, 40)
            bar.phrase("mute", waltz_song[i % 4], .70)
            if i % 2:
                for s, n in [(3.6, keys[0]), (4.5, keys[1]), (5.2, keys[2])]:
                    bar.note("clarinet", s, n+12, .62, .34)
            if i == 19:
                roll(bar, 3, 6, ("snare", "tom", "floor"), .30, .95)
            continue
        if 8 <= i < 12 or i in (27, 30, 31):
            # Punctuate empty stage time with short brass and floor-tom answers.
            slots = (0, 3.5, 5) if i % 2 == 0 else (0, 2)
            for s in slots:
                brass_hit(bar, s, keys, .81, .73, -140)
                bar.note("bass", s, root, .9, .9)
                bar.hit(s, "kick", .88)
            if i != 31:
                roll(bar, 5.75, 8, ("tom", "floor", "snare"), .29, .80)
            continue
        for s, n in [(0, root), (4, root+7)]:
            bar.note("piano", s, n, 1.1, .62)
            bar.note("bass", s, n, 1.4, .74)
            bar.hit(s, "kick", .72)
        for s in (2, 6):
            bar.comp("piano", s, keys, .64, .25)
            bar.hit(s, "snare", .68)
        for s in (0, 2, 3, 4, 6, 7):
            bar.hit(s, "ride" if i >= 20 else "hat", .22 if s % 2 == 0 else .14)
        notes = HEAD[i % 4]
        bar.phrase("tenor" if i < 20 else "trumpet", notes, .73, shift)
        bar.phrase("bari" if i < 20 else "tenor", notes, .43, shift-12)
        if i % 4 in (2, 3):
            for j, n in enumerate([69, 70, 72, 73, 74]):
                bar.note("piano", 5.4 + j*.5, n+12+shift, .43, .43)
        if i in (0, 20, 28):
            bar.hit(0, "crash", .67)
        if i >= 20:
            brass_hit(bar, 6.85, keys, .70, .85)
    end = Bar(m, 32*bar_seconds, fast, .58)
    brass_hit(end, 0, [53, 59, 64, 62], .94, 2.2, -190)
    end.note("bass", 0, 38, 1.9, .9)
    end.hit(0, "crash", .68)
    end.hit(0, "kick", .92)
    return m.finish(.18, .79)


TRACKS = [
    ("A1-seven-street", "七号街口", lucky_seven_swing),
    ("A2-ticket-parade", "检票钳踢踏", ticket_parade),
    ("A3-encore-chase", "安可先生的假谢幕", encore_chase),
]
