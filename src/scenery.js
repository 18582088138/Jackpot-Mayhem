'use strict';
window.Scenery = (() => {
  const { path, line, poly, oval, box, star, local, label, eye, glove, ink, cream, gold, red } = Art;
  const forest = '#527e65',
    leaf = '#83a876',
    sun = '#b3c88b',
    shade = '#426d61';
  function tree(c, variant = 0) {
    oval(c, 10, 0, 35, 9, '#516e514a', null);
    path(c, 'M-8 1 Q-6 -21 -10 -38 L4 -40 Q0 -15 9 -2 L15 1 L3 0 L-1 4 L-4 1 L-15 4Z', '#9c7951', ink, 2.2);
    line(c, 'M-3 -25 L-1 -6 M1 -28 L6 -36', '#d2ae76', 1.5);
    path(
      c,
      'M-33 -28 Q-46 -30 -42 -43 Q-46 -56 -31 -61 Q-36 -78 -18 -80 Q-12 -94 3 -87 Q20 -94 27 -78 Q43 -77 41 -61 Q54 -48 40 -38 Q39 -24 23 -27 Q14 -15 1 -24 Q-12 -15 -22 -27Z',
      variant ? '#799477' : forest,
      ink,
      2.8,
    );
    path(
      c,
      'M-38 -45 Q-40 -57 -27 -59 Q-31 -75 -14 -77 Q-7 -89 5 -82 Q21 -86 25 -71 Q38 -69 35 -55 Q29 -48 22 -49 Q15 -38 5 -45 Q-5 -33 -15 -41 Q-27 -32 -38 -45Z',
      variant ? '#a7b587' : leaf,
      null,
    );
    path(
      c,
      'M-28 -60 Q-28 -72 -15 -72 Q-6 -84 5 -78 Q16 -80 20 -72 Q6 -74 3 -69 Q-9 -73 -14 -63 Q-21 -67 -28 -60Z',
      sun,
      null,
    );
    for (const [x, y] of [
      [-29, -49],
      [-16, -58],
      [13, -55],
      [27, -36],
      [-9, -33],
      [26, -63],
      [-26, -35],
      [5, -67],
    ]) {
      line(c, 'M' + x + ' ' + y + 'q2 -3 5 -2 M' + (x + 1) + ' ' + (y + 3) + 'l2 -1', shade, 1.1);
    }
  }
  function shrub(c) {
    path(
      c,
      'M-29 0 Q-39 -4 -32 -13 Q-34 -23 -22 -24 Q-18 -37 -7 -30 Q4 -40 13 -27 Q26 -31 29 -19 Q39 -14 34 -4 Q20 3 0 0Z',
      '#659274',
      ink,
      2,
    );
    path(
      c,
      'M-31 -11 Q-31 -20 -20 -20 Q-16 -32 -6 -27 Q5 -33 12 -23 Q25 -27 26 -17 Q15 -20 12 -12 Q1 -19 -5 -12 Q-13 -18 -21 -9Z',
      '#a6be84',
      null,
    );
    line(c, 'M-20 -6 q4 -5 8 -3 M6 -5 q4 -7 9 -5 M18 -16 l3 -2', '#46745f', 1.4);
  }
  function fence(c) {
    for (const y of [-15, -7]) {
      poly(
        c,
        [
          [-46, y],
          [42, y - 3],
          [42, y + 2],
          [-46, y + 5],
        ],
        '#cfac76',
        '#6b654c',
        1.5,
      );
      line(c, 'M-44 ' + (y + 1) + ' L40 ' + (y - 2), '#efcf92', 1);
    }
    for (const x of [-40, -21, 0, 21, 41]) {
      poly(
        c,
        [
          [x - 3, 1],
          [x - 4, -21],
          [x, -27],
          [x + 4, -22],
          [x + 4, 0],
        ],
        '#efce90',
        '#70654d',
        1.7,
      );
      line(c, 'M' + x + ' -21 L' + (x + 1) + ' -5', '#ba9a6c', 1);
      oval(c, x, -12, 1, 1, '#907958', null);
    }
  }
  function ticket(c) {
    oval(c, 9, -1, 55, 12, '#53705145', null);
    poly(
      c,
      [
        [-47, -2],
        [34, -2],
        [50, -13],
        [50, -70],
        [32, -80],
        [-45, -67],
      ],
      '#936849',
      ink,
      2.9,
    );
    poly(
      c,
      [
        [33, -2],
        [50, -13],
        [50, -68],
        [33, -61],
      ],
      '#c68a61',
      ink,
      2.1,
    );
    box(c, -47, -64, 81, 64, 2, '#e9a578', ink, 2.7);
    for (let i = 0; i < 8; i++) {
      box(c, -46 + i * 10, -26, 5.5, 24, 0, i % 2 ? '#f3cea1' : '#cf7458', null);
    }
    box(c, -39, -61, 64, 30, 1, '#76564a', ink, 2.4);
    path(c, 'M-38 -60 L-26 -60 L-31 -33 L-39 -32Z', '#bd6655', ink, 1.6);
    path(c, 'M24 -61 L13 -61 L17 -33 L24 -32Z', '#be6753', ink, 1.5);
    line(c, 'M-20 -59 L-20 -33 M10 -59 L10 -32', '#d6aa75', 1.8);
    for (let i = 0; i < 5; i++) {
      const x = -14 + i * 7;
      box(c, x, -41 - (i % 2) * 3, 4, 9, 1, ['#bbd5a0', '#e98864', '#e6bc71'][i % 3], ink, 0.8);
    }
    poly(
      c,
      [
        [-49, -30],
        [32, -30],
        [39, -34],
        [-43, -34],
      ],
      '#f1c990',
      ink,
      2,
    );
    box(c, -49, -30, 82, 5, 1, '#c58258', ink, 1.5);
    path(c, 'M-54 -66 L-43 -87 L36 -89 L54 -72 L54 -67 L34 -58 L-52 -57Z', '#ead3a5', ink, 2.7);
    for (let i = 0; i < 8; i++) {
      const x = -54 + i * 11;
      poly(
        c,
        [
          [x, -66],
          [x + 11, -66],
          [-43 + (i + 1) * 10, -87],
          [-43 + i * 10, -87],
        ],
        i % 2 ? '#f9e1b0' : '#d96855',
        ink,
        0.7,
      );
      path(c, 'M' + x + ' -66h11v7q-5.5 9 -11 0Z', i % 2 ? '#f6d9a6' : '#c75547', ink, 1.3);
    }
    poly(
      c,
      [
        [34, -66],
        [54, -74],
        [54, -65],
        [34, -56],
      ],
      '#ba5d49',
      ink,
      1.6,
    );
    box(c, -35, -107, 61, 23, 5, '#a85443', ink, 2.3);
    box(c, -32, -104, 55, 16, 3, '#efd39a', ink, 1.2);
    label(c, 'TICKETS', -4, -95, 12, '#784634');
    for (const x of [-31, 21]) oval(c, x, -96, 1, 1, '#a56541', null);
    box(c, -37, -23, 58, 17, 2, '#dbb883', ink, 1.8);
    box(c, -34, -21, 52, 12, 1, '#f2d5a1', '#b1986d', 0.9);
    label(c, 'ADMIT ONE', -8, -14, 7, '#705b44', '', 'Arial');
    line(c, 'M37 -50 L45 -54 M37 -45 L45 -49 M37 -40 L45 -44', '#ad7554', 1.3);
  }
  function tent(c) {
    oval(c, 9, 1, 85, 15, '#54745044', null);
    path(c, 'M-77 -3 L-76 -54 Q0 -77 72 -54 L75 -3 Q4 18 -77 -3Z', '#f3d9a7', ink, 2.6);
    for (let i = 0; i < 8; i++) {
      let x = -76 + i * 19;
      path(c, 'M' + x + ' -54h10l-1 59q-5 2 -9 -1Z', i % 2 ? '#d87859' : '#de8764', null);
    }
    path(c, 'M-18 5 Q-14 -23 -1 -55 Q12 -31 24 6Z', '#5d5047', ink, 2.4);
    path(c, 'M-29 -52 Q-31 -20 -38 3 Q-24 4 -13 6 Q-8 -28 -1 -55Z', '#d95c46', ink, 2);
    path(c, 'M-1 -55 Q11 -24 18 8 L36 5 Q23 -23 26 -52Z', '#e26c50', ink, 2);
    line(c, 'M-30 -21 L-15 -17 M16 -18 L29 -22', '#f3c363', 3);
    path(
      c,
      'M-95 -55 Q-60 -71 -41 -85 Q-16 -106 -2 -125 Q18 -99 42 -83 Q68 -68 90 -54 Q0 -32 -95 -55Z',
      '#f5dca6',
      ink,
      3,
    );
    for (const [a, b] of [
      [-95, -68],
      [-42, -17],
      [10, 38],
      [64, 90],
    ]) {
      path(
        c,
        'M-2 -124 Q' +
          a * 0.5 +
          ' -78 ' +
          a +
          ' -55 Q' +
          (a + b) / 2 +
          ' ' +
          (-48 + (85 - Math.abs(a)) * 0.15) +
          ' ' +
          b +
          ' ' +
          (-54 + (86 - Math.abs(b)) * 0.1) +
          ' Q' +
          b * 0.35 +
          ' -82 -2 -124Z',
        '#d76049',
        ink,
        1.5,
      );
    }
    for (let i = 0; i < 11; i++) {
      let x = -94 + i * 16.7,
        y = -55 + 9 * Math.sin((i * Math.PI) / 10);
      path(c, 'M' + x + ' ' + y + 'l17 1v7q-8 10 -16 0Z', i % 2 ? '#ecc795' : '#b94c40', ink, 1.4);
    }
    line(c, 'M-2 -124 L-2 -146', ink, 3);
    path(c, 'M-1 -145 Q8 -150 17 -145 L25 -146 L16 -136 Q6 -140 -1 -134Z', '#e2684c', ink, 1.6);
    oval(c, -2, -147, 2.7, 2.7, gold, ink, 1.2);
    for (const [x, f] of [
      [-91, -1],
      [89, 1],
    ]) {
      line(c, 'M' + x + ' -53 L' + (x + f * 15) + ' -2', '#766b52', 1.3);
      line(c, 'M' + (x + f * 15) + ' -6l2 9', '#6d5a40', 2.5);
    }
  }
  function gondola(c, x, y, i) {
    local(c, x, y, 1, 0, () => {
      line(c, 'M0 0 L-6 13 M0 0 L7 13', '#4d5850', 1.8);
      path(c, 'M-12 12 Q1 6 13 13 L12 17 L-12 17Z', i % 2 ? '#e5b958' : '#e58665', ink, 1.5);
      box(c, -10, 17, 21, 11, 2, '#f2d9a5', ink, 1.4);
      box(c, -7, 18, 6, 6, 1, '#6a8c86', ink, 0.9);
      box(c, 2, 18, 6, 6, 1, '#73948b', ink, 0.9);
      path(c, 'M-11 24 Q1 28 12 24 L10 31 Q1 35 -9 30Z', i % 2 ? '#6c9d91' : '#cc6650', ink, 1.6);
      oval(c, 1, 0, 2.8, 2.8, '#f4c86b', ink, 1.2);
    });
  }
  function wheel(c, angle = 0) {
    oval(c, 14, 0, 82, 15, '#58765445', null);
    poly(
      c,
      [
        [-65, -1],
        [67, -1],
        [80, -7],
        [67, -13],
        [-54, -13],
        [-72, -7],
      ],
      '#bc9f74',
      ink,
      2,
    );
    line(c, 'M-66 -5 L62 -5 L74 -9', '#edd3a0', 2);
    const cy = -100,
      r = 65;
    oval(c, 6, cy + 1, r, r, null, '#4c695f', 5);
    oval(c, 0, cy, r, r, null, ink, 5.5);
    oval(c, 0, cy, r, r, null, '#d78562', 3);
    oval(c, 0, cy, r - 8, r - 8, null, '#586c60', 2.8);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - 0.16 + angle,
        x = Math.cos(a) * r,
        y = cy + Math.sin(a) * r;
      line(c, 'M0 ' + cy + 'L' + x + ' ' + y, '#586b61', 2.4);
      line(c, 'M5 ' + (cy + 1) + 'L' + (x + 5) + ' ' + (y + 1), '#91a18b', 1.1);
      const n = a + Math.PI / 5;
      line(c, 'M' + x + ' ' + y + 'L' + Math.cos(n) * 50 + ' ' + (cy + Math.sin(n) * 50), '#657869', 1.2);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - 0.17 + angle;
      gondola(c, Math.cos(a) * r, cy + Math.sin(a) * r, i);
    }
    poly(
      c,
      [
        [-48, -7],
        [-4, -105],
        [5, -100],
        [-36, -7],
      ],
      '#d9ae75',
      ink,
      2.5,
    );
    poly(
      c,
      [
        [39, -7],
        [-3, -104],
        [5, -106],
        [51, -10],
      ],
      '#c88c63',
      ink,
      2.4,
    );
    line(c, 'M-39 -13 L0 -97 M44 -14 L3 -95', '#f3d49c', 2);
    line(c, 'M-23 -48 L26 -48', '#685e4c', 4);
    line(c, 'M-22 -48 L25 -48', '#d6ac73', 2);
    oval(c, 1, cy, 10, 10, '#ae5c44', ink, 2.8);
    star(c, 1, cy, 7, gold, ink, 1, 5, 0.48);
    for (const x of [-48, 35]) box(c, x, -8, 15, 8, 1, '#b69d75', ink, 1.7);
    local(c, -1, -6, 0.87, 0, () => fence(c));
  }
  function wheelTable(c, boss = false, p = 0) {
    if (boss) {
      line(c, 'M-22 -29 Q-26 -15 -31 -7 M22 -30 Q25 -18 32 -8', ink, 8);
      local(c, -29, -7, 1.05, -0.1, () => Art.shoe(c, 0, 0, -1));
      local(c, 28, -7, 1.05, 0.1, () => Art.shoe(c, 0, 0));
      glove(c, -52, -31, 0.85, -0.5);
      glove(c, 53, -48, 0.85, 0.7);
    }
    path(c, 'M-39 -24 L-32 -3 Q0 10 34 -4 L42 -25Z', '#ac7752', ink, 2.5);
    line(c, 'M-26 -14 Q0 -2 29 -14', '#e6b479', 2.8);
    c.save();
    c.translate(0, boss ? -51 : -35);
    c.scale(1, boss ? 0.89 : 0.57);
    oval(c, 0, 6, 55, 55, '#aa7348', ink, 3);
    oval(c, 0, 0, 55, 55, '#efc47a', ink, 2.8);
    oval(c, 0, 0, 49, 49, '#80614a', ink, 2);
    for (let j = 0; j < 18; j++) {
      const a = (j * Math.PI) / 9 + p * 0.13,
        b = a + Math.PI / 9;
      const pt = (r, k) => [r * Math.cos(k), r * Math.sin(k)];
      poly(
        c,
        [pt(46, a), pt(46, b), pt(28, b), pt(28, a)],
        j === 0 ? '#668e73' : j % 2 ? '#bb5d4b' : '#495554',
        '#dac290',
        1.3,
      );
      const [x, y] = pt(39, (a + b) * 0.5);
      local(c, x, y, 1, (a + b) / 2 + Math.PI / 2, () =>
        label(c, String((j * 7) % 36), 0, 0, 6.3, '#ffe6b4', null, 'Arial'),
      );
    }
    oval(c, 0, 0, 28, 28, '#bb875b', ink, 1.8);
    oval(c, 0, 0, 20, 20, '#d6a768', '#96683f', 1.5);
    star(c, 0, 0, 15, '#f6d481', ink, 1.8);
    oval(c, 0, -1, 5, 5, '#e3b865', ink, 1.3);
    oval(c, -27, -23, 4.5, 4.5, cream, ink, 1.5);
    if (boss) {
      eye(c, -12, -1, 1.1, 1);
      eye(c, 13, -1, 1.1, -1);
      line(c, 'M-19 -12 L-6 -7 M6 -7 L19 -13', ink, 3);
      path(c, 'M-9 12 Q1 16 12 10 Q6 27 -5 23Z', '#72372b', ink, 2);
    }
    c.restore();
  }
  function balloons(c) {
    line(c, 'M-1 0 Q-4 -16 -17 -35 M-1 0 Q3 -31 8 -55 M-1 0 Q9 -17 20 -32', '#706958', 1.1);
    for (const [x, y, col] of [
      [-15, -45, '#d87962'],
      [7, -64, '#e4b64f'],
      [21, -42, '#80a6a2'],
    ]) {
      oval(c, x, y, 10, 13, col, ink, 1.7, -0.12);
      poly(
        c,
        [
          [x, y + 12],
          [x - 2, y + 16],
          [x + 3, y + 15],
        ],
        col,
        ink,
        0.8,
      );
      oval(c, x - 3, y - 5, 2.1, 3.5, '#ffe6b5', null, 0.45);
    }
    box(c, -5, -4, 9, 5, 2, '#b19061', ink, 1);
  }
  function lamp(c) {
    oval(c, 3, 0, 9, 3, '#4c665559', null);
    box(c, -5, -4, 11, 5, 2, '#827755', ink, 1.8);
    box(c, -2, -42, 4, 40, 1, '#7d8d7c', ink, 1.7);
    box(c, -4, -12, 8, 5, 1, '#c8ac77', ink, 1.3);
    path(c, 'M-5 -40 L-8 -54 L7 -54 L5 -40Z', '#ffe4a1', ink, 2);
    line(c, 'M0 -52 L0 -41', '#bc9b64', 1);
    path(c, 'M-10 -54 L-4 -60 L3 -61 L10 -54Z', '#739082', ink, 1.8);
    oval(c, 0, -62, 2, 3, '#cfa85e', ink, 1.2);
  }
  function sign(c) {
    box(c, -3, -45, 6, 46, 1, '#b39262', ink, 1.7);
    path(c, 'M-24 -44L17 -46 L27 -37 L19 -30 L-24 -29Z', '#d66d50', ink, 2.2);
    line(c, 'M-18 -40 L16 -41 M-18 -33 L15 -34', '#f1bd83', 1);
    label(c, 'PLAY', 0, -37, 8, cream);
    path(c, 'M-21 -20 L-13 -27 L20 -27 L20 -16 L-13 -14Z', '#80a18a', ink, 1.6);
    label(c, 'PARK', 1, -21, 6, cream);
  }
  function bunting(c) {
    for (const x of [-92, 92]) {
      box(c, x - 2, -77, 4, 78, 1, '#d1ad73', ink, 1.6);
      oval(c, x, -78, 3, 3, '#e8bd6a', ink, 1);
    }
    line(c, 'M-92 -76 Q0 -39 92 -76', '#6d6752', 1.6);
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.4) / 12,
        x = -92 + t * 184,
        y = -76 + 74 * t * (1 - t);
      poly(
        c,
        [
          [x, y],
          [x + 9, y + (1 - 2 * t) * 3],
          [x + 5, y + 14],
        ],
        [red, '#f1ce71', '#699d93', cream][i % 4],
        ink,
        0.9,
      );
    }
  }
  function bossMachine(c, p = 0) {
    local(c, 0, 0, 1.5, 0.02 * Math.sin(p), () => Art.hero(c, p));
    local(c, 0, -115, 0.75, 0, () => {
      path(c, 'M-20 0 L-24 -20 L-9 -12 L0 -27 L10 -14 L22 -21 L18 0Z', gold, ink, 2.5);
      oval(c, 0, -7, 3, 4, red, ink, 1);
    });
  }
  Art.drawables.roulette = (c, p) => local(c, 0, 0, 0.85, 0, () => wheelTable(c, true, p));
  Art.drawables.bossSlot = (c, p) => local(c, 0, 0, 0.74, 0, () => bossMachine(c, p));
  Art.drawables.bossTent = (c, p) => {
    local(c, 0, -5, 0.48, 0, () => tent(c));
    eye(c, -8, -27, 0.8);
    eye(c, 9, -26, 0.8);
    Art.shoe(c, -14, -3, -1);
    Art.shoe(c, 15, -3);
    glove(c, -42, -23, 0.66, -0.6);
    glove(c, 42, -35, 0.66, 0.5);
  };
  function fairWheel(c, angle = 0) {
    wheel(c, angle);
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      oval(
        c,
        Math.cos(a) * 65,
        -100 + Math.sin(a) * 65,
        1.65,
        1.65,
        i % 2 ? '#ffdb7e' : '#ffeab9',
        '#817454',
        0.55,
      );
    }
    path(c, 'M-35 -26 Q-1 -36 34 -27 L32 -14 Q2 -21 -32 -14Z', '#b85940', ink, 1.8);
    line(c, 'M-31 -25 Q0 -32 30 -25', '#f4c97b', 1.4);
    label(c, 'MIDWAY', 0, -22, 10, '#ffe6ac', null, 'Impact');
    for (const x of [-29, 27]) star(c, x, -21, 2.2, '#f5cd80', null);
  }
  function bigTop(c) {
    tent(c);
    for (let j = 0; j < 17; j++) {
      const x = -82 + j * 10,
        yy = -51 + 7 * Math.sin((j * Math.PI) / 16);
      oval(c, x, yy, 1.55, 1.55, '#ffda82', '#9d7850', 0.65);
    }
    path(c, 'M-31 -58 Q-1 -69 30 -59 L26 -47 Q0 -55 -27 -47Z', '#ae513d', ink, 1.7);
    line(c, 'M-25 -57 Q1 -64 24 -57', '#f6cd86', 1.4);
    label(c, 'BIG TOP', 0, -55, 8.7, cream);
    for (const f of [-1, 1]) {
      line(c, 'M' + 50 * f + ' -42q' + -f * 1 + ' 16 ' + 2 * f + ' 40', '#bd946a', 0.95);
      line(c, 'M' + 58 * f + ' -39l' + 2 * f + ' 28', '#f6e0ad', 1);
    }
  }
  function popcorn(c) {
    oval(c, 8, -1, 41, 8, '#58704f45', null);
    for (const x of [-25, 24]) {
      oval(c, x, -1, 10, 10, '#587a76', ink, 2.2);
      oval(c, x, -1, 7, 7, '#e2c48c', ink, 1.1);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257;
        line(c, 'M' + x + ' -1l' + Math.cos(a) * 6 + ' ' + Math.sin(a) * 6, '#846849', 1.2);
      }
      oval(c, x, -1, 2, 2, '#d88c5b', ink, 0.8);
    }
    box(c, -35, -29, 70, 23, 3, '#d26b51', ink, 2.4);
    for (let j = 0; j < 7; j++) {
      poly(
        c,
        [
          [-32 + j * 10, -28],
          [-27 + j * 10, -28],
          [-26 + j * 10, -8],
          [-31 + j * 10, -8],
        ],
        '#f2d69e',
        null,
      );
    }
    box(c, -37, -34, 74, 6, 2, '#b58c60', ink, 1.8);
    box(c, -28, -64, 55, 29, 2, '#a8b5a0', ink, 1.6);
    for (let j = 0; j < 33; j++) {
      const x = -22 + (j % 10) * 4.9,
        y = -39 - Math.floor(j / 10) * 3.6 + Math.sin(j * 7) * 1.8;
      oval(c, x, y, 3.1, 3.2, j % 3 ? '#f6d98b' : '#e9bd67', '#b58e5c', 0.65);
    }
    for (const x of [-29, 26]) box(c, x, -75, 3, 41, 1, '#bc996c', ink, 1.2);
    path(c, 'M-40 -68Q-20 -86 -2 -90 Q20 -83 39 -68 L37 -63 Q0 -68 -40 -62Z', '#e5be79', ink, 2);
    for (let i = 0; i < 7; i++) {
      let x = -40 + i * 11.4;
      path(
        c,
        'M-2 -89 Q' + x / 2 + ' -82 ' + x + ' -68 L' + (x + 11) + ' -68 Q' + (x + 11) / 2 + ' -82 -2 -89Z',
        i % 2 ? '#f5deab' : '#ce634a',
        ink,
        0.9,
      );
      path(c, 'M' + x + ' -68h11v5q-5 5 -11 0Z', i % 2 ? '#e4c391' : '#ba5543', ink, 1.1);
    }
    box(c, -19, -29, 38, 17, 4, '#f0cd83', '#865e44', 1.4);
    label(c, 'POP!', 0, -20, 12, '#aa4939');
  }
  function pond(c) {
    const rim =
      'M-72 -6 C-83 -19 -60 -35 -34 -34 C-11 -47 12 -36 29 -33 C62 -36 86 -21 77 -9 C84 6 57 14 29 16 C5 27 -20 18 -39 17 C-66 16 -81 7 -72 -6Z';
    path(c, rim, '#b6ac85', '#748b6f', 2.4);
    c.save();
    c.scale(0.91, 0.84);
    path(c, rim, '#77a8a1', '#627f71', 2.1);
    const clip = new Path2D(rim);
    c.clip(clip);
    path(c, 'M-86 -7 Q-44 -26 -18 -21 Q14 -29 39 -21 Q65 -24 84 -14 L84 -45 L-86 -45Z', '#628f89', null);
    path(c, 'M-74 5 Q-48 13 -21 6 T35 -1 T86 0 L85 17 L-75 27Z', '#9dbbb0', null);
    // The boat's reflection is projected about the waterline and clipped to the pond.
    function boat() {
      path(
        c,
        'M-19 -5 Q-8 -10 7 -6 Q13 -9 13 -17 Q8 -19 11 -24 Q15 -29 21 -24 Q28 -22 23 -19 L21 -13 Q24 -4 16 1 Q0 8 -15 3Z',
        '#f3d48a',
        ink,
        1.6,
      );
      path(c, 'M-17 -4 Q-1 3 16 -2 Q8 9 -11 5Z', '#da8e59', ink, 1.2);
      path(c, 'M-10 -6 Q-1 -16 7 -6 Q1 0 -10 -2Z', '#edbd71', ink, 1.1);
      oval(c, 18, -22, 1.1, 1.1, ink, null);
      poly(
        c,
        [
          [22, -23],
          [28, -21],
          [22, -20],
        ],
        '#c87b51',
        ink,
        0.65,
      );
    }
    c.save();
    c.translate(-10, -1);
    c.transform(1, 0, -0.16, -0.48, 0, 0);
    c.globalAlpha = 0.24;
    boat();
    c.restore();
    local(c, -10, -2, 1, 0, boat);
    for (const [x, y, w] of [
      [-57, -12, 21],
      [-46, -6, 11],
      [6, 8, 18],
      [24, -20, 12],
      [-13, 15, 16],
      [38, -6, 16],
      [-53, 8, 12],
      [6, -15, 10],
    ])
      line(c, 'M' + x + ' ' + y + 'q' + w / 2 + ' 2.3 ' + w + ' 0', '#d7d9b1', 1.45);
    for (const [x, y] of [
      [39, 2],
      [48, -2],
      [-44, -18],
    ]) {
      path(c, 'M' + x + ' ' + y + 'l6 -2c-1 -5 -13 -3 -13 1q2 6 14 2Z', '#87ab75', '#627f69', 1);
      oval(c, x - 2, y - 2, 1.6, 0.8, '#b9c886', null);
    }
    c.restore();
    for (const [x, y] of [
      [-59, -23],
      [51, 9],
      [64, 5],
    ]) {
      line(c, 'M' + x + ' ' + y + 'q-5 -8 -6 -17m6 17q1 -12 4 -19', '#6d8b61', 1.4);
      oval(c, x + 4, y - 18, 1.5, 3.6, '#aa7a4d', ink, 0.65, 0.14);
    }
    for (const [x, y] of [
      [-57, 7],
      [39, 15],
      [-24, -35],
      [63, -21],
    ]) {
      oval(c, x, y, 5.4, 2, '#d0bb8b', '#8e9676', 0.8);
      line(c, 'M' + (x - 3) + ' ' + (y - 1) + 'l5 -1', '#e2cf9e', 0.75);
    }
  }
  return {
    tree,
    shrub,
    fence,
    ticket,
    tent: bigTop,
    wheel: fairWheel,
    roulette: wheelTable,
    balloons,
    lamp,
    sign,
    bunting,
    popcorn,
    pond,
  };
})();
