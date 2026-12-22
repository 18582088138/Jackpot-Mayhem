'use strict';
window.BossArt = (() => {
  const { path, line, box, oval, eye, shoe, star, local, gold, cream, ink, red, blue } = Art;
  const jade = '#76a999', plum = '#97768d', pink = '#df9daa', brass = '#c18f51';
  function face(c, x, y, gap = 7, size = 0.72) {
    local(c, x, y, size, 0, () => {
      const dx = gap / size;
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(c, `M${dx - 6} -3l12-5-1 9-3 4-6-1Z`, '#fff0b7', ink, 1.7);
        path(c, `M${dx - 2} -3l4-2-1 6-3 1Z`, '#9c3b4a', ink, 0.85);
        line(c, `M${dx - 6} -4l13-5`, ink, 2.1);
        oval(c, dx - 0.6, -2.5, 0.9, 0.9, '#fff9d0', null);
        c.restore();
      }
      path(c, 'M-5 9Q1 11 9 6Q9 15 2 15L-4 13Z', '#773449', ink, 1.3);
      path(c, 'M0 10l4-1-2 3Z', cream, null);
    });
  }
  function wheel(c, x, y, r) {
    oval(c, x, y, r, r, '#344256', ink, 2.4);
    oval(c, x, y, r * 0.74, r * 0.74, '#784255', '#d09e70', 1.1);
    for (let i = 0; i < 6; i++)
      local(c, x, y, r / 8, (i * Math.PI) / 3, () => {
        line(c, 'M0 -5.8v3.8', '#e3b877', 1.4);
      });
    oval(c, x, y, r * 0.27, r * 0.27, gold, ink, 0.9);
  }
  // Each silhouette is drawn around its body centre; Art.sprite bakes the eight paper-cut poses.
  const bodies = {
    popcorn(c) {
      for (const [x, y, r] of [[-20,-17,10],[-9,-28,10],[2,-24,13],[16,-24,11],[23,-14,8]])
        oval(c, x, y, r, r * 0.9, '#ffe2a0', brass, 1.6);
      path(c, 'M-29 -16Q0 -10 29 -16L21 22Q2 29 -20 22Z', cream);
      path(c, 'M-24 -14L-17 -13L-12 23L-19 22ZM11 -13L20 -14L14 24L8 25Z', red, null);
      face(c, 1, 1);
    },
    claw(c, k) {
      box(c, -27, -31, 54, 56, 5, Art.enamel(c,-25,-30,22,22,[[0,'#a4cba9'],[.46,'#528c88'],[1,'#36435b']]), ink, 2.7);
      box(c, -22, -26, 44, 38, 3, Art.brass(c,-20,-25,42,37));
      box(c, -20, -23, 40, 32, 2, Art.enamel(c,-21,-24,18,11,[[0,'#6c9a9b'],[.44,'#334657'],[1,'#50384e']]));
      for (const [x,y,shade] of [[-12,4,'#d76b70'],[-4,5,'#e5bc78'],[8,4,'#73ab9f'],[14,6,'#d8987c']]) {
        oval(c,x,y,4.2,3.8,shade,ink,.9);
      }
      line(c,'M-16 -14l6-7m-6 14 5-6m15-4 5-5','#c4e0cc88',1.4);
      line(c, 'M0 -24V-15', ink, 2);
      local(c, 0, -13, 1, k * 0.13, () => {
        path(c, 'M-2 -3L-12 6L-7 12L-8 7L0 3L8 7L7 12L12 6L2 -3Z', brass);
      });
      face(c, 0, 17, 9, 0.52);
      box(c, -29, -34, 58, 7, 2, red);
      for(const x of [-24,-12,0,12,24]) oval(c,x,-30.5,1.25,1.25,'#ffe9a2',null);
    },
    teacup(c) {
      oval(c, 27, -6, 13, 13, '#84bcb1');
      oval(c, 28, -6, 7, 7, cream);
      oval(c, 0, 20, 31, 6, cream);
      path(c, 'M-30 -17Q-26 19 -7 20L8 20Q25 18 28 -17Z', jade);
      oval(c, -1, -17, 29, 7, cream);
      oval(c, -1, -16, 23, 4, '#b77a4b', ink, 1);
      line(c, 'M-22 -8L-15 -3L-18 1L-12 5', cream, 2);
      face(c, 3, 0);
    },
    duck(c) {
      path(c, 'M-37 -10Q-26 -1 -11 -7Q0 -10 5 -6Q16 -10 13 -21Q6 -38 23 -37Q39 -35 33 -19L29 -7Q30 7 16 15Q-18 31 -37 4Z', gold);
      path(c, 'M30 -26L44 -19L30 -16Z', '#df8751');
      eye(c, 25, -25, 0.65);
      path(c, 'M-23 -2Q-9 -12 2 0Q-6 17 -23 7Z', '#dfab57');
      path(c, 'M-36 9Q0 23 25 6L17 19Q-8 32 -29 21Z', jade);
      path(c, 'M10 -37L6 -44Q20 -48 30 -41L29 -35Z', cream);
      line(c, 'M9 -36L31 -34', ink, 4);
    },
    hammer(c, k) {
      box(c, -13, -29, 26, 52, 4, brass);
      box(c, -7, -24, 14, 41, 3, cream);
      line(c, 'M-3 -20H5M-3 -13H2M-3 -6H5', red, 2);
      oval(c, 0, -31, 16, 7, gold);
      local(c, 16, -5, 1, 0.52 + k * 0.12, () => {
        box(c, -2, -21, 5, 43, 2, brass);
        box(c, -13, -26, 27, 14, 3, '#6b858a');
      });
      box(c, -24, 8, 47, 19, 4, red);
      face(c, -2, 13, 7, 0.52);
    },
    kite(c, k) {
      line(c, 'M0 14Q-5 31 -19 26T-37 ' + (31 + k * 4), ink, 2);
      path(c, 'M-27 22L-18 27L-26 32ZM-11 22L-17 27L-10 31Z', red);
      path(c, 'M-33 -7L-2 -40L33 -12L3 23Z', gold);
      path(c, 'M-2 -40L1 -10L-33 -7ZM1 -10L33 -12L3 23Z', '#ca675b');
      line(c, 'M-2 -38L3 20M-30 -7L30 -12', ink, 1.5);
      face(c, 0, -10, 8);
    },
    conductor(c) {
      path(c, 'M-26 -20H25V-10Q15 -5 25 1V22H-26V12Q-16 7 -26 2Z', '#ddac71');
      line(c, 'M-16 -16v5m0 5v5m0 5v5m0 5v4', '#865b47', 1.6);
      path(c, 'M-20 -20L-25 -30Q-11 -41 11 -35L23 -29L18 -20Z', '#5c7881');
      path(c, 'M-20 -23L23 -27Q27 -19 4 -16Z', ink);
      face(c, 5, -5);
      line(c, 'M-8 13H14M-8 17H7', cream, 2);
    },
    mirror(c) {
      path(c, 'M-7 14L-9 25Q0 33 9 25L7 14Z', brass);
      oval(c, 0, -7, 26, 33, Art.brass(c,-24,-37,45,62), ink, 2.6);
      oval(c, 0, -8, 21, 27, Art.enamel(c,-18,-29,19,17,[[0,'#90bec1'],[.5,'#607d92'],[.55,'#a8c4c9'],[1,'#545579']]));
      line(c, 'M-16 -9L-4 -26M6 -19L12 -26M7 7L16 -5', cream, 2.8);
      face(c, 0, -6);
      star(c, 0, -40, 7, cream);
    },
    organ(c) {
      for (const [x, h] of [[-19,21],[-9,32],[1,40],[11,29],[21,18]]) {
        box(c, x - 4, -h, 8, h + 4, 2, brass);
        oval(c, x, -h, 4, 2.3, ink);
      }
      box(c, -28, -6, 56, 32, 4, red);
      box(c, -22, 11, 44, 10, 1, cream);
      for (let x = -16; x < 21; x += 7) line(c, 'M' + x + ' 11v6', ink, 2);
      face(c, 0, 0, 9, 0.55);
      line(c, 'M28 6L36 0L38 9', ink, 3);
      oval(c, 38, 11, 4, 4, gold);
    },
    carousel(c, k) {
      line(c, 'M0 -39V23', brass, 5);
      path(c, 'M-34 -21L0 -42L35 -21Q30 -11 23 -19Q16 -10 8 -18Q0 -10 -8 -18Q-17 -10 -23 -18Q-29 -11 -34 -21Z', red);
      path(c, 'M-16 -21L0 -41L-6 -20ZM8 -20L0 -41L20 -20Z', cream, null);
      local(c, 0, -1 + k * 2, 1, 0, () => {
        path(c, 'M-24 0Q-19 -9 -9 -3Q1 -1 6 -8L12 -18L17 -13L22 -15L26 -6L20 -3L14 -6L10 8L3 10L-1 17L-6 17L-4 8L-15 7L-20 13L-25 12L-20 4Z', cream);
        eye(c, 18, -10, 0.35);
      });
      oval(c, 0, 24, 29, 5, gold);
    },
    floss(c) {
      path(c, 'M-9 1L5 29L13 -2Z', cream);
      path(c, 'M-28 2Q-43 -6 -29 -19Q-31 -34 -14 -33Q-5 -47 9 -35Q27 -41 28 -25Q43 -16 30 -5Q32 11 13 10Q0 20 -12 11Q-24 15 -28 2Z', pink);
      line(c, 'M-23 -15Q-18 -24 -10 -20M6 -29Q14 -33 21 -25', cream, 2.5);
      face(c, 0, -8, 8);
    },
    bumper(c, k) {
      line(c, 'M-18 -6L-22 -31L-17 -40', ink, 2.6);
      star(c, -17, -40 + k, 5, gold);
      path(c, 'M-30 2L-22 -17L-12 -20L-4 -5L8 -7Q19 -23 28 -5L34 5Z', red);
      path(c, 'M-36 2Q-3 -8 35 2L39 14Q2 26 -37 17Z', '#535e62');
      line(c, 'M-33 9Q0 0 34 8', cream, 2);
      face(c, 2, -2, 8, 0.6);
      wheel(c, -20, 19, 6); wheel(c, 22, 18, 6);
    },
    yoyo(c, k) {
      line(c, 'M-20 -1L-2 -35L18 -5M-2 -35L5 -30', brass, 2.4);
      for (const [x, y, color] of [[-17,k * 4,red],[18,-5 - k * 4,jade]]) {
        oval(c, x + 3, y, 18, 19, brass);
        oval(c, x, y, 17, 19, color);
        oval(c, x, y, 12, 13, null, cream, 1.4);
        eye(c, x + 1, y - 1, 0.75);
      }
    },
    balloon(c, k) {
      path(c, 'M-26 -8L-44 -22L-40 -8L-48 -1L-29 5Q-17 24 8 16Q33 12 33 -6Q31 -31 5 -32Q-13 -33 -26 -8Z', '#82a6b3');
      path(c, 'M-9 1Q0 10 8 4Q6 21 -5 16Z', jade);
      box(c, -13, -22, 13, 10, 2, pink);
      line(c, 'M-11 -23v4m4 -4v4m5 -1h3m-3 5h3', ink, 1);
      eye(c, 20, -9, 0.8);
      line(c, 'M7 16Q-1 30 ' + (6 + k * 4) + ' 35M23 -2q4 3 8 -1', ink, 1.6);
    },
    train(c) {
      box(c, -32, -28, 25, 40, 3, '#577983');
      box(c, -27, -22, 15, 15, 1, Art.enamel(c,-27,-22,-12,-7,[[0,'#fff3b5'],[.55,'#ffc781'],[1,'#c87a65']]));
      line(c,'M-19 -21v13m-7-8h13', '#6d525c', 1.4);
      box(c, -35, -32, 31, 6, 2, plum);
      box(c, -8, -12, 38, 28, 9, Art.enamel(c,-5,-12,3,15,[[0,'#b1dbc3'],[.4,'#528c85'],[1,'#2a424e']]));
      line(c,'M-3 -11v24m24-25v25', '#bd946e', 1.5);
      path(c, 'M11 -13L8 -30L5 -34H25L21 -29L20 -13Z', '#5d6675');
      path(c, 'M-34 11H29L39 22H-33Z', red);
      line(c, 'M25 13l7 7m-3-8 8 8', '#e5bb82', 1.3);
      face(c, 11, -3, 6, 0.58);
      for (const x of [-21,0,21]) wheel(c, x, 19, 8);
      line(c, 'M-20 19L22 17', brass, 3);
    },
    film(c, k) {
      for (const [x, y] of [[-16,-23],[9,-28]]) {
        oval(c, x, y, 14, 14, '#829096');
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI * 2 / 3 + k * 0.45;
          oval(c, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 3.5, 3.5, ink, null);
        }
      }
      box(c, -26, -12, 48, 34, 4, plum);
      path(c, 'M22 -4L36 -11V13L22 8Z', brass);
      face(c, -2, 0);
    },
    tarot(c) {
      for (const [x, a, color] of [[-14,-0.32,jade],[14,0.3,red],[0,-0.05,cream]])
        local(c, x, -4, 1, a, () => {
          box(c, -16, -27, 32, 53, 3, color);
          box(c, -12, -23, 24, 45, 2, null, brass, 1);
          Art.suit(c, 0, -10, 0.68, 'heart');
        });
      face(c, 1, 1, 6, 0.63);
    },
    puppet(c, k) {
      line(c, 'M-26 -29L-15 0M23 -26L13 -2M-26 -29L-31 12M23 -26L32 10', brass, 1.5);
      line(c, 'M-30 -32L29 -24M-10 -21L11 -36', ink, 5);
      path(c, 'M-17 2Q-21 -15 -9 -16L17 -16L19 -2L12 14L0 21L-11 15Z', '#c78d6a');
      line(c, 'M-9 9Q0 13 11 8M-9 9L-8 15M11 8L10 14', ink, 1.5);
      eye(c, -7, -2, 0.65); eye(c, 8, -3, 0.65);
      Art.glove(c, -29, 13 + k * 2, 0.5); Art.glove(c, 31, 12 - k * 2, 0.5);
    },
    clock(c, k) {
      oval(c, 0, -32, 8, 8, null, brass, 4);
      oval(c, 0, -4, 27, 29, Art.brass(c,-23,-29,50,51), ink, 2.6);
      oval(c, 0, -4, 22, 24, Art.enamel(c,-20,-26,20,17,[[0,'#ffe6ac'],[.56,'#e3be8d'],[1,'#b99386']]));
      oval(c,0,-4,17,18.5,null,'#ab887a',.7);
      for (let i = 0; i < 12; i++)
        local(c, 0, -4, 1, i * Math.PI / 6, () => line(c, 'M0 -21V-18', ink, 1.6));
      local(c, 0, -4, 1, k * 0.3, () => line(c, 'M-9 -7L0 0L7 -13', red, 2.6));
      eye(c, -8, 4, 0.5); eye(c, 8, 4, 0.5);
    },
    eclipse(c, k) {
      path(c, 'M-31 19Q-25 1 -27 -19Q-12 -42 6 -34Q24 -35 29 -14Q22 1 32 20L20 17L11 24L1 18L-11 24L-20 17Z', Art.enamel(c,-26,-26,25,22,[[0,'#887aa7'],[.48,'#49415d'],[1,'#252d48']]));
      line(c, 'M-29 16l9-3 9 7 11-6 11 6 9-7 9 3', '#d3a573', 1.1);
      oval(c, 0, -9, 23, 23, Art.brass(c,-23,-28,42,41));
      oval(c, 5 + k, -11, 18, 18, Art.enamel(c,-10,-23,19,7,[[0,'#776785'],[.6,'#42445e'],[1,'#342c4d']]));
      eye(c, 7, -11, 0.75);
      for (const [x, y] of [[-17,12],[15,14],[-27,-23],[27,-29]]) star(c, x, y, 4, cream, null);
    },
  };
  const floating = new Set(['duck','kite','floss','bumper','balloon','train','yoyo','eclipse','carousel']);
  for (const [id, draw] of Object.entries(bodies)) {
    Art.drawables[id] = (c, pose) => {
      const k = Math.sin(pose * Math.PI / 4);
      if (!floating.has(id)) {
        shoe(c, -12, -4 + k * 2, -0.8);
        shoe(c, 12, -4 - k * 2, 0.8);
      }
      local(c, 0, -28 + k * 1.7, 1.08, k * 0.025, () => draw(c, k));
    };
  }
  // Stamped silhouettes on the collectible pins, also printed by each field-guide entry.
  const stamps = {
    popcorn: 'M-7 -3L-5 7H5L7 -3ZM-7 -5Q-9 -9 -5 -8Q-3 -12 0 -8Q4 -11 5 -7Q9 -8 7 -5Z',
    claw: 'M-2 -9H2V-4L8 2L5 8L5 3L0 -1L-5 3V8L-8 2L-2 -4Z',
    teacup: 'M-7 -4H4Q6 7 -2 7Q-7 6 -7 -4ZM5 -3Q13 -6 9 2L5 4Z',
    duck: 'M-6 -5L3 -3L8 -7L9 -1L5 1Q3 9 -4 6Q-11 3 -6 -5Z',
    hammer: 'M-8 -5L-3 -10L5 -2L1 2L-2 -1L-7 7L-10 4L-4 -3Z',
    kite: 'M0 -10L8 -3L0 4L-8 -3ZM0 4L6 7L1 9Z',
    conductor: 'M-9 -5H9V-1Q5 1 9 3V6H-9V2Q-5 0 -9 -1Z',
    mirror: 'M0 -9Q9 -10 7 -1Q6 4 2 4L3 9H-2L-1 4Q-9 4 -7 -3Q-6 -9 0 -9Z',
    organ: 'M-7 -8H6V6H-7ZM-4 -5V-2H-1V-5ZM1 0V3H4V0Z',
    carousel: 'M-7 -7L-2 -9L-3 -4L-7 5H7L3 -4L2 -9L6 -7L10 7H-10Z',
    floss: 'M-4 -9H4V-5L7 -2V7H-7V-2L-4 -5Z',
    bumper: 'M-8 -4Q0 -10 8 -4V4Q0 10 -8 4ZM-4 -1V1H4V-1Z',
    yoyo: 'M-9 -5L-6 -8L8 5L5 8ZM-9 5L5 -8L8 -5L-6 8Z',
    balloon: 'M0 -9Q11 -9 7 1L2 6L3 9H-3L-2 6Q-14 -7 0 -9Z',
    train: 'M-9 -5L8 -7L10 3L-7 7ZM-3 -2V1L3 0V-3Z',
    film: 'M-8 2H-4V-5H3V-8H8V-2H0V6H-8Z',
    tarot: 'M0 7Q-14 -2 -7 -7Q-2 -10 0 -4Q5 -11 9 -6Q13 -1 0 7Z',
    puppet: 'M-9 -6L-6 -9L0 -3L6 -9L9 -6L3 0L9 6L6 9L0 3L-6 9L-9 6L-3 0Z',
    clock: 'M-8 -2L-6 -7L-2 -6L0 -10L4 -7V-4L9 -2L8 3L4 4L2 9L-3 8L-4 5L-9 3ZM-2 -2V2H2V-2Z',
    eclipse: 'M5 -9Q-4 -5 -1 2Q2 8 9 4Q2 14 -6 6Q-14 -4 -3 -9Z',
  };
  function relic(c, id) {
    if (id === 'roulette') {
      oval(c,0,1,14,12,brass,ink,1.6); oval(c,0,-1,14,12,gold,ink,1.5);
      oval(c,0,-1,6,5,'#796349',ink,1.3);
      for (let i=0;i<6;i++) oval(c,Math.cos(i*Math.PI/3)*10,Math.sin(i*Math.PI/3)*8-1,1.4,1.4,cream,ink,.6);
      return;
    }
    if (id === 'bossSlot') {
      oval(c,-6,7,7,6,brass,ink,1.5);
      line(c,'M-6 8L7 -8',ink,5); line(c,'M-6 8L7 -8',gold,2.5);
      oval(c,8,-9,5,5,red,ink,1.4); oval(c,7,-11,1.5,1.2,cream,null);
      return;
    }
    if (id === 'bossTent') {
      Art.symbol(c,'heart',0,0,.7); star(c,0,0,4,gold,ink,.8,4,.45);
      return;
    }
    if (!stamps[id]) return Art.symbol(c, 'star', 0, 0, 0.72);
    oval(c, 0, 1, 13, 13, brass, ink, 1.8);
    oval(c, 0, -1, 12, 12, '#fbe1a3', ink, 1.2);
    path(c, stamps[id], '#86573f', null);
  }
  return { relic };
})();
