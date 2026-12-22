"""Music-only takes on Five Coins for brass and bass."""
from audition_instruments import filtered
from jazz_arrangements import Bar, CHANGES, HEAD
from jazz_band import Band


def chord_jab(bar, slot, keys, gate, level):
    """Voice a compact chord across three chairs; keep the bass player's octave free."""
    bar.note("bone", slot, keys[0], gate, level)
    bar.note("mute", slot + .02, keys[1], gate * .90, level * .73)
    bar.note("trumpet", slot + .01, keys[-1], gate, level * .88)


def spring_pocket():
    beat = 60 / 136
    chart = ("Dm G9 Dm A7 Bb Gm Eø A7 Dm G9 Bb A7 "
             "Dm Gm Eø A7 Bb Gm A7 Dm").split()
    band = Band(4 * beat * len(chart) + 1.15, 704)
    low_calls = [
        [(0, 57, 1.35), (2, 60, .89), (3.5, 62, .4), (4, 65, 2.45)],
        [(1, 65, .70), (2, 62, 1.5), (5, 58, 1.7)],
        [(0, 58, .71), (1, 62, .72), (2, 65, 1.4), (4, 67, 2.25)],
        [(1, 64, 1.4), (3, 61, .75), (4, 57, 2.45)],
    ]
    for i, change in enumerate(chart):
        b = Bar(band, i * 4 * beat, beat, .55)
        root, keys = CHANGES[change]
        next_root = CHANGES[chart[(i + 1) % len(chart)]][0]
        if 8 <= i < 12:
            # The bass gets the foreground. The horn section just brackets its replies.
            line = [(0, root, 1.35), (2, root + 7, .55), (3, root + 10, .70),
                    (4, root + 12, .85), (5.5, root + 7, .36), (6, root + 3, .62), (7, next_root - 1, .78)]
            b.phrase("electricBass", line, .96)
            if i % 2 == 0:
                chord_jab(b, 1.5, keys, .45, .46)
            else:
                b.note("bone", 5.5, keys[0], 1.17, .64, scoop=-120)
                chord_jab(b, 7.25, keys, .44, .49)
            continue
        # Fingered low notes and short octave pops give the backbeat to the bass itself.
        b.note("electricBass", 0, root, 1.45, .92)
        b.note("electricBass", 1.65, root, .24, .49)
        b.note("popBass", 2, root + 12, .59, .66)
        b.note("electricBass", 3.5 if i % 2 else 3, root + 7, .66, .81)
        b.note("electricBass", 4, root, 1.37, .92)
        b.note("popBass", 6, root + (7 if i % 2 else 12), .62, .65)
        if i % 4 != 3:
            b.note("electricBass", 7.25, next_root - 1, .63, .72)
        notes = HEAD[i % 4]
        if 12 <= i < 16:
            b.phrase("bone", low_calls[i % 4], .74)
            b.note("mute", 6.65, keys[-1] + 12, .80, .49)
        else:
            lead = "mute" if i in (1, 3, 5, 7) else "trumpet"
            b.phrase(lead, notes, .69, 5 if i in (4, 16) else 0)
            if i >= 16:
                b.phrase("bone", notes, .48, -7 if i == 16 else -12)
            else:
                b.note("bone", 2.9, keys[0], .55, .47)
            if i % 2:
                chord_jab(b, 7, keys, .55, .48)
    tag = Bar(band, len(chart) * 4 * beat, beat, .55)
    tag.note("electricBass", 0, 38, 1.9, .94)
    chord_jab(tag, 0, [53, 59, 74], 1.60, .72)
    return band.finish(0, .53)


