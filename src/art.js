'use strict';
window.Art = (() => {
  const ink = '#35332d',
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
  function hero(c, pose = 0) {
    const k = Math.sin((pose * Math.PI) / 4);
    line(c, 'M-14 -20 Q-12 -12 -16 ' + (-5 + k * 3) + ' M14 -20 Q12 -13 17 ' + (-4 - k * 3), ink, 7);
    shoe(c, -15, -3 + k * 3, -1);
    shoe(c, 16, -2 - k * 3, 1);
    line(c, 'M-25 -39 Q-41 -38 -37 -24', ink, 6);
    glove(c, -38, -21 + k, 0.7, -0.55);
    line(c, 'M24 -37 Q36 -31 40 -42', ink, 5.5);
    glove(c, 40, -43 - k, 0.7, 0.54);
    c.save();
    c.translate(0, k * 0.8);
    c.rotate(-0.06);
    path(
      c,
      'M-27 -54 Q-28 -62 -18 -65 L14 -67 Q22 -67 26 -59 L29 -27 Q30 -18 23 -16 L-16 -14 Q-23 -14 -25 -21Z',
      '#b97c39',
      ink,
      3,
    );
    path(
      c,
      'M-26 -55 Q-25 -62 -17 -64 L15 -65 Q21 -65 22 -56 L24 -25 Q24 -19 18 -18 L-17 -17 Q-22 -17 -23 -25Z',
      '#fac956',
      ink,
      2.7,
    );
    path(c, 'M-23 -57 Q-19 -74 0 -75 Q15 -75 20 -62 L20 -56Z', '#d96342', ink, 2.6);
    path(c, 'M-14 -61 Q-9 -70 1 -70 Q11 -70 14 -61Z', '#883c32', ink, 1.2);
    label(c, '777', 1, -64, 8, '#ffdf74');
    oval(c, -18, -58, 1.5, 1.5, cream, null);
    oval(c, 17, -58, 1.5, 1.5, cream, null);
    path(c, 'M-21 -53 L17 -55 L20 -37 L-20 -35Z', '#bd833e', ink, 2);
    path(c, 'M-19 -51 L16 -53 L17 -39 L-18 -37Z', '#fff1bd', ink, 1.3);
    line(c, 'M-7 -51 L-6 -38 M6 -52 L7 -39', '#b29b6d', 1);
    eye(c, -12, -45, 0.65, 1);
    eye(c, 11, -46, 0.65, 1);
    path(c, 'M-2 -46 Q4 -50 7 -44 Q3 -41 -2 -42Z', '#e9a447', ink, 1.3);
    path(c, 'M-10 -32 Q0 -26 12 -33 Q9 -21 -1 -22 Q-7 -23 -10 -32Z', '#65392d', ink, 1.8);
    path(c, 'M-6 -30 Q2 -28 8 -31 L6 -28 Q-1 -26 -5 -28Z', cream, null);
    oval(c, -16, -31, 3.2, 1.8, '#ed8d51', null);
    oval(c, 15, -33, 3.2, 1.8, '#ed8d51', null);
    path(c, 'M-24 -18 L23 -21 L27 -15 L22 -12 L-22 -10 Q-27 -12 -24 -18Z', '#d9533d', ink, 2.4);
    line(c, 'M-17 -16 L17 -18', '#ffd28a', 1.8);
    oval(c, 26, -48, 4, 5, '#bda278', ink, 1.7);
    line(c, 'M27 -49 L33 -63', ink, 4.6);
    line(c, 'M27 -49 L33 -63', '#eac786', 2);
    oval(c, 34, -66, 5.5, 6, '#de5544', ink, 2);
    oval(c, 32, -68, 1.8, 2, '#ffbc8a', null);
    line(c, 'M-22 -51 L-21 -42 M-20 -26 L-19 -22', '#ffe899', 1.6);
    c.restore();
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
    legs(c, k, 12);
    arms(c, 21, -26, k);
    local(c, 0, -24, 1, -0.13 + k * 0.015, () => {
      poly(
        c,
        [
          [-23, -18],
          [10, -25],
          [25, -14],
          [24, 13],
          [-7, 23],
          [-23, 13],
        ],
        '#ecdcb1',
        ink,
        2.8,
      );
      poly(
        c,
        [
          [-23, -18],
          [-7, -7],
          [25, -14],
          [10, -25],
        ],
        '#fbebbd',
        ink,
        2,
      );
      poly(
        c,
        [
          [-7, -7],
          [25, -14],
          [24, 13],
          [-7, 23],
        ],
        '#c74f3d',
        ink,
        2,
      );
      poly(
        c,
        [
          [-23, -18],
          [-7, -7],
          [-7, 23],
          [-23, 13],
        ],
        '#ec7754',
        ink,
        2,
      );
      for (const [x, y] of [
        [0, -18],
        [12, -17],
        [-10, -16],
      ])
        oval(c, x, y, 2.8, 1.55, '#8b5a42', null);
      for (const [x, y] of [
        [-18, -6],
        [-13, 11],
      ])
        oval(c, x, y, 1.8, 2.8, '#ffe3a2', null);
      eye(c, 1, 1, 0.65, -1);
      eye(c, 16, -3, 0.65, -1);
      line(c, 'M-3 -6 L5 -3 M12 -6 L20 -10', ink, 2.1);
      path(c, 'M4 10 Q11 13 17 5 Q14 15 8 15Z', '#71392c', ink, 1.2);
      line(c, 'M-20 -16 L-8 -8', '#ffe5b1', 1.5);
    });
  }
  function chip(c, p = 0) {
    const k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 10, '#41695e');
    arms(c, 19, -24, k);
    local(c, 0, -25, 1, 0.18 + k * 0.025, () => {
      oval(c, 4, 1, 21, 22, '#436b61', ink, 2.7);
      oval(c, 0, 0, 21, 22, '#699b85', ink, 2.4);
      for (let i = 0; i < 8; i++) {
        c.save();
        c.rotate((i * Math.PI) / 4);
        path(c, 'M-3 -21 L3 -21 L2 -16 L-2 -16Z', '#f4de9f', null);
        c.restore();
      }
      oval(c, 0, 0, 15, 16, '#8ab49a', ink, 1.3);
      oval(c, 0, 0, 12.9, 14, null, '#d2d1a0', 1);
      eye(c, -5, -2, 0.6, 1);
      eye(c, 6, -2, 0.6, 0);
      line(c, 'M-10 -8 L-3 -5 M3 -6 L10 -10', ink, 1.8);
      path(c, 'M-6 6 Q0 11 7 4 Q3 15 -3 12Z', '#643e32', ink, 1.1);
    });
  }
  function domino(c, p = 0) {
    const k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 9, '#704c48');
    arms(c, 15, -29, k);
    local(c, 0, -29, 1, -0.22 + k * 0.018, () => {
      box(c, -13, -26, 30, 50, 5, '#786a66', ink, 2.5);
      box(c, -16, -27, 29, 49, 4, '#393d47', ink, 2.5);
      box(c, -13, -24, 23, 43, 3, null, '#9d9380', 1);
      line(c, 'M-12 -2 L9 -2', '#d8bf8b', 1.3);
      for (const [x, y] of [
        [-7, -18],
        [2, -11],
        [-6, 13],
        [4, 6],
      ])
        oval(c, x, y, 2.5, 2.7, '#ebd5a7', null);
      eye(c, -6, -4, 0.53, -1);
      eye(c, 3, -5, 0.53, -1);
      line(c, 'M-11 -10 L-4 -8 M0 -8 L7 -12', '#edd9ad', 1.8);
    });
  }
  function card(c, p = 0) {
    let k = Math.sin((p * Math.PI) / 4) * 2;
    legs(c, k, 9);
    arms(c, 17, -28, k);
    local(c, 0, -26, 1, 0.17 + k * 0.018, () => {
      box(c, -18, -24, 36, 46, 4, '#d4bd91', ink, 2.3);
      box(c, -20, -26, 36, 46, 4, cream, ink, 2.3);
      label(c, 'A', -13, -17, 9, red);
      suit(c, 0, 0, 1, 'heart');
      eye(c, -5, -4, 0.47);
      eye(c, 5, -3, 0.47);
      line(c, 'M-4 3 Q0 8 5 3', ink, 1.6);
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
      } else if (id === 'star' || id === 'nova') {
        star(c, 1, 3, 25, '#be8031', ink, 2.8, 5, 0.53);
        star(c, -1, -1, 25, '#f6c14d', ink, 2.5, 5, 0.53);
        path(c, 'M-1 -23 L3 -7 L-1 -2 L-7 -9Z', '#ffeaa3', null);
        oval(c, -6, 0, 1.5, 3, ink, null);
        oval(c, 3, 0, 1.5, 3, ink, null);
      } else if (id === 'cards') {
        local(c, -6, 1, 1, -0.35, () => {
          box(c, -12, -19, 24, 37, 3, '#cc6150', ink, 2);
          box(c, -9, -16, 18, 31, 1, null, '#f8d4a5', 1);
          star(c, 0, 0, 6, cream, null);
        });
        local(c, 6, 0, 1, 0.16, () => {
          box(c, -12, -19, 24, 37, 3, cream, ink, 2.2);
          label(c, 'A', -6, -12, 7, red);
          suit(c, 0, 1, 0.75, 'heart');
          label(c, 'A', 6, 12, 6, red);
        });
      } else if (id === 'orbit') {
        local(c, 0, 24, 1, 0, () => chip(c, 0));
      } else if (id === 'dice') {
        local(c, 0, 21, 0.94, 0, () => die(c, 0));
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
  function sprite(type, pose = 0) {
    const key = type + (pose % 8);
    if (cache.has(key)) return cache.get(key);
    let a = document.createElement('canvas');
    a.width = frame.width;
    a.height = frame.height;
    const g = a.getContext('2d');
    g.translate(frame.footX, frame.footY);
    g.scale(frame.scale, frame.scale);
    drawables[type](g, pose);
    const out = document.createElement('canvas');
    out.width = a.width;
    out.height = a.height;
    const v = out.getContext('2d');
    for (const [x, y] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
      [-1, -1],
      [1, 1],
    ])
      v.drawImage(a, x, y);
    v.globalCompositeOperation = 'source-in';
    v.fillStyle = '#fff0c2';
    v.fillRect(0, 0, out.width, out.height);
    v.globalCompositeOperation = 'source-over';
    v.drawImage(a, 0, 0);
    const tile = document.createElement('canvas');
    tile.width = Math.round(out.width * 0.65);
    tile.height = Math.round(out.height * 0.65);
    const pixels = tile.getContext('2d', { willReadFrequently: true });
    pixels.drawImage(out, 0, 0, tile.width, tile.height);
    const image = pixels.getImageData(0, 0, tile.width, tile.height);
    const rgba = image.data;
    let left = tile.width, top = tile.height, right = -1, bottom = -1;
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i + 3] = rgba[i + 3] >= 100 ? 255 : 0;
      if (pose % 8 === 0 && rgba[i + 3]) {
        const x = (i / 4) % tile.width, y = Math.floor(i / 4 / tile.width);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
      for (let channel = 0; channel < 3; channel++) {
        rgba[i + channel] = Math.round(rgba[i + channel] / 8) * 8;
      }
    }
    pixels.putImageData(image, 0, 0);
    if (pose % 8 === 0) portraitBounds.set(type, [left, top, right - left + 1, bottom - top + 1]);
    cacheRaster(cache, key, tile);
    return tile;
  }
  const flashTiles = new Map();
  function actor(c, t, x, y, s, p, flip = 1, flash = 0) {
    c.save();
    c.imageSmoothingEnabled = false;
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
    c.imageSmoothingEnabled = false;
    c.drawImage(tile, x, y, w, h, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  }
  return {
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
