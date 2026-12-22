'use strict';
window.AdmissionArt = (() => {
  const { local, oval, line, path, star } = Art;
  const ivory = '#ffe6a6', brass = '#e8ad57', plum = '#302335';

  function sparkles(c, w, h, count) {
    for (let i = 1; i <= count; i++) {
      const x = (i * 131 + (i % 7) * 53) % w, y = (i * 71 + (i % 3) * 23) % h;
      if (i % 5 === 0) star(c, x, y, 3 + i % 5, ivory, null);
      else oval(c, x, y, 1.5, 1.5, '#e7cf917f', null);
    }
  }
  function ticketCard(c, x, y, angle, suit) {
    local(c, x, y, 1, angle, () => {
      Art.box(c, -18, -25, 36, 50, 3, '#492c39', null);
      Art.box(c, -20, -28, 36, 50, 3, '#ffedc4', plum, 2);
      Art.box(c, -17, -25, 30, 44, 2, null, '#c19761', 1);
      c.textAlign = 'center';
      c.fillStyle = '#b84943';
      c.font = 'bold 11px Georgia';
      c.fillText('A', -11, -13);
      c.font = '25px Georgia';
      c.fillText(suit, -1, 7);
    });
  }
  function coin(c, x, y, size, angle) {
    local(c, x, y, size, angle, () => {
      oval(c, 3, 2, 13, 17, '#975b38', plum, 1.8);
      oval(c, 0, 0, 13, 17, '#ffc96e', plum, 1.8);
      oval(c, 0, 0, 10, 14, null, '#ae763e', 1.1);
      star(c, 0, 0, 8, ivory, '#ac703c', 1);
    });
  }
  function title(canvas) {
    const c = canvas.getContext('2d');
    c.save();
    c.scale(canvas.width / 600, canvas.height / 500);
    sparkles(c, 600, 445, 76);
    // A printed sunburst behind the leader gives the silhouette a warm paper edge.
    local(c, 325, 223, 1, 0, () => {
      oval(c, 0, 0, 177, 177, null, '#dbb66e85', 1);
      oval(c, 0, 0, 167, 167, '#e8b768', '#513741', 2);
      c.save();
      c.clip();
      for (let i = 0; i < 24; i++) {
        local(c, 0, 0, 1, i * Math.PI / 12, () =>
          path(c, 'M0 0L-17 -176L10 -176Z', '#f6d994', null));
      }
      for (let i = 0; i < 38; i++) {
        const y = -166 + i * 9;
        line(c, 'M-170 ' + y + 'h340', '#a16d4628', 1);
      }
      c.restore();
      oval(c, 0, 0, 158, 158, null, '#794e5060', 1.3);
    });
    local(c, 121, 391, 1.04, -0.04, () => Scenery.wheel(c, 0.12));
    local(c, 495, 388, 0.94, 0.025, () => Scenery.tent(c));
    oval(c, 328, 407, 97, 14, '#101e28ab', null);
    local(c, 316, 385, 3.02, -0.12, () => Art.hero(c, 2));
    ticketCard(c, 447, 128, 0.42, '♥');
    ticketCard(c, 478, 99, 0.65, '♦');
    coin(c, 167, 139, 0.85, -0.48);
    coin(c, 106, 194, 0.52, 0.35);
    coin(c, 437, 361, 1.2, 0.47);
    for (const [x, y, r] of [[172, 212, 9], [476, 173, 12], [389, 68, 6], [422, 315, 7], [204, 351, 7]]) {
      star(c, x, y, r, ivory, '#6c5351', 1);
    }
    c.restore();
  }
  function stage(canvas, id) {
    const c = canvas.getContext('2d');
    const wheel = id === 'roulette';
    c.save();
    c.scale(canvas.width / 520, canvas.height / 168);
    c.fillStyle = wheel ? '#493345' : '#254b4d';
    c.fillRect(0, 0, 520, 168);
    for (let x = -160; x < 620; x += 16) {
      line(c, 'M' + x + ' 168l140 -168', '#ffe8ad0c', 4);
    }
    sparkles(c, 520, 168, 66);
    oval(c, 282, 100, 83, 83, wheel ? '#cb887c' : '#d9bc82', null);
    oval(c, 282, 100, 88, 88, null, '#efcc9770', 1.1);
    if (id === 'lucky7') {
      local(c, 265, 147, 1.25, -0.06, () => Art.hero(c, 2));
      for (let i = 0; i < 3; i++) Art.symbol(c, 'seven', 140 + i * 18, 76 - i * 7, 0.57);
      local(c, 393, 156, 0.68, 0, () => Scenery.ticket(c));
    } else if (wheel) {
      local(c, 278, 157, 1.72, -0.05, () => Scenery.roulette(c));
      ticketCard(c, 136, 90, -0.4, '♥');
      coin(c, 420, 87, 0.83, 0.4);
    } else {
      local(c, 218, 161, 0.9, 0, () => Scenery.wheel(c));
      local(c, 348, 165, 0.72, 0, () => Scenery.tent(c));
    }
    line(c, 'M0 15Q89 67 154 4M398 6Q475 53 520 21', brass, 1.5);
    for (const [x, y] of [[20, 25], [46, 34], [76, 37], [108, 32], [134, 19], [424, 19], [452, 29], [480, 32], [503, 29]]) {
      oval(c, x, y + 1, 2.7, 3.7, ivory, null);
    }
    c.restore();
  }
  return { title, stage };
})();
