'use strict';
window.EvolutionArt = (() => {
  const { path, line, oval, box, star, local, label, ink, cream, gold, enamel, brass } = Art;
  const red = '#bd4556',
    jade = '#438d85',
    plum = '#745779',
    steel = '#446378',
    shadow = '#373649';
  const radians = (degrees) => (degrees * Math.PI) / 180;
  function stone(c, x, y, r, fill) {
    path(
      c,
      `M${x} ${y - r}l${r * 0.86} ${r * 0.7}v${r * 0.75}l${-r * 0.86} ${r * 0.55}l${-r * 0.82} ${-r * 0.55}v${-r * 0.75}Z`,
      fill,
      ink,
      1.25,
    );
    path(c, `M${x} ${y - r + 1}l${-r * 0.6} ${r * 0.7}l${r * 0.4} ${r * 0.24}l${r * 0.6} ${-r * 0.55}Z`, '#ffdbb3', null);
  }
  function rod(c, d, color = gold, w = 3) {
    line(c, d, ink, w + 2.7);
    line(c, d, color, w);
  }
  function cloth(c, color) {
    return enamel(c, -19, -24, 20, 23, [
      [0, '#ffe1a0'],
      [0.24, color],
      [0.7, color],
      [1, '#453249'],
    ]);
  }
  const parts = {
    ace(c, col) {
      box(c, -12, -22, 24, 44, 2.5, cream, ink, 1.9);
      box(c, -9, -19, 18, 38, 1, null, '#b69777', 1);
      Art.suit(c, 0, 0, 0.68, 'heart');
      label(c, 'A', -6, -14, 6, col);
      local(c, 6, 14, 1, Math.PI, () => label(c, 'A', 0, 0, 6, col));
    },
    feather(c, col) {
      path(c, 'M-4 22Q-14 7 -10 -4Q-8 -15 4 -28L12 -26L10 -18L14 -20L10 -9L13 -11Q9 4 -3 16Z', cloth(c, col), ink, 1.6);
      line(c, 'M-5 24Q1 5 8 -21m-10 32-6-8m9 0 7-8', cream, 1.1);
    },
    wing(c, col) {
      path(c, 'M-24 9Q-14 -5 21 -21L15 -10L24 -13L14 0L18 0L5 9L-8 15Z', cloth(c, col), ink, 1.7);
      path(c, 'M-17 8L15 -16L2 -2Z', cream, null);
      line(c, 'M-15 10L10 -4m-15 11 11-5', '#bd986f', 1.1);
    },
    leaf(c, col) {
      path(c, 'M0 21Q-23 2 -4 -26Q21 -15 11 5Z', cloth(c, col), ink, 1.7);
      line(c, 'M0 17L-3 -20M0 8l-8-7m8 1 7-10', cream, 1.1);
    },
    prism(c, col) {
      path(c, 'M-3 -27L12 -12L15 5L1 25L-13 11L-14 -9Z', cloth(c, col), ink, 1.8);
      path(c, 'M-3 -26l1 19-11-2Z', '#ffedc177', null);
      path(c, 'M-2 -7l14-5 2 15-13 21Z', enamel(c,-2,-8,12,18,[[0,col],[1,'#54374d']]), ink, 0.9);
      path(c, 'M-3 -25l4 15 9-3Z', '#fff2c272',null);
      line(c,'M-10 -9l5-11',cream,1.2);
      line(c, 'M-13 -9l11 2 3 31', cream, 1);
    },
    ring(c, col) {
      oval(c, 0, 0, 25, 25, null, ink, 6.6);
      oval(c, 0, 0, 25, 25, null, col, 4);
      for (let i = 0; i < 8; i++) local(c, 0, 0, 1, (i * Math.PI) / 4, () => line(c, 'M0 -27v4', cream, 1.7));
    },
    hub(c, col) {
      star(c, 0, 0, 20, brass(c, -18, -18, 36, 36), ink, 1.4, 10, 0.82);
      oval(c, 0, 0, 14, 14, col, ink, 1.2);
      star(c, 0, 0, 10, cream, ink, 1.1, 5, 0.48);
    },
    crown(c, col) {
      path(c, 'M-23 -10l12 7 2-14 9 10 10-12 2 15 13-7-6 27q-20 5-38-1Z', brass(c, -21, -18, 42, 34), ink, 1.8);
      line(c, 'M-18 10q19 4 37-1', cream, 1.7);
      stone(c, 0, 2, 4.4, col);
    },
    moon(c, col) {
      path(c, 'M20 -26Q-7 -12 -7 2Q-5 19 24 3Q8 30 -13 23Q-30 19 -23 1Q-16 -18 20 -26Z', brass(c, -22, -25, 46, 47), ink, 2);
      path(c, 'M11 -20Q-22 1 -17 15Q-13 26 6 18Q-16 31 -22 15Q-27 0 11 -20Z', col, null);
      line(c, 'M7 -18Q-12 -8 -18 5', cream, 1.6);
      stone(c, -13, 13, 3.4, col);
    },
    drumBody(c, col) {
      path(c, 'M-22 -9v22q20 15 44 0V-9Z', cloth(c, col), ink, 2);
      line(c, 'M-20 -5l6 20 7-17 7 20 8-19 6 15 5-21', cream, 1.5);
      oval(c, 0, -8, 22, 8, cream, ink, 1.6);
      oval(c, 0, -8, 16, 5, null, '#c4a282', 0.9);
      line(c, 'M-21 12q19 11 41 0', gold, 2.2);
    },
    canopy(c, col) {
      path(c, 'M-28 5Q-16 -4 -4 -16L0 -22Q7 -12 27 4L23 10l-6-2-6 4-6-3-6 4-6-4-7 2-5-4-5 1Z', cloth(c, col), ink, 1.8);
      path(c, 'M-18 4l16-21-4 22ZM4 5l-3-22 14 21Z', cream, null);
      line(c, 'M-26 5q26 5 50 0', gold, 1.2);
      star(c, 0, -20, 3.4, gold, ink, 0.8);
    },
    cart(c, col) {
      for (const x of [-16, 16]) {
        oval(c, x, 15, 7, 7, steel, ink, 1.8);
        oval(c, x, 15, 3.2, 3.2, gold, ink, 1);
      }
      path(c, 'M-29 -9l9-8 14 7 31-3-4 18-10 6-29-4Z', cloth(c, col), ink, 2);
      path(c, 'M-23 -7l15 3 26-2-3 6-24 1Z', gold, null);
    },
    deck(c, col) {
      path(c, 'M-31 -5l9-6 43 1 10 7-2 8-58 1Z', col, ink, 1.7);
      line(c, 'M-26 -2l52-1', cream, 1.4);
      for (const x of [-22, 21]) oval(c, x, 7, 3.5, 2.7, gold, ink, 0.85);
    },
    bridge(c, col) {
      path(c, 'M-30 14l3-30h7l2 10q18 14 36-2l2-10h7l3 32-8-1-2-13q-17 13-36 1l-2 13Z', cloth(c, col), ink, 1.7);
      line(c, 'M-24 -11v21m46-22v21M-18 -4q17 12 34-2', gold, 1.3);
    },
    bellCup(c, col) {
      path(c, 'M-20 11q7-4 7-16q1-13 13-15q12 1 13 15q1 13 8 16l-4 5h-34Z', brass(c, -20, -20, 40, 38), ink, 1.8);
      oval(c, 0, 13, 18, 4, col, ink, 1);
      oval(c, 0, 15, 4, 5, cream, ink, 1);
      line(c, 'M-9 -4q0-7 6-10', cream, 1.4);
    },
    horn(c, col) {
      path(c, 'M-20 9Q0 2 13 -17L22 11Q3 9 -17 19Z', brass(c, -21, -16, 44, 34), ink, 1.7);
      oval(c, 17, -4, 8, 17, col, ink, 1.7, -0.29);
      oval(c, 17, -4, 4, 12, shadow, ink, 0.7, -0.29);
      line(c, 'M-14 10L7 -1', cream, 1.4);
    },
    pipe(c, col) {
      box(c, -5, -23, 10, 47, 1.7, brass(c, -5, -21, 11, 45), ink, 1.5);
      oval(c, 0, -22, 5, 2.2, shadow, ink, 1);
      box(c, -6, 9, 12, 5, 1, col, ink, 1);
    },
    bulb(c, col) {
      box(c, -5, -23, 10, 8, 1, gold, ink, 1.5);
      path(c, 'M-4 -16Q-17 -5 -11 8Q-8 18 0 21Q13 13 13 1Q13 -7 5 -16Z', cloth(c, col), ink, 1.7);
      line(c, 'M-6 -2q-1-6 4-10', cream, 2);
    },
    flask(c, col) {
      path(c, 'M-5 -24h10v13q0 5 10 13q11 11-1 18q-12 7-28 0q-13-8-1-19q10-8 10-13Z', cloth(c, col), ink, 1.8);
      path(c, 'M-16 6q8 4 15 0t17 0q7 13-8 15q-20 3-24-5Z', col, ink, 0.9);
      box(c, -7, -25, 14, 5, 1, gold, ink, 1.2);
      line(c, 'M-10 2l7-11', cream, 2);
    },
    pot(c, col) {
      path(c, 'M-23 -7q-12 -16-15-4q2 14 13 15m48-13q15-13 14-1q-1 9-13 13', null, gold, 3.3);
      path(c, 'M-24 -9h48q-2 25-23 27q-24 0-25-27Z', cloth(c, col), ink, 1.8);
      oval(c, 0, -9, 24, 7, cream, ink, 1.4);
      oval(c, 0, -8, 18, 4, col, ink, 1);
      line(c, 'M-15 0q11 13 24 7', cream, 1.2);
      star(c, 1, 3, 4, gold, ink, 0.7);
    },
    sail(c, col) {
      path(c, 'M-20 13L3 -26L21 13L0 23Z', cloth(c, col), ink, 1.8);
      path(c, 'M3 -25L0 21L-9 9Z', cream, ink, 1);
      line(c, 'M-16 12L2 -18L15 10', gold, 1.1);
    },
    spring(c, col) {
      rod(c, 'M0 22q-21-3-2-9t1-9t0-10t0-10t0-8', col, 3.1);
    },
    boxHull(c, col) {
      path(c, 'M-23 -9l24-10 22 9v24l-24 9-22-10Z', cloth(c, col), ink, 1.8);
      path(c, 'M-1 0l24-10v24l-24 9Z', col, ink, 1);
      line(c, 'M-11 -13L12 -4v20M13 -15L-12 -5v19', gold, 2.7);
    },
    coils(c, col) {
      box(c, -9, -16, 18, 33, 3, col, ink, 1.5);
      for (let i = -13; i < 16; i += 6) rod(c, 'M-11 ' + (i + 3) + 'l22-5', gold, 2.8);
      oval(c, 0, -20, 5, 5, cream, ink, 1.2);
    },
    tines(c, col) {
      rod(c, 'M0 22V4Q-11 4 -11 -8v-16M0 4Q11 4 11-8v-16', col, 4);
      box(c, -4, 12, 8, 12, 2, red, ink, 1.3);
    },
    harp(c, col) {
      path(c, 'M-23 18Q-26 -8 -14 -25Q-4 -15 5 -21L23 -14L10 21Z', null, col, 5);
      for (let i = 0; i < 5; i++) line(c, 'M' + (-13 + i * 6) + ' ' + (-17 + (i % 2) * 2) + 'l-2 32', cream, 1);
      path(c, 'M-22 15l31 2 6 6-36 1Z', gold, ink, 1.4);
    },
    ribbonTail(c, col) {
      path(c, 'M-2 -24Q20 -16 7 -2Q-4 10 8 14L18 11L11 24Q-10 27 -13 13Q-17 3 -3 -8Q6 -18 -5 -20Z', cloth(c, col), ink, 1.4);
      line(c, 'M0 -17q12 5-1 17t1 18', cream, 1);
    },
    appleHalf(c, col) {
      const sugar = enamel(c,-20,-15,7,18,[[0,'#ffb079'],[.33,col],[.75,'#9b314c'],[1,'#5d2a44']]);
      path(c, 'M0 -15q-11-7-17 1q-12 19 13 34q6-1 8-5q7-15 4-30Z', sugar, ink, 1.7);
      path(c, 'M0 -14q12-7 14 1q4 19-9 31q-7-4-8-17Z', enamel(c,0,-15,13,15,[[0,'#fff4c3'],[.6,'#f4d9a2'],[1,'#d5987c']]), '#954454', 1.1);
      path(c, 'M5 -1q5 1 1 6q-4-3-1-6Z', '#805449', null);
      line(c,'M-16 -5q1-8 8-8','#ffdfae',2.4);
      line(c,'M-15 4l1 2m20 4 3-4','#ecc692',1);
      line(c, 'M0 -15l4-10', '#84543c', 2.7);
    },
    crookHead(c, col) {
      rod(c, 'M-9 23L-6 -9Q-5 -27 13 -22Q27 -15 15 -4Q4 1 5 -9', col, 5);
    },
    fanLeaf(c, col) {
      path(c, 'M0 24L-26 -6Q-22 -20 -9 -20Q1 -29 12 -19Q24 -17 26-7Z', cloth(c, col), ink, 1.8);
      for (const x of [-22, -11, 0, 11, 22]) line(c, 'M0 22L' + x + ' ' + (-21 + Math.abs(x) * 0.63), gold, 1.3);
      oval(c, 0, 21, 2.5, 2.5, cream, ink, 0.7);
    },
    starburst(c, col) {
      star(c, 0, 0, 24, brass(c, -18, -22, 40, 43), ink, 1.8, 7, 0.41);
      stone(c, 0, 0, 8, col);
    },
    axle(c, col) {
      oval(c, 0, 0, 20, 20, col, ink, 2);
      oval(c, 0, 0, 14, 14, null, gold, 2);
      for (let i = 0; i < 8; i++) local(c, 0, 0, 1, (i * Math.PI) / 4, () => rod(c, 'M0 -15v9', gold, 1.4));
      stone(c, 0, 0, 5, cream);
    },
  };
  // Parts below are placed in weapon-local coordinates. Mirrored pairs, rows, fans and wheels
  // are structural assemblies; all stages are rendered from scratch on a transparent surface.
  const part = (name, x = 0, y = 0, size = 1, angle = 0, sx = 1, sy = 1, color) => ({
    name,
    x,
    y,
    size,
    angle,
    sx,
    sy,
    color,
  });
  function pair(name, x, y, size, angle = 0, color) {
    return [part(name, -x, y, size, -angle, -1, 1, color), part(name, x, y, size, angle, 1, 1, color)];
  }
  function row(name, count, gap, y, size, arch = 0) {
    return Array.from({ length: count }, (_, i) => {
      const j = i - (count - 1) / 2;
      return part(name, j * gap, y + Math.abs(j) * arch, size);
    });
  }
  function wheel(name, count, radius, size, twist = 0) {
    return Array.from({ length: count }, (_, i) => {
      const a = (i * 360) / count;
      return part(name, Math.sin(radians(a)) * radius, -Math.cos(radians(a)) * radius, size, a + twist);
    });
  }
  function fan(name, count, span, size, reach = 13, y = 0) {
    return Array.from({ length: count }, (_, i) => {
      const a = -span / 2 + (i * span) / (count - 1);
      return part(name, Math.sin(radians(a)) * reach, y - Math.cos(radians(a)) * reach, size, a);
    });
  }
  const core = (x = 0, y = 0, size = 1, angle = 0, sx = 1, sy = 1) => part('self', x, y, size, angle, sx, sy);
  const rim = (s = 1) => part('ring', 0, 0, s);
  const hub = (s = 0.43) => part('hub', 0, 0, s);
  const crown = (y, s = 0.65) => part('crown', 0, y, s);
  const stand = (y, s = 0.85) => part('deck', 0, y, s);
  const roof = (y, s = 0.88) => part('canopy', 0, y, s);
  const colors = {
    cards: red,
    orbit: jade,
    dice: '#bb4e56',
    nova: '#ce6855',
    kite: jade,
    popcornCup: red,
    crescent: '#509595',
    chime: jade,
    duck: '#db913e',
    drum: red,
    pinwheel: '#67ab93',
    bottle: '#4d9c93',
    horseshoe: '#aa7658',
    plugs: '#547a91',
    lantern: red,
    accordion: plum,
    ticketRoll: '#ca7858',
    apple: '#c83c52',
    hat: plum,
    baton: '#ad6554',
    mirror: '#689fa6',
    megaphone: '#aa5a52',
    shuttle: '#498a83',
    gift: plum,
    crook: '#a87e52',
    bulbs: '#b46567',
    carousel: '#a24e5e',
    fan: '#d66b7e',
    glider: '#63949b',
    tea: '#68958e',
    ribbon: '#c75775',
    fork: '#789ca7',
    bell: '#b88148',
    umbrella: '#cd7688',
  };
  const bodies = {
    cards: [
      [pair('ace', 8, 0, 1.06, 30), part('prism', 0, 13, 0.32)],
      [fan('ace', 3, 104, 0.95, 19, 7), part('starburst', 0, 15, 0.29)],
      [part('ace', 0, -9, 1.13, 90), pair('ace', 12, 2, 0.78, 37), part('ace', 0, 8, 0.82), part('prism', 0, 18, 0.24)],
      [wheel('ace', 5, 15, 0.78, 25), hub(0.52)],
      [pair('wing', 23, 5, 0.84, -8), fan('ace', 3, 49, 0.85, 13, -3), part('ace', 0, 4, 1.04), crown(-22, 0.78)],
    ],
    orbit: [
      [rim(1.14), wheel('prism', 6, 25, 0.29, 90), core(0, 0, 0.86)],
      [part('axle', -12, 7, 1.08), part('axle', 9, -8, 1.08), core(2, 1, 0.58)],
      [wheel('axle', 3, 17, 0.77, 0), hub(0.69)],
      [part('drumBody', 0, 7, 1.18, 0, 1, 1.17), core(0, -14, 0.77), stand(22, 0.8)],
      [rim(1.23), wheel('axle', 5, 22, 0.55), core(0, 4, 0.78), crown(-23, 0.83)],
    ],
    dice: [
      [core(-11, 6, 0.85, -14), core(12, -9, 0.79, 16)],
      [part('prism', 0, 12, 0.89, 0, 0.63, 1), fan('dice', 3, 80, 0.62, 14, -6), part('hub', 0, 1, 0.32)],
      [part('octahedron', 0, 0, 1.15)],
      [part('polyhedron', 0, 0, 1.22), part('dice', 0, 2, 0.51)],
      [
        pair('axle', 22, 7, 0.64, 0),
        part('polyhedron', 0, -6, 1.02),
        part('ring', 0, 2, 1.13, 29, 1.21, 0.55),
        part('octahedron', 0, 1, 0.49),
      ],
    ],
    nova: [
      [pair('starburst', 12, -1, 0.8, 18), part('ribbonTail', 0, 17, 0.57)],
      [fan('starburst', 3, 119, 0.67, 21, -1), part('boxHull', 0, 15, 0.65)],
      [fan('prism', 5, 140, 0.7, 18, -2), part('pot', 0, 12, 0.83), part('starburst', 0, -9, 0.52)],
      [wheel('prism', 9, 19, 0.68), rim(0.79), part('starburst', 0, 0, 0.8)],
      [
        fan('starburst', 5, 180, 0.57, 28, 0),
        fan('prism', 3, 65, 0.72, 16, 0),
        crown(11, 1.05),
        part('starburst', 0, 1, 0.5),
      ],
    ],
    kite: [
      [pair('ribbonTail', 10, 14, 0.67, -19), part('sail', 0, -8, 1.02, 12)],
      [pair('wing', 13, 1, 0.83, 14), part('sail', 0, -4, 0.95, 24), part('ribbonTail', -12, 18, 0.57, 24)],
      [part('bridge', 0, 2, 0.96), pair('sail', 15, -3, 0.75, 0), part('sail', 0, 8, 0.64, 0)],
      [
        pair('wing', 19, 4, 0.72, -10),
        pair('sail', 13, -11, 0.71, 14),
        part('sail', 0, 11, 0.86),
        part('ribbonTail', 0, 27, 0.46),
      ],
      [
        part('ribbonTail', -21, 19, 0.7, 55),
        part('sail', -13, 11, 0.66, -46),
        part('sail', 0, 0, 0.79, -38),
        pair('wing', 18, -7, 0.65, -8),
        part('dragonHead', 12, -13, 0.87, 12),
      ],
    ],
    popcornCup: [
      [
        pair('pot', 13, 5, 0.66, 30),
        pair('kernel', 13, -4, 0.56, 18),
        part('kernel', 1, -10, 0.61),
        part('boxHull', 0, 14, 0.53, 0, 1, 0.55),
      ],
      [part('cart', 0, 6, 1.15, 0, 1, 0.72), fan('kernel', 5, 163, 0.67, 16, 0), part('kernel', 0, -12, 0.8)],
      [
        part('ring', 0, -3, 0.83, 0, 1, 1.24),
        part('pot', 0, 8, 0.95),
        row('kernel', 4, 9, -8, 0.64),
        part('kernel', 0, -17, 0.82),
      ],
      [part('cart', 0, 13, 1.15), pair('popcornCup', 13, -5, 0.72, 10), part('hub', 0, 14, 0.36)],
      [
        part('cart', 0, 14, 1.3),
        part('bridge', 0, -5, 0.81),
        row('kernel', 5, 9, -3, 0.63),
        roof(-20, 1),
        part('kernel', 0, -23, 0.46),
      ],
    ],
    crescent: [
      [part('moon', -4, 0, 1.14), part('moon', -8, 3, 0.67, -38)],
      [part('moon', -7, -7, 0.92, -8), part('moon', 7, 7, 0.92, 172)],
      [wheel('moon', 3, 11, 0.77, 52), hub(0.33)],
      [rim(1.06), wheel('moon', 4, 17, 0.55, 43), part('prism', 0, 0, 0.62, -12)],
      [
        rim(1.15),
        wheel('moon', 4, 21, 0.65, 67),
        part('ring', 0, 0, 0.93, 32, 1, 0.48),
        part('ring', 0, 0, 0.87, -32, 1, 0.55),
        part('hub', 0, 0, 0.54),
        part('starburst', 0, -30, 0.27),
      ],
    ],
    chime: [
      [part('bridge', 0, -10, 0.91, 180, 1, 0.63), pair('bellCup', 14, 10, 0.72, 0)],
      [
        part('bridge', 0, -8, 0.96, -16),
        part('bellCup', -18, 13, 0.62),
        part('bellCup', 0, 6, 0.7),
        part('bellCup', 18, -2, 0.6),
      ],
      [part('ring', 0, -5, 1, 0, 1, 0.68), row('bellCup', 3, 16, 11, 0.59, -5), roof(-17, 0.85)],
      [
        stand(22, 0.8),
        part('bridge', 0, 3, 0.79),
        row('bellCup', 3, 13, 11, 0.48),
        roof(-2, 1),
        part('bellCup', 0, -15, 0.67),
        roof(-25, 0.67),
      ],
      [
        stand(22, 1.13),
        pair('bridge', 20, 0, 0.58, 0),
        pair('bellCup', 22, 3, 0.5, 0),
        pair('canopy', 21, -14, 0.61, 0),
        part('bellCup', 0, 4, 0.88),
        roof(-19, 0.83),
        part('starburst', 0, -32, 0.35),
      ],
    ],
    duck: [
      [core(0, -6, 1.02), part('axle', -11, 12, 0.72)],
      [pair('wing', 15, -5, 0.76, -15), core(0, 3, 0.96), part('axle', -7, 12, 0.47)],
      [part('cart', 0, 12, 1.1, 0, 1.18, 0.7), core(3, -7, 0.91), part('sail', -12, -17, 0.54)],
      [pair('cart', 14, 12, 0.8, 8), pair('duck', 13, -5, 0.76, 7), part('deck', 0, 8, 0.8)],
      [part('cart', 0, 15, 1.22), pair('wing', 21, 1, 0.73, 0), core(0, -4, 0.97), crown(-22, 0.62)],
    ],
    drum: [
      [part('drumBody', 0, -10, 0.85, 9), part('drumBody', 0, 11, 0.9, -10)],
      [pair('drumBody', 14, 0, 0.81, 14), pair('pipe', 12, -14, 0.48, 44)],
      [part('cart', 0, 14, 1.09), part('drumBody', 0, -6, 1.21), pair('pipe', 15, -18, 0.51, 55)],
      [
        part('bridge', 0, 6, 1.05),
        pair('drumBody', 20, 3, 0.68, 15),
        part('drumBody', 0, 9, 0.78),
        part('drumBody', 0, -13, 0.54),
      ],
      [stand(25, 1), part('drumBody', 0, 12, 1.14), row('drumBody', 2, 22, -8, 0.66), roof(-22, 1.04)],
    ],
    pinwheel: [
      [pair('leaf', 11, 0, 1.08, 69), part('pipe', -6, 12, 0.67, 21), hub(0.36)],
      [part('pipe', -5, 14, 0.68, 18), wheel('leaf', 6, 11, 0.66, 37), hub(0.47)],
      [part('bridge', 0, 10, 0.81), pair('pinwheel', 16, 0, 0.87, 16)],
      [wheel('pinwheel', 3, 17, 0.7, 28), hub(0.53)],
      [rim(1.13), wheel('leaf', 7, 18, 0.68, 50), rim(0.66), hub(0.63)],
    ],
    bottle: [
      [part('flask', 0, 0, 1.21, 15)],
      [pair('flask', 13, 2, 0.89, 16), part('bridge', 0, 7, 0.62)],
      [part('flask', 0, 4, 1.08), part('spring', 0, -7, 1.01, 26), part('pipe', 15, -13, 0.55, 68)],
      [stand(22, 0.91), fan('flask', 3, 62, 0.71, 14, 0), part('bridge', 0, 13, 0.74)],
      [part('pot', 0, 8, 1.06), pair('coils', 19, 1, 0.55, 5), part('flask', 0, -13, 0.72), part('pipe', 15, -15, 0.49, 63)],
    ],
    horseshoe: [
      [pair('prism', 14, -14, 0.58, 29), core(0, 4, 1)],
      [core(-9, -6, 0.87, 25), core(9, 7, 0.87, 200)],
      [wheel('horseshoe', 3, 13, 0.76, 17), hub(0.36)],
      [rim(1.18), wheel('horseshoe', 3, 13, 0.7, 65), part('axle', 0, 0, 0.59)],
      [pair('wing', 23, -5, 0.92, -8), core(0, 1, 1.09), part('axle', 0, 11, 0.62), crown(-17, 0.53)],
    ],
    plugs: [
      [part('tines', 0, 7, 1.12, 0, 1.42, 1), pair('coils', 16, -14, 0.55, 0)],
      [fan('coils', 3, 85, 0.73, 16, 1), part('tines', 0, 14, 0.77, 180)],
      [pair('coils', 14, -1, 1, 0), part('bridge', 0, 16, 0.77)],
      [stand(18, 1.04), fan('coils', 4, 104, 0.7, 21, 0), part('prism', 0, 6, 0.58)],
      [
        pair('coils', 22, -1, 1, 0),
        part('bridge', 0, 0, 0.89, 0, 1, 1.08),
        stand(20, 1.15),
        pair('starburst', 22, -23, 0.38, 0),
      ],
    ],
    lantern: [
      [part('bulb', 0, 1, 1.25, 0, 1.24, 1), roof(-20, 0.55), part('ribbonTail', 0, 26, 0.48)],
      [core(0, 5, 1), roof(-15, 1.08), part('bellCup', 0, 24, 0.37)],
      [core(0, 14, 0.88), roof(0, 1), core(0, -13, 0.62), roof(-24, 0.78)],
      [part('bridge', 0, 0, 1.17), row('lantern', 3, 20, 3, 0.66, -3), roof(-18, 1.2)],
      [
        stand(26, 1),
        core(0, 14, 0.92),
        roof(3, 1.12),
        core(0, -10, 0.72),
        roof(-17, 0.88),
        core(0, -26, 0.47),
        roof(-33, 0.57),
      ],
    ],
    accordion: [
      [part('boxHull', 0, 0, 0.9, -29), core(0, 2, 1.06, -21, 1.19, 0.83)],
      [pair('accordion', 14, 0, 0.83, 29), part('prism', 0, 3, 0.46)],
      [part('bridge', 0, 8, 1.04), core(0, -2, 1.08, -4, 1.45, 0.74)],
      [pair('wing', 20, -12, 0.89, -6), pair('accordion', 12, 5, 0.74, 23), part('harp', 0, 7, 0.64)],
      [fan('pipe', 7, 51, 0.88, 21, -3), stand(21, 1.03), core(0, 11, 0.92, 12, 1.24, 0.72)],
    ],
    ticketRoll: [
      [pair('ribbonTail', 12, 3, 0.9, 59), core(-4, 0, 0.78, -21)],
      [pair('ticketRoll', 13, 0, 0.88, 17), part('deck', 0, 14, 0.63)],
      [part('bridge', 0, 6, 1.09), row('ace', 3, 15, -1, 0.62, -5), core(-22, 7, 0.49)],
      [rim(1.09), wheel('ticketRoll', 3, 13, 0.67, 24), hub(0.47)],
      [wheel('ticketRoll', 5, 23, 0.6, 43), rim(0.99), part('axle', 0, 0, 0.91), part('ribbonTail', 15, 20, 0.57, -24)],
    ],
    apple: [
      [part('appleHalf', -9, -2, 1.01, -21), part('appleHalf', 11, 4, 0.8, 22, -1, 1)],
      [part('pipe', 0, 1, 1.31, 34, 0.48, 1), core(9, -10, 0.86, 17), core(-12, 12, 0.72, -23)],
      [wheel('appleHalf', 4, 12, 0.84, 30), part('prism', 0, 0, 0.56, -7)],
      [
        fan('prism', 5, 130, 0.96, 13, 6),
        part('appleHalf', -8, 14, 0.76, -45),
        part('appleHalf', 10, 11, 0.7, 55),
        part('leaf', -14, 13, 0.5, -70),
      ],
      [wheel('appleHalf',5,14,.68,45),fan('prism',5,115,.77,17,0),core(0,1,.91,-6),crown(17,.88),part('prism',0,13,.32)],
    ],
    hat: [
      [part('plumedHat', 0, 2, 1.09, -12), part('feather', 15, -9, 0.64, 22)],
      [core(0, 10, 1.04, 8), core(0, -10, 0.73, -24)],
      [part('tricorne', 0, 1, 1.14, -8), part('starburst', -12, 5, 0.33)],
      [fan('feather', 5, 112, 0.85, 15, -4), core(0, 12, 1.02, -14)],
      [pair('wing', 22, 1, 0.91, -8), core(0, 9, 0.91), crown(-13, 0.98), part('prism', 0, -10, 0.38)],
    ],
    baton: [
      [part('pipe', -7, 7, 1.07, 45), part('tines', 11, -11, 0.67, 45), part('starburst', 18, -19, 0.43)],
      [part('pipe', 0, 0, 1.23, 42), part('starburst', 18, -19, 0.62), part('starburst', -18, 20, 0.51)],
      [fan('starburst', 3, 108, 0.55, 22, 1), part('tines', 0, 8, 1.1, 0, 1.38, 1)],
      [part('pipe', -7, 14, 0.83, 24), part('harp', 2, -5, 1), part('starburst', 18, -17, 0.47)],
      [pair('wing', 16, -5, 0.7, -10), part('harp', 1, -2, 0.94), part('pipe', -3, 17, 0.68, 12), crown(-20, 0.82)],
    ],
    mirror: [
      [pair('mirror', 11, 1, 0.87, 33)],
      [wheel('prism', 3, 11, 0.92, 22), hub(0.36)],
      [pair('wing', 19, -2, 0.87, -7), pair('mirror', 11, 2, 0.83, 33), part('prism', 0, 0, 0.53)],
      [wheel('mirror', 5, 16, 0.66, 0), rim(0.73), part('prism', 0, 0, 0.54)],
      [rim(1.18), wheel('prism', 8, 22, 0.59, 31), wheel('mirror', 4, 10, 0.51), hub(0.55)],
    ],
    megaphone: [
      [part('crookHead', -6, 6, 0.98, 145), part('horn', 8, -4, 0.92, -18)],
      [pair('horn', 12, 0, 0.97, -17), part('coils', 0, 12, 0.53)],
      [fan('horn', 3, 120, 0.76, 18, 1), part('pipe', 0, 15, 0.66, 8)],
      [part('ring', -4, 7, 0.87, -18, 1.1, 0.84), part('horn', 11, -9, 1.1, -26), part('pipe', -9, -2, 0.75, 21)],
      [stand(19, 1.07), part('bridge', 0, 9, 0.92), pair('horn', 19, -4, 0.78, -20), part('horn', 0, -14, 0.91, -55)],
    ],
    shuttle: [
      [pair('feather', 9, -4, 1.07, 32), part('bellCup', 0, 17, 0.6)],
      [fan('feather', 5, 122, 0.81, 17, 5), part('bellCup', 0, 18, 0.59)],
      [fan('feather', 4, 138, 0.91, 16, -1), fan('feather', 3, 90, 0.6, 9, 11), part('axle', 0, 17, 0.47)],
      [fan('feather', 7, 200, 0.78, 24, 4), fan('leaf', 3, 105, 0.58, 11, 9), hub(0.48)],
      [fan('feather', 7, 235, 0.88, 23, 4), fan('prism', 3, 100, 0.63, 13, 6), crown(17, 0.97)],
    ],
    gift: [
      [pair('boxHull', 16, -5, 0.63, 43), part('spring', 0, -4, 0.85), part('boxHull', 0, 12, 0.94)],
      [part('boxHull', 0, 14, 1.03), part('spring', 0, -2, 0.65), part('boxHull', 1, -16, 0.74, -12)],
      [wheel('boxHull', 4, 19, 0.57, 45), part('spring', 0, 0, 0.98, -20), part('starburst', 2, -14, 0.47)],
      [pair('gift', 15, 0, 0.82, 9), stand(20, 0.94), part('boxHull', 0, 10, 0.6)],
      [
        part('cart', 0, 18, 1.16),
        pair('spring', 18, -2, 0.72, 11),
        pair('boxHull', 18, -19, 0.47, 21),
        part('gift', 0, -2, 0.8),
        crown(6, 0.71),
      ],
    ],
    crook: [
      [part('crookHead', 0, 0, 1.26, 18), part('leaf', -3, 10, 0.58, -40)],
      [pair('crookHead', 10, -4, 0.92, 23), part('pipe', 0, 16, 0.72)],
      [fan('crookHead', 3, 98, 0.79, 17, 0), part('pipe', 0, 15, 0.77)],
      [pair('crookHead', 12, 1, 1.02, 48), pair('leaf', 13, -13, 0.66, 37), part('spring', 0, 13, 0.6)],
      [
        part('pipe', 0, 18, 0.81),
        fan('crookHead', 5, 136, 0.76, 14, 0),
        pair('leaf', 16, -16, 0.7, 47),
        part('prism', 0, -9, 0.64),
      ],
    ],
    bulbs: [
      [
        part('bridge', 0, -6, 0.98, -22, 1, 0.5),
        part('bulb', -17, 7, 0.73),
        part('bulb', 0, -2, 0.66),
        part('bulb', 17, -10, 0.63),
      ],
      [pair('bridge', 13, -6, 0.7, 22), row('bulb', 4, 13, 8, 0.59, -4)],
      [
        row('bulb', 3, 14, -13, 0.52),
        row('bulb', 4, 13, 1, 0.49),
        row('bulb', 3, 12, 17, 0.53),
        part('bridge', 0, -17, 0.91, 180, 1, 0.35),
      ],
      [part('ring', 0, 6, 1.06, 0, 1, 0.38), part('spring', 0, -9, 0.76), row('bulb', 5, 12, 13, 0.5, -4), roof(-19, 0.61)],
      [
        fan('bulb', 6, 294, 0.67, 23, 1),
        part('ring', 0, 1, 0.97, -9, 1, 0.73),
        row('bulb', 3, 14, 21, 0.53, -4),
        part('starburst', 0, -7, 0.64),
      ],
    ],
    carousel: [
      [part('wing', -12, -8, 0.88, -23), core(3, 2, 1.07, 9)],
      [part('cart', 0, 13, 1.09), pair('carousel', 14, -4, 0.77, 9)],
      [part('cart', 0, 17, 1.19), part('bridge', 0, -3, 0.99), core(2, 1, 0.81), roof(-24, 1.01)],
      [rim(1.11), wheel('carousel', 3, 15, 0.67, 47), hub(0.49)],
      [stand(22, 1.15), row('carousel', 3, 19, 4, 0.69, 0), roof(-18, 1.25), crown(-28, 0.52)],
    ],
    fan: [
      [part('fanLeaf', 0, 2, 1.07, -19, 1.22, 0.76), part('fanLeaf', -9, 7, 0.72, 24)],
      [pair('fanLeaf', 13, 0, 0.89, 53), part('prism', 0, 10, 0.38)],
      [fan('fanLeaf', 3, 188, 0.75, 17, 2), hub(0.38)],
      [rim(1.07), wheel('leaf', 6, 14, 0.76, 34), part('pipe', 0, 23, 0.48), hub(0.52)],
      [wheel('fanLeaf', 7, 21, 0.67, 18), wheel('leaf', 5, 10, 0.55, 36), part('starburst', 0, 0, 0.55)],
    ],
    glider: [
      [pair('sail', 9, 14, 0.61, 147), core(0, -4, 1.08, -19)],
      [pair('wing', 15, -3, 1.02, 28), part('sail', 0, 0, 0.9, 0, 0.71, 1.14)],
      [pair('wing', 20, -11, 0.85, 0), pair('wing', 15, 9, 0.71, 0), part('sail', 0, 0, 0.93)],
      [pair('glider', 16, 0, 0.82, 20), part('sail', 0, 6, 0.63)],
      [pair('wing', 23, 0, 1.15, -13), part('sail', 0, -4, 0.95, 0, 0.72, 1.13), pair('feather', 6, 17, 0.61, 164)],
    ],
    tea: [
      [stand(20, 0.61), part('pipe', 0, 9, 0.63), part('pot', 0, -5, 0.94)],
      [stand(16, 0.94), pair('pot', 14, -2, 0.68, 15)],
      [part('crookHead', -15, -3, 0.59, -62), part('pot', 1, 5, 1.02), part('horn', 16, -6, 0.55, -26), roof(-13, 0.68)],
      [
        stand(21, 1.05),
        row('tea', 2, 30, 8, 0.66),
        part('pipe', 0, -2, 0.89),
        part('deck', 0, -8, 0.65),
        part('tea', 0, -18, 0.55),
      ],
      [
        stand(22, 1.2),
        part('bridge', 0, 4, 1.05),
        pair('tea', 22, 5, 0.62, 0),
        part('pot', 0, -6, 0.72),
        roof(-22, 0.97),
        part('starburst', 0, -28, 0.33),
      ],
    ],
    ribbon: [
      [pair('ribbonTail', 9, 9, 0.93, 24), part('prism', 2, -11, 0.81, 28)],
      [pair('ribbonTail', 15, 9, 0.78, 38), pair('wing', 9, -3, 0.64, 33), part('prism', 0, -5, 0.92, 23)],
      [fan('ribbonTail', 3, 140, 0.79, 19, 5), part('sail', 0, -6, 0.79, -14), part('prism', 0, -16, 0.61, 15)],
      [part('ring', 0, 0, 0.99, -29, 1.28, 0.59), pair('ribbonTail', 15, 5, 0.73, 47), part('prism', 0, 0, 1, -38)],
      [
        pair('wing', 17, 1, 0.94, 16),
        pair('ribbonTail', 10, 18, 0.75, 21),
        part('dragonHead', 0, -8, 0.87, 12),
        part('prism', 0, 4, 0.61, 19),
      ],
    ],
    fork: [
      [part('ring', 0, -7, 0.72, 0, 0.71, 1), part('pipe', 0, 13, 0.75), part('tines', 0, -4, 0.76)],
      [part('tines', 0, 0, 1.08, 0, 1.32, 1), part('pipe', 0, -8, 0.76)],
      [pair('tines', 14, 0, 0.88, 19), part('bridge', 0, 10, 0.71)],
      [stand(13, 0.99), row('pipe', 5, 9, -6, 0.81, -2), part('prism', 0, 17, 0.49)],
      [part('harp', 0, 0, 1.17), fan('prism', 5, 75, 0.53, 16, -1), stand(20, 0.88)],
    ],
    bell: [
      [pair('bellCup', 12, 4, 0.89, 21), part('bridge', 0, -12, 0.69, 180, 1, 0.55)],
      [fan('bellCup', 3, 125, 0.74, 17, 0), part('hub', 0, -4, 0.49)],
      [part('bridge', 0, -6, 1.04, 180, 1, 0.78), row('bellCup', 4, 13, 11, 0.57, -3)],
      [rim(1.04), wheel('bellCup', 4, 18, 0.61, 0), rim(0.58), part('bellCup', 0, 0, 0.54)],
      [wheel('bellCup', 7, 25, 0.55, 0), rim(0.98), wheel('bellCup', 3, 11, 0.52, 30), part('starburst', 0, 0, 0.44)],
    ],
    umbrella: [
      [part('pipe', 0, 11, 0.7), fan('leaf', 3, 110, 0.83, 10, -2), roof(-4, 1.08)],
      [part('pipe', 0, 11, 0.88), roof(4, 1.11), roof(-14, 0.82)],
      [pair('wing', 19, 0, 0.94, -5), pair('canopy', 13, -6, 0.75, 24), part('pipe', 0, 12, 0.8)],
      [part('pipe', 0, 13, 0.79), roof(8, 1.19), roof(-6, 0.93), roof(-19, 0.66)],
      [wheel('leaf', 8, 20, 0.77, 19), rim(0.7), wheel('canopy', 5, 11, 0.54, 30), part('starburst', 0, 0, 0.54)],
    ],
  };
  function drawDieFace(c, count) {
    const spots = [
      [-8, -2],
      [7, -7],
      [0, 3],
      [7, 11],
      [-7, 10],
    ];
    for (const [x, y] of spots.slice(0, count)) oval(c, x, y, 1.65, 2.2, cream, ink, 0.65);
  }
  parts.octahedron = (c, col) => {
    path(c, 'M0 -28L25 -4L18 17L-2 27L-25 3Z', cloth(c, col), ink, 2.1);
    path(c, 'M0 -28l6 24-31 7Z', cream, ink, 1.25);
    path(c, 'M6 -4l19 0-27 31Z', '#7c3751', ink, 1.25);
    path(c, 'M0 -28L25 -4H6Z', gold, ink, 1.2);
    drawDieFace(c, 4);
  };
  parts.polyhedron = (c, col) => {
    path(c, 'M-17 -19l20-9 18 10 7 18-9 18-18 9-21-10-8-20Z', brass(c, -24, -25, 49, 49), ink, 2);
    path(c, 'M-17 -19L0 -12L19 -18L14 -3L22 13L4 14L0 26L-7 13L-24 10L-14 -5Z', cloth(c, col), ink, 1.2);
    path(c, 'M0 -12L14 -3L8 12H-6L-14 -5Z', col, ink, 1.2);
    drawDieFace(c, 3);
  };
  parts.plumedHat = (c, col) => {
    path(c, 'M-20 5q1-23 16-25q20-4 24 20l13-7-9 17q-25 19-52 1l-5-13Z', cloth(c, col), ink, 2);
    path(c, 'M-28 3q18 11 30 4l24-12-9 14q-23 11-44 0Z', steel, ink, 1.3);
    line(c, 'M-25 6q17 8 33 0l12-7', gold, 1.5);
    stone(c, 9, 2, 3.7, red);
  };
  parts.tricorne = (c, col) => {
    path(c, 'M-28 -8l17 5 15-17 9 15 18-6-6 23-16 8-16-3-13 3Z', cloth(c, col), ink, 2);
    path(c, 'M-25 -5l15 6L3 -15L-3 8L-17 13Z', steel, ink, 1.4);
    path(c, 'M-2 9l15-11 15-5-4 14-16 8Z', shadow, ink, 1.3);
    line(c, 'M-25 -4l16 6L3 -13m-4 23 15-12 12-4', gold, 1.5);
  };
  parts.kernel = (c) => {
    path(
      c,
      'M-15 10Q-23 3-15-6Q-19-17-7-18Q0-26 8-15Q20-17 17-4Q25 6 13 11Q4 22-4 14Q-12 18-15 10Z',
      brass(c, -18, -17, 36, 35),
      ink,
      1.4,
    );
    line(c, 'M-10 -1q-3-7 6-9M2 7l5-6', cream, 1.6);
  };
  parts.dragonHead = (c, col) => {
    path(c, 'M-22 12l6-18-7-8 13 3-1-15 11 12 10-8-1 11 12 2 8 11-11 1-7 9-12-1-11 7Z', cloth(c, col), ink, 1.8);
    path(c, 'M-11 -3l12-3 6 3-11 5Z', cream, ink, 1.1);
    oval(c, 1, -2, 1.4, 2.1, ink, null);
    line(c, 'M4 9l8-4 10-1', gold, 1.5);
  };
  function bake(c, id, level) {
    const layers = bodies[id]?.[level - 2];
    if (!layers) {
      Art.symbol(c, id, 0, 0);
      return;
    }
    for (const layer of layers.flat()) {
      const { name, x, y, size, angle, sx, sy, color } = layer;
      local(c, x, y, size, radians(angle), () => {
        c.scale(sx, sy);
        if (parts[name]) parts[name](c, color || colors[id]);
        else Art.symbol(c, name === 'self' ? id : name, 0, 0);
      });
    }
  }
  function draw(c, id, level) {
    // Reserve equal outer padding for every topology. The growing footprint survives
    // reduction to a projectile while the atlas retains the complete outer silhouette.
    const paper = document.createElement('canvas');
    paper.width = paper.height = 448;
    const g = paper.getContext('2d', { willReadFrequently: true });
    g.translate(224, 224);
    g.scale(3.5, 3.5);
    bake(g, id, level);
    const pixels = g.getImageData(0, 0, 448, 448).data;
    let left = 448,
      top = 448,
      right = -1,
      bottom = -1;
    for (let i = 3; i < pixels.length; i += 4)
      if (pixels[i] > 5) {
        const index = (i - 3) / 4,
          x = index % 448,
          y = Math.floor(index / 448);
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    if (right < left) return;
    const w = right - left + 3,
      h = bottom - top + 3,
      scale = (55 + level * 2.1) / Math.max(w, h);
    c.drawImage(paper, left - 1, top - 1, w, h, (-w * scale) / 2, (-h * scale) / 2, w * scale, h * scale);
  }
  return { draw };
})();