def street_walk():
    beat = 60 / 168
    chart = ("Dm G9 Dm A7 Bb Gm Eø A7 F9 Bb G9 C6 "
             "Gm Dm Eø A7 Dm G9 Bb Gm Eø A7 Dm Dm").split()
    band = Band(len(chart) * 4 * beat + 1.12, 705)
    solo = [
        [(0, 65, 2.4), (3, 63, .82), (4, 60, 1.75), (6, 57, 1.5)],
        [(1, 58, 1.7), (3, 62, .8), (4, 65, 2.80)],
        [(0, 67, 1.7), (2, 65, .75), (3, 62, .7), (4, 59, 2.8)],
        [(1, 60, .7), (2, 64, 1.55), (4, 67, 2.8)],
    ]
    for i, change in enumerate(chart):
        b = Bar(band, i * 4 * beat, beat, .655)
        root, keys = CHANGES[change]
        next_root = CHANGES[chart[(i + 1) % len(chart)]][0]
        if i in (7, 15, 23):
            # Stop time: two compact hits, then the last chair answers across the silence.
            for slot in (0, 3):
                chord_jab(b, slot, keys, .62, .67)
                b.note("bass", slot, root, .83, .96)
            if i == 7:
                b.phrase("mute", [(5, 64, .76), (6, 67, .78), (7, 70, .64)], .61)
            elif i == 15:
                b.phrase("bass", [(4, 45, .75), (5, 43, .8), (6, 41, .78), (7, 37, .7)], .91)
            continue
        chord_tones = [n for n in range(root+2, root+13) if n % 12 in {k % 12 for k in keys}]
        walk = [root, chord_tones[0], root+7, next_root + (-1 if i % 2 else 1)]
        if i % 4 == 2:
            walk[1:3] = [root+12, chord_tones[-2]]
        for q, pitch in enumerate(walk):
            b.note("bass", 2*q, pitch, 1.77 if q != 3 else 1.48, .91 if q % 2 == 0 else .82)
        if i % 2 == 0:
            b.note("bass", 7.65, next_root-1, .26, .45)
        if 8 <= i < 16:
            b.phrase("bone", solo[i % 4], .76)
            if i % 2:
                b.note("mute", 5, keys[2] + 12, .58, .53)
                b.note("trumpet", 6, keys[-1] + 12, .85, .54)
        else:
            b.phrase("trumpet", HEAD[i % 4], .73)
            if i >= 16:
                b.phrase("bone", HEAD[i % 4], .41, -12)
                b.note("mute", 7, keys[2] + 12, .68, .54, fall=-105)
            elif i % 2:
                b.note("bone", 6, keys[0], 1.70, .69, scoop=-145, fall=-190)
            else:
                for s in (2, 6):
                    b.note("mute", s, keys[2], .50, .46)
                    b.note("bone", s + .03, keys[0], .53, .48)
    tag = Bar(band, len(chart)*4*beat, beat, .65)
    tag.note("bass", 0, 38, 2.4, .96)
    chord_jab(tag, 0, [53, 64, 74], 1.8, .73)
    return band.finish(0, .74)


def backstage_dash():
    pulse = 60 / 118  # Two dotted quarters per bar. Each bar has six eighths.
    chart = ("Dm Dm Bb A7 Dm Gm Eø A7 Bb F9 Gm A7 Bb Gm Eø A7 "
             "Dm A7 Dm G9 Bb Gm Eø A7 Dm Dm Gm Gm Bb Eø A7 Dm").split()
    band = Band(len(chart) * 2 * pulse + 1.16, 706)
    calls = [
        [(0, 69, 1.45), (2, 72, .72), (3, 74, 2.20)], [(0, 77, 2.2), (3, 76, 2.25)],
        [(0, 74, 1.45), (2, 72, .76), (3, 70, 1.4), (5, 65, .76)],
        [(0, 64, 1.55), (2, 67, .78), (3, 69, 2.31)],
    ]
    for i, change in enumerate(chart):
        b = Bar(band, i * 2 * pulse, 2 * pulse / 3, .5)
        root, keys = CHANGES[change]
        if 8 <= i < 16:
            # A long bass pedal and a conversational muted-trumpet interlude.
            b.note("electricBass", 0, root, 3.8, .86)
            b.note("electricBass", 5, root+7, .67, .72)
            b.phrase("mute", calls[i % 4], .67, -5 if i % 4 < 2 else 0)
            if i % 2:
                b.note("bone", 4.4, keys[0], 1.32, .65, scoop=-170)
            continue
        if i in (7, 23, 31):
            chord_jab(b, 0, keys, 1.18, .72)
            b.note("electricBass", 0, root, 1.3, .95)
            if i != 31:
                b.note("bone", 4.3, root+19, 1.48, .66, fall=-260)
            continue
        # The unison plays across the two pulses, then the electric bass answers alone.
        bass_line = [(0, root, 1.33), (2, root+7, .67), (3, root, .8), (4.5, root+12, .40), (5.25, root+7, .56)]
        b.phrase("electricBass", bass_line, .92)
        for s in (0, 3):
            b.note("tuba", s, root+12, .85, .47)
        notes = calls[i % 4]
        if i < 8:
            b.phrase("bone", notes, .74, -12)
            if i % 2:
                b.note("mute", 4.6, keys[-1]+12, .96, .56)
        else:
            b.phrase("trumpet", notes, .70)
            if i >= 24:
                b.phrase("bone", notes, .46, -12)
            if i % 2:
                b.note("mute", 4, keys[1]+12, .71, .51)
                b.note("mute", 5, keys[2]+12, .78, .56)
    tag = Bar(band, len(chart)*2*pulse, 2*pulse/3, .5)
    tag.note("electricBass", 0, 38, 2.5, .94)
    chord_jab(tag, 0, [53, 59, 74], 1.85, .74)
    return band.finish(0, .66)


