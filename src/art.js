'use strict';
window.Art = (() => {
  const ink = '#282537',
    cream = '#fff1c8',
    red = '#d9553d',
    gold = '#f3bd4d',
    blue = '#527b90';
  function path(c, d, fill, stroke = ink, w = 2) {
    const p = new Path2D(d);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke && w) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function line(c, d, col = ink, w = 2) {
    path(c, d, null, col, w);
  }
  function poly(c, points, f, s = ink, w = 2) {
    path(c, 'M' + points.map((p) => p.join(' ')).join('L') + 'Z', f, s, w);
  }
  function oval(c, x, y, rx, ry, f, s = ink, w = 2, rot = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function box(c, x, y, w, h, r, f, s = ink, k = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = k;
      c.stroke();
    }
  }
  function star(c, x, y, r, col = gold, s = ink, w = 1.5, n = 4, ratio = 0.35) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const t = (i * Math.PI) / n - Math.PI / 2,
        rr = i % 2 ? r * ratio : r;
      pts.push([x + Math.cos(t) * rr, y + Math.sin(t) * rr]);
    }
    poly(c, pts, col, s, w);
  }
  function local(c, x, y, scale, rot, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
  function label(c, t, x, y, size, col = ink, outline = null, font = 'Impact, Arial Black, sans-serif') {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold ' + size + 'px ' + font;
    if (outline) {
      c.lineJoin = 'round';
      c.strokeStyle = outline;
      c.lineWidth = size * 0.15;
      c.strokeText(t, x, y);
    }
    c.fillStyle = col;
    c.fillText(t, x, y);
  }
  function shoe(c, x, y, flip = 1, col = '#44768a') {
    c.save();
    c.translate(x, y);
    c.scale(flip, 1);
    path(c, 'M-5 -8 Q1 -11 6 -7 L8 -2 Q16 -4 19 2 Q21 7 15 8 L-4 8 Q-10 6 -7 2Z', col, ink, 2.6);
    path(c, 'M-7 4 Q5 7 19 3 L18 7 Q3 12 -6 8Z', '#d9b17f', ink, 1.3);
    line(c, 'M5 -3 L9 -1 M2 -1 L6 1', '#f4d7a6', 1.3);
    c.restore();
  }
  function glove(c, x, y, r = 1, rot = 0) {
    local(c, x, y, r, rot, () => {
      path(
        c,
        'M-6 2 Q-11 -6 -7 -9 Q-4 -12 -2 -7 Q0 -13 3 -10 L5 -7 Q8 -11 10 -7 L11 -3 Q16 -4 15 0 Q13 7 6 9 Q-2 11 -6 2Z',
        cream,
        ink,
        2.3,
      );
      line(c, 'M-2 -6 Q0 -2 1 0 M4 -5 L6 -1', '#867859', 1.2);
      box(c, -6, 6, 12, 6, 2, '#f2d59b', ink, 1.6);
    });
  }
  function eye(c, x, y, s = 1, side = 0) {
    oval(c, x, y, 4.9 * s, 8.1 * s, cream, ink, 1.4 * s);
    oval(c, x + side * s, y + 1 * s, 2.6 * s, 4.9 * s, ink, null);
    oval(c, x + side * s - 0.8 * s, y - 1.7 * s, 1.05 * s, 1.35 * s, '#fffcea', null);
  }
  function enamel(c, x1, y1, x2, y2, stops) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }
  function brass(c, x, y, w, h) {
    return enamel(c, x, y, x + w, y + h, [
      [0, '#fff2b5'],
      [0.22, '#efc372'],
      [0.37, '#aa683d'],
      [0.52, '#f4ce77'],
      [0.74, '#b77844'],
      [1, '#694251'],
    ]);
  }
  function hero(c, pose = 0) {
    const step = Math.sin((pose * Math.PI) / 4);
    const navy = '#22233b',
      silk = '#bc394a',
      hem = '#ffbb64',
      bone = '#fff2ca';
    // The coat tails and crooked brim break up the rectangular reel cabinet.
    local(c, -1, -20, 1, step * 0.06, () => {
      path(c, 'M-16 -20Q-27 -12 -36 3L-26 1L-30 12Q-16 10 -4 -5L9 -9Z', '#632f48', ink, 2.3);
      path(c, 'M-19 -15Q-26 -5 -31 3L-23 0L-25 6Q-17 2 -11 -8Z', silk, null);
      line(c, 'M-27 8Q-19 5 -13 -2', hem, 1);
    });
    line(c, 'M-9 -18L-12 -7M9 -17L12 -6', navy, 7);
    shoe(c, -14, -3 + step * 3, -0.8, '#364753');
    shoe(c, 11, -2 - step * 3, 0.85, '#293b4d');
    local(c, 0, step * 1.2, 1, -0.055, () => {
      path(c, 'M-18 -39Q-25 -37 -31 -24L-24 -18L-16 -30M16 -38Q22 -41 29 -37L27 -28L17 -25Z', silk, ink, 2);
      glove(c, -30, -23, 0.54, -0.5);
      // Ivory card backs at the right wrist give the ready pose a readable aiming hand.
      for (let i = 0; i < 3; i++)
        local(c, 30 + i * 2, -38, 1, (i - 1) * 0.29, () => {
          box(c, -3.8, -8, 7.6, 12, 1, bone, ink, 0.9);
          path(c, 'M0 -5l2 3-2 3-2-3Z', silk, null);
        });
      glove(c, 27, -28, 0.5, 0.2);
      path(c, 'M-17 -36L15 -39L23 -13L9 -15L3 -10L-5 -15L-20 -12Z', '#3c4050', ink, 2.2);
      path(c, 'M-18 -38L-4 -30L-10 -13L-20 -12L-16 -24L-22 -28ZM14 -38L7 -28L11 -15L22 -13L16 -23L21 -29Z', silk, ink, 1.4);
      line(c, 'M-19 -29l5 5-3 7M17 -29l-4 5 3 6', hem, 1.3);
      path(c, 'M-5 -31l9-1-2 13-3 3-3-6Z', bone, ink, 1);
      oval(c, 0, -22, 1.5, 1.4, hem, null);
      path(c, 'M-23 -61L-16 -67L16 -66L24 -60L25 -43L19 -36L-13 -33L-23 -40Z', brass(c, -20, -65, 41, 35), ink, 2.7);
      path(c, 'M16 -63l7 5v14l-5 6-3-2Z', '#80504a', ink, 1.2);
      path(c, 'M-21 -58L15 -60L17 -43L-16 -40L-21 -44Z', navy, ink, 1.5);
      path(c, 'M-18 -55L13 -57L14 -46L-16 -43Z', '#506a67', '#dcb06a', 1.05);
      for (const [x, y] of [
        [-13, -49],
        [-2, -50],
        [8, -51],
      ]) {
        path(c, 'M' + (x - 3) + ' ' + (y - 3) + 'l7 -.6-.4 5.8-6.3 1Z', '#30283b', null);
        path(c, 'M' + (x - 2) + ' ' + (y - 2) + 'l5 -.4-2.8 6-1.7 .2 2.2-4.5-2.8 .2Z', '#fff3af', null);
      }
      line(c, 'M-18 -58l30 -2M-19 -40l9 1', bone, 1.5);
      path(c, 'M-7 -38l13-1-5 3-6 .7Z', '#54293d', null);
      oval(c, 23, -51, 3.6, 4.5, brass(c, 19, -56, 7, 9), ink, 1.3);
      line(c, 'M24 -52l7-11', navy, 4);
      line(c, 'M24 -52l7-11', hem, 1.6);
      oval(c, 32, -66, 4.4, 5, silk, ink, 1.7);
      oval(c, 31, -68, 1.1, 1.5, bone, null);
      path(c, 'M-22 -64L-19 -77L-14 -83L10 -81L16 -76L16 -65Z', navy, ink, 2);
      path(c, 'M-17 -77l3 -4 12 1-4 13-11 1Z', '#455862', null);
      path(c, 'M-20 -70l35-2 2 6-37 5Z', silk, ink, 1.2);
      path(c, 'M-32 -61Q-26 -68 -11 -66L9 -68Q19 -73 25 -70Q20 -62 3 -60L-17 -58Z', navy, ink, 2.1);
      line(c, 'M-28 -62q15 2 27 -1t22 -6', hem, 1.35);
      path(c, 'M-13 -69Q-25 -78 -21 -91L-17 -88L-16 -95Q-7 -87 -9 -80L-6 -84Q-5 -76 -13 -69Z', silk, ink, 1.4);
      line(c, 'M-13 -71l-5-17', hem, 1.1);
      star(c, -11, -69, 3.3, hem, ink, 0.7);
    });
  }
  function legs(c, k, w = 12, col = '#9c593e') {
    line(
      c,
      'M' +
        -w +
        ' -15 Q' +
        (-w + 1) +
        ' -8 ' +
        (-w - 3) +
        ' ' +
        (-3 + k) +
        ' M' +
        w +
        ' -16 Q' +
        (w - 2) +
        ' -9 ' +
        (w + 2) +
        ' ' +
        (-3 - k),
      ink,
      4.4,
    );
    local(c, -w - 2, -2 + k, 0.65, 0, () => shoe(c, 0, 0, -1, col));
    local(c, w + 1, -2 - k, 0.65, 0, () => shoe(c, 0, 0, 1, col));
  }
  function arms(c, w, y, k) {
    line(
      c,
      'M' +
        -w +
        ' ' +
        y +
        ' Q' +
        (-w - 10) +
        ' ' +
        (y - 2) +
        ' ' +
        (-w - 11) +
        ' ' +
        (y + 9 + k) +
        ' M' +
        w +
        ' ' +
        (y - 3) +
        ' Q' +
        (w + 9) +
        ' ' +
        (y + 3) +
        ' ' +
        (w + 13) +
        ' ' +
        (y - 3 - k),
      ink,
      3.5,
    );
    glove(c, -w - 11, y + 8 + k, 0.43, -0.6);
    glove(c, w + 13, y - 4 - k, 0.43, 0.7);
  }
  function die(c, p = 0) {
    const k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 12, '#55424b');
    arms(c, 21, -26, k);
    local(c, 0, -25, 1, -0.1 + k * 0.015, () => {
      path(c, 'M-24 -16L6 -26L23 -18L26 -13L23 12L-5 23L-23 12Z', '#9f424c', ink, 2.9);
      path(
        c,
        'M-24 -16L7 -25L24 -15L-5 -5Z',
        enamel(c, -20, -23, 18, -4, [
          [0, '#fff2ce'],
          [0.65, '#e0c09b'],
          [1, '#a88281'],
        ]),
        ink,
        1.7,
      );
      path(c, 'M-23 -15L-6 -5L-5 22L-22 12Z', '#cc624e', ink, 1.4);
      path(
        c,
        'M-4 -4L25 -14L23 11L-5 22Z',
        enamel(c, -7, -10, 24, 17, [
          [0, '#d95b52'],
          [0.48, '#bd4657'],
          [1, '#652d47'],
        ]),
        ink,
        1.6,
      );
      for (const [x, y] of [
        [-12, -16],
        [0, -15],
        [9, -19],
      ])
        oval(c, x, y, 3, 1.55, '#714958', null);
      path(c, 'M-3 -3L23 -11L20 -1L14 0L12 5L7 4L0 9Z', '#362436', ink, 1.3);
      path(c, 'M0 0l8 1-2 4-5 1ZM14 -3l7-5-2 6-5 3Z', '#ffc985', null);
      path(c, 'M2 12l5 .2 2 -3 2 1 4-4 6 -2-5 7-9 5Z', '#3b253c', null);
      line(c, 'M-19 -12l5 4-2 5 4 3-2 6M14 -19l-3 3 2 1-4 2', '#70404e', 1.05);
      oval(c, -16, 6, 1.8, 2.9, '#f7c893', null);
      line(c, 'M-22 -16l8-2m14 13 14-5', '#ffdaa0', 1.2);
    });
  }
  function chip(c, p = 0) {
    const k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 10, '#33505c');
    arms(c, 18, -24, k);
    local(c, 0, -25, 1, 0.17 + k * 0.025, () => {
      oval(c, 4, 1, 21, 22, '#263c49', ink, 2.7);
      oval(
        c,
        0,
        0,
        21,
        22,
        enamel(c, -18, -21, 18, 19, [
          [0, '#9ad4b0'],
          [0.38, '#46948b'],
          [1, '#235264'],
        ]),
        ink,
        2.1,
      );
      for (let i = 0; i < 8; i++)
        local(c, 0, 0, 1, (i * Math.PI) / 4, () =>
          path(c, 'M-3 -21L3 -21L2 -16L-2 -16Z', i % 2 ? '#dfae70' : '#ffe5a6', ink, 0.55),
        );
      oval(c, 0, -1, 15.5, 16, '#315c63', '#f2cd80', 1.2);
      path(c, 'M-17 -3l8 -5 9 3 11-6 6 3-3 9-8 2-5-3-5 5-9-2Z', '#252d43', ink, 1.2);
      path(c, 'M-11 -2l7 1-3 3-4 -1ZM5 -3l7-4-1 4-5 3Z', '#baffcf', null);
      path(c, 'M-7 8q7 5 16-2q-4 11-11 8Z', '#7a3749', ink, 1);
      line(c, 'M-4 9q5 2 10-1', cream, 1.1);
      path(c, 'M-12 -15l-9-4-3-7 9 5 6 1Z', '#ba5953', ink, 1.1);
      star(c, -11, -16, 3, gold, ink, 0.7);
    });
  }
  function domino(c, p = 0) {
    const k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 10, '#544454');
    arms(c, 15, -29, k);
    local(c, 0, -28, 1, -0.17 + k * 0.018, () => {
      path(c, 'M-16 -23L-13 -29L10 -30L17 -25L17 18L11 23L-12 23L-16 18Z', '#4d4559', ink, 2.5);
      path(
        c,
        'M-15 -24l4-4 20-1 3 4v42l-3 3h-21l-3-4Z',
        enamel(c, -16, -27, 15, 22, [
          [0, '#647682'],
          [0.36, '#354452'],
          [1, '#23263a'],
        ]),
        '#252534',
        1.6,
      );
      line(c, 'M-12 13v-35l3-3 15-1m5 7v32l-2 4-10 1', '#be9c7b', 1);
      for (const [x, y] of [
        [-7, -19],
        [3, -13],
        [-7, 11],
        [4, 6],
      ])
        oval(c, x, y, 2.6, 2.8, '#dfb98c', ink, 0.9);
      path(c, 'M-21 -11L-14 -15L-4 -8L10 -12L17 -10L12 -1L0 4L-15 -1Z', '#302738', ink, 1.5);
      path(c, 'M-12 -7l8 2-1 2-6-1ZM1 -5l9-3-2 3-7 3Z', '#ffc58a', null);
      path(c, 'M-14 -1l4 1-1 9-6 7Z', '#9f3b50', ink, 1);
      line(c, 'M-6 18l7-3m3-1 4-2', '#82878a', 1.2);
    });
  }
  function card(c, p = 0) {
    const k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 9, '#624659');
    arms(c, 16, -28, k);
    local(c, 0, -26, 1, 0.15 + k * 0.018, () => {
      path(c, 'M-21 -24L11 -27L18 -21L17 20L10 23L4 20L-1 24L-8 19L-16 20Z', '#a76e67', ink, 2.4);
      path(
        c,
        'M-21 -24L10 -26L15 -21L13 18L6 16L0 21L-7 17L-16 18Z',
        enamel(c, -19, -25, 14, 17, [
          [0, '#fff1cb'],
          [0.58, '#ebcaa3'],
          [1, '#b99695'],
        ]),
        ink,
        1.4,
      );
      line(c, 'M-17 -13l-1 -8 8-1M11 5l-1 8-5-1', '#a47767', 1);
      label(c, 'A', -12, -16, 9, '#a0394d');
      path(c, 'M2 -9l10 6L4 11L-9 -1Z', '#933649', ink, 1.3);
      path(c, 'M-16 -7l11 1 7-4 13 2-6 8-8 -1-4 2-8-1Z', '#303141', ink, 1);
      path(c, 'M-9 -4l6 2-2 2-4-1ZM4 -5l6-1-2 3-4 1Z', '#ffe9ae', null);
      path(c, 'M11 -26l1 7 5-2Z', '#dbac91', ink, 0.8);
      path(c, 'M-15 8l8-2 4 2-9 2-5 4ZM-12 10l9 -1-6 6Z', '#ae4758', ink, 0.8);
    });
  }
  function suit(c, x, y, s, type) {
    local(c, x, y, s, 0, () => {
      if (type === 'heart') path(c, 'M0 10 C-21 -5 -7 -17 0 -6 C8 -18 21 -5 0 10Z', red, ink, 1.3);
      else
        path(
          c,
          'M0 -13 Q-6 -5 -10 0 Q-16 12 -3 9 L0 5 L-3 14 L5 14 L2 6 Q15 14 12 3 Q10 -2 0 -13Z',
          ink,
          ink,
          1,
        );
    });
  }
  const symbols = Object.create(null);
  function symbol(c, id, x, y, s = 1) {
    local(c, x, y, s, 0, () => {
      if (symbols[id]) {
        symbols[id](c);
      } else if (id === 'cherry') {
        path(c, 'M-14 9 Q-1 -7 5 -22 Q7 -10 15 6', null, '#423c30', 4.5);
        path(c, 'M4 -20 Q10 -33 23 -28 Q20 -18 4 -18Z', '#72a771', ink, 2);
        line(c, 'M8 -21 L19 -26', '#d3d18b', 1);
        oval(c, -13, 10, 11, 12, '#9c3e34', ink, 2.5, -0.3);
        oval(c, -14, 8, 9, 10, '#e45d44', null);
        oval(c, 12, 10, 11, 12, '#a44135', ink, 2.5, 0.25);
        oval(c, 11, 8, 9, 10, '#e66446', null);
        oval(c, -17, 5, 2.6, 3.4, '#ffe0aa', null, 0.6);
        oval(c, 8, 5, 2.4, 3.4, '#ffe0aa', null, 0.6);
      } else if (id === 'seven') {
        path(
          c,
          'M-20 -18 Q-12 -22 -6 -19 Q1 -17 8 -19 L21 -22 L22 -14 Q6 4 3 22 L-11 23 Q-6 4 6 -10 Q0 -6 -8 -8 L-11 -3 L-22 -4Z',
          '#a23b31',
          ink,
          3,
        );
        path(
          c,
          'M-19 -21 Q-12 -25 -4 -22 Q2 -19 13 -24 L20 -24 L20 -16 Q3 0 0 18 L-13 19 Q-8 1 6 -12 Q-1 -9 -9 -12 L-13 -6 L-22 -7Z',
          '#e86548',
          ink,
          2.6,
        );
        line(c, 'M-17 -17 Q-11 -21 -4 -18 Q4 -16 12 -20', '#ffc382', 2);
      } else if (id === 'star') {
        star(c, 1, 3, 25, '#be8031', ink, 2.8, 5, 0.53);
        star(c, -1, -1, 25, '#f6c14d', ink, 2.5, 5, 0.53);
        path(c, 'M-1 -23 L3 -7 L-1 -2 L-7 -9Z', '#ffeaa3', null);
        oval(c, -6, 0, 1.5, 3, ink, null);
        oval(c, 3, 0, 1.5, 3, ink, null);

      } else if (id === 'coin') {
        oval(c, 3, 1, 18, 23, '#b47a34', ink, 2.5, 0.15);
        oval(c, 0, 0, 18, 23, '#edb447', ink, 2, 0.15);
        oval(c, -1, -1, 13, 18, null, '#ffde87', 2, 0.15);
        star(c, -1, -1, 11, '#fff1a3', '#be8538', 1.7, 5, 0.48);
      } else if (id === 'heart') {
        suit(c, 0, 0, 1.8, 'heart');
      } else {
        star(c, 0, 0, 21, '#ebba55', ink, 2, 6, 0.5);
      }
    });
  }
  function badge(c) {
    local(c, 72, 60, 1.32, -0.19, () => {
      path(
        c,
        'M-33 -19 L26 -19 L26 -12 Q17 -8 26 -3 L26 13 L-32 16 L-33 8 Q-21 3 -33 -2Z',
        '#ac5637',
        ink,
        2.5,
      );
      path(
        c,
        'M-33 -22 L26 -22 L26 -15 Q17 -11 26 -6 L26 10 L-32 13 L-33 5 Q-21 0 -33 -5Z',
        '#f4bf57',
        ink,
        2.5,
      );
      path(c, 'M-26 -17 L19 -17 L18 5 L-26 8Z', null, '#a16e37', 1.5);
      local(c, -3, -5, 0.7, 0, () => symbol(c, 'seven', 0, 0));
      star(c, 29, -20, 7, '#ffdf8b', ink, 1.4);
      star(c, -30, 17, 5, '#ffdf8b', ink, 1.2);
    });
  }
  const drawables = { hero, die, chip, domino, card };
  const cache = new Map();
  // Leave room above the feet for tall crowns and on both sides for swinging gloves.
  const frame = { width: 152, height: 154, footX: 76, footY: 128, scale: 1.17 };
  const portraitBounds = new Map();
  function cacheRaster(cache, key, canvas) {
    cache.set(key, canvas);
    if (window.createImageBitmap) {
      createImageBitmap(canvas)
        .then((bitmap) => cache.set(key, bitmap))
        .catch(() => {});
    }
  }
  // The upper-left edge of each coloured panel catches the key light; the opposite bevel is cool.
  // Bake the relief into each cached illustration before it is drawn on the stage.
  function finishSurface(canvas, radius) {
    const c = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    const image = c.getImageData(0, 0, w, h),
      data = image.data;
    const luminance = new Uint8Array(w * h);
    for (let i = 0; i < luminance.length; i++) {
      const n = i * 4;
      luminance[i] = data[n + 3] < 32 ? 16 : (data[n] * 3 + data[n + 1] * 6 + data[n + 2]) / 10;
    }
    const margin = Math.max(1, Math.round(radius));
    const offset = (w + 1) * margin;
    for (let y = margin; y < h - margin; y++) {
      const end = (y + 1) * w - margin;
      for (let i = y * w + margin; i < end; i++) {
        const n = i * 4;
        if (data[n + 3] < 140) continue;
        const l = luminance[i];
        const edge = (Math.max(0, l - luminance[i - offset]) - Math.max(0, l - luminance[i + offset])) * 0.32;
        const value = (l - 122) * 0.12,
          shade = Math.max(0, (136 - l) / 136);
        data[n] += (data[n] - l) * 0.11 + value + edge * 1.12 - shade * 6;
        data[n + 1] += (data[n + 1] - l) * 0.09 + value + edge * 0.88 - shade * 3;
        data[n + 2] += (data[n + 2] - l) * 0.08 + value * 0.55 + edge * 0.61 + shade * 8;
      }
    }
    c.putImageData(image, 0, 0);
  }
  function sprite(type, pose = 0) {
    const key = type + (pose % 8);
    if (cache.has(key)) return cache.get(key);
    const density = 1.6;
    const source = document.createElement('canvas');
    source.width = Math.ceil(frame.width * density);
    source.height = Math.ceil(frame.height * density);
    const g = source.getContext('2d', { willReadFrequently: true });
    g.scale(density, density);
    g.translate(frame.footX, frame.footY);
    g.scale(frame.scale, frame.scale);
    drawables[type](g, pose);
    finishSurface(source, 1.5);
    const tile = document.createElement('canvas');
    tile.width = source.width;
    tile.height = source.height;
    const ctx = tile.getContext('2d', { willReadFrequently: true });
    // A narrow directional rim keeps the figure readable on stone and foliage.
    ctx.drawImage(source, -1.6, -1.6);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = type === 'hero' ? '#ffe7ac' : '#c9ad9c';
    ctx.fillRect(0, 0, tile.width, tile.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(source, 0, 0);
    if (pose % 8 === 0) {
      const data = ctx.getImageData(0, 0, tile.width, tile.height).data;
      let left = tile.width,
        top = tile.height,
        right = 0,
        bottom = 0;
      for (let i = 3; i < data.length; i += 4)
        if (data[i] > 25) {
          const x = ((i - 3) / 4) % tile.width,
            y = Math.floor((i - 3) / 4 / tile.width);
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      portraitBounds.set(type, [left, top, right - left + 1, bottom - top + 1]);
    }
    cacheRaster(cache, key, tile);
    return tile;
  }
  const flashTiles = new Map();
  function actor(c, t, x, y, s, p, flip = 1, flash = 0) {
    c.save();
    c.imageSmoothingEnabled = true;
    c.translate(Math.round(x), Math.round(y));
    c.scale(s * flip, s);
    const tile = sprite(t, p);
    const draw = (image) => c.drawImage(image, -frame.footX/frame.scale, -frame.footY/frame.scale,
      frame.width/frame.scale, frame.height/frame.scale);
    draw(tile);
    if (flash > 0) {
      const key = t + p;
      if (!flashTiles.has(key)) {
        const mask = document.createElement('canvas');
        mask.width = tile.width;
        mask.height = tile.height;
        const g = mask.getContext('2d');
        g.drawImage(tile, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#fff5d6';
        g.fillRect(0, 0, mask.width, mask.height);
        flashTiles.set(key, mask);
      }
      c.globalAlpha *= flash;
      draw(flashTiles.get(key));
    }
    c.restore();
  }
  function portrait(c, type, width, height) {
    const tile = sprite(type), [x, y, w, h] = portraitBounds.get(type);
    const scale = Math.min((width - 6) / w, (height - 6) / h);
    c.imageSmoothingEnabled = true;
    c.drawImage(tile, x, y, w, h, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  }
  return {
    finishSurface,
    enamel,
    brass,
    portrait,
    cacheRaster,
    ink,
    cream,
    red,
    gold,
    blue,
    path,
    line,
    poly,
    oval,
    box,
    star,
    local,
    label,
    shoe,
    glove,
    eye,
    suit,
    symbol,
    symbols,
    badge,
    hero,
    die,
    chip,
    domino,
    card,
    actor,
    sprite,
    drawables,
  };
})();
