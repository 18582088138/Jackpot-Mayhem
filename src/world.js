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
  function paving() {
    // Staggered, chipped edges. The pattern follows a shallow isometric plane through every junction.
    const swatch = document.createElement('canvas');
    swatch.width = 192;
    swatch.height = 96;
    const g = swatch.getContext('2d'),
      stones = ['#5b5364', '#645969', '#595463', '#685c69', '#615968', '#585363'];
    g.fillStyle = '#494452';
    g.fillRect(0, 0, 192, 96);
    for (let row = 0; row < 6; row++)
      for (let col = -1; col < 5; col++) {
        const x = 48 * col + (row % 2) * 24,
          y = row * 16,
          seed = ((col + 4) % 4) * 5 + row * 3;
        path(g, `M${x + 3} ${y + 1}h40l4 2v9l-3 3h-40l-3-2v-9Z`, stones[seed % 6], null);
        line(g, `M${x + 3} ${y + 4}l2-2h${18 + (seed % 14)}`, '#94808a58', 0.9);
        line(g, `M${x + 43} ${y + 14}l3-2v-4`, '#37364088', 1);
        if (seed % 5 === 0) line(g, `M${x + 10} ${y + 1}l5 3-1 3 4 2`, '#4e4655', 0.8);
      }
    const pattern = c.createPattern(swatch, 'repeat');
    pattern.setTransform(new DOMMatrix([1, -0.17, 0.51, 0.85, 0, 0]));
    return pattern;
  }
  function lamplight(x, y, rx, ry, color) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color);
    light.addColorStop(1, '#ffb15000');
    oval(c, 0, 0, 1, 1, light, null);
    c.restore();
  }
  function paint() {
    c.fillStyle = '#2b4046';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 650; i++) {
      const x = range(0, W),
        y = range(0, H),
        rx = range(23, 82),
        ry = range(8, 25);
      const pts = [];
      for (let j = 0; j < 11; j++) {
        const a = (j * Math.PI * 2) / 11;
        pts.push([x + Math.cos(a) * rx * range(0.75, 1.1), y + Math.sin(a) * ry * range(0.75, 1.1)]);
      }
      poly(c, pts, ['#293c43', '#2f4548', '#30474a', '#344a4b', '#283c44'][i % 5], null);
    }
    paintRoads(c, '#1d303a', 12);
    paintRoads(c, '#8c7964', 6);
    paintRoads(c, '#524957', 2);
    paintRoads(c, '#a28a6b', -5);
    paintRoads(c, paving(), -8);
    const mask = document.createElement('canvas');
    mask.width = W;
    mask.height = H;
    const m = mask.getContext('2d', { willReadFrequently: true });
    paintRoads(m, '#fff', 6);
    const bits = m.getImageData(0, 0, W, H).data;
    const isRoad = (x, y) => bits[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 127;
    for (let i = 0; i < 8900; i++) {
      const x = range(10, W - 10),
        y = range(10, H - 10);
      if (isRoad(x, y)) {
        if (i % 40 === 0) line(c, `M${x} ${y}l6-2m-3 3l4-1`, '#b9a19a4a', 0.9);
        continue;
      }
      c.fillStyle = i % 3 ? '#3a5151' : '#21363e';
      c.fillRect(x, y, range(1, 3), 1);
      if (i % 4 === 0) {
        path(c, `M${x - 6} ${y - 1}l-3-5 5 3 1-7 2 7 5-5-3 7Z`, '#476258', null);
        line(c, `M${x - 4} ${y - 2}l2 1 1-4`, '#738370', 0.8);
      }
      if (i % 62 === 0) {
        for (let j = 0; j < 3; j++) {
          const fx = x + range(-8, 8),
            fy = y + range(-3, 3);
          line(c, `M${fx} ${fy}l2-5`, '#648275', 1);
          path(c, `M${fx - 1} ${fy - 6}l2-2 2 1 1 2-3 2Z`, i % 2 ? '#bc968c' : '#b8b594', null);
        }
      }
    }
    for (const [id, dx, dy, z] of map.landmarks) {
      if (id === 'lamp') lamplight(ox + dx - 7 * z, oy + dy + 8 * z, 82 * z, 42 * z, '#ffc76f52');
      if (['tent', 'wheel', 'ticket', 'popcorn'].includes(id))
        lamplight(ox + dx, oy + dy + 12 * z, 125 * z, 55 * z, '#e4966650');
    }
    c.save();
    c.translate(ox + 5, oy + 19);
    c.scale(1, 0.61);
    oval(c, 1, 3, 70, 70, '#393644', '#393a46', 2);
    oval(c, 0, 0, 68, 68, '#766478', '#c1a481', 2);
    oval(c, 0, 0, 62, 62, '#4c495c', '#a28b76', 1.5);
    for (let i = 0; i < 32; i++)
      local(c, 0, 0, 1, (i * Math.PI) / 16, () => {
        line(c, 'M0 -65v4', i % 4 ? '#ab947c' : '#e0bd82', i % 4 ? 0.9 : 2.1);
        if (i % 4 === 0) path(c, 'M0 -58l3 5-3 4-3-4Z', '#a79380', null);
      });
    for (let i = 0; i < 8; i++)
      local(c, 0, 0, 1, (i * Math.PI) / 4, () => {
        const r = i % 2 ? 30 : 47;
        path(c, `M0 ${-r}L8 -9L0 0Z`, '#c3a07b', '#635563', 1);
        path(c, `M0 ${-r}L-8 -9L0 0Z`, '#82707c', '#635563', 1);
      });
    oval(c, 0, 0, 9, 9, '#b4946c', '#625568', 1.5);
    star(c, 0, 0, 6, '#5f5369', null);
    c.restore();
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
          j % 3 ? '#716877' : '#827381',
          '#454653',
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
    const v = a.getContext('2d', { willReadFrequently: true });
    v.translate(140, 211);
    if (type === 'wheel') Scenery.wheel(v, (frame * Math.PI) / 100);
    else Scenery[type](v);
    Art.finishSurface(a, 1);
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
  const cellColumns = Math.ceil(W / 128) + 2;
  function indexSolids(shapes) {
    const cells = new Map();
    for (const solid of shapes) {
      const left = Math.floor((solid.x - solid.rx - 40) / 128);
      const right = Math.floor((solid.x + solid.rx + 40) / 128);
      const top = Math.floor((solid.y - solid.ry - 40) / 128);
      const bottom = Math.floor((solid.y + solid.ry + 40) / 128);
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const key = x + y * cellColumns;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(solid);
        }
      }
    }
    return cells;
  }
  const parkCells = indexSolids(solids);
  let activeCells = parkCells,
    activeProps = props,
    storyLayout = null,
    storyFloor = null;
  function setStoryArea(area) {
    area = area ?? null;
    if ((storyLayout?.area ?? null) === area) return area;
    if (area === null) {
      storyLayout = null;
      activeProps = props;
      activeCells = parkCells;
      return null;
    }
    if (area !== 'plaza' && area !== 'finale' && !Object.hasOwn(StoryPark.venues, area))
      throw new RangeError('Unknown story area ' + area);
    const layout = StoryScenery.create(area, StoryPark, ox, oy);
    if (area === 'plaza') {
      activeProps = [...props, ...layout.props].sort((a, b) => a.y - b.y);
      activeCells = parkCells;
    } else {
      // Reuse one indoor surface across changes of venue; the original park stays intact.
      if (!storyFloor) {
        storyFloor = document.createElement('canvas');
        storyFloor.width = W;
        storyFloor.height = H;
      }
      StoryScenery.paint(storyFloor, layout);
      activeProps = layout.props;
      activeCells = indexSolids(layout.solids);
    }
    storyLayout = layout;
    return area;
  }
  function confine(b, r = 11) {
    b.x = Math.max(20, Math.min(W - 20, b.x));
    b.y = Math.max(25, Math.min(H - 18, b.y));
    if (storyLayout?.planes) StoryScenery.contain(storyLayout.planes, b, r);
    const candidates = activeCells.get(Math.floor(b.x / 128) + Math.floor(b.y / 128) * cellColumns);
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
    if (p.storyProp) return StoryScenery.drawProp(ctx, p, player);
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
      sh.fillStyle = '#121827';
      sh.fillRect(0, 0, 280, 245);
      propCache.set(key, shadow);
    }
    c.globalAlpha = 0.42;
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
    ctx.drawImage(storyLayout?.bounds ? storyFloor : groundImage, x, y, w, h, 0, 0, w, h);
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
  return {
    W, H, map, ox, oy, sizes, confine, drawProp, ground, shadow, token, rng, setStoryArea,
    get props() { return activeProps; },
    get storyArea() { return storyLayout?.area ?? null; },
  };
})();
