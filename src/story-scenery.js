'use strict';
window.StoryScenery = (() => {
  const { path, line, poly, oval, box, star, local, label, brass, enamel, ink, cream, gold } = Art;
  const colors = {
    film: { floor: '#424454', dark: '#272c3e', mid: '#566070', edge: '#8d8994', accent: '#85b6bd', lamp: '#ecbc88' },
    popcorn: { floor: '#755346', dark: '#402f36', mid: '#98694e', edge: '#bf9470', accent: '#d88353', lamp: '#ffcf75' },
    puppet: { floor: '#684752', dark: '#342836', mid: '#80535b', edge: '#ad8182', accent: '#bd5867', lamp: '#eabb8d' },
    duck: { floor: '#536666', dark: '#243b4a', mid: '#72837b', edge: '#a7aa92', accent: '#65a5a1', lamp: '#f3cd89' },
    roulette: { floor: '#365d54', dark: '#263e3f', mid: '#426d60', edge: '#8a9680', accent: '#c89b58', lamp: '#ffe1a0' },
    finale: { floor: '#51434f', dark: '#302936', mid: '#71545e', edge: '#ab8984', accent: '#cf9b64', lamp: '#ffdaa0' },
  };
  const red = '#ac4e5c',
    teal = '#4d8888',
    navy = '#394959',
    plum = '#695268';
  const texture = (c, x, y, w, h, stops) => enamel(c, x, y, x + w, y + h, stops);
  const cloth = (c, col) =>
    texture(c, -30, -80, 62, 77, [
      [0, '#e3b185'],
      [0.26, col],
      [0.73, col],
      [1, '#493447'],
    ]);
  function lettering(c, txt, x, y, size, fill) {
    label(c, txt, x, y, size, fill, null, 'Microsoft YaHei, sans-serif');
  }
  function rim(c, d, col, width = 3) {
    line(c, d, ink, width + 2.3);
    line(c, d, col, width);
  }
  function bulb(c, x, y, r = 1.9) {
    oval(c, x, y, r * 1.65, r * 1.65, '#ffd69529', null);
    oval(c, x, y, r, r, '#ffe3a2', '#876857', 0.55);
  }
  function lamp(c, x, y, col, r = 30) {
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, col);
    glow.addColorStop(1, '#ffcf9200');
    oval(c, x, y, r, r, glow, null);
  }
  function wheel(c, x, y, r) {
    oval(c, x, y, r, r, navy, ink, 1.6);
    oval(c, x, y, r * 0.73, r * 0.73, '#a58362', gold, 1);
    for (let i = 0; i < 6; i++) local(c, x, y, r / 12, (i * Math.PI) / 3, () => line(c, 'M0 -8v5', cream, 1.2));
    oval(c, x, y, r * 0.27, r * 0.27, gold, ink, 1);
  }
  function photo(c, x, y, s, a = 0, portrait = true) {
    local(c, x, y, s, a, () => {
      box(c, -12, -18, 24, 34, 0.9, '#dfceb2', ink, 1.2);
      box(c, -10, -16, 20, 24, 0.6, portrait ? '#87979b' : '#6b5e72', ink, 0.55);
      if (portrait) {
        oval(c, 0, -9, 4.6, 5.2, '#485566', null);
        path(c, 'M-8 8q0-12 8-12q8 1 9 12Z', '#4a5863', null);
        path(c, 'M-4 -3l4 4 4-4-2 7h-3Z', '#c8bba8', null);
      } else {
        line(c, 'M-7 3l6-7 5 5 3-2', '#cec4b0', 1.2);
        oval(c, 4, -10, 2, 2, cream, null);
      }
      line(c, 'M-7 12h11', '#8e8581', 1.1);
    });
  }
  function badge(c, area, x, y, s) {
    local(c, x, y, s, 0, () => {
      if (area === 'film') {
        oval(c, 0, 0, 13, 13, navy, gold, 1.4);
        for (let i = 0; i < 5; i++) local(c, 0, 0, 1, i * Math.PI * 0.4, () => oval(c, 0, -7.4, 3.4, 3.4, cream, null));
      } else if (area === 'popcorn') {
        path(c, 'M-12 -4q-3-7 4-8q1-8 8-4q8-5 10 3q8 2 3 10l-3 13-17 1Z', cream, ink, 1.3);
        path(c, 'M-12-5q10 3 24 0l-3 16-18 1Z', red, ink, 1);
        line(c, 'M-6-3l1 11m7-11v11', cream, 2);
      } else if (area === 'puppet') {
        Art.glove(c, -1, -1, 1, -0.2);
        line(c, 'M-6 -8l-1-9m11 8 2-9', gold, 1);
      } else if (area === 'duck') {
        path(c, 'M-15 1q8 5 14-2q4 0 6-6q-3-7 4-9q9-2 9 5l4 2-5 3q-2 10-8 12q-17 5-24-5Z', gold, ink, 1.6);
        oval(c, 11, -10, 1.3, 1.3, ink, null);
      } else if (area === 'roulette') {
        oval(c, 0, 0, 13, 13, red, ink, 1.6);
        oval(c, 0, 0, 9, 9, navy, gold, 1.2);
        star(c, 0, 0, 7.5, gold, null);
        oval(c, -8, -8, 2.2, 2.2, cream, null);
      } else {
        path(c, 'M-12 -3q12 0 21-11l5 26q-10-8-22-5Z', gold, ink, 1.4);
        oval(c, 10, 0, 4, 13, red, ink, 1, -0.2);
      }
    });
  }
  function portal(c, area, isExit) {
    const p = colors[area];
    oval(c, 0, 0, 46, 9, '#17233265', null);
    for (const side of [-1, 1])
      local(c, side * 32, 0, 1, 0, () => {
        box(c, -5, -56, 10, 54, 2, navy, ink, 1.8);
        line(c, 'M-2 -51v45', gold, 1.3);
        box(c, -7, -6, 14, 7, 1.5, '#a88565', ink, 1.3);
        bulb(c, 0, -49, 2.3);
      });
    path(c, 'M-42-53l3-13 20-3L-9-78H9l10 9 20 3 4 13-13 7-14-5-32 1-15 4Z', cloth(c, p.accent), ink, 2);
    line(c, 'M-38-61l21-5 10-8H8l10 8 19 4', gold, 1.4);
    box(c, -25, -61, 50, 12, 2, '#263945', gold, 0.9);
    lettering(
      c,
      isExit
        ? '返回广场'
        : { film: '取相吊舱', popcorn: '卸豆货梯', puppet: '剧务侧门', duck: '夜港浮桥', roulette: '黄铜检修门' }[area],
      0,
      -55,
      8.4,
      cream,
    );
    badge(c, area, 0, -72, 0.55);
    for (const side of [-1, 1]) {
      bulb(c, side * 34, -61);
      bulb(c, side * 22, -65, 1.4);
    }
    path(c, 'M-23 -3l20-6 20 5-15 8Z', '#e7c58f36', null);
    line(c, isExit ? 'M-7 -3l7 4 7-4' : 'M-7 1l7-4 7 4', cream, 1.8);
  }
  function lever(c) {
    path(c, 'M-34-7l21-11 40 3 11 10-15 8-45-2Z', navy, ink, 2);
    path(c, 'M-26-9v-35l8-9h38l8 10v34l-9 4-36-1Z', cloth(c, red), ink, 2.3);
    path(c, 'M-23-43l6-6h33l7 6-4 13h-39Z', '#364651', gold, 1.45);
    for (const x of [-12, 0, 12]) {
      box(c, x - 4.4, -42, 9, 10, 1.3, '#574e54', ink, 0.85);
      line(c, 'M' + (x - 2) + ' -37h4', '#bdaba4', 1);
    }
    box(c, -17, -22, 37, 9, 1.4, cream, '#915f52', 0.9);
    lettering(c, '头奖报幕亭', 1, -17.4, 6.3, ink);
    oval(c, 25, -24, 5, 5, navy, gold, 1);
    path(c, 'M-31 -47q-5-9-14-12l6-2-2-6 17 13ZM24-47l15-15 1 7 6-1-14 11Z', gold, ink, 1.2);
    badge(c, 'finale', 0, -57, 0.6);
  }
  function screen(c) {
    for (const x of [-70, 69]) {
      rim(c, 'M' + x + ' 0v-104', gold, 4);
      box(c, x - 8, -4, 16, 5, 1, navy, ink, 1);
    }
    path(c, 'M-79-107l10-8 140 3 8 8-3 63-154 1Z', navy, ink, 2.2);
    path(
      c,
      'M-72-103l143 1-2 55-139 1Z',
      texture(c, -65, -102, 129, 57, [
        [0, '#c4d1c6'],
        [0.5, '#9babb4'],
        [1, '#7e819b'],
      ]),
      gold,
      1.4,
    );
    for (let i = 0; i < 3; i++) photo(c, -34 + i * 34, -73, 0.81, (i - 1) * 0.07, i !== 1);
    line(c, 'M-76-44h152', cream, 2.4);
    line(c, 'M-54-35l54 15 55-17', '#b79c85', 1.3);
    box(c, -8, -10, 18, 10, 1, navy, ink, 1.2);
    path(c, 'M-11-11h25l-3-13-20 1Z', '#9e7b69', ink, 1.4);
    line(c, 'M-7-12v-13m17 13v-13', gold, 1.2);
  }
  function dryRack(c) {
    for (const x of [-45, 44]) {
      box(c, x - 2, -68, 5, 68, 1, navy, ink, 1);
      line(c, 'M' + (x - 6) + ' 0h13', gold, 2);
    }
    for (const y of [-53, -29]) {
      line(c, `M-46 ${y}q44 8 90 0`, '#d6b591', 1.6);
      for (let i = 0; i < 4; i++) {
        const x = -33 + i * 22;
        photo(c, x, y + 8 + (i % 2) * 2, 0.57, i % 2 ? 0.09 : -0.08, i % 3 !== 0);
        box(c, x - 1, y - 2, 2.4, 4, 0, gold, ink, 0.65);
      }
    }
  }
  function projector(c) {
    rim(c, 'M-6-37l-19 37m18-35 8 34m-6-32 23 28', navy, 3.4);
    box(c, -23, -66, 43, 29, 3, cloth(c, '#788394'), ink, 1.8);
    for (const x of [-15, 5]) {
      oval(c, x, -75, 12, 12, brass(c, x - 12, -86, 24, 24), ink, 1.6);
      for (let i = 0; i < 5; i++) local(c, x, -75, 1, Math.PI * 0.4 * i, () => oval(c, 0, -6, 2.6, 2.6, navy, ink, 0.65));
    }
    path(c, 'M17-61l16-5 6 2v17l-5 2-17-6Z', navy, ink, 1.7);
    oval(c, 36, -56, 4.1, 9, gold, ink, 1.1);
    oval(c, 37, -56, 2.2, 5.4, '#cbe0d7', null);
    for (let j = 0; j < 4; j++) line(c, `M${-17 + j * 4} -59v10`, '#393a4d', 1.7);
    line(c, 'M-18 -37q-14 19-9 25q8 5 5 9', '#988a87', 1.7);
    box(c, -12, -45, 18, 5, 1, cream, ink, 0.7);
  }
  function pressureGauge(c) {
    path(c, 'M-13-2l7-14-3-35 8-6 7 5-1 37 8 12Z', brass(c, -12, -50, 23, 45), ink, 1.8);
    rim(c, 'M-5-30l-18 3v10m27-29 19-4v-24', teal, 4.3);
    wheel(c, -22, -18, 7);
    oval(c, -1, -58, 19, 20, navy, ink, 2);
    oval(c, -1, -58, 15, 16, cream, gold, 1.3);
    for (let i = 0; i < 7; i++) local(c, -1, -58, 1, -1.8 + i * 0.6, () => line(c, 'M0-13v3', i > 4 ? red : navy, 1.4));
    line(c, 'M-1 -58l8-8', red, 2.2);
    oval(c, -1, -58, 2.3, 2.3, navy, ink, 0.8);
    box(c, 14, -80, 17, 10, 2, red, ink, 1.2);
    lettering(c, '汽', 23, -75, 7, cream);
  }
  function flyTower(c) {
    for (const x of [-25, 23]) {
      rim(c, `M${x} -1v-99`, navy, 4.2);
      box(c, x - 6, -5, 12, 6, 1.1, '#987f6e', ink, 1.2);
    }
    rim(c, 'M-32 -98h63', gold, 4);
    wheel(c, -18, -98, 7);
    wheel(c, 14, -98, 7);
    line(c, 'M-18 -97v44m33-44v50m-37-5q13 8 38 2', '#d5b88f', 1.25);
    path(c, 'M-25-52l14-9 9 9 11-14 15 13-2 6-9 1-1 18-8-5-5 6-4-11-11-6Z', cloth(c, '#698787'), ink, 1.5);
    line(c, 'M-17 -49l13 5 10-10m-5 13 1 8', cream, 1);
    for (const x of [-9, 8]) {
      line(c, `M${x} -94v17`, '#b99b7f', 1);
      box(c, x - 2, -78, 4, 9, 1, plum, gold, 0.7);
    }
  }
  function cutout(c) {
    path(c, 'M-25-2l20-8 33 4 3 5-24 5-30-3Z', navy, ink, 1.2);
    path(c, 'M-13-3l3-48 7-13 2-15 7-2 8 11 4 1 3 22 11 8-4 5-12-3 3 34Z', cloth(c, '#727c91'), ink, 1.8);
    oval(c, 5, -61, 7, 9, '#293644', cream, 1);
    path(c, 'M-11 -46l13 9 12-11-9 19-5-4-6 5Z', red, ink, 1.1);
    line(c, 'M-9-4l2-34', cream, 0.9);
  }
  function kettle(c) {
    for (const x of [-38, 32]) {
      box(c, x, -17, 9, 19, 2, navy, ink, 1.5);
      box(c, x - 3, -3, 15, 5, 1, navy, ink, 1);
    }
    path(c, 'M-62-48Q-60-10-11-7Q35 0 58-41L54-53Z', brass(c, -53, -48, 101, 45), ink, 2.4);
    oval(c, -2, -48, 60, 18, navy, ink, 2);
    oval(c, -2, -49, 55, 13, '#ae6549', gold, 1.2);
    for (const [x, y, r] of [
      [-22, -48, 5],
      [-11, -51, 3],
      [17, -47, 7],
      [3, -53, 3],
    ])
      oval(c, x, y, r, r * 0.6, '#e5a768', '#ab7256', 0.8);
    rim(c, 'M-57-40q-20 1-17-15q1-8 13-5m118 19q15-2 14-14q-1-9-12-6', gold, 3.2);
    rim(c, 'M-29-52l24-36', gold, 3.3);
    for (const x of [-23, 5, 29]) line(c, `M${x} -59q-6-7 2-16t1-13`, '#ebc39188', 2.4);
    line(c, 'M-48-36q10 17 28 17', cream, 1.5);
  }
  function hopper(c) {
    for (const x of [-22, 20]) {
      rim(c, 'M' + x + ' -2v-46', navy, 4);
      line(c, 'M' + (x - 3) + ' 0h10', gold, 1.4);
    }
    path(c, 'M-36-73l70-1-7 29-20 16-1 13-13 3-1-19-22-13Z', brass(c, -34, -72, 69, 60), ink, 1.8);
    oval(c, -1, -73, 35, 10, '#6e4840', ink, 1.5);
    for (let i = 0; i < 12; i++) {
      const x = (i % 6) * 9 - 23,
        y = -72 - (i > 5 ? 5 : 0) + Math.cos(i * 2) * 2;
      oval(c, x, y, 4.8, 3.7, '#dab071', '#916c4e', 0.75);
    }
    box(c, -16, -56, 28, 12, 1.5, red, ink, 1);
    lettering(c, '原豆', -2, -50, 7.4, cream);
    wheel(c, 11, -28, 6);
  }
  function packer(c) {
    box(c, -40, -19, 82, 18, 3, teal, ink, 1.7);
    path(c, 'M-46-22l13-10 67-1 12 9-8 6h-76Z', brass(c, -42, -33, 88, 15), ink, 1.5);
    for (let i = 0; i < 3; i++)
      local(c, -21 + i * 22, -35, 1, i * 0.08 - 0.08, () => {
        path(c, 'M-9-8h18l-3 14-12 1Z', red, ink, 1.2);
        line(c, 'M-4-7l1 11m7-11-1 11', cream, 1.6);
        oval(c, 0, -8, 9, 2.6, gold, ink, 0.7);
      });
    line(c, 'M-30-10h59', gold, 1.1);
    for (const x of [-31, 31]) box(c, x, -2, 5, 5, 1, navy, ink, 0.9);
  }
  function seats(c) {
    for (const x of [-25, 24]) {
      box(c, x - 3, -16, 6, 17, 1, navy, ink, 1);
      line(c, 'M' + (x - 6) + ' 0h13', gold, 1.5);
    }
    for (const x of [-32, 0, 32]) {
      path(c, `M${x - 13}-32q2-9 13-10q13 0 15 10l-3 14-22 1Z`, cloth(c, red), ink, 1.8);
      line(c, `M${x - 8}-32q8-8 17-2`, '#edb08a', 1);
      path(c, `M${x - 12}-16l22-1 4 6-28 1Z`, '#b16368', ink, 1.25);
    }
  }
  function stageCase(c) {
    box(c, -30, -39, 61, 37, 3, cloth(c, '#745b6c'), ink, 1.7);
    for (const x of [-21, 17]) box(c, x, -38, 5, 35, 0, gold, ink, 0.8);
    line(c, 'M-28-24h57', ink, 2);
    box(c, -4, -27, 8, 6, 1, cream, ink, 1);
    local(c, 2, -42, 0.76, -0.26, () => {
      rim(c, 'M-19 0l37-11m-25-6 14 22', gold, 3.4);
      line(c, 'M-17-1l4 9m29-15-2 11', '#ccb6a4', 1);
    });
  }
  function curtain(c) {
    for (const x of [-77, 75]) {
      box(c, x - 3, -97, 6, 95, 1, navy, ink, 1.5);
      box(c, x - 7, -3, 14, 5, 1, gold, ink, 1);
    }
    path(c, 'M-81-102q87-14 163 0l-1 14-160 1Z', brass(c, -75, -110, 148, 21), ink, 2.2);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      path(c, 'M-80-97h69q-9 31-44 50l10 42-34 5Z', cloth(c, red), ink, 1.9);
      line(c, 'M-71-90q7 24 15 38m-3-35q4 15 0 27m10-23-9 23M-75-5l12-36', '#e59584', 1.6);
      line(c, 'M-73-48l17 3m-7 0 3 10', gold, 2.2);
      c.restore();
    }
    path(c, 'M-78-99q21 20 44 12q29 19 56 0q35 9 57-13Z', red, ink, 1.3);
    line(c, 'M-68-93q17 13 32 6q36 17 57 0q29 9 47-6', gold, 1.2);
    badge(c, 'puppet', 0, -100, 0.72);
  }
  function jackets(c) {
    for (const x of [-36, 33]) rim(c, 'M' + x + ' 0v-56', navy, 3.5);
    rim(c, 'M-40-55h80', gold, 3);
    for (const x of [-23, 1, 24])
      local(c, x, -32, 0.72, 0, () => {
        line(c, 'M-2-24q0-7 5-5l-3 6', cream, 1);
        path(c, 'M-13-19l7-3 6 10 6-10 7 3 4 28-13 3-4-9-4 9-13-2Z', '#d78457', ink, 1.6);
        line(c, 'M-13-3h10m6 0h10m-26 6h9m7 0h10', cream, 2);
      });
  }
  function buoy(c) {
    oval(c, 0, -2, 21, 5, '#313f4e', ink, 1);
    path(c, 'M-17-4q1-15 11-21l3-23h6l4 23q12 9 13 21Z', cream, ink, 1.7);
    path(c, 'M-10-19q10 3 21-1l5 8-30 1Z', red, ink, 0.8);
    line(c, 'M1-48v-17', gold, 1.6);
    path(c, 'M2-64l15 4-6 4 4 2-13 1Z', teal, ink, 0.9);
  }
  function lighthouse(c) {
    path(c, 'M-32 0l8-55 8-40h30l10 42 9 53Z', paintStone(c), ink, 2);
    path(c, 'M-23-54l42-18 4 22-49 21Z', red, ink, 1.1);
    path(c, 'M-18-81l32-11 4 12-38 17Z', teal, ink, 1);
    box(c, -27, -100, 53, 8, 2, navy, ink, 1.6);
    path(c, 'M-19-101v-18l19-11 19 11v18Z', brass(c, -18, -123, 37, 25), ink, 1.5);
    box(c, -12, -118, 24, 16, 2, '#ffdc93', ink, 1.2);
    line(c, 'M0-118v16', navy, 1.9);
    path(c, 'M-28-118l12-6 15-13 15 13 12 7-26 3Z', red, ink, 1.5);
    lamp(c, 1, -109, '#f9d08477', 19);
    path(c, 'M-8-2v-14q8-9 16 0v14Z', navy, ink, 1.2);
    oval(c, 0, -35, 6, 6, '#678c93', gold, 1.3);
  }
  function paintStone(c) {
    return texture(c, -24, -87, 48, 85, [
      [0, '#e9d2a5'],
      [0.52, '#c4bda6'],
      [1, '#818c91'],
    ]);
  }
  function bank(c) {
    path(c, 'M-47-49l12-8h68l11 7v47l-10 6-78-3Z', cloth(c, teal), ink, 1.8);
    for (let i = 0; i < 4; i++) {
      const x = -37 + i * 19;
      box(c, x, -43, 17, 30, 1.5, navy, gold, 1);
      for (let j = 0; j < 3; j++) {
        const y = -19 - j * 4;
        oval(c, x + 8, y, 6.5, 2.8, j % 2 ? red : '#75b399', ink, 0.7);
      }
      box(c, x + 3, -9, 11, 5, 1, '#dfc38d', ink, 0.55);
    }
  }
  function bowl(c) {
    path(c, 'M-69-32q0 26 64 28q64 1 71-30Z', brass(c, -65, -32, 128, 30), ink, 2);
    oval(c, -1, -34, 68, 25, navy, gold, 2);
    local(c, -1, -34, 1, 0, () => {
      c.scale(1, 0.36);
      for (let i = 0; i < 20; i++)
        local(c, 0, 0, 1, (i * Math.PI) / 10, () => path(c, 'M-8-62l17 .2-4 25-9 1Z', i % 2 ? red : teal, cream, 0.95));
      oval(c, 0, 0, 34, 34, brass(c, -34, -31, 65, 62), ink, 1.6);
    });
    rim(c, 'M0-34v-18', gold, 3);
    star(c, 0, -52, 7.4, gold, ink, 1.3);
    oval(c, 37, -47, 5, 4.2, cream, ink, 1);
  }
  function marquee(c) {
    curtain(c);
    path(c, 'M-47-70l8-14h80l8 14-1 30h-94Z', navy, gold, 2);
    for (const x of [-27, 0, 27]) {
      box(c, x - 10, -70, 21, 24, 2, cream, ink, 1.5);
      label(c, '7', x, -57, 21, red, null, 'Georgia');
    }
    for (let i = 0; i < 10; i++) bulb(c, -40 + i * 9, -78, 1.6);
    badge(c, 'finale', 0, -108, 0.81);
  }
  const furniture = {
    screen: [screen, 73, 13, 115],
    dryRack: [dryRack, 40, 7, 69],
    cutout: [cutout, 18, 7, 83],
    projector: [projector, 16, 8, 89],
    pressureGauge: [pressureGauge, 14, 9, 82],
    flyTower: [flyTower, 26, 7, 107],
    kettle: [kettle, 54, 14, 91],
    hopper: [hopper, 29, 12, 87],
    packer: [packer, 37, 10, 48],
    curtain: [curtain, 0, 0, 110],
    seats: [seats, 45, 9, 45],
    stageCase: [stageCase, 27, 10, 62],
    jackets: [jackets, 34, 7, 61],
    buoy: [buoy, 14, 6, 66],
    lighthouse: [lighthouse, 24, 11, 140],
    bank: [bank, 41, 11, 60],
    bowl: [bowl, 59, 17, 65],
    marquee: [marquee, 0, 0, 122],
    lever: [lever, 0, 0, 72],
    portal: [portal, 0, 0, 83],
  };
  // Offsets follow the same three checkpoints the encounter director uses. The object at
  // the head of each stage sits beyond the fight, leaving a clear line through the apron.
  const dressing = {
    film: [
      [0, 'cutout', -108, 25, 1],
      [0, 'cutout', 108, 25, 0.87],
      [0, 'cutout', -172, -42, 0.84],
      [0, 'cutout', 177, -43, 0.9],
      [1, 'dryRack', -92, -26, 1.05],
      [1, 'dryRack', 86, -82, 0.89],
      [1, 'dryRack', -107, 80, 0.82],
      [2, 'projector', 107, 27, 1.12],
      [2, 'dryRack', 122, -80, 0.82],
      [3, 'screen', 0, -78, 1.22],
    ],
    popcorn: [
      [0, 'hopper', -116, -28, 0.94],
      [0, 'hopper', 113, -39, 1.06],
      [0, 'packer', 174, 53, 0.9],
      [1, 'packer', -108, -15, 1.13],
      [1, 'hopper', -72, 96, 0.78],
      [1, 'packer', 75, -89, 0.8],
      [2, 'kettle', 104, -14, 0.84],
      [2, 'pressureGauge', 102, 85, 1.04],
      [3, 'kettle', 12, -74, 1.38],
      [3, 'hopper', -131, -77, 0.85],
    ],
    puppet: [
      [0, 'stageCase', -110, -7, 1.12],
      [0, 'stageCase', 104, 35, 0.9],
      [0, 'stageCase', -169, -67, 0.78],
      [1, 'seats', -110, -15, 1.12],
      [1, 'seats', -100, -70, 1],
      [1, 'seats', 21, -91, 0.95],
      [2, 'seats', 91, 78, 0.93],
      [2, 'flyTower', 117, -28, 1.08],
      [3, 'curtain', 0, -77, 1.28],
      [3, 'seats', -110, -44, 0.83],
      [3, 'seats', 117, -45, 0.83],
    ],
    duck: [
      [0, 'jackets', -105, 30, 1.03],
      [0, 'jackets', 171, 40, 0.83],
      [0, 'buoy', 100, -4, 0.85],
      [1, 'buoy', -89, -29, 1.02],
      [1, 'jackets', -126, 82, 0.82],
      [2, 'lighthouse', 111, -53, 1.04],
      [2, 'buoy', 91, 80, 0.77],
      [3, 'lighthouse', -95, -64, 1.22],
      [3, 'buoy', 135, -62, 0.86],
    ],
    roulette: [
      [0, 'bank', -112, 14, 1.01],
      [0, 'bank', 112, 13, 1.01],
      [0, 'bank', 182, -56, 0.78],
      [1, 'bank', -117, 0, 0.91],
      [1, 'bowl', -138, -101, 0.75],
      [2, 'bank', 122, 46, 1],
      [2, 'bowl', 116, -83, 0.83],
      [3, 'bowl', 0, -82, 1.44],
      [3, 'bank', -142, -64, 0.78],
    ],
  };
  const halls = {
    film: [
      [-480, -370],
      [-285, -458],
      [340, -458],
      [514, -306],
      [505, 279],
      [328, 404],
      [-345, 401],
      [-508, 261],
    ],
    popcorn: [
      [-492, -304],
      [-380, -424],
      [332, -424],
      [486, -312],
      [486, 294],
      [375, 392],
      [-374, 392],
      [-490, 299],
    ],
    puppet: [
      [-520, -242],
      [-389, -423],
      [-238, -464],
      [258, -464],
      [388, -421],
      [514, -244],
      [476, 264],
      [267, 402],
      [-258, 402],
      [-474, 272],
    ],
    duck: [
      [-507, -246],
      [-402, -386],
      [-216, -447],
      [330, -445],
      [506, -247],
      [489, 246],
      [325, 401],
      [-298, 408],
      [-478, 289],
    ],
    roulette: [
      [-511, -80],
      [-430, -299],
      [-248, -430],
      [236, -430],
      [446, -290],
      [510, -50],
      [455, 195],
      [300, 357],
      [108, 412],
      [-160, 403],
      [-361, 296],
      [-490, 108],
    ],
    finale: [
      [-452, -273],
      [-309, -405],
      [309, -405],
      [452, -273],
      [452, 215],
      [284, 366],
      [-284, 366],
      [-452, 215],
    ],
  };
  function create(area, park, cx, cy) {
    const props = [],
      solids = [],
      wet = [];
    function add(type, x, y, s = 1, theme = area, exit = false) {
      const [, rx, ry, height] = furniture[type];
      const width = { portal: 44, lever: 45, curtain: 83, marquee: 83 }[type] ?? Math.max(30, rx + 18);
      props.push({ type, x, y, s, theme, exit, prop: true, storyProp: true, height: height * s, width: width * s });
      if (rx > 0) solids.push({ x, y: y - 3 * s, rx: rx * s, ry: ry * s });
    }
    if (area === 'plaza') {
      for (const v of Object.values(park.venues)) add('portal', v.door.x, v.door.y - 3, 0.86, v.id);
      add('lever', park.lever.x, park.lever.y - 8, 1.03, 'finale');
      return { area, props, solids };
    }
    const bounds = halls[area].map(([x, y]) => [cx + x, cy + y]);
    const planes = bounds.map(([x, y], i) => {
      const [bx, by] = bounds[(i + 1) % bounds.length],
        length = Math.hypot(bx - x, by - y);
      return { x, y, nx: (y - by) / length, ny: (bx - x) / length };
    });
    if (area === 'finale') {
      const b = park.bossSpot;
      add('marquee', b.x, b.y - 66, 1.36);
      for (const side of [-1, 1]) {
        add('curtain', b.x + side * 236, b.y - 18, 0.89);
        add('seats', cx + side * 326, cy + 94, 0.94);
        add('seats', cx + side * 306, cy + 154, 0.86);
      }
    } else {
      const v = park.venues[area],
        anchors = [...v.zones, park.bossSpot];
      for (const [zone, type, dx, dy, s] of dressing[area]) add(type, anchors[zone].x + dx, anchors[zone].y + dy, s);
      add('portal', park.exit.x, park.exit.y + 9, 0.92, area, true);
      if (area === 'duck') {
        // Each paper-water basin is a solid island. The plank routes around both
        // basins and the central crossover stay connected in all four directions.
        for (const [dx, dy, rx, ry] of [
          [-138, 55, 74, 42],
          [114, -2, 68, 42],
          [325, 160, 70, 47],
          [-314, -158, 60, 38],
        ]) {
          const basin = { x: cx + dx, y: cy + dy, rx, ry };
          wet.push(basin);
          solids.push(basin);
        }
      }
    }
    props.sort((a, b) => a.y - b.y);
    return { area, props, solids, bounds, planes, wet, cx, cy, park };
  }
  function planks(c, p) {
    const g = document.createElement('canvas');
    g.width = 144;
    g.height = 96;
    const t = g.getContext('2d');
    t.fillStyle = p.dark;
    t.fillRect(0, 0, 144, 96);
    for (let j = -2; j < 9; j++)
      for (let i = -2; i < 4; i++) {
        const x = i * 72 + (j % 2) * 36,
          y = j * 16;
        box(t, x + 1, y + 1, 71, 15, 1, (i + j) % 3 === 0 ? p.mid : p.floor, null);
        line(t, `M${x + 3} ${y + 3}q17 2 36-.5m5 8q9-1 17 0`, p.edge + '64', 0.76);
        oval(t, x + 6, y + 11, 1, 0.75, p.dark, null);
        oval(t, x + 65, y + 5, 1, 0.72, p.dark, null);
      }
    const pattern = c.createPattern(g, 'repeat');
    pattern.setTransform(new DOMMatrix([1, -0.055, 0.18, 0.92, 0, 0]));
    return pattern;
  }
  function stone(c, p, area) {
    const g = document.createElement('canvas');
    g.width = 144;
    g.height = 96;
    const t = g.getContext('2d');
    t.fillStyle = p.floor;
    t.fillRect(0, 0, g.width, g.height);
    if (area === 'roulette') {
      for (let i = 0; i < g.width; i += 4) {
        line(t, `M${i} 0v96`, p.mid + '80', 0.7);
        line(t, `M0 ${i}h144`, p.dark + '80', 0.65);
      }
      for (const [x, y] of [
        [22, 21],
        [86, 69],
      ]) {
        path(t, `M${x} ${y - 4}l3 4-3 4-3-4Z`, null, p.edge + '50', 0.8);
      }
    } else {
      for (let j = 0; j < 4; j++)
        for (let i = -1; i < 4; i++) {
          const x = i * 48 + (j % 2) * 24,
            y = j * 24;
          path(t, `M${x + 2} ${y + 1}h43l2 3v16l-3 3h-41l-2-3v-16Z`, (i + j) % 3 === 0 ? p.mid : p.floor, p.dark, 1.15);
          line(t, `M${x + 4} ${y + 3}h21`, p.edge + '76', 0.85);
          if (area === 'popcorn') {
            line(t, `M${x + 12} ${y + 15}l3-4m3 4 3-4m3 4 3-4`, p.edge + '70', 1.2);
          } else if ((i + j) % 3 === 0) line(t, `M${x + 31} ${y + 2}l-2 6 4 3`, p.dark + '89', 0.8);
        }
    }
    const pattern = c.createPattern(g, 'repeat');
    pattern.setTransform(new DOMMatrix([1, area === 'film' ? -0.11 : 0.06, 0.23, 0.84, 0, 0]));
    return pattern;
  }
  function polygon(points) {
    return new Path2D('M' + points.map((pt) => pt.join(' ')).join('L') + 'Z');
  }
  function pool(c, x, y, rx, ry, color) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#eed29800');
    oval(c, 0, 0, 1, 1, grad, null);
    c.restore();
  }
  function corridor(c, d, p, width) {
    line(c, d, p.dark, width + 6);
    line(c, d, p.edge, width + 2);
    line(c, d, p.floor, width - 2);
    c.save();
    c.setLineDash([5, 13]);
    line(c, d, p.edge + '94', 1.25);
    c.restore();
  }
  function filmStrip(c, x, y, length, angle, width = 47) {
    local(c, x, y, 1, angle, () => {
      box(c, -length / 2, -width / 2, length, width, 2, '#383747', '#a2958c', 1);
      const n = Math.floor(length / 49),
        cell = length / n;
      for (let i = 0; i < n; i++) {
        const left = -length / 2 + i * cell;
        box(c, left + 4, -width / 2 + 6, cell - 8, width - 12, 1, i % 3 ? '#535060' : '#5a5667', '#242b3b', 0.8);
        for (let j = 0; j < 4; j++)
          for (const sign of [-1, 1])
            box(c, left + 4 + (j * (cell - 4)) / 4, sign * (width / 2 - 3) - 0.8, 4, 2, 0, '#b3a58f', null);
      }
    });
  }
  function belt(c, x, y, w, h, angle) {
    local(c, x, y, 1, angle, () => {
      box(c, -w / 2, -h / 2, w, h, 13, '#59484c', '#302e37', 3);
      box(c, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 10, '#50464a', '#c29b72', 1.7);
      for (let a = -w / 2 + 12; a < w / 2 - 8; a += 18) {
        line(c, `M${a} ${-h / 2 + 7}l6 ${h - 14}`, '#82726d', 2.1);
        line(c, `M${a + 3} ${-h / 2 + 7}l6 ${h - 14}`, '#3e3940', 1);
      }
      for (const side of [-1, 1]) wheel(c, side * (w / 2 - 10), 0, 6);
    });
  }
  function crossing(c, x, y, len, a) {
    local(c, x, y, 1, a, () => {
      box(c, -len / 2, -11, len, 22, 2, '#bc9169', '#453a3c', 1.8);
      for (let i = -len / 2 + 7; i < len / 2; i += 15) line(c, `M${i} -9v17`, '#876757', 1);
      line(c, `M${-len / 2 + 3} -8h${len - 6}`, '#e7c495', 1.4);
    });
  }
  function jetty(c, side) {
    // Sample a curved boardwalk by height. Both routes and the crosswalks use
    // the same centreline, keeping their painted plank joints flush.
    const bends = [
      [-288, 95],
      [-172, 193],
      [-62, 243],
      [45, 252],
      [147, 194],
      [212, 195],
      [360, 285],
    ];
    const centre = (y) => {
      let i = 1;
      while (i < bends.length - 1 && y > bends[i][0]) i++;
      const [ay, ax] = bends[i - 1],
        [by, bx] = bends[i],
        t = (y - ay) / (by - ay);
      return side * (ax + (bx - ax) * t * t * (3 - 2 * t));
    };
    const points = [];
    for (let y = -288; y <= 360; y += 9) points.push([centre(y), y]);
    const rail = (offset) => 'M' + points.map(([x, y]) => [x + offset, y].join(' ')).join('L');
    line(c, rail(0), '#344953', 57);
    line(c, rail(0), '#a18f76', 52);
    line(c, rail(0), '#887d71', 47);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i],
        tangent = (points[i + 1][0] - points[i - 1][0]) / 18;
      const dy = Math.max(-8, Math.min(8, tangent * 10));
      line(c, `M${x - 23} ${y + dy}l46 ${-dy * 2}`, '#485b5d', 1.6);
      if (i % 3 === 0) line(c, `M${x - 17} ${y + dy + 2}l20 ${-dy * 0.8}`, '#dfc09580', 1.1);
      if (i % 8 === 0) {
        const ex = x + side * 25;
        oval(c, ex, y, 4, 2.5, navy, ink, 0.9);
        box(c, ex - 2.2, y - 8, 4.5, 8, 1, '#a58469', '#43535a', 0.8);
        oval(c, ex, y - 8, 2.8, 1.7, '#dbc8a1', '#505b59', 0.7);
      }
    }
    return centre;
  }
  function paperBoat(c, x, y, size, angle) {
    local(c, x, y, size, angle, () => {
      oval(c, 2, 8, 21, 5, '#273d4988', null);
      path(c, 'M-25-5l17 1 10-14 9 13 15-1-9 12-27 2Z', '#e3c692', '#42535d', 1.6);
      path(c, 'M-25-5l27 9 24-10-12 14-25 1Z', '#be8b75', '#654e53', 1.1);
      line(c, 'M-8-4l10 8 9-9M2-16v14', '#79665c', 1.1);
      line(c, 'M-32 12q10 4 17 1m12 2q13 2 24-4', '#c7d8c28a', 1.2);
    });
  }
  function water(c, basin) {
    const { x, y, rx, ry } = basin;
    c.save();
    c.translate(x, y);
    oval(c, 0, 0, rx + 5, ry + 4, '#a59479', '#293e49', 2);
    oval(
      c,
      0,
      0,
      rx,
      ry,
      texture(c, -rx, -ry, rx * 2, ry * 2, [
        [0, '#263a50'],
        [0.47, '#396575'],
        [1, '#72a4a3'],
      ]),
      '#344a55',
      1.8,
    );
    c.save();
    c.clip();
    for (let i = -3; i < 4; i++) {
      const yy = i * 12;
      path(
        c,
        `M${-rx - 9} ${yy}q20-9 41-2t42 0t42 0t44 1v3q-23-6-43 0t-42 1t-42-1t-42 2Z`,
        i % 2 ? '#8db4a75e' : '#abc9b263',
        null,
      );
    }
    c.restore();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      line(c, `M${Math.cos(a) * (rx + 1)} ${Math.sin(a) * (ry + 1)}l${Math.cos(a) * 3} ${Math.sin(a) * 3}`, '#605f5b', 1);
    }
    c.restore();
  }
  function sector(c, x, y, r1, r2, a, b, fill, stroke) {
    c.beginPath();
    c.arc(x, y, r2, a, b);
    c.arc(x, y, r1, b, a, true);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = 1.3;
    c.stroke();
  }
  function ticketLane(c, x, y, count, a) {
    local(c, x, y, 1, a, () => {
      for (let i = 0; i < count; i++) {
        const xx = i * 46;
        path(c, `M${xx} -13h44v7q-6 4 0 8v10h-44v-8q6-5 0-9Z`, i % 2 ? '#a8796745' : '#c39b7251', '#ddba873f', 1);
        line(c, `M${xx + 9} -9v18m7-14h19m-19 5h10`, '#dbc19165', 1);
      }
    });
  }
  const floorArt = {
    film(c, l) {
      const { cx, cy } = l;
      filmStrip(c, cx - 235, cy + 12, 620, -0.89, 48);
      filmStrip(c, cx + 231, cy + 16, 536, 0.84, 45);
      filmStrip(c, cx, cy - 169, 620, -0.018, 34);
      for (let i = 0; i < 5; i++) {
        const x = cx - 250 + i * 120;
        path(c, `M${x} ${cy - 337}l30 0 124 260-88 25Z`, '#efdab00c', null);
      }
      for (const [dx, dy] of [
        [-307, 53],
        [-172, 146],
        [354, 63],
        [-217, -146],
        [299, 181],
      ])
        local(c, cx + dx, cy + dy, 1, 0.16, () => {
          box(c, -19, -12, 38, 24, 0.8, '#a99d9077', null);
          box(c, -16, -10, 32, 16, 1, '#666474', null);
          line(c, 'M-9 9h17', '#ded0b4', 0.9);
        });
    },
    popcorn(c, l) {
      const { cx, cy } = l;
      belt(c, cx - 152, cy + 5, 574, 41, -0.88);
      belt(c, cx + 151, cy + 18, 527, 44, 0.83);
      for (const [x, y, a] of [
        [-151, 6, 0.71],
        [136, -5, -0.65],
        [-18, 154, 0],
      ])
        crossing(c, cx + x, cy + y, 100, a);
      for (const side of [-1, 1]) {
        const x = cx + side * 380;
        rim(c, `M${x} ${cy + 230}v-410q0-37 ${side * -36}-37h${-side * 155}`, '#b58967', 5);
        for (let j = 0; j < 5; j++) line(c, `M${x - 4} ${cy + 195 - j * 80}h8`, '#e2bc83', 2.4);
      }
    },
    puppet(c, l) {
      const { cx, cy } = l;
      corridor(
        c,
        `M${cx} ${cy + 384}V${cy + 75}Q${cx - 21} ${cy + 21} ${cx - 253} ${cy + 1}Q${cx - 413} ${cy - 85} ${cx - 217} ${cy - 169}`,
        colors.puppet,
        58,
      );
      for (let i = 0; i < 3; i++)
        line(
          c,
          `M${cx - 460} ${cy - 255 + i * 41}Q${cx} ${cy + 56 + i * 42} ${cx + 455} ${cy - 254 + i * 41}`,
          '#ce9a795c',
          2.2,
        );
      for (const [dx, dy] of [
        [-227, 91],
        [254, 113],
        [0, -107],
        [-350, -163],
        [337, -181],
      ]) {
        const x = cx + dx,
          y = cy + dy;
        pool(c, x, y, 112, 55, '#edba7e37');
        line(c, `M${x - 12} ${y - 7}l24 14m-23 0 22-14`, '#c6a78c6b', 2);
      }
    },
    duck(c, l) {
      const { cx, cy } = l;
      for (const basin of l.wet) water(c, basin);
      for (const i of [0, 2]) {
        const b = l.wet[i];
        paperBoat(c, b.x - 8, b.y - 2, 0.84, i ? 0.12 : -0.21);
      }
      local(c, cx, cy, 1, 0, () => {
        jetty(c, -1);
        const right = jetty(c, 1);
        for (const y of [-85, 146]) crossing(c, 0, y, right(y) * 2, 0);
      });
    },
    roulette(c, l) {
      const { cx, cy } = l;
      local(c, cx, cy - 70, 1, 0, () => {
        c.scale(1, 0.72);
        for (let row = 0; row < 3; row++) {
          const r = 152 + row * 100,
            n = 24 + row * 6;
          for (let i = 0; i < n; i++) {
            const a = (i * Math.PI * 2) / n,
              b = ((i + 1) * Math.PI * 2) / n;
            sector(c, 0, 0, r - 17, r + 15, a, b, i % 2 ? '#6b5252' : '#3a514d', '#ac926d');
            if (row === 1 && i % 2 === 0)
              local(c, Math.cos((a + b) / 2) * r, Math.sin((a + b) / 2) * r, 1, (a + b) / 2 + Math.PI / 2, () =>
                label(c, String((i * 7) % 36), 0, 0, 12, '#d4bc93', null, 'Georgia'),
              );
          }
        }
      });
      for (const [dx, dy] of [
        [-369, 188],
        [361, 176],
        [9, -342],
      ])
        corridor(c, `M${cx} ${cy - 70}L${cx + dx} ${cy + dy}`, colors.roulette, 40);
    },
    finale(c, l) {
      const { cx, cy } = l;
      for (const side of [-1, 1]) {
        ticketLane(c, cx + side * 39, cy + 243, 9, side < 0 ? -2.23 : -0.91);
        for (let i = 0; i < 3; i++) oval(c, cx, cy - 86, 230 + i * 54, 128 + i * 32, null, '#b892744d', i === 1 ? 5 : 1.5);
      }
      pool(c, cx, cy - 92, 326, 211, '#e9bb733b');
      star(c, cx, cy - 91, 68, '#be935b39', '#ccab7c55', 1.8, 8, 0.27);
    },
  };
  function stage(c, l, p) {
    const { x, y } = l.park.bossSpot;
    local(c, x, y, 1, 0, () => {
      const col = texture(c, -80, -66, 124, 152, [
        [0, p.mid],
        [0.55, p.floor],
        [1, p.dark],
      ]);
      oval(c, 9, 10, 176, 77, '#18283855', null);
      if (l.area === 'popcorn' || l.area === 'roulette') {
        const isWheel = l.area === 'roulette';
        oval(c, 0, 6, 177, 73, p.dark, ink, 2.1);
        oval(c, 0, 0, 177, 74, col, '#c4a07b', 2.6);
        local(c, 0, 0, 1, 0, () => {
          c.scale(1, 0.405);
          for (let i = 0; i < 32; i++) {
            const a = (Math.PI * i) / 16,
              b = (Math.PI * (i + 1)) / 16;
            sector(c, 0, 0, 143, 170, a, b, isWheel ? (i === 0 ? teal : i % 2 ? red : '#32434b') : '#936f56', '#c29e73');
            local(c, Math.cos((a + b) / 2) * 156, Math.sin((a + b) / 2) * 156, 1, (a + b) / 2, () => {
              if (!isWheel) line(c, 'M-7 -4H6m-12 6H5', '#514247', 2.3);
              else oval(c, 0, 0, 2.2, 2.2, cream, null);
            });
          }
        });
        oval(c, 0, 0, 107, 41, null, p.edge + 'a8', 1.5);
        if (!isWheel) {
          for (const side of [-1, 1])
            local(c, side * 85, 36, 1, 0, () => {
              box(c, -17, -5, 34, 10, 2, p.dark, p.edge, 1);
              for (let i = -12; i <= 12; i += 5) line(c, `M${i} -2v4`, p.edge, 1.2);
            });
        }
      } else {
        const outline = {
            film: 'M-145-65h279l43 94-34 22-272 6-45-22Z',
            puppet: 'M-178-60h356l12 58-11 39-54 29-250 1-55-27-10-32Z',
            duck: 'M-149-65l294-1 19 18v88l-18 15-293-2-14-14v-88Z',
            finale: 'M-130-68h261l49 39v62l-58 35h-240l-62-34v-62Z',
          }[l.area],
          shape = new Path2D(outline);
        c.save();
        c.translate(0, 8);
        path(c, outline, p.dark, ink, 2.2);
        c.restore();
        path(c, outline, col, p.edge, 2.3);
        c.save();
        c.clip(shape);
        if (l.area === 'film') {
          for (const side of [-1, 1]) {
            path(c, `M${side * 112} -66l${side * 22} 0 ${-side * 72} 120-78 1Z`, '#e1debb18', null);
          }
          for (let i = -7; i <= 7; i++) box(c, i * 19 - 3, 43, 6.6, 3.8, 0.85, '#c9b899', null);
          box(c, -86, -38, 172, 66, 2, null, '#a6a6a38f', 1.4);
        } else if (l.area === 'duck') {
          for (let yy = -60; yy < 55; yy += 9) line(c, `M-166 ${yy}h332`, '#2d4c50', 1);
          for (let i = 0; i < 4; i++) line(c, `M${-120 + i * 65} -58v14m25 19v13m-29 21v14`, '#456265', 1.3);
          oval(c, 0, 0, 54, 26, p.floor, p.edge, 1.4);
          for (let i = 0; i < 8; i++)
            local(c, Math.cos((i * Math.PI) / 4) * 43, Math.sin((i * Math.PI) / 4) * 17, 1, (i * Math.PI) / 4, () =>
              star(c, 0, 0, 3.6, p.lamp, null),
            );
        } else {
          for (let j = -58; j < 67; j += 10) line(c, `M-192 ${j}h384`, '#302d3b88', 1);
          path(c, 'M-46-68h92l18 135H-64Z', l.area === 'finale' ? '#a75464' : '#8d4c59', '#c09274', 1.7);
          line(c, 'M-38-64l-14 127m90-127 14 127', '#dbac796b', 1.5);
          for (let i = 0; i < 13; i++) bulb(c, -108 + i * 18, 58, 2.2);
        }
        c.restore();
        for (const side of [-1, 1]) line(c, `M${side * 115} 64l${side * 22} -1`, p.edge, 1.6);
      }
      pool(c, -20, -20, 129, 62, '#ffd99b3b');
      c.globalAlpha = 0.77;
      badge(c, l.area, 0, 0, 1.36);
    });
  }
  function signs(c, l, p) {
    if (l.area === 'finale') return;
    const v = l.park.venues[l.area];
    const points = v.zones;
    for (let i = 0; i < points.length; i++) {
      const { x, y, name } = points[i];
      local(c, x, y + 46, 1, 0, () => {
        path(c, 'M-53-7l7-8h92l7 8-7 8h-92Z', p.dark + 'de', p.edge, 1.1);
        line(c, 'M-46-7h5m82 0h5', p.lamp, 1.1);
        lettering(c, name, 0, -7, 10, '#e8d5b3');
      });
    }
    const { x, y } = l.park.exit;
    for (let j = 0; j < 3; j++) line(c, `M${x - 5} ${y - 45 + j * 9}l5 3 5-3`, p.lamp + '9c', 1.5);
  }
  function lighting(c, l, p) {
    const { cx, cy } = l;
    const shade = c.createRadialGradient(cx - 34, cy - 80, 130, cx, cy - 30, 585);
    shade.addColorStop(0, '#27303c00');
    shade.addColorStop(0.63, '#262d3b17');
    shade.addColorStop(1, '#192332a8');
    c.fillStyle = shade;
    c.fillRect(cx - 560, cy - 480, 1120, 930);
    if (l.area === 'film' || l.area === 'puppet' || l.area === 'finale') {
      for (const side of [-1, 1]) {
        const x = cx + side * 374,
          y = cy - 304;
        const stageX = cx + side * 86,
          stageY = cy - 35,
          r = l.area === 'film' ? 69 : 110;
        const beam = enamel(c, x, y, stageX, stageY, [
          [0, '#ffe9bb28'],
          [0.66, '#efe1bd16'],
          [1, '#e2d8bb03'],
        ]);
        path(
          c,
          `M${x - 7} ${y}l13-1L${stageX + r} ${stageY + 16}Q${stageX} ${stageY + 57} ${stageX - r} ${stageY + 3}Z`,
          beam,
          null,
        );
        pool(c, stageX, stageY, r, l.area === 'film' ? 30 : 43, '#ffdcb92e');
      }
    }
    for (const prop of l.props) {
      if (prop.type === 'lighthouse') {
        const x = prop.x,
          y = prop.y - prop.s * 111;
        path(
          c,
          `M${x} ${y}l-197-14 -11 40Z`,
          enamel(c, x, y, x - 209, y, [
            [0, '#fff1bc7a'],
            [1, '#d3dbc200'],
          ]),
          null,
        );
      } else if (prop.type === 'kettle' || prop.type === 'pressureGauge') {
        pool(c, prop.x - 9, prop.y - 8, 102 * prop.s, 53 * prop.s, '#ffb66f53');
      }
    }
    if (l.area === 'roulette')
      for (const [dx, dy] of [
        [-369, 188],
        [361, 176],
        [9, -342],
      ]) {
        local(c, cx + dx, cy + dy, 1, 0, () => {
          pool(c, 0, 0, 55, 31, '#ffcc8149');
          oval(c, 0, 0, 8, 3.4, navy, gold, 1);
          bulb(c, 0, -2, 3);
        });
      }
    pool(c, l.park.bossSpot.x, l.park.bossSpot.y, 198, 91, p.lamp + '33');
  }
  function paint(surface, l) {
    const c = surface.getContext('2d', { alpha: false }),
      p = colors[l.area];
    c.save();
    c.fillStyle = p.dark;
    c.fillRect(0, 0, surface.width, surface.height);
    const boundary = polygon(l.bounds);
    // Extruded plinth and wall coping follow the identical polygon used for movement.
    c.save();
    c.translate(0, 12);
    c.fillStyle = '#1d2532';
    c.fill(boundary);
    c.strokeStyle = '#3a3440';
    c.lineWidth = 12;
    c.stroke(boundary);
    c.restore();
    c.fillStyle = l.area === 'puppet' || l.area === 'duck' || l.area === 'finale' ? planks(c, p) : stone(c, p, l.area);
    c.fill(boundary);
    c.save();
    c.clip(boundary);
    c.strokeStyle = p.edge;
    c.lineWidth = 17;
    c.stroke(boundary);
    c.strokeStyle = p.dark;
    c.lineWidth = 10;
    c.stroke(boundary);
    floorArt[l.area](c, l);
    stage(c, l, p);
    signs(c, l, p);
    for (const prop of l.props) {
      const [, rx, ry, h] = furniture[prop.type],
        x = prop.x,
        y = prop.y;
      const reach = Math.min(43, h * 0.35) * prop.s;
      oval(
        c,
        x + reach * 0.64,
        y + 9 * prop.s,
        (rx || 37) * prop.s + reach * 0.4,
        (ry || 8) * prop.s,
        '#171e3259',
        null,
        0,
        0.12,
      );
      if (['portal', 'lighthouse', 'kettle', 'marquee', 'screen', 'curtain', 'bowl'].includes(prop.type))
        pool(c, x - 5 * prop.s, y + 13, Math.min(144, h * 1.05) * prop.s, 44 * prop.s, '#ffce862a');
    }
    lighting(c, l, p);
    c.restore();
    // A run of miniature guide lamps marks the edge of the playable floor.
    for (let i = 0; i < l.bounds.length; i++) {
      const [ax, ay] = l.bounds[i],
        [bx, by] = l.bounds[(i + 1) % l.bounds.length],
        n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 122));
      for (let j = 0; j < n; j++) {
        const x = ax + ((bx - ax) * j) / n,
          y = ay + ((by - ay) * j) / n;
        oval(c, x, y, 5, 3, p.accent, ink, 1);
        line(c, `M${x} ${y}v-9`, p.edge, 2.3);
        bulb(c, x, y - 10, 2);
      }
    }
    c.restore();
  }
  const images = new Map();
  function drawProp(c, p, player) {
    const key = [p.type, p.theme, p.exit].join('/');
    let tile = images.get(key);
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = 270;
      tile.height = 210;
      const g = tile.getContext('2d', { willReadFrequently: true });
      g.translate(135, 174);
      furniture[p.type][0](g, p.theme, p.exit);
      Art.finishSurface(tile, 1);
      Art.cacheRaster(images, key, tile);
    }
    c.save();
    if (p.y > player.y && p.y - player.y < p.height && Math.abs(p.x - player.x) < p.width * 0.87) c.globalAlpha *= 0.54;
    c.drawImage(tile, Math.round(p.x - 135 * p.s), Math.round(p.y - 174 * p.s), 270 * p.s, 210 * p.s);
    if (p.type === 'lever') {
      const story = window.Game?.state?.story;
      const count = typeof story?.sevens === 'number' ? story.sevens : 0;
      local(c, p.x, p.y, p.s, 0, () => {
        for (let n = 0; n < Math.min(3, count); n++) label(c, '7', -12 + 12 * n, -37, 8.3, '#ffd995', null, 'Georgia');
        if (count === 3) {
          rim(c, 'M25 -24l12-24', gold, 3.4);
          lamp(c, 37, -50, '#ffe39c66', 12);
          oval(c, 37, -50, 5.4, 6, red, ink, 1.2);
          oval(c, 36, -52, 2, 1.5, cream, null);
        } else {
          line(c, 'M23 -26l4 4m-4 0 4-4', '#a29485', 1.3);
        }
      });
    } else if (p.type === 'portal' && p.exit) {
      const waiting = window.Game?.state?.story?.pursuers.filter((e) => !e.dead && e.waitingAt === p.theme) ?? [];
      for (let i = 0; i < waiting.length; i++) {
        const x = p.x + (i - (waiting.length - 1) / 2) * 19 * p.s,
          y = p.y - 88 * p.s;
        line(c, `M${x} ${y + 5}v8`, gold, 1.5);
        oval(c, x, y, 9.2 * p.s, 9.2 * p.s, navy, gold, 1.15);
        badge(c, waiting[i].venueId, x, y, 0.46 * p.s);
      }
    }
    c.restore();
  }
  function contain(planes, b, r) {
    // All hall outlines are convex and clockwise in screen coordinates. Project against
    // only the violated half-planes; a second sweep resolves a body arriving at a corner.
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const { x, y, nx, ny } of planes) {
        const clearance = (b.x - x) * nx + (b.y - y) * ny;
        if (clearance < r - 0.001) {
          b.x += nx * (r - clearance);
          b.y += ny * (r - clearance);
          moved = true;
        }
      }
      if (!moved) break;
    }
  }
  return { create, paint, drawProp, contain };
})();
