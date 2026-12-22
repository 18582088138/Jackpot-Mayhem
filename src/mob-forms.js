'use strict';
(() => {
  const { path, line, oval, box, local, star, shoe, ink, cream, gold, brass, enamel } = Art;
  const scarlet = '#c95958',
    teal = '#428c86',
    navy = '#374958',
    ivory = '#f4d9a5';
  function mask(c, x, y, s) {
    local(c, x, y, s, 0, () => {
      path(c, 'M-12 -4l10 2 2 2 2-3 10-4-2 9-7 1-3-2-4 3-7-2Z', ink, null);
      path(c, 'M-10 -2l7 2-2 2-4-1ZM3 -1l7-4-2 5-4 1Z', '#ffcf7d', null);
    });
  }
  function dieBlock(c, x, y, s, face = true) {
    local(c, x, y, s, 0, () => {
      path(c, 'M-17 -10l17-9 17 7v23l-16 10-18-9Z', scarlet, ink, 2);
      path(c, 'M-17 -10l17-9 17 7-16 9Z', ivory, ink, 1.2);
      path(c, 'M1 -3l16-9v23L1 21Z', '#82364a', ink, 1.1);
      for (const [px, py] of [
        [-8, -11],
        [0, -12],
        [8, -13],
      ])
        oval(c, px, py, 2, 1, ink, null);
      for (const [px, py] of [
        [5, 1],
        [12, 8],
      ])
        oval(c, px, py, 1.6, 2.2, cream, null);
      if (face) mask(c, -3, 5, 0.85);
      else
        for (const [px, py] of [
          [-12, -2],
          [-5, 9],
        ])
          oval(c, px, py, 1.9, 2.4, ivory, null);
      line(c, 'M-15 -9l14 6M3 17l10-6', '#f4bd80', 1);
    });
  }
  function feet(c, k, w) {
    for (const side of [-1, 1]) shoe(c, side * w, -4 + side * k, side * 0.81, '#494452');
  }
  function die(c, l, k) {
    const sway = k * 1.4;
    feet(c, k, l >= 4 ? 16 : 11);
    if (l === 2) {
      local(c, 0, -23, 1, -0.28, () => {
        dieBlock(c, 0, 0, 1.29);
        dieBlock(c, 14, -19, 0.72, false);
      });
      return;
    }
    if (l === 4) {
      dieBlock(c, 0, -17, 1.06, false);
      dieBlock(c, -12, -39, 1.08, false);
      dieBlock(c, 11, -42, 1.08);
      line(c, 'M-9 -35l-17 6m39-8 20-6', gold, 4);
      dieBlock(c, -29, -23 + sway, 0.79, false);
      dieBlock(c, 31, -44 - sway, 0.82, false);
      return;
    }
    const tall = l >= 4;
    dieBlock(c, 0, -20, tall ? 1.28 : 1.12, false);
    if (tall) dieBlock(c, 0, -44, l === 6 ? 1.2 : 1);
    else dieBlock(c, 0, -39, 0.76);
    for (const side of [-1, 1]) {
      line(c, `M${side * 12} -30l${side * 15} 6`, gold, 4);
      dieBlock(c, side * (l === 3 ? 23 : 31), -22 + side * sway, 0.76, false);
      if (l >= 5) dieBlock(c, side * 24, -49 - side * sway, 0.75, false);
    }
    if (l === 6) {
      dieBlock(c, 0, -71, 0.84);
      path(c, 'M-17 -77l-3-15 10 7 9-12 7 11 13-6-4 15Z', brass(c, -17, -94, 33, 18), ink, 1.6);
    }
  }
  function wheel(c, x, y, r, spin) {
    oval(c, x, y, r, r, '#263c4b', ink, 2);
    oval(c, x, y, r * 0.76, r * 0.76, teal, '#e2b981', 1.3);
    local(c, x, y, r / 12, spin, () => {
      for (let i = 0; i < 6; i++) local(c, 0, 0, 1, (i * Math.PI) / 3, () => line(c, 'M0 -9v4', cream, 2));
    });
    oval(c, x, y, r * 0.28, r * 0.28, gold, ink, 1);
  }
  function chip(c, l, k) {
    const spin = k * 0.18;
    if (l === 2) {
      wheel(c, 0, -9, 13, spin);
      local(c, 0, -36, 1, 0.16, () => {
        wheel(c, 0, 0, 21, -spin);
        mask(c, 0, 0, 1.25);
      });
      return;
    }
    const bodyY = l === 3 ? -18 : l === 4 ? -25 : -31;
    if (l === 4) wheel(c, -3, -8, 9, -spin);
    if (l >= 5) {
      path(c, 'M-37 -19l-4-19 13 4 8 15 34-6 22 11-7 9-50-2Z', teal, ink, 2.2);
      path(c, 'M-36 -33l10 4 4 7-8-2Z', ivory, null);
    }
    wheel(c, -20, -7, l === 6 ? 13 : 10, spin);
    wheel(c, 17, -7, l >= 5 ? 12 : 9, -spin);
    line(c, 'M-22 -8l14-7 26 6', gold, 2.5);
    if (l >= 4) path(c, 'M-20 -15L-28 -31L-14 -30L-5 -19L17 -25L32 -15L18 -9Z', scarlet, ink, 1.8);
    local(c, 3, bodyY - 5, 1, l === 3 ? 0.32 : -0.16, () => {
      wheel(c, 0, 0, l >= 5 ? 16 : 19, spin);
      mask(c, 1, -1, 1.12);
    });
    if (l === 6) {
      path(c, 'M-5 -38Q-24 -38 -37 -58l13 5-5-10 15 8 3-7 16 20Z', ivory, ink, 2);
      path(c, 'M-27 -50l21 9-9-2Z', scarlet, null);
      path(c, 'M7 -46l-3-12 8 5 7-5 1 12Z', gold, ink, 1.5);
    }
  }
  function slab(c, x, y, w, h, a, face = false) {
    local(c, x, y, 1, a, () => {
      box(
        c,
        -w / 2,
        -h / 2,
        w,
        h,
        3,
        enamel(c, -w / 2, -h / 2, w / 2, h / 2, [
          [0, '#74818a'],
          [0.32, '#3b4b59'],
          [1, '#24293c'],
        ]),
        ink,
        2,
      );
      box(c, -w / 2 + 2.7, -h / 2 + 3, w - 5.4, h - 6, 2, null, '#c2a47f', 1);
      for (const side of [-1, 1]) {
        oval(c, side * w * 0.22, -h * 0.29, 1.8, 2.1, ivory, null);
        oval(c, side * w * 0.22, h * 0.3, 1.8, 2.1, ivory, null);
      }
      if (face) mask(c, 0, -1, w / 23);
      else line(c, `M${-w * 0.34} 0h${w * 0.68}`, ivory, 1);
    });
  }
  function domino(c, l, k) {
    feet(c, k, l < 4 ? 11 : 18);
    if (l <= 3) {
      slab(c, 0, -26, 22, 48, -0.08, true);
      slab(c, -17, -22 + k, 22, 36, -0.3);
      if (l === 3) slab(c, 20, -28 - k, 21, 42, 0.24);
      return;
    }
    slab(c, -18, -24 + k, 20, l === 6 ? 59 : 47, -0.07);
    slab(c, 18, -24 - k, 20, l === 6 ? 59 : 47, 0.07);
    path(c, 'M-16 -12v-24q16-16 32 0v24l-7-3v-13q-9-10-18 0v14Z', scarlet, ink, 2);
    slab(c, 0, -45, 46, 20, 0, true);
    if (l >= 5) for (const x of [-24, 0, 24]) slab(c, x, -61, x === 0 ? 17 : 14, 23, 0);
    if (l === 6) {
      path(c, 'M-42 -64l15-8 12-11 15-2 15 4 14 11 14 6-16 4-24-6-27 6Z', teal, ink, 2);
      line(c, 'M-37 -64l25-9 12-8 16 10 22 7', gold, 1.5);
      slab(c, 0, -72, 17, 13, 0, true);
      path(c, 'M1 -83v-12l17 3-4 4-12-1Z', scarlet, ink, 1.4);
    }
  }
  function paperWing(c, side, x, y, len, sweep, color) {
    local(c, x, y, 1, side * sweep, () => {
      c.scale(side, 1);
      path(c, `M0 -5L${len} -25L${len - 5} -8L${len - 10} -6L${len - 8} 0L${len - 20} 6L8 9Z`, color, ink, 1.6);
      path(c, `M3 4l${len - 8} -24L${len - 15} -8Z`, '#b0a19f', null);
      line(c, `M5 3L${len - 5} -20`, '#ba976b', 1);
    });
  }
  function card(c, l, k) {
    const y = l >= 4 ? -30 : -25;
    if (l < 4) feet(c, k, 9);
    else {
      // Flight forms fold the legs into swallow tails. The royal messenger flies upright.
      const tail = l === 6 ? 25 : l === 5 ? 18 : 12;
      local(c, 0, y + 7, 1, k * 0.035, () => {
        path(c, `M-11 0l-7 ${tail} 11-5 5 6 3-11 6 9 10-1-9-${tail}Z`, l === 6 ? scarlet : ivory, ink, 1.7);
      });
    }
    for (const side of [-1, 1]) {
      const spread = [0, 0, 19, 28, 34, 41, 48][l];
      const wingAngle = l === 3 ? -0.54 : l === 6 ? -0.47 : 0.06;
      paperWing(c, side, side * 5, y, spread, wingAngle + k * 0.04, ivory);
      if (l >= 4) paperWing(c, side, side * 4, y + 12, spread * 0.85, 0.49 + k * 0.04, l === 4 ? '#bcb9a3' : '#bd666b');
    }
    if (l === 5) {
      path(c, 'M-5 -35l10-37 17 29-18-3Z', ivory, ink, 1.8);
      path(c, 'M5 -70l-1 23 17 3Z', scarlet, ink, 1.1);
    }
    local(c, 0, y, 1, l === 3 ? -0.31 : -0.12, () => {
      path(c, 'M-12 -18l21-3 5 6-3 32-9 3-4-4-10 2Z', ivory, ink, 2);
      line(c, 'M-9 -14l14-2M-8 -11v12', '#be8178', 1.15);
      mask(c, 0, -3, 0.92);
      Art.suit(c, 0, 10, 0.34, 'heart');
    });
    if (l === 6) {
      path(c, 'M-10 -49l-4-13 8 3 6-10 7 9 7-4-3 15Z', gold, ink, 1.8);
      star(c, 0, -55, 3.3, scarlet, ink, 0.6);
    }
  }
  for (const [id, draw] of Object.entries({ die, chip, domino, card })) {
    for (let level = 2; level <= 6; level++)
      Art.drawables[Evolution.skin(id, level)] = (c, pose) => draw(c, level, Math.sin((pose * Math.PI) / 4) * 1.6);
  }
})();
