'use strict';
window.ArchiveArt = (() => {
  const { path, line, box, oval, star, local, label, cream, ink, gold, red } = Art;
  const mats = ['#e2bd70', '#a6c3b6', '#dca295', '#aabcc9', '#d9c39c', '#b7b1c8', '#afc7a9', '#dfad7c'];
  const tint = {
    'weapon-cards': 0,
    'boss-roulette': 1,
    'weapon-kite': 2,
    'mob-die': 3,
    'weapon-popcornCup': 1,
    'hero-lucky': 7,
    'weapon-crescent': 5,
    'prop-wheel': 0,
  };
  const cache = new Map();
  const frame = new Image();
  frame.src = TokenImages[0];
  function palette(e) {
    const index = [...e.key].reduce((sum, s) => sum + s.charCodeAt(0), 0);
    return mats[tint[e.key] ?? index % mats.length];
  }
  // Trim transparent margins so illustrations with different in-game anchors share one display scale.
  function artwork(e, level) {
    const key = e.key + ':' + level;
    if (cache.has(key)) return cache.get(key);
    const raw = document.createElement('canvas');
    raw.width = 720;
    raw.height = 720;
    const c = raw.getContext('2d', { willReadFrequently: true });
    c.translate(360, e.group === 'prop' ? 555 : 430);
    if (e.storyProp) {
      StoryScenery.drawProp(c, { ...e.storyProp, x: 0, y: 0, s: 3 }, { y: Infinity });
    } else if (e.group === 'prop') {
      c.scale(2.5, 2.5);
      Scenery[e.id](c);
      Art.finishSurface(raw, 2.5);
    } else if (e.skin) {
      Art.actor(c, e.group === 'mob' ? Evolution.skin(e.skin, level) : e.skin, 0, 0, 3.3, 1);
      if (e.elite) local(c, 0, 0, 3.3, 0, () => Art.eliteBadge(c, 0, 0, 1));
    } else if (e.art === 'token') {
      c.drawImage(frame, -160, -160, 320, 320);
    } else if (e.art === 'storySeven' || e.art === 'chest') {
      c.drawImage(StoryPrizes.tile(e.art === 'chest' ? 'chest' : 'seven'), -185, -185, 370, 370);
    } else if (e.art === 'relic') {
      c.scale(8, 8);
      BossArt.relic(c, e.id);
    } else if (e.group === 'weapon') {
      c.drawImage(Art.symbolTile(e.id, level), -240, -240, 480, 480);
    } else {
      Art.symbol(c, e.art || e.id, 0, 0, 6);
    }
    const pixels = c.getImageData(0, 0, raw.width, raw.height).data;
    let left = raw.width,
      top = raw.height,
      right = -1,
      bottom = -1;
    for (let y = 0; y < raw.height; y++)
      for (let x = 0; x < raw.width; x++) {
        if (pixels[(y * raw.width + x) * 4 + 3] < 8) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    const tile = document.createElement('canvas');
    tile.width = Math.max(1, right - left + 3);
    tile.height = Math.max(1, bottom - top + 3);
    tile.getContext('2d').drawImage(raw, -left + 1, -top + 1);
    cache.set(key, tile);
    return tile;
  }
  function sprinkles(c, x, y, r, bright, dark) {
    star(c, x, y, r, bright, dark, 1.2);
    star(c, x + r * 1.6, y - r * 0.8, r * 0.43, bright, dark, 0.8);
  }
  function plate(canvas, e, level = 1) {
    if (e.art === 'token' && !frame.complete) {
      frame.addEventListener('load', () => plate(canvas, e), { once: true });
      return;
    }
    const w = canvas.width,
      h = canvas.height,
      c = canvas.getContext('2d'),
      cx = w / 2,
      cy = h * 0.53;
    const mat = palette(e);
    c.fillStyle = mat;
    c.fillRect(0, 0, w, h);
    const radius = h * 0.5;
    c.save();
    c.translate(cx, cy);
    // Fine engraved rays sit behind the central medallion.
    for (let i = 0; i < 56; i++) {
      const a = (i * Math.PI) / 28,
        b = a + 0.019;
      path(
        c,
        'M0 0L' +
          Math.cos(a) * w +
          ' ' +
          Math.sin(a) * w +
          'L' +
          Math.cos(b) * w +
          ' ' +
          Math.sin(b) * w +
          'Z',
        '#fff4d722',
        null,
      );
    }
    oval(c, 0, 0, radius * 1.1, radius * 0.86, '#fff4d52d', '#403d3624', 1);
    oval(c, 0, 0, radius * 1.04, radius * 0.8, null, '#ffefd389', 1.8);
    c.setLineDash([2, 5]);
    oval(c, 0, 0, radius * 0.99, radius * 0.75, null, '#55463642', 1);
    c.setLineDash([]);
    c.restore();
    // Halftone patches fade out toward the centre, like screened ink on paper.
    for (let y = 3; y < h; y += 6)
      for (let x = (Math.round(y / 6) % 2) * 3; x < w; x += 6) {
        const fade = (Math.abs(x - cx) / cx) * 0.7 + (Math.abs(y - h * 0.5) / h) * 0.6;
        if (fade > 0.36) oval(c, x, y, fade * 0.8, fade * 0.8, '#37352638', null);
      }
    sprinkles(c, w * 0.22, h * 0.36, h * 0.045, '#fff1c9', '#625d4e89');
    star(c, w * 0.796, h * 0.66, h * 0.033, '#fff3d2', '#625d4e89', 1.2);
    line(c, 'M' + w * 0.13 + ' ' + h * 0.72 + 'h' + w * 0.055 + 'm3 3h' + w * 0.024, '#514e423e', 1.2);
    line(c, 'M' + w * 0.78 + ' ' + h * 0.39 + 'h' + w * 0.055, '#514e423e', 1.2);
    const tile = artwork(e, level),
      scale = Math.min((w * 0.59) / tile.width, (h * 0.77) / tile.height);
    const iw = tile.width * scale,
      ih = tile.height * scale;
    c.save();
    c.shadowColor = '#45443852';
    c.shadowBlur = 0;
    c.shadowOffsetX = h * 0.009;
    c.shadowOffsetY = h * 0.016;
    c.drawImage(tile, cx - iw / 2, cy - ih / 2, iw, ih);
    c.restore();
  }
  function chip(c, x, y, scale, angle, col) {
    local(c, x, y, scale, angle, () => {
      oval(c, 2, 4, 22, 15, '#875b44', ink, 2);
      oval(c, 0, 0, 22, 15, col, ink, 2);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        line(
          c,
          'M' + Math.cos(a) * 18 + ' ' + Math.sin(a) * 12 + 'l' + Math.cos(a) * 3 + ' ' + Math.sin(a) * 2,
          cream,
          3,
        );
      }
      oval(c, 0, 0, 15, 10, null, cream, 1.3);
      star(c, 0, 0, 7, cream, ink, 1, 5, 0.48);
    });
  }
  function cover(canvas) {
    const c = canvas.getContext('2d');
    c.scale(canvas.width / 600, canvas.height / 285);
    // Concentric show-poster arches and small four-point ink stars.
    for (let j = 0; j < 4; j++)
      oval(c, 344, 169, 158 + j * 13, 101 + j * 13, null, '#f1d49b48', j === 1 ? 1.6 : 0.8, -0.28);
    for (const [x, y, r] of [
      [42, 173, 7],
      [84, 81, 5],
      [126, 40, 8],
      [152, 231, 4],
      [494, 32, 5],
      [556, 178, 7],
      [510, 232, 5],
      [215, 40, 3],
      [71, 223, 3],
    ]) {
      star(c, x, y, r, '#f5d68c', null);
    }
    local(c, 185, 153, 1, -0.04, () => {
      c.globalAlpha = 0.29;
      const draw = Scenery.wheel;
      local(c, -25, 66, 0.98, 0, () => draw(c, 0.17));
    });
    function card(x, y, angle, front) {
      local(c, x, y, 1, angle, () => {
        const w = 133,
          h = 181;
        box(c, -w / 2 + 3, -h / 2 + 5, w, h, 9, '#16292e', ink, 2.2);
        box(c, -w / 2, -h / 2, w, h, 9, front ? '#ffe7ac' : '#b85541', ink, 2.6);
        box(c, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 5, null, front ? '#b08053' : '#ffdea1', 1.7);
        if (!front) {
          c.save();
          c.beginPath();
          c.rect(-57, -81, 114, 162);
          c.clip();
          for (let i = -200; i < 230; i += 9) {
            line(c, 'M' + i + ' -90l175 185m-160 -185l-170 185', '#f5d0996e', 1);
          }
          c.restore();
          oval(c, 0, 0, 32, 52, '#a34d3c', cream, 1.4);
          star(c, 0, 0, 24, gold, cream, 1, 8, 0.47);
          return;
        }
        label(c, 'J', -47, -68, 17, ink, null, 'Georgia');
        star(c, -48, -51, 6, red, ink, 0.75, 5, 0.5);
        local(c, 47, 65, 1, Math.PI, () => {
          label(c, 'J', 0, 0, 15, ink, null, 'Georgia');
          star(c, 0, 15, 5, red, ink, 0.75, 5, 0.5);
        });
        oval(c, 0, -4, 44, 59, '#e9c979', '#b38d52', 1.2);
        oval(c, 0, -4, 39, 54, null, cream, 1.2);
        local(c, 0, 44, 1.14, -0.055, () => Art.hero(c, 1));
        path(c, 'M-45 48l10 1v-3q35 7 70 0v4l11-2-4 9 4 6-14-1q-28 6 -62 0l-14 1 4-8Z', '#467c73', ink, 1.5);
        label(c, 'J O K E R', 0, 56, 10.5, cream, null, 'Georgia');
      });
    }
    card(298, 151, -0.48, false);
    card(383, 154, 0.29, false);
    card(337, 134, -0.095, true);
    local(c, 209, 187, 0.85, -0.36, () => Art.symbol(c, 'cards', 0, 0));
    chip(c, 433, 219, 1.22, -0.34, '#699488');
    chip(c, 458, 225, 0.95, 0.15, '#bc5946');
    chip(c, 224, 65, 0.73, -0.53, '#b95a44');
    local(c, 463, 95, 0.99, 0.24, () => Art.symbol(c, 'coin', 0, 0));
    sprinkles(c, 453, 48, 9, '#ffe6a7', '#c59c63');
    sprinkles(c, 195, 218, 7, '#ffe6a7', '#c59c63');
  }
  return { plate, cover, palette };
})();
