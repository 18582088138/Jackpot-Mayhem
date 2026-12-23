'use strict';
// Pivot each paper puppet at its feet so portraits, combat poses and contact shadows share one drawing.
(() => {
  const { path, line, oval, box, star, local, enamel, brass, shoe, glove, label, ink, gold, cream } = Art;
  const navy = '#34495b',
    mint = '#85beb0',
    teal = '#427e83',
    red = '#bb4a5c',
    coral = '#ee9276',
    plum = '#65465e';
  const paint = (c, light, body, shadow) =>
    enamel(c, -19, -26, 17, 18, [
      [0, light],
      [0.36, body],
      [1, shadow],
    ]);
  function wheels(c, x, y, r, k) {
    local(c, x, y, r / 12, k * 0.13, () => {
      oval(c, 0, 0, 12, 12, navy, ink, 2);
      oval(c, 0, 0, 9, 9, '#9a6c59', '#dbb878', 1);
      for (let i = 0; i < 6; i++) local(c, 0, 0, 1, (i * Math.PI) / 3, () => line(c, 'M0 -8v5', cream, 1.2));
      oval(c, 0, 0, 2.8, 2.8, gold, ink, 1);
    });
  }
  function feet(c, k, gap, color = navy) {
    shoe(c, -gap, -4 + k, -0.58, color);
    shoe(c, gap, -4 - k, 0.58, color);
  }
  function stare(c, x, y, s = 1) {
    local(c, x, y, s, 0, () => {
      path(c, 'M-12 -5l11 3 12-4-2 8-8 1-2-2-5 3-5-1Z', ink, null);
      path(c, 'M-10 -3l7 2-4 3-2-1ZM3 -1l6-3-2 4-4 1Z', '#ffdc93', null);
    });
  }
  function ring(c, x, y, rx, ry, col) {
    oval(c, x, y, rx, ry, null, ink, 5.5);
    oval(c, x, y, rx, ry, null, col, 3.2);
  }
  function perforations(c, x, y, n, gap, vertical = false) {
    for (let i = 0; i < n; i++)
      box(c, x + (vertical ? 0 : i * gap), y + (vertical ? i * gap : 0), vertical ? 2.4 : 3.1, 2.7, 0.5, cream, null);
  }
  function reel(c, x, y, r, k) {
    local(c, x, y, r / 13, k * 0.11, () => {
      oval(c, 0, 0, 13, 13, brass(c, -12, -12, 24, 24), ink, 1.8);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        oval(c, Math.cos(a) * 7.4, Math.sin(a) * 7.4, 3.1, 3.1, navy, ink, 0.7);
      }
      oval(c, 0, 0, 2.3, 2.3, cream, ink, 0.7);
    });
  }
  function lens(c, x, y, r) {
    local(c, x, y, r / 15, 0, () => {
      oval(c, 0, 0, 15, 15, brass(c, -15, -15, 30, 30), ink, 1.7);
      oval(c, 0, 0, 11.5, 11.5, paint(c, '#d1eff0', '#537e9b', '#352f4f'), ink, 1.25);
      oval(c, 1, 1, 6, 6, '#282e49', mint, 1);
      oval(c, -3, -5, 3.1, 2.1, '#fff1cb', null, 0, -0.5);
    });
  }
  function boiler(c, x, y, s) {
    local(c, x, y, s, 0, () => {
      box(c, -22, -16, 44, 35, 9, paint(c, '#ffe19d', '#b8754b', '#764656'), ink, 2.1);
      for (const x of [-15, 12]) {
        line(c, 'M' + x + ' -15v33', '#554350', 3.5);
        line(c, 'M' + (x - 1) + ' -15v32', gold, 1.2);
      }
      box(c, -10, -6, 20, 16, 5, ink, gold, 1);
      path(c, 'M-7 7q4-4 2-9l5 5 4-8q6 11 2 13Z', coral, null);
      path(c, 'M-1 7l2-7 3 7Z', '#ffda80', null);
    });
  }
  function domino(c, x, y, s, a = 0) {
    local(c, x, y, s, a, () => {
      box(c, -8, -14, 16, 28, 2.3, navy, ink, 1.7);
      box(c, -6, -12, 12, 24, 1.4, null, '#c4a889', 0.8);
      line(c, 'M-5 0h10', gold, 0.9);
      for (const [dx, dy] of [
        [-2, -8],
        [3, -5],
        [0, 5],
        [3, 9],
      ])
        oval(c, dx, dy, 1.25, 1.5, cream, null);
    });
  }
  function spool(c, x, y, s, col, a = 0) {
    local(c, x, y, s, a, () => {
      box(c, -11, -13, 22, 27, 3, col, ink, 1.5);
      for (let i = -10; i < 13; i += 4) line(c, 'M-10 ' + i + 'l20-3', cream, 0.85);
      for (const py of [-14, 14]) {
        oval(c, 0, py, 15, 4.4, brass(c, -13, py - 5, 28, 11), ink, 1.4);
        oval(c, 0, py, 3, 1.3, ink, null);
      }
    });
  }
  const actors = {
    lensCap(c, k) {
      feet(c, k, 9);
      local(c, 0, -24, 1, -0.19 + k * 0.025, () => {
        oval(c, 3, 0, 20, 20, '#43576a', ink, 2);
        oval(c, 0, 0, 20, 20, paint(c, '#939ab2', '#48556c', '#303249'), ink, 2.2);
        for (let i = 0; i < 10; i++) local(c, 0, 0, 1, (i * Math.PI) / 5, () => line(c, 'M-2 -17h4', '#c4ae97', 1.5));
        box(c, -16, -5, 32, 10, 3, navy, '#b8a6a4', 1);
        stare(c, 0, 0, 0.94);
        line(c, 'M7 18q8 13 19 2', '#ba9067', 1.4);
      });
    },
    filmWorm(c, k) {
      local(c, 0, -8, 1, 0, () => {
        for (let i = 0; i < 4; i++) {
          const x = -21 + i * 12,
            y = -Math.sin((i * Math.PI) / 3) * 8 + (i % 2 ? k : -k);
          local(c, x, y, 0.82, (i - 1) * 0.12, () => {
            box(c, -9, -8, 18, 15, 2, navy, ink, 1.7);
            box(c, -6, -5, 11, 7, 0.8, '#978398', ink, 0.8);
            perforations(c, -6, 3.8, 3, 4.7);
          });
          line(c, `M${x - 2} ${y + 5}l2 4 4-1`, gold, 1.7);
        }
        reel(c, 20, -13 - k, 11, k);
        stare(c, 20, -12 - k, 0.61);
        path(c, 'M19 -24q-1-9 7-10l-1 4-4 3Z', '#da9a79', ink, 1);
      });
    },
    flashBulb(c, k) {
      feet(c, k, 8);
      box(c, -13, -31, 24, 23, 3, navy, ink, 1.8);
      stare(c, 0, -20, 0.82);
      local(c, -3, -40 - k, 1, -0.13, () => {
        path(c, 'M-15 -12q17-14 32 0l-4 13-11 8-13-5Z', paint(c, '#fff9d2', '#d8b988', '#a38ca3'), ink, 1.8);
        for (let a = -2; a < 3; a++) line(c, `M1 4L${a * 6} -11`, '#a98b84', 0.9);
        oval(c, 0, -3, 5, 7, '#fff3bc', ink, 1);
      });
      local(c, 17, -26 - k, 0.66, -0.16, () => {
        line(c, 'M0 7v-19', gold, 2);
        box(c, -9, -24, 20, 15, 2, cream, ink, 1.5);
        star(c, 0, -17, 4, gold, ink, 0.6);
      });
    },
    kernelKid(c, k) {
      feet(c, k, 7, '#80504c');
      local(c, 0, -23 - Math.abs(k) * 1.7, 1, 0.12 * k, () => {
        path(c, 'M-16 3Q-20 -10-10-20L-4-19Q5-31 13-19Q24-3 13 10Q2 21-10 13Z', brass(c, -17, -22, 34, 39), ink, 2.3);
        path(c, 'M-16 1q-9-10-7-17q10 2 16 14l-1 14Z', teal, ink, 1.2);
        line(c, 'M4-20l-6 9 5 3-3 7', '#a67558', 1.2);
        stare(c, 3, 1, 0.83);
      });
    },
    paperPorter(c, k) {
      feet(c, k, 10);
      path(c, 'M-20 -40q20-7 39-1l-5 31q-12 9-26 0Z', cream, ink, 2);
      path(c, 'M-17-38l7-1 4 29-6-1ZM5-40l8 1-2 30-6 1Z', red, null);
      oval(c, 0, -41, 20, 5.3, gold, ink, 1.6);
      stare(c, 0, -26, 0.95);
      local(c, -2, -43 + k * 0.3, 0.65, -0.2, () => {
        box(c, -20, -14, 39, 13, 2, '#ba8764', ink, 2);
        line(c, 'M-16-4l12-8 12 8 9-8', cream, 1.2);
      });
      glove(c, -18, -40 + k, 0.44, -0.45);
      glove(c, 16, -42 - k, 0.44, 0.4);
    },
    sugarSpool(c, k) {
      feet(c, k, 8);
      local(c, 0, -22, 1, 0.17, () => {
        spool(c, 0, 0, 1.06, '#dd8c68');
        stare(c, 0, -1, 0.85);
        line(c, 'M10 -8q15 2 12 15t10 5', '#ffd491', 2);
        line(c, 'M-3-13q-11-6-5-11q4-3 8 4q5-9 9-4t-7 11', red, 2);
      });
    },
    threadRunner(c, k) {
      wheels(c, 1, -9, 10, k);
      local(c, -1, -25, 1, -0.48 + k * 0.055, () => {
        spool(c, 0, 0, 1.05, '#996c94');
        stare(c, 0, 1, 0.82);
        path(c, 'M-13 3q-12 1-17 12l-2-6-7 2q8-11 23-12Z', teal, ink, 1.1);
        line(c, 'M4 -17l9-9', '#dad5af', 1.3);
      });
    },
    stageGlove(c, k) {
      feet(c, k, 7, plum);
      local(c, 0, -26, 1, 0.1 + k * 0.05, () => {
        box(c, -12, 6, 24, 12, 2, red, ink, 1.8);
        line(c, 'M-8 13H7', gold, 1.4);
        path(
          c,
          'M-13 7q-8-5-12-16q-1-5 3-6q4-1 8 4l-5-18q1-6 5-5l8 19-2-23q2-5 6-3l4 23 2-21q4-6 7 0l-2 24 3-11q7-6 9 1q-3 19-13 30Z',
          paint(c, '#fff4d5', '#e3c6b0', '#a38498'),
          ink,
          1.8,
        );
        stare(c, 0, 0, 0.78);
      });
    },
    dominoDouble(c, k) {
      feet(c, k, 9);
      line(c, `M-11 -25l-10 ${3 + k}m32-6 10-8`, gold, 2.3);
      local(c, 1, -28, 1, -0.1 + k * 0.03, () => {
        domino(c, 0, 0, 1.5);
        stare(c, 0, -7, 0.8);
        line(c, 'M-17 -18l1-17m29 16 2-16', '#b59d8d', 0.8);
      });
      glove(c, -20, -22 + k, 0.38, -0.4);
      glove(c, 20, -36 - k, 0.4, 0.37);
    },
    ringSailor(c, k) {
      feet(c, k, 10);
      local(c, 0, -24, 1, -0.17 + k * 0.03, () => {
        ring(c, 0, 0, 17, 18, cream);
        for (let i = 0; i < 4; i++)
          local(c, 0, 0, 1, i * Math.PI * 0.5, () => path(c, 'M-8-19q8-3 16 0l-1 7q-7-3-13 0Z', red, ink, 0.8));
        path(c, 'M-11 0q10-9 20 0l-1 6-16 1Z', navy, ink, 1.3);
        stare(c, 0, 1, 0.62);
        path(c, 'M-8 -18l-4-7q12-7 22-1l-3 7Z', cream, ink, 1.4);
        line(c, 'M-8 -19l15-1', teal, 2);
      });
    },
    paddleFish(c, k) {
      local(c, 0, -19 - Math.abs(k) * 2, 1, -0.1 + k * 0.05, () => {
        path(c, 'M-12-5Q1-21 20-9l9 7-7 8Q6 18-12 5l-10 9 2-11-7-8 4-8Z', paint(c, '#bce4ca', '#49949a', '#325365'), ink, 2);
        path(c, 'M-9-10l4-12 11 9M-4 7q5 1 11-3l-3 13Z', gold, ink, 1.3);
        line(c, 'M-18 -6l8 6m-8 6 8-6M11 -9l-3 8 4 6', cream, 1.1);
        oval(c, 18, -4, 4, 4, cream, ink, 1);
        oval(c, 19, -4, 1.7, 2, ink, null);
      });
    },
    ticketCrab(c, k) {
      local(c, 0, -13, 1, 0, () => {
        for (const sign of [-1, 1]) {
          c.save();
          c.scale(sign, 1);
          for (let i = 0; i < 3; i++) line(c, `M8 ${i * 3 - 1}l${11 + i * 2} ${i - 3}l4 ${5 + k * sign}`, gold, 1.8);
          local(c, 19, -9 + sign * k, 0.75, 0.19 * sign, () =>
            path(c, 'M-5 6q-8-9 2-17l3 9 9-9q5 16-8 19Z', coral, ink, 1.8),
          );
          c.restore();
        }
        path(c, 'M-16-7l5-6 2 3 4-3 3 3 5-3 2 3 6-2 5 6-3 13-26 2Z', cream, ink, 1.8);
        line(c, 'M-12 2l24-2', red, 2);
        stare(c, 1, -4, 0.87);
      });
    },
    chipRunner(c, k) {
      feet(c, k * 1.4, 10);
      local(c, 0, -24, 1, -0.24 + k * 0.025, () => {
        oval(c, 2, 2, 18, 19, navy, ink, 1.7);
        oval(c, -1, -1, 18, 19, teal, ink, 2);
        for (let i = 0; i < 8; i++) local(c, -1, -1, 1, (i * Math.PI) / 4, () => path(c, 'M-3-17h6v4h-6Z', cream, null));
        oval(c, -1, -1, 13, 14, navy, gold, 1);
        stare(c, 0, -2, 0.95);
        path(c, 'M-13 6l-17 7 6-7-7 1 13-10Z', red, ink, 1.2);
      });
    },
    diePage(c, k) {
      feet(c, k, 9);
      local(c, 0, -25, 1, 0.09 * k, () => {
        path(c, 'M-18 -12l17-9 20 7v23l-18 10-19-9Z', cream, ink, 2);
        path(c, 'M-18 -12l17-9 20 7-18 9Z', gold, ink, 1.3);
        path(c, 'M1 -5l18-9v23L1 19Z', red, ink, 1.3);
        for (const [x, y] of [
          [-8, -13],
          [3, -15],
          [7, -3],
          [13, 4],
        ])
          oval(c, x, y, 1.8, 1.7, ink, null);
        stare(c, -5, 0, 0.8);
        path(c, 'M-12 10l5-3 4 2 4-2 4 4-6 3-4-3-5 3Z', navy, ink, 1);
      });
    },
    rakeSteward(c, k) {
      feet(c, k, 8);
      path(c, 'M-12-31l12-6 12 6 4 24-9-3-4 7-8-7-9 1Z', navy, ink, 1.9);
      path(c, 'M-9-29l8 15 9-17Z', cream, ink, 1);
      path(c, 'M-6-28l7 3 7-4-2 8-5-2-5 1Z', red, ink, 0.9);
      oval(c, 0, -38, 10, 10, brass(c, -11, -48, 22, 22), ink, 1.6);
      stare(c, 0, -38, 0.64);
      local(c, 15, -18, 1, 0.34 + k * 0.045, () => {
        line(c, 'M0 16v-36', gold, 2.8);
        line(c, 'M-9-21H9m-17-1v-5m5 5v-5m5 5v-5m5 5v-5', cream, 1.65);
      });
      glove(c, 13, -22, 0.39);
    },
  };
  Object.assign(actors, {
    filmPursuer(c, k) {
      for (const x of [-27, 14, 32]) wheels(c, x, -8, x === 14 ? 8 : 12, k);
      path(c, 'M-38 -14l5-10 53-4 19 13-5 7-62 1Z', navy, ink, 2.2);
      line(c, 'M-30 -14l10-7 29-2 12 8', gold, 1.8);
      path(c, 'M-32-18l-11-4-6 1-4-3 5-5 8 2 12 4Z', '#846579', ink, 1.1);
      local(c, -3, -35 + k * 0.3, 1, -0.055, () => {
        box(c, -27, -15, 46, 30, 4, paint(c, '#a8b4b6', '#626279', '#47354c'), ink, 2);
        box(c, -20, -6, 21, 11, 2, '#283449', gold, 1);
        stare(c, -9, 0, 0.8);
        reel(c, -16, -21, 14, k);
        reel(c, 5, -26, 16, -k);
        path(c, 'M18-9l14-7 8 2 1 25-9 2-14-7Z', brass(c, 16, -14, 25, 28), ink, 1.8);
        line(c, 'M23-9v17m5-20v22m5-22v23', '#83624f', 1.15);
        local(c, 37, -1, 0.6, 0, () => {
          c.scale(0.6, 1.3);
          lens(c, 0, 0, 14);
        });
        path(c, 'M-22 8q-14 8-22 3l-5 5q13 5 29-5Z', navy, ink, 1.2);
        perforations(c, -47, 13, 5, 4);
      });
    },
    popcornPursuer(c, k) {
      for (const x of [-24, -2, 24]) wheels(c, x, -8, 12, k);
      line(c, 'M-24 -8l25-4 23 3', gold, 3);
      local(c, 0, -35, 1, 0, () => {
        for (const [x, y, r] of [
          [21, -42, 5.2],
          [16, -47, 3.8],
          [9, -50, 2.6],
        ])
          oval(c, x - k * 0.8, y - Math.abs(k), r, r * 0.7, '#d4c2a6', '#716373', 0.75);
        box(c, -31, -20, 17, 29, 2, red, ink, 1.6);
        box(c, -28, -17, 10, 12, 1, '#ffdd98', ink, 1);
        boiler(c, 4, 0, 1.04);
        path(c, 'M16 -15l-3-13-4-4 2-5 17 1 1 4-5 5-1 12Z', navy, ink, 1.8);
        line(c, 'M13 -32l12 1', gold, 1.6);
        line(c, 'M-30 -16v17m5-17V1', '#b28c78', 1.2);
        for (const [x, y, r] of [
          [-8, -20, 7],
          [1, -24, 7],
          [-13, -26, 5],
          [7, -20, 5],
        ])
          oval(c, x, y + k * 0.6, r, r * 0.85, cream, '#ac7959', 1.2);
        path(c, 'M19 10l9-2 14 16-22-4Z', red, ink, 1.6);
        line(c, 'M25 13l9 7m-6-8 8 6', gold, 1.1);
        stare(c, 5, -9, 0.85);
      });
    },
    puppetPursuer(c, k) {
      for (const sign of [-1, 1]) {
        line(c, `M${sign * 18} -28l${sign * 4} 13 ${sign * 7} ${10 + k * sign}`, navy, 5);
        shoe(c, sign * 29, -4 + k * sign, sign * 0.69, '#784955');
      }
      path(c, 'M-28 -30l-2-45h6l4 44m41 2 4-47h6l-5 46Z', brass(c, -25, -76, 54, 48), ink, 1.7);
      path(c, 'M-23-67q19 10 43-1l-3 14-7-4-5 5-5-7-8 6-7-8-7 3Z', paint(c, '#da9674', '#ae5762', '#66445b'), ink, 1.25);
      path(c, 'M-37-74l7-8 30 3 28-6 11 7-5 6-31-3-35 8Z', red, ink, 1.8);
      for (const x of [-30, -16, 1, 17, 30]) oval(c, x, -75 + Math.cos(x) * 2, 1.55, 1.55, cream, ink, 0.65);
      for (const [x, side] of [
        [-26, -1],
        [25, 1],
      ]) {
        const yy = -33 + k * side * 1.6;
        line(c, `M${x - 4} -70L${x - 6} ${yy - 6}M${x + 4} -73L${x + 4} ${yy - 7}`, '#cca77f', 0.9);
        domino(c, x, yy, 0.81, 0.16 * side + k * 0.025);
        glove(c, x + side * 9, yy + 1, 0.34, 0.3);
      }
      path(c, 'M-17-34l5-17 17-6 11 12-4 20-13 6-12-6Z', paint(c, '#f8d8a3', '#c78a6a', '#926175'), ink, 1.8);
      path(c, 'M-15-29l-8 12 8-3 7 4 6-8 9 8 6-5 6 2-8-13Z', red, ink, 1.3);
      stare(c, 0, -38, 0.95);
      line(c, 'M-7-29q8 5 16-1', ink, 1.4);
      path(c, 'M-7-20l7 2 9-4-1 8-7-2-6 2Z', red, ink, 1.4);
    },
    duckPursuer(c, k) {
      wheels(c, -26, -8, 11, k);
      wheels(c, 24, -8, 12, k);
      local(c, -34, -26, 1, -0.06 + k * 0.025, () => {
        line(c, 'M0 0l-9-18m5 11-6 9', gold, 2.1);
        path(c, 'M-10-19l6 2-4 4-6 1Z', red, ink, 1);
      });
      path(
        c,
        'M-42-34q17 4 25-1q12-10 20-4q12-4 11-11q-7-16 5-24q16-8 25 6q8 11 0 22l-5 12q1 17-16 23q-39 10-57-11Z',
        paint(c, '#ffe59b', '#d89b53', '#885457'),
        ink,
        2.1,
      );
      path(c, 'M-42 -26q31 18 72 1l-10 13q-36 12-56-4Z', teal, ink, 1.8);
      path(c, 'M34 -58l13 5-13 5Z', coral, ink, 1.2);
      stare(c, 25, -60, 0.64);
      path(c, 'M11 -72l-4-8q12-7 24-2l1 8Z', cream, ink, 1.6);
      line(c, 'M11 -73l22-3', navy, 2.6);
      wheels(c, -10, -27, 16, k);
      for (let i = 0; i < 6; i++)
        local(c, -10, -27, 1, (i * Math.PI) / 3 + k * 0.13, () => box(c, -3, -19, 8, 5, 1, cream, ink, 1));
      path(c, 'M-21 -36l-3-17-5-2 1-4h12l-3 5 4 16Z', navy, ink, 1.4);
      line(c, 'M-23 -53l7-1', cream, 1.2);
      for (const [x, y] of [
        [-1, -26],
        [7, -28],
        [14, -30],
      ])
        oval(c, x, y, 2.25, 2.25, navy, gold, 0.8);
    },
    roulettePursuer(c, k) {
      local(c, 0, -36, 1, -0.2 + k * 0.045, () => {
        oval(c, 5, 2, 35, 35, navy, ink, 2.2);
        oval(c, 0, 0, 35, 36, brass(c, -32, -33, 66, 67), ink, 2.2);
        const n = 16;
        for (let i = 0; i < n; i++)
          local(c, 0, 0, 1, (i * Math.PI * 2) / n + k * 0.06, () => {
            path(c, 'M-5.8-31l12.4.2-2.1 12-7.4-.2Z', i === 0 ? teal : i % 2 ? red : navy, '#e6c28c', 0.9);
            line(c, 'M-1-29v4', cream, 1);
          });
        oval(c, 0, 0, 18, 19, navy, gold, 1.5);
        stare(c, 0, -2, 1.12);
        star(c, 0, 9, 4.5, gold, ink, 0.65);
        for (const [x, y] of [
          [-29, -21],
          [-40, -6],
          [-42, 10],
        ])
          oval(c, x, y, 3.3, 3.3, cream, ink, 1);
      });
    },
    encore(c, k) {
      feet(c, k, 14, '#39384e');
      local(c, 0, -31 + k * 0.42, 1, -0.025 + k * 0.008, () => {
        path(
          c,
          'M-23-19l10-9 23-1 13 9-5 13 9 30-13-5-7 6-7-15-8 14-7-8-11 4 9-29Z',
          paint(c, '#a47d87', '#634359', '#322e48'),
          ink,
          2.2,
        );
        for (const [x, y, angle] of [
          [-17, -9, -0.22],
          [15, -7, 0.22],
          [-18, 6, 0.16],
          [15, 8, -0.16],
        ])
          local(c, x, y, 0.7, angle, () => {
            path(c, 'M-5-8h12v4l-2 2 2 2v8H-5V3l2-2-2-2Z', '#cc947f', ink, 1);
            line(c, 'M-2 -4h6m-6 4h5m-4 4h4', '#8a626c', 0.9);
          });
        path(c, 'M-12-24l12 25 13-25-10 5Z', cream, ink, 1.2);
        path(c, 'M-9-24l9 2 9-4v10l-8-3-9 3Z', red, ink, 1.3);
        box(c, -8, -10, 18, 15, 2, brass(c, -8, -10, 17, 16), ink, 1.3);
        box(c, -5, -8, 12, 11, 1, ink, null);
        label(c, '1', 1, -2, 10, '#ff977a', null, 'Georgia');
        line(c, 'M-20-17l-12 13-5-3m58-13 10 12 8-8', ink, 5);
        line(c, 'M-20-17l-12 13-5-3m58-13 10 12 8-8', gold, 2.8);
        glove(c, -35, -7, 0.48, -0.45);
        glove(c, 38, -19, 0.5, 0.19);
        local(c, 39, -25, 0.7, 0.3, () => {
          line(c, 'M0-10v18', navy, 4);
          oval(c, 0, -12, 5, 8, gold, ink, 1.6);
          line(c, 'M-4-13h8m-8 4h8', ink, 1);
        });
        path(c, 'M-8-26l1-9h13l3 10Z', gold, ink, 1.4);
        path(c, 'M-22-48q17 3 38-16l13 25q-27-6-43 8l-10-6Z', brass(c, -20, -55, 49, 26), ink, 2.1);
        oval(c, 21, -51, 11, 21, red, ink, 1.8, -0.42);
        oval(c, 21, -51, 7.5, 16, plum, gold, 0.9, -0.42);
        oval(c, 20, -51, 3.5, 9, ink, null, 0, -0.42);
        path(c, 'M-19-46l-6-9 2-16 18-2 7 17-3 6Z', navy, ink, 1.8);
        path(c, 'M-26-55l27-4 1 5-29 5Z', red, ink, 1);
        line(c, 'M-29-50l34-6', gold, 2);
      });
    },
  });
  for (const [id, draw] of Object.entries(actors)) {
    Art.drawables[id] = (c, pose = 0) => {
      const phase = ((pose % 8) * Math.PI) / 4;
      // The mass settles a quarter-beat after the feet, crank or wheels move.
      local(c, (1 - Math.cos(phase)) * 0.42, -0.53 * Math.sin(phase) ** 2, 1, Math.sin(phase * 2) * 0.009, () => {
        draw(c, Math.sin(phase) * 1.4);
      });
    };
  }
  Art.eliteBadge = (c, x, y, flip) => {
    local(c, x + 11 * flip, y - 25, 1, -.28 * flip, () => {
      box(c, -8, -5, 16, 10, 3, '#902f44', cream, 1.4);
      line(c, 'M-5 2l3-4 3 4m0 0 3-4 2 4', '#ffd267', 1.8);
    });
  };
})();
