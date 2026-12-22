'use strict';
(() => {
  const { line, star, local, label, ink, cream, gold, red, blue, enamel, brass } = Art;
  const teal = '#599c93',
    mint = '#a9d3b6',
    rose = '#ec9995',
    purple = '#9683ac',
    wood = '#b88355';
  // These inks describe the surfaces of the toys. Brass has a narrow reflected band;
  // paper, silk and lacquer carry a broader light-to-shadow transition.
  const inks = new Map([
    [gold, ['#ffecac', '#e8aa51', '#845164']],
    [cream, ['#fff5ce', '#e9caa9', '#a4838a']],
    [red, ['#fa906e', '#c94e53', '#6b2f4e']],
    [teal, ['#a7e6ca', '#4d9f94', '#28485e']],
    [mint, ['#e1f1bd', '#8ac4aa', '#487281']],
    [blue, ['#a9d7d5', '#6489a3', '#3b4663']],
    [wood, ['#f0bc82', '#b77950', '#694752']],
    [purple, ['#dbbbdf', '#96779e', '#504665']],
    [rose, ['#ffd1b8', '#e39494', '#99596f']],
  ]);
  function pigment(c, color, x, y, w, h) {
    if (color === gold) return brass(c, x, y, w, h);
    const stops = inks.get(color);
    return stops
      ? enamel(c, x, y, x + w, y + h, [
          [0, stops[0]],
          [0.45, stops[1]],
          [1, stops[2]],
        ])
      : color;
  }
  const path = (c, d, f, ...stroke) => Art.path(c, d, pigment(c, f, -19, -22, 38, 42), ...stroke);
  const oval = (c, x, y, rx, ry, f, ...stroke) =>
    Art.oval(c, x, y, rx, ry, pigment(c, f, x - rx, y - ry, rx * 2, ry * 2), ...stroke);
  const box = (c, x, y, w, h, r, f, ...stroke) => Art.box(c, x, y, w, h, r, pigment(c, f, x, y, w, h), ...stroke);
  function stick(c, d, fill = wood, w = 4) {
    line(c, d, ink, w + 2.5);
    line(c, d, fill, w);
  }
  function rivet(c, x, y, r = 2.5) {
    oval(c, x, y, r, r, gold, ink, 1);
    oval(c, x - r * 0.25, y - r * 0.32, r * 0.32, r * 0.27, cream, null);
  }
  Art.weaponFinish = (id, level) => Evolution.weapons[id]?.names[level - 1] ?? Catalog.weapons[id]?.name ?? id;
  const tiles = new Map();
  Art.symbolTile = function (id, level = 1) {
    const key = id + ':' + level;
    if (!tiles.has(key)) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 240;
      const c = tile.getContext('2d', { willReadFrequently: true });
      c.translate(120, 120);
      c.scale(3, 3);
      if (level > 1 && Evolution.weapons[id]) EvolutionArt.draw(c, id, level);
      else Art.symbol(c, id, 0, 0);
      Art.finishSurface(tile, 2);
      Art.cacheRaster(tiles, key, tile);
    }
    return tiles.get(key);
  };
  Object.assign(Art.symbols, {
    cards(c) {
      // Fan of lacquer-backed aces, with a foil border and a faceted heart seal.
      for (const [x, y, a, col] of [
        [-8, 1, -0.5, '#387872'],
        [-2, -1, -0.23, '#a54153'],
      ])
        local(c, x, y, 1, a, () => {
          box(c, -11, -20, 24, 39, 2.5, col, ink, 1.8);
          box(c, -8.8, -17.8, 19.5, 34.8, 1, null, '#f4c781', 0.85);
          path(c, 'M1 -15L9 0L1 15L-7 0Z', null, '#f3c688', 0.85);
          star(c, 1, 0, 6, '#f1c67b', ink, 0.7, 8, 0.42);
        });
      local(c, 7, 0, 1, 0.22, () => {
        box(c, -12, -21, 25, 42, 2.5, cream, ink, 1.9);
        box(c, -9.7, -18.7, 20.4, 37.3, 1.1, null, '#b19379', 0.7);
        label(c, 'A', -6.5, -13, 7.2, '#76263e', null, 'Georgia');
        local(c, 0.5, 0.6, 0.8, 0, () => {
          path(c, 'M0 10Q-15 0 -10 -7Q-6 -13 0 -6Q6 -14 11 -7Q16 -1 0 10Z', red, ink, 1.3);
          path(c, 'M-9 -6l5-1 4 4-1 9Z', '#ffac82', null);
          path(c, 'M1 -3l7-4-2 8-6 7Z', '#9a3551', null);
        });
        local(c, 7, 14, 1, Math.PI, () => label(c, 'A', 0, 0, 6.8, '#76263e', null, 'Georgia'));
        line(c, 'M-7 9l1 5 4 1M7 -10l-1-4-3-1', '#b59672', 0.7);
      });
    },
    orbit(c) {
      for (const [x, y, a] of [
        [-7, 10, -0.26],
        [4, -3, -0.47],
      ])
        local(c, x, y, 1, a, () => {
          oval(c, 1, 4, 21, 16, '#29485b', ink, 1.9);
          oval(c, 0, 0, 21, 16, teal, ink, 1.7);
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            line(
              c,
              'M' + Math.cos(a) * 17.5 + ' ' + Math.sin(a) * 13.4 + 'l' + Math.cos(a) * 2.7 + ' ' + Math.sin(a) * 1.9,
              i % 3 ? '#f9d79b' : '#ce7968',
              2.3,
            );
          }
          oval(c, 0, 0, 15.8, 11.9, null, '#e7c388', 0.85);
          oval(c, 0, 0, 13.8, 10.2, '#294e5e', ink, 1);
          path(c, 'M-9 1l1-6 5 3 3-5 3 5 5-3-1 7-14 2Z', gold, ink, 0.9);
          line(c, 'M-6 5l12-1', '#ffd98a', 1.2);
        });
    },
    dice(c) {
      path(c, 'M-23 -11L0 -24L22 -14L23 10L2 25L-21 15Z', red, ink, 2.2);
      path(c, 'M-23 -11L0 -24L22 -14L0 -1Z', cream, ink, 1.5);
      path(c, 'M0 -1l22-13 1 24L2 25Z', '#823449', ink, 1.4);
      line(c, 'M-18 12l-.5-18 16 8M4 18l14-10 .4-15', '#f7c287', 0.95);
      for (const [x, y] of [
        [-8, -12],
        [0, -13],
        [9, -15],
      ])
        oval(c, x, y, 2.3, 1.45, ink, null);
      for (const [x, y] of [
        [6, 1],
        [16, 5],
        [8, 12],
      ])
        oval(c, x, y, 1.85, 2.5, '#ffe3a5', ink, 0.65, 0.25);
      local(c, -10, 5, 0.77, 0.18, () => star(c, 0, 0, 8, gold, '#783f43', 1.1, 6, 0.4));
      line(c, 'M-20 -12l18 -10m6 17 12-7', '#fff0c2', 1.15);
    },
    nova(c) {
      for (let i = 0; i < 5; i++)
        local(c, 0, 0, 1, (i * Math.PI * 2) / 5, () => {
          path(c, 'M0 -28L6 -9L12 -4L0 2L-10 -5L-4 -9Z', gold, ink, 1.7);
          path(c, 'M0 -26L0 -4L5 -9Z', '#a86d46', null);
          line(c, 'M-2 -13l1 -7', cream, 1);
        });
      oval(c, 0, 0, 9, 9, brass(c, -8, -8, 16, 16), ink, 1.2);
      path(c, 'M0 -6l5 5-1 5-5 2-4-5Z', red, ink, 0.9);
      path(c, 'M0 -5l-3 5 3 1 3-2Z', '#ffd2a4', null);
    },
    kite(c) {
      line(c, 'M-5 12Q-12 24 -19 18T-31 23', ink, 1.7);
      path(c, 'M-13 16l7 1-3 6-3-4-4 2Z', gold, ink, 1);
      path(c, 'M-23 17l5 2-3 5-2-4-4 1Z', rose, ink, 1);
      path(c, 'M-17 -10L8 -25L25 -8L-5 15Z', red, ink, 2.4);
      path(c, 'M8 -25L4 -8L-17 -10ZM4 -8L25 -8L-5 15Z', teal, ink, 1.2);
      line(c, 'M8 -24L-5 14M-16 -10L24 -8', cream, 1.3);
      star(c, 4, -8, 5.2, gold, ink, 1);
      line(c, 'M-12 -11l14-9-4 7-7 2m27 1-9 9 1-5 5-4', '#f8cf88', 0.95);
      path(c, 'M-3 8l4-11 3 2Z', '#ffc187', null);
    },
    popcornCup(c) {
      for (const [x, y, r] of [
        [-16, -11, 7],
        [-14, -17, 7],
        [-5, -20, 8],
        [5, -17, 7],
        [12, -22, 5],
        [17, -12, 8],
        [1, -9, 8],
      ]) {
        oval(c, x, y, r, r * 0.86, brass(c, x - r, y - r, r * 1.8, r * 2), ink, 1.25);
        line(c, 'M' + (x - 3) + ' ' + y + 'q-1 -4 4 -4', cream, 1.8);
      }
      path(c, 'M-23 -10Q0 -5 23 -10L16 21Q0 28 -16 21Z', cream, ink, 2.3);
      path(c, 'M-21 -8l7 1 4 29-5-2ZM-4 -6h7l-1 29h-5ZM15 -7l6-1-6 28-6 2Z', red, null);
      line(c, 'M-20 -5q20 4 40 0M-15 19q15 4 30 0', wood, 1);
      oval(c, 0, 7, 10, 7, gold, ink, 1);
      label(c, 'POP', 0, 7, 7.5, ink, null, 'Arial Black');
    },
    crescent(c) {
      path(c, 'M17 -25C-5 -24 -25 -9 -22 10Q-18 32 9 19L23 4Q6 13 -4 4Q-13 -5 17 -25Z', wood, ink, 2.7);
      path(c, 'M17 -25Q-17 -11 -19 9Q-18 20 -7 20Q8 20 23 4Q4 15 -4 4Q-13 -5 17 -25Z', gold, ink, 1.8);
      line(c, 'M4 -17q-22 14 -19 26', cream, 2);
      star(c, -11, 11, 4, teal, ink, 1);
      line(c, 'M-7 -8q-11 10-6 18m4 5q8 0 17-5', '#925743', 1);
      for (const [x, y] of [
        [-16, 6],
        [-9, 16],
        [0, 15],
      ])
        rivet(c, x, y, 1.15);
      star(c, 17, -7, 5, cream, ink, 1.1);
    },
    chime(c) {
      path(c, 'M-18 -12Q-14 -25 0 -22Q15 -24 19 -12Z', teal, ink, 2);
      rivet(c, 0, -23);
      stick(c, 'M-19 -12Q0 -8 20 -12', gold, 2.5);
      for (const [x, y, k] of [
        [-12, 11, 0.76],
        [0, 20, 1],
        [12, 7, 0.68],
      ]) {
        line(c, 'M' + x + ' -10V' + y, ink, 1.5);
        local(c, x, y, k, 0.12, () => star(c, 0, 0, 8, gold, ink, 1.7, 5, 0.5));
      }
      line(c, 'M-13 -16q6 -5 11 -4', mint, 2);
      for (const x of [-11, 0, 11]) oval(c, x, -9.3, 1.5, 1.15, cream, ink, 0.6);
      path(c, 'M-7 -15l6 -4 7 3-6 4Z', gold, ink, 0.8);
    },
    duck(c) {
      path(
        c,
        'M-21 1Q-20 7 -12 6Q-6 1 0 6Q-4 -7 2 -17Q10 -26 18 -17Q23 -12 20 -6L26 -4L19 1Q19 22 -1 23Q-21 24 -21 1Z',
        gold,
        ink,
        2.3,
      );
      path(c, 'M-16 9q9 -5 17 2q-3 10 -13 6Z', '#df9953', ink, 1.5);
      path(c, 'M16 -7l11 1-2 4-8 1Z', red, ink, 1.2);
      oval(c, 14, -11, 1.8, 2.6, ink, null);
      line(c, 'M4 -15q2 -4 7 -4', cream, 2);
      stick(c, 'M-20 8l-4 -1', wood, 2);
      oval(c, -25, 3, 3, 4, teal, ink, 1.5);
      oval(c, -25, 10, 3, 4, teal, ink, 1.5);
    },
    drum(c) {
      path(c, 'M-22 -6v22q23 15 44 -1V-6Z', red, ink, 2.3);
      line(c, 'M-18 -4l5 24 7-21 7 23 8-23 6 19 4-22', cream, 2.3);
      oval(c, 0, -6, 22, 8, cream, ink, 2);
      oval(c, 0, -6, 18, 5, null, wood, 1);
      line(c, 'M-21 14q19 12 42 0', gold, 3);
      stick(c, 'M-19 -23L7 -9M22 -24L-1 -10', wood, 2.4);
      oval(c, -19, -23, 4, 4, rose, ink, 1.3);
      oval(c, 22, -24, 4, 4, teal, ink, 1.3);
    },
    pinwheel(c) {
      stick(c, 'M0 0L-11 25', wood, 3.1);
      for (let i = 0; i < 4; i++)
        local(c, 0, -4, 1, (i * Math.PI) / 2, () => {
          path(c, 'M0 0Q-10 -4 -15 -18L3 -20L7 -5Z', i % 2 ? mint : teal, ink, 1.6);
          path(c, 'M0 0L3 -20L7 -5Z', i % 2 ? gold : cream, ink, 1);
        });
      rivet(c, 0, -4, 4);
    },
    bottle(c) {
      local(c, 0, 0, 1, 0.24, () => {
        path(c, 'M-6 -23h12v12q0 5 6 10q4 4 3 20q-1 5 -15 5t-15 -5q-1 -16 3 -20q6 -5 6 -10Z', mint, ink, 2.2);
        box(c, -8, -25, 16, 5, 1, gold, ink, 1.6);
        box(c, -14, 3, 28, 13, 2, cream, ink, 1.2);
        path(c, 'M-13 4l25 10h-12L-13 9Z', teal, null);
        oval(c, 0, 9, 4, 4, gold, ink, 1);
        line(c, 'M-9 -1q5 -5 6 -12', cream, 2);
      });
    },
    horseshoe(c) {
      local(c, 0, 0, 1, 0.24, () => {
        path(
          c,
          'M-22 -19L-10 -18Q-21 12 0 14Q20 12 10 -18L23 -20Q33 23 2 25Q-31 26 -22 -19Z',
          wood,
          ink,
          2.5,
        );
        path(c, 'M-22 -23L-10 -21Q-21 9 0 11Q20 9 10 -21L22 -24Q32 20 1 22Q-30 23 -22 -23Z', gold, ink, 2);
        for (const [x, y] of [
          [-18, -15],
          [-18, -4],
          [-15, 7],
          [15, 7],
          [18, -4],
          [17, -16],
        ])
          oval(c, x, y, 1.7, 2.5, wood, ink, 0.7);
        star(c, 0, 17, 3.5, cream, null);
      });
    },
    plugs(c) {
      line(c, 'M-9 3Q-22 23 -10 23Q-3 24 3 11', ink, 3);
      for (const [x, y, rot, col] of [
        [-9, -5, -0.52, red],
        [10, 7, 0.37, teal],
      ])
        local(c, x, y, 1, rot, () => {
          stick(c, 'M-5 -5v-12m10 12v-12', gold, 2.5);
          path(c, 'M-10 -6h20v9q-1 7 -8 8h-4q-8 -1 -8 -8Z', col, ink, 2);
          line(c, 'M-7 -2H7', cream, 1.4);
          box(c, -3, 11, 6, 5, 1, wood, ink, 1);
        });
    },
    lantern(c) {
      line(c, 'M-7 -17q0 -14 11 -9q5 4 3 9', ink, 2);
      path(c, 'M-10 -17h20l8 9-3 20-11 6h-8l-11-6-3-20Z', red, ink, 2.2);
      path(c, 'M-5 -15h10l3 8-2 23H-6L-8 -7Z', rose, ink, 1.2);
      line(c, 'M-15 -8q15 5 30 0M-13 9q13 5 26 0', gold, 1.8);
      box(c, -11, -19, 22, 4, 1, gold, ink, 1);
      box(c, -7, 15, 14, 4, 1, wood, ink, 1.2);
      stick(c, 'M0 18v6', red, 3);
      star(c, 0, 1, 4.8, cream, null);
    },
    accordion(c) {
      local(c, 0, 0, 1, -0.19, () => {
        path(c, 'M-18 -14l30-2v33l-30 -3Z', purple, ink, 2);
        for (let i = -12; i < 12; i += 4) line(c, 'M' + i + ' -14l1 29', i % 8 === 0 ? cream : ink, 1.4);
        box(c, -24, -18, 10, 36, 2, red, ink, 2);
        box(c, 11, -21, 12, 42, 2, teal, ink, 2);
        for (let i = -14; i <= 10; i += 6) box(c, 14, i, 7, 5, 0.7, cream, ink, 0.7);
        for (let i = -10; i < 12; i += 7) rivet(c, -19, i, 1.7);
      });
    },
    ticketRoll(c) {
      path(c, 'M-15 -11Q-5 -27 9 -18Q16 -12 12 -1L24 10L18 12L20 16L1 24Q-7 17 -11 9Z', gold, ink, 2);
      path(c, 'M-13 8Q-6 -2 4 -7Q4 6 11 10L-1 17Z', red, ink, 1.3);
      oval(c, -10, -3, 11, 15, rose, ink, 2, 0.28);
      oval(c, -10, -3, 6.5, 10, null, ink, 1, 0.28);
      oval(c, -10, -3, 3, 5, cream, ink, 1, 0.28);
      line(c, 'M0 15l4 -2m2 -1l3 -2m2 -1l3 -2', ink, 1);
      star(c, 12, 12, 3.8, cream, ink, 0.8);
    },
    apple(c) {
      stick(c, 'M0 -7l8 -20', wood, 3.6);
      path(c, 'M4 -15Q3 -28 -12 -22Q-8 -13 4 -15Z', mint, ink, 1.5);
      path(
        c,
        'M0 -11Q-20 -21 -21 0Q-20 17 -9 21Q-5 23 0 20Q10 26 17 13Q28 -6 14 -13Q7 -17 0 -11Z',
        enamel(c,-16,-15,18,20,[[0,'#ffb77e'],[.22,'#f47754'],[.48,'#ca3651'],[.76,'#963048'],[1,'#552b46']]),
        ink,
        2.3,
      );
      line(c, 'M-15 0q-1 -10 7 -10', cream, 3);
      line(c, 'M7 16q6 -2 9 -11', '#a6453e', 3);
      oval(c, -12, 7, 1.5, 2, rose, null);
      path(c,'M-18 4q8 9 21 4q9-3 15-11q-3 12-11 16q-15 5-23-3Z','#8e304b66',null);
      line(c,'M1 -10q6-3 10-2M-8 -21l9 4','#ffdc9d',1.1);
      for(const [x,y,r] of [[11,3,1.1],[14,0,.8],[-7,13,.7],[2,16,.55]]) oval(c,x,y,r,r,'#ffd08b',null);
    },
    hat(c) {
      local(c, 0, 0, 1, -0.2, () => {
        oval(c, 0, 13, 26, 9, purple, ink, 2.3);
        path(c, 'M-16 -18Q1 -23 17 -18L13 11Q0 18 -13 11Z', '#536b78', ink, 2.4);
        path(c, 'M-14 2q15 6 28 -1l-1 9q-13 6 -26 1Z', red, ink, 1.1);
        oval(c, 0.5, -18, 16.7, 5, blue, ink, 1.5);
        star(c, 6, 7, 4, gold, ink, 0.9);
        line(c, 'M-10 -12l2 11', cream, 1.4);
      });
    },
    baton(c) {
      stick(c, 'M-19 22L16 -18', cream, 3.8);
      stick(c, 'M-20 23l9 -11', red, 6);
      star(c, 15, -16, 10, gold, ink, 1.7, 5, 0.5);
      star(c, 15, -16, 4, cream, null, 1, 5, 0.5);
      line(c, 'M2 -20l1 -5M23 -4l4 1M-2 -13l-5 -2', teal, 2);
    },
    mirror(c) {
      local(c, 0, -2, 1, 0.21, () => {
        stick(c, 'M0 10v16', wood, 5);
        path(c, 'M0 -25l18 21L0 19L-18 -4Z', gold, ink, 2.1);
        path(c, 'M0 -20l13 16L0 13L-13 -4Z', teal, ink, 1.4);
        path(c, 'M0 -17l5 6L-6 4l-5 -8ZM7 -8l2 3L-2 8Z', '#d6e5ce', null);
        rivet(c, 0, 19, 2.6);
      });
    },
    megaphone(c) {
      path(c, 'M-7 2l7 2-5 18-7-1Z', wood, ink, 2);
      path(c, 'M-22 -1Q-5 -6 12 -20L23 9Q0 8 -17 15Z', gold, ink, 2.4);
      path(c, 'M-15 -2l7 -3 5 14-8 2Z', red, ink, 1.2);
      oval(c, 17, -6, 7, 17, red, ink, 2, -0.34);
      oval(c, 17, -6, 3.8, 12, '#814e40', ink, 1, -0.34);
      line(c, 'M-4 -4l12 -9', cream, 2);
      line(c, 'M23 -21l3 -3m0 9l4 -1', wood, 1.8);
    },
    shuttle(c) {
      for (const [x, y, r, col] of [
        [-7, -3, -0.47, teal],
        [8, -5, 0.46, red],
        [1, -7, 0.09, mint],
      ])
        local(c, x, y, 1, r, () => {
          path(c, 'M0 15Q-14 -4 -3 -20Q8 -18 6 -8Q11 -2 0 15Z', col, ink, 1.6);
          line(c, 'M0 11L-1 -15m1 15l5 -6m-5 2l-4 -5', ink, 1);
        });
      oval(c, 0, 14, 10, 5, gold, ink, 1.6);
      oval(c, 0, 18, 12, 5, red, ink, 1.7);
      line(c, 'M-7 17q5 2 12 1', cream, 1);
    },
    gift(c) {
      path(c, 'M-19 4l20-5 18 5-2 17-17 5-18-6Z', purple, ink, 2);
      path(c, 'M-1 7l18-5v18L0 25Z', '#766a92', ink, 1.2);
      path(c, 'M-12 5l6 1v17l-6-2ZM5 7l6-2v17l-6 2Z', gold, ink, 0.8);
      line(c, 'M0 1q16 -4 0 -6t0 -6q14 -3 0 -6', ink, 2.4);
      local(c, -3, -19, 1, -0.28, () => {
        box(c, -18, -3, 36, 8, 1, rose, ink, 1.8);
        box(c, -3, -3, 6, 8, 0, gold, ink, 1);
        path(c, 'M0 -4q-15 0 -11 -7q6 -5 11 7q6 -14 12 -8q4 5 -12 8Z', red, ink, 1.3);
      });
    },
    crook(c) {
      stick(c, 'M-11 23L2 -13Q6 -28 18 -23Q29 -15 17 -6', wood, 5);
      line(c, 'M-10 21L4 -14Q8 -23 15 -21', gold, 1.3);
      path(c, 'M-1 1l8 -3 5 7-7-2-4 4Z', teal, ink, 1.3);
      line(c, 'M-11 19l5 2m-3 -6l4 2', ink, 1.2);
    },
    bulbs(c) {
      line(c, 'M-26 -15Q0 6 26 -14', ink, 2.5);
      for (const [x, y, col] of [
        [-16, -8, red],
        [0, -3, gold],
        [16, -8, teal],
      ]) {
        line(c, 'M' + x + ' ' + y + 'v5', ink, 1.8);
        box(c, x - 3, y + 4, 6, 5, 1, wood, ink, 1);
        path(c, 'M' + (x - 3) + ' ' + (y + 9) + 'q-8 9 3 15q11 -6 3 -15Z', col, ink, 1.6);
        line(c, 'M' + (x - 3) + ' ' + (y + 15) + 'l1 -3', cream, 1.3);
      }
    },
    carousel(c) {
      stick(c, 'M0 -26v50', gold, 3);
      path(
        c,
        'M-17 -3q8 -8 18 -2l5 -11 5 -4 2 -6 3 6 6 4-1 6-8 -1-4 14-6 2-8 13-5-2 5-11-8 1-7 8-4-3 7-11q-7 0 -9 5q-3 -14 9 -14Z',
        cream,
        ink,
        1.9,
      );
      path(c, 'M3 -12l6-9 4-1-3 8-3 7-5 2ZM-12 -3l15-1-3 8-10-1Z', red, ink, 1.2);
      rivet(c, -4, 0, 1.8);
      oval(c, 16, -15, 1.3, 1.4, ink, null);
      line(c, 'M-11 24q12 3 23 -1', wood, 2.6);
    },
    fan(c) {
      path(c, 'M-25 -6Q-21 -19 -11 -18Q-4 -27 4 -21Q15 -24 19 -14Q25 -14 27 -7L0 23Z', rose, ink, 2.3);
      path(c, 'M-23 -7q25 -17 47 0L0 20Z', red, ink, 1.2);
      for (const [x, y] of [
        [-23, -7],
        [-13, -14],
        [-3, -18],
        [9, -18],
        [18, -12],
        [25, -7],
      ])
        line(c, 'M0 22L' + x + ' ' + y, wood, 1.4);
      star(c, 1, -9, 4, gold, null);
      rivet(c, 0, 20, 2.6);
    },
    glider(c) {
      path(c, 'M-26 -5l51-17-15 45-12-13-11 8 2-15Z', cream, ink, 2.2);
      path(c, 'M-11 3L25 -22L-2 10l-11 8Z', teal, ink, 1.4);
      path(c, 'M-2 10l27-32-16 43Z', '#dec68b', ink, 1.3);
      path(c, 'M-21 -5L15 -17L-14 -3Z', red, null);
      star(c, 7, 6, 3, red, null);
    },
    tea(c) {
      oval(c, 0, 17, 23, 5, mint, ink, 1.6);
      oval(c, 17, -4, 9, 9, cream, ink, 2);
      oval(c, 18, -4, 5, 5, teal, ink, 1);
      path(c, 'M-21 -10Q-19 14 -4 16Q12 19 16 -10Z', cream, ink, 2.2);
      oval(c, -2, -10, 19, 6, mint, ink, 1.8);
      oval(c, -2, -9, 15, 3.4, wood, ink, 1);
      star(c, -4, 4, 6, blue, ink, 0.8, 5, 0.5);
      line(c, 'M-9 -18q-5 -4 0 -8m8 8q-3 -4 0 -6', wood, 1.6);
    },
    ribbon(c) {
      path(c, 'M-6 7Q10 9 16 18Q22 25 28 15Q25 30 13 23L0 15l-6 1Z', rose, ink, 1.5);
      local(c, -3, -3, 1, 0.65, () => {
        box(c, -15, -16, 30, 33, 5, red, ink, 2.2);
        for (let y = -11; y < 15; y += 5) line(c, 'M-13 ' + y + 'q10 5 26 -1', rose, 1.4);
        oval(c, 0, 16, 18, 5, wood, ink, 1.7);
        oval(c, 0, -16, 18, 6, gold, ink, 1.8);
        oval(c, 0, -16, 4, 2, wood, ink, 1);
      });
    },
    fork(c) {
      local(c, 0, 0, 1, 0.42, () => {
        path(
          c,
          'M-14 -23h6v20q0 9 8 9t8-9v-20h6v21q0 12 -10 14v11h-8V12Q-14 10 -14 -2Z',
          '#98b3c2',
          ink,
          2.2,
        );
        line(c, 'M-11 -19v17M11 -19v17', cream, 1.2);
        box(c, -5, 15, 10, 11, 2, wood, ink, 1.5);
      });
      line(c, 'M17 -19l4 -3m-23 -5l-1 -3', teal, 1.7);
    },
    bell(c) {
      local(c, 0, 0, 1, 0.22, () => {
        oval(c, 0, -20, 5, 6, null, ink, 2.4);
        oval(c, 0, 16, 5, 6, wood, ink, 1.8);
        path(
          c,
          'M-20 11Q-12 6 -13 -4Q-13 -17 0 -18Q13 -17 13 -4Q13 7 20 11L20 14Q1 23 -20 14Z',
          gold,
          ink,
          2.3,
        );
        oval(c, 0, 13, 20, 5.5, wood, ink, 1.5);
        line(c, 'M-8 -3q0 -9 6 -10', cream, 2.3);
        path(c, 'M-12 -17q-5 -11 2 -9l10 7q10 -11 15 -5q4 8 -14 7Z', red, ink, 1.3);
      });
    },
    umbrella(c) {
      local(c, 0, 0, 1, 0.24, () => {
        stick(c, 'M0 -17v33q0 11 -8 8q-4 -1 -3 -6', wood, 2.8);
        path(
          c,
          'M-26 1Q-22 -17 0 -21Q21 -20 26 0Q18 -4 13 4Q4 -2 0 5Q-7 -3 -13 4Q-20 -3 -26 1Z',
          rose,
          ink,
          2,
        );
        path(c, 'M-13 4Q-13 -13 0 -21Q8 -13 13 4Q4 -2 0 5Q-7 -3 -13 4Z', red, ink, 1.2);
        line(c, 'M0 -20V4', cream, 1);
        rivet(c, 0, -21, 2);
      });
    },
  });
})();
