'use strict';
window.Scenery = (() => {
  const { path, line, poly, oval, box, star, local, label, eye, glove, ink, cream, gold, red } = Art;
  const { enamel, brass } = Art;
  function glassLight(c, x, y, r, color) {
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, '#ffae4f00');
    oval(c, x, y, r, r, glow, null);
  }
  function tree(c) {
    oval(c, 8, 1, 37, 8, '#18283766', null);
    path(c, 'M-14 3L-5 -5L-8 -37L4 -42L7 -7L14 -1L22 1L8 1L3 5L0 1L-8 4Z', '#79574f', ink, 1.8);
    line(c, 'M-3 -30l2 16-2 11m7-25-1 10 3 13', '#ba835f', 1.2);
    path(
      c,
      'M-43 -23L-34 -32L-39 -33L-28 -44L-32 -45L-22 -57L-24 -59L-11 -74L-12 -78L-1 -96L5 -84L6 -86L13 -72L19 -66L16 -64L28 -51L26 -48L36 -36L33 -34L44 -22L32 -21L35 -17L16 -17L9 -13L1 -16L-11 -12L-22 -18L-32 -17L-29 -21Z',
      enamel(c, -24, -87, 26, -18, [
        [0, '#65998a'],
        [0.38, '#396c68'],
        [0.72, '#254950'],
        [1, '#203946'],
      ]),
      '#202f3c',
      2.2,
    );
    for (const [x, y, s] of [
      [-1, -87, 0.43],
      [-3, -73, 0.72],
      [-6, -56, 1],
      [-10, -40, 1.22],
      [9, -56, 0.64],
      [12, -36, 0.88],
    ])
      local(c, x, y, s, 0, () => {
        path(c, 'M0 -6Q-4 3 -15 12l7-1-4 5 13-5 6 2-4-5 8 3Z', '#477b70', null);
        path(c, 'M0 -5l-4 10-9 7 8-3 6-4Z', '#78a18a', null);
        path(c, 'M0 0l3 8 8 3-4-5Z', '#304e57', null);
      });
    for (const [x, y] of [
      [-16, -36],
      [11, -44],
      [-5, -62],
      [0, -27],
      [-22, -29],
    ]) {
      oval(c, x, y, 1.65, 1.8, '#ca7d68', '#623f49', 0.6);
      oval(c, x - 0.4, y - 0.6, 0.5, 0.55, cream, null);
    }
  }
  function shrub(c) {
    path(
      c,
      'M-34 -4l6-6-4-4 10-3-2-5 10-1 4-8 6 4 6-8 5 8 7-4 3 7 9-1-1 7 8 4-3 3 6 8-17 2-13-2-7 2Z',
      '#284c51',
      '#23343e',
      1.8,
    );
    for (const [x, y, angle] of [
      [-25, -8, -0.8],
      [-15, -14, -0.45],
      [-7, -18, -0.1],
      [3, -18, 0.33],
      [16, -11, 0.75],
      [23, -8, 1.1],
      [-6, -5, -0.7],
      [6, -7, 0.65],
    ])
      local(c, x, y, 0.8, angle, () => {
        path(c, 'M0 2Q-8 -2 -5 -11Q2 -10 4 -4Z', '#528273', '#35585b', 0.6);
        line(c, 'M-4 -9L0 -1', '#85a287', 0.8);
      });
    for (const [x, y] of [
      [-14, -7],
      [-11, -8],
      [11, -12],
      [14, -11],
      [3, -4],
    ])
      oval(c, x, y, 1.4, 1.5, '#c07b75', '#794956', 0.6);
  }
  function fence(c) {
    for (const y of [-15, -6]) {
      path(c, `M-45 ${y}l89-3v3l-89 3Z`, '#42505b', '#202b37', 1.3);
      line(c, `M-44 ${y}l88-3`, '#937b68', 0.8);
    }
    for (const x of [-40, -20, 0, 20, 40])
      local(c, x, -(x + 40) * 0.034, 1, 0, () => {
        path(c, 'M-3 1l1-19-2-3 4-7 4 7-2 3 1 19Z', '#39454e', '#202834', 1.4);
        path(c, 'M0 -27l-2 6 2 1Z', '#d3a468', null);
        line(c, 'M-1 -16v13', '#b99a70', 0.9);
      });
    for (const x of [-30, -10, 10, 30])
      local(c, x, -12, 1, 0, () => {
        line(c, 'M-8 0q2-10 8-3q5-9 9 0', '#857a6c', 1.1);
      });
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
      '#614452',
      ink,
      2.1,
    );
    const wood = enamel(c, -46, -60, 34, -3, [[0,'#b2776b'], [.54,'#76485b'], [1,'#4f3c51']]);
    box(c, -47, -64, 81, 64, 2, wood, ink, 2.7);
    for (let i = 0; i < 8; i++) {
      line(c, 'M' + (-46 + i * 10) + ' -27v24', '#cc967553', 1.1);
    }
    box(c, -39, -61, 64, 30, 1, enamel(c,-31,-60,21,-32,[[0,'#f1ba78'],[.52,'#b97865'],[1,'#614657']]), ink, 2.4);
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
        i % 2 ? brass(c,x,-87,15,24) : enamel(c,x,-87,x+10,-64,[[0,'#d56a64'],[1,'#893e56']]),
        ink,
        0.7,
      );
      path(c, 'M' + x + ' -66h11v7q-5.5 9 -11 0Z', i % 2 ? '#ccaa7e' : '#984a59', ink, 1.3);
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
    for (const y of [-103,-88]) for (const x of [-31,-19,-6,7,20]) {
      glassLight(c,x,y,4,'#ffe19775');
      oval(c,x,y,1.1,1.1,'#ffeaac',null);
    }
    box(c, -37, -23, 58, 17, 2, '#dbb883', ink, 1.8);
    box(c, -34, -21, 52, 12, 1, '#f2d5a1', '#b1986d', 0.9);
    label(c, 'ADMIT ONE', -8, -14, 7, '#705b44', '', 'Arial');
    line(c, 'M37 -50 L45 -54 M37 -45 L45 -49 M37 -40 L45 -44', '#ad7554', 1.3);
  }
  function tent(c) {
    oval(c, 6, 3, 88, 14, '#15233565', null);
    path(
      c,
      'M-77 -45Q-3 -68 74 -47L76 -4Q14 13 -77 0Z',
      enamel(c, -70, -49, 45, 11, [
        [0, '#6b3547'],
        [0.26, '#b44b52'],
        [0.52, '#723449'],
        [1, '#432b43'],
      ]),
      ink,
      2.5,
    );
    for (const x of [-71, -52, -35, 35, 53, 70]) {
      path(c, `M${x} -45l5 2 3 39-7 1Z`, '#d78c63', null);
      line(c, `M${x - 2} -40l1 37`, '#552c41', 1.4);
    }
    path(c, 'M-27 3Q-20 -31 -1 -52Q18 -26 29 4Z', '#26233a', ink, 2);
    path(
      c,
      'M-14 3Q-10 -24 -1 -33Q12 -18 14 4Z',
      enamel(c, 0, -30, 0, 4, [
        [0, '#30243b'],
        [0.72, '#804452'],
        [1, '#d68558'],
      ]),
      null,
    );
    for (const s of [-1, 1])
      local(c, 0, 0, 1, 0, () => {
        c.scale(s, 1);
        path(c, 'M0 -51Q8 -26 18 4L37 2Q22 -20 28 -48Z', '#b94a52', ink, 1.8);
        path(c, 'M7 -42Q11 -9 19 3L24 2Q15 -22 14 -40Z', '#e87960', null);
        line(c, 'M18 -19l12-3m-7 3 5 7 3-1', '#f4c47b', 1.4);
      });
    const edges = [-95, -71, -46, -22, 0, 25, 49, 72, 91];
    const edgeY = (x) => -43 - Math.abs(x) * 0.13;
    for (let i = 0; i < edges.length - 1; i++) {
      const l = edges[i],
        r = edges[i + 1],
        yl = edgeY(l),
        yr = edgeY(r);
      const fabric = i % 2 ? ['#e3ba82', '#a76c76', '#664559'] : ['#ee8167', '#a64257', '#5d2f4c'];
      path(
        c,
        `M-2 -126Q${l * 0.51} -78 ${l} ${yl}Q${(l + r) / 2} ${(yl + yr) / 2 + 3} ${r} ${yr}Q${r * 0.42} -79 -2 -126Z`,
        enamel(c, l, -113, r + 14, -43, [
          [0, fabric[0]],
          [0.48, fabric[1]],
          [1, fabric[2]],
        ]),
        ink,
        1.65,
      );
      line(c, `M-2 -123Q${l * 0.48} -78 ${l + 2} ${yl - 1}`, '#f9c384', 1.05);
      const mx = (l + r) * 0.38,
        my = edgeY(mx) - 11;
      if (i % 2 === 0) star(c, mx, my, 3.1, '#ffcf86', null, 0, 4, 0.35);
    }
    for (let i = 0; i < 12; i++) {
      const x = -94 + i * 15.4,
        y = edgeY(x);
      path(c, `M${x} ${y}l15 1v5l-7 6-8-6Z`, i % 2 ? '#59324b' : '#974654', '#342b40', 1.15);
      line(c, `M${x + 2} ${y + 5}l6 4 5-3`, '#e7b878', 1.1);
      oval(c, x + 7, y + 11, 1.1, 1.7, '#f6cc85', null);
    }
    for (const s of [-1, 1]) {
      line(c, `M${s * 91} -53L${s * 104} -2`, '#b99979', 1);
      line(c, `M${s * 104} -5v5`, '#c89567', 2.1);
    }
    line(c, 'M-2 -125v-22', ink, 3);
    path(c, 'M0 -147Q9 -152 19 -146L28 -148L20 -139Q8 -143 0 -136Z', '#bc4f59', ink, 1.4);
    line(c, 'M1 -145q9-3 16 0', '#f5c077', 1);
    star(c, -2, -147, 4, '#edbf73', ink, 1);
  }
  function gondola(c, x, y, i) {
    local(c, x, y, 1, 0, () => {
      const hull = i % 2 ? '#22736e' : '#a83f53';
      line(c, 'M-7 12L0 0L8 12', '#232c38', 2.5);
      line(c, 'M-6 12L0 1L7 12', '#cb9a69', 1);
      oval(c, 0, 0, 2.6, 2.6, gold, ink, 1);
      path(c, 'M-13 13L-9 10L0 6L10 10L14 13L12 16H-11Z', hull, ink, 1.7);
      line(c, 'M-11 13Q0 10 12 13', '#f9ce87', 1.1);
      const windowLight = enamel(c, -5, 15, 4, 27, [
        [0, '#fff2ad'],
        [0.45, '#f2bb6b'],
        [1, '#c37a68'],
      ]);
      path(c, 'M-10 15H11L10 26L-9 26Z', windowLight, ink, 1.6);
      line(c, 'M0 15v10', '#5c454a', 1.6);
      path(c, 'M-12 23Q0 26 13 22L11 29L5 32H-5L-10 29Z', hull, ink, 1.6);
      path(c, 'M-9 25Q0 28 10 24L6 28Q-1 31 -7 28Z', '#edb778', null);
      star(c, 1, 28, 2.5, cream, null, 0, 4, 0.36);
    });
  }
  function wheel(c, angle = 0) {
    const cy = -100,
      radius = 65;
    oval(c, 9, 1, 79, 13, '#16293863', null);
    path(c, 'M-72 -6L-59 -14H60L78 -8L68 -1H-61Z', '#4a4554', ink, 2.3);
    line(c, 'M-68 -7H59l13-2', '#e0ac6e', 1.8);
    // Each spoke is a lancet of coloured glass with a brass spine. The cars hang vertically.
    oval(c, 4, cy + 1, radius, radius, null, '#273844', 5);
    oval(c, 0, cy, radius, radius, null, ink, 5.5);
    oval(c, 0, cy, radius, radius, null, '#c98767', 3);
    oval(c, 0, cy, 56, 56, null, '#568a85', 2.6);
    for (let i = 0; i < 10; i++) {
      const turn = angle + (i * Math.PI) / 5 - 0.17;
      local(c, 0, cy, 1, turn, () => {
        path(c, 'M11 0L34 -6L54 0L36 4Z', i % 2 ? '#426766' : '#745460', '#2c3946', 1.5);
        path(c, 'M12 0L34 -5L43 -2Z', i % 2 ? '#81a491' : '#b38778', null);
        line(c, 'M4 0H64M54 0L60 17L46 27', '#c7aa7c', 1);
        path(c, 'M51 0l4-3 4 3-4 3Z', '#edc48f', null);
      });
    }
    oval(c, 0, cy, 19, 19, '#334c55', '#c69b6d', 1.8);
    for (let i = 0; i < 10; i++) {
      const turn = angle + (i * Math.PI) / 5 - 0.17;
      gondola(c, Math.cos(turn) * radius, cy + Math.sin(turn) * radius, i);
    }
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      path(c, 'M-3 -101L4 -104L50 -10L46 -6H36Z', '#344a53', ink, 2);
      path(c, 'M3 -99L45 -10H41Z', '#a38473', null);
      line(c, 'M0 -99L39 -10', '#e6be80', 1.6);
      for (let i = 1; i <= 5; i++) oval(c, i * 7.4, -99 + i * 17, 1, 1, gold, null);
      box(c, 34, -10, 17, 8, 1.4, '#655c63', ink, 1.8);
      c.restore();
    }
    line(c, 'M-22 -47H23', ink, 5);
    line(c, 'M-22 -48H23', '#b69773', 1.8);
    local(c, 0, cy, 1, angle, () => {
      star(c, 0, 0, 17, brass(c, -14, -14, 28, 28), ink, 1.6, 10, 0.76);
      oval(c, 0, 0, 10.5, 10.5, '#924452', ink, 1.2);
      star(c, 0, 0, 8.8, '#ffdd8d', ink, 1, 5, 0.45);
      oval(c, 0, 0, 2, 2, '#fff5c4', null);
    });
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
    oval(c, 3, 0, 9, 3, '#17273866', null);
    path(c, 'M-6 0l1-5 3-3v-29l-3-4v-3h10v3l-3 4v29l3 3 1 5Z', brass(c, -5, -43, 12, 45), ink, 1.6);
    glassLight(c, 0, -50, 17, '#edb85a69');
    path(c, 'M-8 -57l8-4 8 4-3 16-5 3-5-4Z', '#704d4a', ink, 1.6);
    path(c, 'M-6 -55l5 1v12l-3-1Z', '#fff3b2', null);
    path(c, 'M1 -54l5-2-2 12-3 2Z', '#efb05b', null);
    path(c, 'M-11 -57l5-3 4-5h3l4 5 5 3-9 3Z', '#3b5360', ink, 1.5);
    line(c, 'M-8 -57l5-3 2-3', '#e1bb83', 0.9);
    star(c, 0, -65, 3.2, gold, ink, 0.8);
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
      if (i % 2 === 0) glassLight(c, Math.cos(a)*65, -100+Math.sin(a)*65, 5, '#ffe29672');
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
    const glass = enamel(c,-27,-63,26,-35,[[0,'#8caa99'],[.35,'#4a747a'],[1,'#364658']]);
    box(c, -28, -64, 55, 29, 2, glass, ink, 1.6);
    for (let j = 0; j < 33; j++) {
      const x = -22 + (j % 10) * 4.9,
        y = -39 - Math.floor(j / 10) * 3.6 + Math.sin(j * 7) * 1.8;
      oval(c, x, y, 3.1, 3.2, j % 3 ? '#f6d98b' : '#e9bd67', '#b58e5c', 0.65);
    }
    line(c,'M-23 -51l8-10m-4 13 8-10m17 2 5-6','#e4edd28a',1.4);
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
    path(c, rim, enamel(c,-63,-34,55,17,[[0,'#aca486'],[.5,'#6b7175'],[1,'#444b5c']]), '#2c3c48', 2.4);
    c.save();
    c.scale(0.91, 0.84);
    path(c, rim, enamel(c,-64,-24,56,18,[[0,'#294453'],[.5,'#366d78'],[1,'#5d9995']]), '#344c58', 2.1);
    const clip = new Path2D(rim);
    c.clip(clip);
    path(c, 'M-86 -7 Q-44 -26 -18 -21 Q14 -29 39 -21 Q65 -24 84 -14 L84 -45 L-86 -45Z', '#263e52', null);
    path(c, 'M-74 5 Q-48 13 -21 6 T35 -1 T86 0 L85 17 L-75 27Z', '#65a1a14c', null);
    for (const [x,y,w] of [[20,-19,9],[11,-16,19],[16,-13,11],[8,-10,21],[13,-7,12]]) {
      path(c,`M${x} ${y}q${w/2} -1 ${w} 0l-4 1h-8Z`,'#f3c99773',null);
    }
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
