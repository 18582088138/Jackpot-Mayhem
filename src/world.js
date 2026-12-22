'use strict';
window.World = (() => {
  const { path, line, poly, oval, star, local, ink, cream, box, label } = Art;
  function rng(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const map = Catalog.maps[Catalog.active.map],
    W = map.width,
    H = map.height,
    [ox, oy] = map.spawn;
  const floor = document.createElement('canvas');
  floor.width = W;
  floor.height = H;
  const c = floor.getContext('2d', { alpha: false });
  const random = rng(map.seed),
    range = (a, b) => a + (b - a) * random();
  const roads = map.roads || [
    ['M-1450 470 C-950 320 -812 -31 -520 72 S-186 187 23 49 S441 -170 694 -208 S1050 -242 1440 -480', 136],
    ['M-619 -980 C-560 -602 -298 -428 -231 -269 S-91 -107 15 23 S234 228 370 354 S450 664 587 970', 107],
    [
      'M-1440 -390 C-956 -443 -728 -553 -524 -443 S-264 -279 -74 -302 S251 -394 490 -341 S834 -143 900 108 S952 451 1390 551',
      79,
    ],
    ['M-1240 699 Q-680 434 -432 511 T95 627 T767 447 T1320 300', 80],
  ];
  function paintRoads(ctx, color, extra) {
    ctx.save();
    ctx.translate(ox, oy);
    for (const [d, w] of roads) line(ctx, d, color, w + extra);
    ctx.restore();
  }
  function paint() {
    c.fillStyle = '#a9bd86';
    c.fillRect(0, 0, W, H);
    // Broad overlapping paper cuts, then clipped crosshatching and clustered grass blades.
    for (let i = 0; i < 570; i++) {
      let x = range(0, W),
        y = range(0, H),
        rx = range(15, 80),
        ry = range(6, 30);
      let pts = [];
      for (let j = 0; j < 13; j++) {
        let a = (j / 13) * Math.PI * 2;
        pts.push([x + Math.cos(a) * rx * range(0.8, 1.12), y + Math.sin(a) * ry * range(0.78, 1.15)]);
      }
      poly(c, pts, ['#9cb781', '#a1b983', '#b1c48d', '#b5c58a', '#a2b987'][i % 5], null);
    }
    paintRoads(c, '#81946b', 9);
    paintRoads(c, '#c2bd88', 5);
    paintRoads(c, '#e2ca97', 0);
    paintRoads(c, '#e8d3a3', -14);
    const mask = document.createElement('canvas');
    mask.width = W;
    mask.height = H;
    const m = mask.getContext('2d', { willReadFrequently: true });
    paintRoads(m, '#fff', 1);
    const bits = m.getImageData(0, 0, W, H).data;
    const isRoad = (x, y) => bits[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 127;
    for (let i = 0; i < 15800; i++) {
      const x = range(5, W - 10),
        y = range(5, H - 10),
        road = isRoad(x, y);
      if (road) {
        if (i % 3 === 0) {
          c.fillStyle = i % 2 ? '#c9b489' : '#f0ddb3';
          c.fillRect(x, y, range(1, 3), 1);
        }
        if (i % 21 === 0) {
          const w = range(4, 9);
          path(
            c,
            'M' + x + ' ' + y + 'q' + w * 0.4 + ' -2 ' + w + ' 0l-1 2h-' + (w - 2) + 'Z',
            '#d5c097',
            null,
          );
        }
        if (i % 64 === 0) line(c, 'M' + x + ' ' + y + 'l6 -1m1 2l4 -1', '#cab78f', 1);
      } else {
        if (i % 5 === 0) {
          line(
            c,
            'M' + x + ' ' + y + 'q-3 -3 -2 -5m3 5q2 -5 4 -6m-1 6l3 -2',
            i % 2 ? '#779975' : '#8ca779',
            1.35,
          );
        } else if (i % 4 === 0) {
          c.fillStyle = '#c5cd94';
          c.fillRect(x, y, 3, 1.5);
        } else {
          c.fillStyle = i % 3 ? '#96ae7e' : '#bac88d';
          c.fillRect(x, y, 1.3, 1.3);
        }
        if (i % 85 === 0) {
          for (let j = 0; j < 3; j++) {
            const fx = x + range(-8, 8),
              fy = y + range(-3, 3);
            line(c, 'M' + fx + ' ' + fy + 'l1 -5', '#75976e', 1);
            for (let k = 0; k < 5; k++)
              oval(
                c,
                fx + Math.cos(k * 1.26) * 2,
                fy - 5 + Math.sin(k * 1.26) * 1.7,
                1.7,
                1.1,
                i % 2 ? '#f4e8b1' : '#e6a683',
                null,
              );
            oval(c, fx, fy - 5, 1.15, 1.1, '#d8ac4c', null);
          }
        }
      }
    }
    for (let i = 0; i < 7500; i++) {
      const x = range(0, W),
        y = range(0, H);
      c.fillStyle = i % 2 ? '#fff3bd1c' : '#5b5b4910';
      c.fillRect(x, y, 1, 1);
    }
    // A faded, screen-printed compass marks the midway crossroads.
    c.save();
    c.translate(ox + 5, oy + 19);
    c.scale(1, 0.58);
    oval(c, 0, 0, 66, 66, '#dec18d', '#be9f71', 1.4);
    oval(c, 0, 0, 61, 61, null, '#f7dda7', 2.6);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      local(c, Math.cos(a) * 56, Math.sin(a) * 56, 1, a + Math.PI * 0.5, () =>
        poly(
          c,
          [
            [-2, 0],
            [0, -3],
            [2, 0],
            [0, 3],
          ],
          i % 2 ? '#b59168' : '#d3ac74',
          null,
        ),
      );
    }
    oval(c, 0, 0, 48, 48, null, '#c49e6c', 1.1);
    star(c, 0, 0, 44, '#ca9d68', '#b89467', 1.5, 8, 0.49);
    star(c, 0, 0, 34, '#eacf99', null, 0, 8, 0.51);
    c.restore();
    for (let i = 0; i < 360; i++) {
      const x = range(10, W - 12),
        y = range(10, H - 12);
      if (isRoad(x, y)) {
        c.save();
        c.globalAlpha = 0.28;
        local(c, x, y, range(0.28, 0.55), range(-0.55, 0.55), () => {
          if (i % 3) star(c, 0, 0, 7, '#ae8d60', null);
          else
            poly(
              c,
              [
                [-4, 0],
                [0, -6],
                [4, 0],
                [0, 6],
              ],
              '#b88663',
              null,
            );
        });
        c.restore();
      }
    }
    // Hand-laid stepping stones at the approaches to each ride.
    for (const [name, dx, dy, z] of map.landmarks) {
      if (!['wheel', 'ticket', 'tent', 'roulette'].includes(name)) continue;
      for (let j = 0; j < 12; j++) {
        let x = ox + dx + ((j % 6) - 3) * 14 * z + (j > 5 ? 6 : 0),
          y = oy + dy + (j > 5 ? 10 : 3) * z;
        poly(
          c,
          [
            [x - 5 * z, y],
            [x + 3 * z, y - z],
            [x + 6 * z, y + 2 * z],
            [x + 3 * z, y + 4 * z],
            [x - 6 * z, y + 3 * z],
          ],
          j % 3 ? '#c3b88d' : '#d6c9a1',
          '#9a9876',
          0.7,
        );
      }
    }
  }
  paint();
  const propCache = new Map();
  function propImage(type, frame = 0) {
    const key = type + frame;
    if (propCache.has(key)) return propCache.get(key);
    const a = document.createElement('canvas');
    a.width = 280;
    a.height = 245;
    const v = a.getContext('2d');
    v.translate(140, 211);
    if (type === 'wheel') Scenery.wheel(v, (frame * Math.PI) / 100);
    else Scenery[type](v);
    Art.cacheRaster(propCache, key, a);
    return a;
  }
  const sizes = {
    wheel: [89, 167],
    tent: [110, 149],
    roulette: [59, 64],
    tree: [48, 89],
    shrub: [36, 33],
    ticket: [54, 110],
    lamp: [12, 68],
    fence: [47, 28],
    sign: [28, 47],
    bunting: [96, 82],
    balloons: [33, 78],
    pond: [81, 42],
    popcorn: [43, 90],
  };
  const props = map.landmarks
    .map(([type, x, y, s], i) => ({ type, x: ox + x, y: oy + y, s, i, prop: true }))
    .sort((a, b) => a.y - b.y);
  const solids = props
    .filter((p) => ['wheel', 'tent', 'ticket', 'roulette', 'tree', 'pond', 'popcorn'].includes(p.type))
    .map((p) => ({
      x: p.x,
      y: p.y - 2,
      rx: { wheel: 57, ticket: 41, tent: 66, roulette: 45, tree: 10, pond: 70, popcorn: 31 }[p.type] * p.s,
      ry: { wheel: 12, ticket: 15, tent: 22, roulette: 15, tree: 7, pond: 22, popcorn: 9 }[p.type] * p.s,
    }));
  const collisionCells = new Map();
  const cellColumns = Math.ceil(W / 128) + 2;
  for (const solid of solids) {
    const left = Math.floor((solid.x - solid.rx - 40) / 128);
    const right = Math.floor((solid.x + solid.rx + 40) / 128);
    const top = Math.floor((solid.y - solid.ry - 40) / 128);
    const bottom = Math.floor((solid.y + solid.ry + 40) / 128);
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const key = x + y * cellColumns;
        if (!collisionCells.has(key)) collisionCells.set(key, []);
        collisionCells.get(key).push(solid);
      }
    }
  }
  function confine(b, r = 11) {
    b.x = Math.max(20, Math.min(W - 20, b.x));
    b.y = Math.max(25, Math.min(H - 18, b.y));
    const candidates = collisionCells.get(Math.floor(b.x / 128) + Math.floor(b.y / 128) * cellColumns);
    if (!candidates) return;
    for (const v of candidates) {
      const dx = b.x - v.x,
        dy = b.y - v.y,
        rx = v.rx + r,
        ry = v.ry + r;
      if (Math.abs(dx) > rx || Math.abs(dy) > ry) continue;
      const d = Math.hypot(dx / rx, dy / ry);
      if (d < 1) {
        if (d < 0.001) {
          b.y = v.y + ry;
        } else {
          b.x = v.x + dx / d;
          b.y = v.y + dy / d;
        }
      }
    }
  }
  function drawProp(ctx, p, player, t) {
    const [w, h] = sizes[p.type];
    const s = p.s,
      fade = p.y - player.y > 0 && p.y - player.y < h * s && Math.abs(player.x - p.x) < w * s * 0.9;
    ctx.save();
    if (fade) ctx.globalAlpha = 0.52;
    const frame = p.type === 'wheel' ? Math.floor(t * 4) % 40 : 0;
    const a = propImage(p.type, frame);
    ctx.drawImage(a, Math.round(p.x - 140 * s), Math.round(p.y - 211 * s), 280 * s, 245 * s);
    if (p.type === 'pond') {
      ctx.translate(p.x, p.y);
      ctx.scale(s, s);
      for (let j = 0; j < 4; j++) {
        const wave = Math.sin(t * 1.6 + j * 1.65);
        ctx.globalAlpha = 0.15 + 0.28 * (1 + wave);
        const x = -51 + j * 24 + wave * 2,
          y = 4 + Math.cos(j * 2) * 5;
        line(ctx, 'M' + x + ' ' + y + 'q4 1.4 ' + (7 + 3 * wave) + ' 0', '#f6eac4', 1.1);
      }
    }
    if (p.type === 'lamp') {
      const x = p.x,
        y = p.y - 47 * s,
        r = (11 + Math.sin(t * 2 + p.i) * 1.2) * s;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, '#ffe49e88');
      g.addColorStop(1, '#ffd96d00');
      oval(ctx, x, y, r, r, g, null);
    }
    ctx.restore();
  }
  // Bake directional shadows only once. The sheared silhouettes preserve gaps between spokes and pennants.
  for (const p of props) {
    if (p.type === 'pond') continue;
    const stamp = propImage(p.type);
    c.save();
    c.translate(p.x, p.y + 1);
    c.transform(p.s, 0, -0.42 * p.s, -0.27 * p.s, 0, 0);
    const key = p.type + 'Shadow';
    if (!propCache.has(key)) {
      const shadow = document.createElement('canvas');
      shadow.width = 280;
      shadow.height = 245;
      const sh = shadow.getContext('2d');
      sh.drawImage(stamp, 0, 0);
      sh.globalCompositeOperation = 'source-in';
      sh.fillStyle = '#425c55';
      sh.fillRect(0, 0, 280, 245);
      propCache.set(key, shadow);
    }
    c.globalAlpha = 0.24;
    c.drawImage(propCache.get(key), -140, -211);
    c.restore();
  }
  let groundImage = floor;
  if (window.createImageBitmap) {
    createImageBitmap(floor)
      .then((bitmap) => {
        groundImage = bitmap;
      })
      .catch(() => {});
  }
  function ground(ctx, x, y, w, h) {
    ctx.drawImage(groundImage, x, y, w, h, 0, 0, w, h);
  }
  const shadowStamp = document.createElement('canvas');
  shadowStamp.width = 96;
  shadowStamp.height = 36;
  {
    const v = shadowStamp.getContext('2d');
    v.scale(1, 0.375);
    const g = v.createRadialGradient(48, 48, 0, 48, 48, 46);
    g.addColorStop(0, '#2d3024');
    g.addColorStop(0.64, '#2d3024d1');
    g.addColorStop(1, '#2d302400');
    v.fillStyle = g;
    v.fillRect(0, 0, 96, 96);
  }
  function shadow(ctx, x, y, r, alpha = 0.22) {
    const w = r * 2.8,
      h = w * 0.36;
    ctx.globalAlpha = alpha;
    ctx.drawImage(shadowStamp, Math.round(x - w * 0.5 + 2), Math.round(y - h * 0.5), w, h);
    ctx.globalAlpha = 1;
  }
  const tokenFrames = (window.TokenImages || []).map((uri) => {
    const img = new Image();
    img.src = uri;
    return img;
  });
  function token(ctx, x, y, t, scale = 1, lift = 0) {
    shadow(ctx, x, y + 1, 9 * scale, 0.16);
    y -= lift;
    const bob = Math.sin(t * 3) * 1.8;
    const frame = tokenFrames[Math.floor(t * 7) % 8];
    if (frame && frame.complete && frame.naturalWidth) {
      ctx.drawImage(frame, x - 13 * scale, y - (25 + bob) * scale, 26 * scale, 26 * scale);
    } else {
      local(ctx, x, y - 10 - bob, scale * 0.48, 0, () => Art.symbol(ctx, 'coin', 0, 0));
    }
    if (Math.sin(t * 3.1) > 0.86) star(ctx, x + 6 * scale, y - 16 * scale, 3.5 * scale, '#fff4ba', null);
  }
  return { W, H, map, ox, oy, props, sizes, confine, drawProp, ground, shadow, token, rng };
})();