def tiptoe_walk():
    """A5's head one octave lower, with the two horns taking turns over the same bass player."""
    beat = 60 / 140
    # Each column is one footstep. Empty beats are written rests, including the turn at bar 12.
    steps = [
        (38, 41, 45, 44), (43, 47, 45, 40), (38, 41, 45, 46), (45, None, 40, 33),
        (34, 38, 41, 42), (43, 46, 45, 41), (40, 43, 46, 44), (45, None, 40, 37),
        (38, None, 45, None), (43, None, 41, None), (38, None, 41, 40), (45, 40, None, None),
        (38, 41, 45, 48), (47, 45, 43, 41), (40, 43, 46, 44), (45, None, None, 37),
        (38, 41, 45, 48), (47, 43, 41, 40), (38, 41, 45, 46), (45, None, 40, 33),
        (34, 38, 41, 42), (43, 46, 45, 41), (40, 43, 45, 37), (38, None, 45, None),
        (43, None, 46, 41), (40, 43, 46, 44), (45, None, 40, 37), (38, None, None, None),
    ]
    m = Band(len(steps) * 4 * beat, 752)
    # The original A-C-D-F-E call stretches across two bars. Its replies occupy the rests.
    opening = [
        [(3, 57, .82), (5, 60, .82), (6, 62, 1.75)],
        [(1, 65, 1.38), (3, 64, 2.70)],
        [(4, 53, 1.30), (6, 57, 1.24)],
        [(1, 58, 1.02), (3, 57, 2.40)],
        [(1, 62, 1.75), (4, 65, 1.18), (6, 69, 1.23)],
        [(0, 67, 2.62), (4, 62, 1.82)],
        [(3, 58, 1.25), (5, 55, 1.60)],
        [(1, 52, 2.35)],
    ]
    for i, pitches in enumerate(steps):
        # The first pass leans into the swung upbeats. The four-bar chase straightens them a little.
        b = Bar(m, i * 4 * beat, beat, .56 if 12 <= i < 16 else .62)
        for q, key in enumerate(pitches):
            if key is None:
                continue
            gate = 1.62 if q < 3 else 1.36
            if 8 <= i < 12:
                gate = .83 if q == 0 else 1.02
            if i in (12, 13) and q >= 2:
                gate = .85
            if i == len(steps) - 1:
                gate = 4.8
            b.note("bass", 2*q, key, gate, (.77, .62, .71, .60)[q])

        if i < 8 or 16 <= i < 24:
            j = i % 8
            seat = "mute" if j in (0, 1, 4, 5) else "bone"
            if i >= 16 and j in (0, 1):
                seat = "bone"
            b.phrase(seat, opening[j], .47 if i < 16 else .50)
        elif i == 8:
            b.note("mute", 5, 60, .62, .38)
        elif i == 9:
            b.note("bone", 2.5, 59, 1.65, .42, scoop=-65)
        elif i == 10:
            b.phrase("mute", [(3, 60, .73), (5, 62, 1.38)], .41)
        elif i == 11:
            b.note("bone", 2, 57, .95, .44, fall=-75)
        elif i == 12 or i == 13:
            # Two little runs on the same plucked string, with room for a single horn answer.
            b.phrase("bass", [(5, pitches[2]+2, .55), (7, pitches[3]-1, .58)], .53)
            b.phrase("mute", [(0, 62 if i == 12 else 65, .74), (2, 65 if i == 12 else 64, 1.05)], .48)
        elif i == 14:
            b.note("bone", 1, 58, 2.7, .51, scoop=-80)
        elif i == 15:
            b.note("mute", 3, 61, .82, .42)
        elif i == 24:
            b.phrase("mute", [(3, 58, .8), (5, 60, .8), (6, 62, 1.6)], .42)
        elif i == 25:
            b.note("bone", 2, 55, 2.55, .44)
        elif i == 26:
            b.note("mute", 3, 61, 2.25, .40)
        elif i == 27:
            b.note("bone", 0, 50, 3.8, .40)
    # Soften the upper edge of the mute while leaving the plucked bass transient intact.
    horns = m.tracks["music"]
    horns[:] = .48 * horns + .52 * filtered(horns.T, 2400, "lowpass").T
    return m.finish(0, .53)


TRACKS = [
    ("A4-spring-pocket", "黄铜弹簧", spring_pocket),
    ("A5-street-walk", "巡游快步", street_walk),
    ("A6-backstage-dash", "后台追逃", backstage_dash),
    ("A5b-tiptoe-walk", "巡游快步 · 踮脚版", tiptoe_walk),
]
