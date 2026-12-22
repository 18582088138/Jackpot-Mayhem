'use strict';
window.BossAttacks = (() => {
  const tau = Math.PI * 2;
  const point = (origin, angle, distance) => ({
    x: origin.x + Math.cos(angle) * distance,
    y: origin.y + Math.sin(angle) * distance,
  });
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  function hazard(c, kind, pos, delay, life, options) {
    c.s.hazards.push({
      kind, owner: c.e, x: pos.x, y: pos.y, age: -delay, delay, life,
      damage: c.e.skillDamage, ...options,
    });
  }
  function shot(c, origin, angle, speed, delay = 0.72, options = {}) {
    hazard(c, 'shot', origin, delay, 3.6, { angle, speed, r: 7, ...options });
  }
  function disc(c, pos, r, delay, life = 0.26, options = {}) {
    hazard(c, 'area', pos, delay, life, { r, ...options });
  }
  function stripe(c, center, angle, length, width, delay, life = 0.25, options = {}) {
    hazard(c, 'beam', point(center, angle, -length / 2), delay, life,
      { angle, length, r: width / 2, ...options });
  }
  function aimCharge(e, p) {
    const a = bearing(e, p);
    e.aimX = Math.cos(a);
    e.aimY = Math.sin(a);
    e.wind = 0.78;
  }
  const patterns = {
    popcorn(c) {
      for (let i = 0; i < 3; i++) disc(c, point(c.p, c.travel, i * 54), 35, 0.8 + i * 0.35);
    },
    claw(c) {
      for (let i = 0; i < 4; i++) {
        const a = i * tau / 4;
        shot(c, point(c.p, a, 134), a + Math.PI, 170, 0.78, { trace: 155, life: 1.05, glyph: 'claw' });
      }
    },
    teacup(c) {
      for (let i = 0; i < 4; i++)
        for (const sign of [-1, 1])
          shot(c, c.e, c.aim + sign * 0.60, 138, 0.72 + i * 0.16, { turn: -sign * 0.85, glyph: 'drop' });
    },
    duck(c) {
      for (const i of [-1.5, -0.5, 0.5, 1.5])
        disc(c, point(c.p, c.side, i * 88), 25, 0.92, 2.7, { buoy: true });
    },
    hammer(c) {
      disc(c, c.p, 39, 0.85);
      disc(c, c.p, 41, 1.22, 1.4, { band: 10, expand: 96 });
    },
    kite(c) {
      stripe(c, c.p, Math.PI / 4, 325, 22, 0.85);
      stripe(c, c.p, -Math.PI / 4, 325, 22, 1.47);
    },
    conductor(c) {
      for (const i of [-1, 1]) stripe(c, point(c.p, c.side, i * 56), c.aim, 270, 38, 0.76, 0.55);
      stripe(c, c.p, c.aim, 270, 38, 1.65, 0.48);
    },
    mirror(c) {
      const distance = Math.min(205, Math.hypot(c.e.x - c.p.x, c.e.y - c.p.y));
      const image = point(c.p, c.aim, distance);
      World.confine(image, 9);
      disc(c, image, 16, 0.74, 0.24, { mirror: true });
      for (const origin of [c.e, image])
        for (const offset of [-0.32, 0, 0.32])
          shot(c, origin, bearing(origin, c.p) + offset, 148, 0.76, { glyph: 'shard' });
    },
    organ(c) {
      const center = point(c.p, c.aim, -150);
      for (let beat = 0; beat < 2; beat++)
        for (let lane = -2; lane <= 2; lane++)
          if (lane !== (beat ? 1 : -1))
            shot(c, point(center, c.side, lane * 32), c.aim, 138, 0.8 + beat * 0.95,
              { r: 10, life: 2.4, glyph: 'note' });
    },
    carousel(c) {
      hazard(c, 'beam', c.e, 0.95, 2.25, {
        angle: c.aim - Math.PI / 3, turn: Math.PI / 2.25, length: 240, r: 10,
      });
    },
    floss(c) {
      for (const offset of [0, 103])
        disc(c, point(c.p, c.travel, offset), 51, 0.85, 3.6, { slow: true });
    },
    bumper(c) {
      aimCharge(c.e, c.p);
      c.e.again = true;
    },
    yoyo(c) {
      for (const offset of [-0.38, 0, 0.38])
        shot(c, c.e, c.aim + offset, 195, 0.8, { reverseAt: 1.1, life: 2.2, r: 11, glyph: 'spool' });
    },
    balloon(c) {
      shot(c, c.e, c.aim, 94, 0.76, { life: 1.55, r: 15, split: true, glyph: 'balloon' });
    },
    train(c) {
      const station = point(c.p, c.aim, -210);
      for (let i = 0; i < 3; i++)
        shot(c, station, c.aim, 240, 0.85 + i * 0.48,
          { trace: 445, life: 1.86, r: 17, glyph: 'carriage' });
    },
    film(c) {
      disc(c, c.p, 38, 2.52);
      // Expose each frame at its own time, then play the three captured positions backwards.
      for (let i = 1; i <= 2; i++)
        hazard(c, 'exposure', c.p, i * 0.45, 0, { fuse: 2.52 - i * 0.85 });
    },
    tarot(c) {
      for (let x = -1; x <= 1; x++)
        for (let y = -1; y <= 1; y++) {
          const delay = (x + y) % 2 ? 1.85 : 0.82;
          hazard(c, 'tile', { x: c.p.x + x * 59, y: c.p.y + y * 59 }, delay, 0.42, { r: 25 });
        }
    },
    puppet(c) {
      for (let i = 0; i < 3; i++) {
        const pos = point(c.p, c.aim + i * tau / 3, 105);
        World.confine(pos, 15);
        hazard(c, 'summon', pos, 1.08, 0, { r: 17 });
      }
    },
    clock(c) {
      for (let i = 0; i < 12; i++) {
        const a = i * tau / 12;
        shot(c, point(c.p, a, 153), a + Math.PI, 156, 0.8 + (i % 2) * 0.68,
          { glyph: 'shard', life: 1.13 });
      }
    },
    eclipse(c) {
      disc(c, c.p, 119, 0.86, 0.8, { band: 57 });
      disc(c, c.p, 59, 2.16, 0.42);
    },
  };
  function cast(s, e) {
    const p = s.player, aim = bearing(e, p);
    e.wind = 0.72;
    patterns[e.pattern]({ s, e, p, aim, side: aim + Math.PI / 2, travel: Math.atan2(p.lastY, p.lastX) });
  }
  function intersects(h, p) {
    const dx = p.x - h.x, dy = p.y - h.y;
    if (h.kind === 'beam') {
      const x = Math.cos(h.angle), y = Math.sin(h.angle);
      const along = Math.max(0, Math.min(h.length, dx * x + dy * y));
      return Math.hypot(dx - along * x, dy - along * y) < h.r + 7;
    }
    if (h.kind === 'tile') return Math.abs(dx) < h.r + 5 && Math.abs(dy) < h.r + 5;
    const distance = Math.hypot(dx, dy);
    return distance < h.r + 7 && (!h.band || distance > h.r - h.band - 7);
  }
  function advance(s, h, dt, hurt, makeEnemy, cap) {
    if (h.owner.dead) return false;
    if (h.kind === 'beam' && h.turn) {
      h.x = h.owner.x;
      h.y = h.owner.y;
    }
    h.age += dt;
    if (h.age < 0) return true;
    const p = s.player, c = { s, e: h.owner };
    if (h.kind === 'exposure') {
      disc(c, p, 38, h.fuse);
      return false;
    }
    if (h.kind === 'summon') {
      if (s.enemies.length < cap) makeEnemy('domino', h.x, h.y);
      return false;
    }
    if (h.turn) h.angle += h.turn * dt;
    if (h.expand) h.r += h.expand * dt;
    if (h.kind === 'shot') {
      const returning = h.reverseAt && h.age >= h.reverseAt;
      const step = dt * (returning ? -h.speed : h.speed);
      h.x += Math.cos(h.angle) * step;
      h.y += Math.sin(h.angle) * step;
      if (h.split && (h.age >= h.life || intersects(h, p))) {
        for (let i = 0; i < 6; i++) shot(c, h, h.angle + i * tau / 6, 140, 0.24, { life: 1.85 });
        if (intersects(h, p)) hurt(h.damage, h);
        return false;
      }
    }
    if (!h.hit && !h.mirror && intersects(h, p)) {
      if (h.slow) p.slow = true;
      else {
        hurt(h.damage, h);
        h.hit = true;
        if (h.kind === 'shot') return false;
      }
    }
    return h.age < h.life;
  }
  function draw(c, h) {
    if (h.kind === 'exposure') return;
    const warning = h.age < 0;
    const { oval, path, line, box, star, ink, cream } = Art;
    c.save();
    c.translate(h.x, h.y);
    if (h.kind === 'shot' && !warning) {
      c.rotate(h.angle);
      const r = h.r, red = '#dc6047';
      if (h.glyph === 'carriage') {
        box(c, -r, -r * 0.72, r * 2, r * 1.44, 5, '#526e78', ink);
        box(c, 1, -8, 8, 16, 2, cream, ink, 1.5);
      } else if (h.glyph === 'claw') {
        path(c, 'M-8 -8L3 -7L10 -2L2 -3L-3 -2L-3 2L2 3L10 2L3 7L-8 8Z', '#ddbd74');
      } else if (h.glyph === 'drop' || h.glyph === 'shard') {
        path(c, 'M-9 0Q0 -9 8 0Q0 9 -9 0Z', h.glyph === 'drop' ? '#70b8ac' : '#b4c8df');
      } else if (h.glyph === 'note') {
        oval(c, -2, 2, 6, 5, ink, cream, 1.3);
        line(c, 'M3 2V-9L8 -6', ink, 2.5);
      } else if (h.glyph === 'balloon' || h.glyph === 'spool') {
        oval(c, 0, 0, r, r, h.glyph === 'spool' ? '#dd8a5d' : '#c782a3', ink);
        oval(c, -2, -2, r * 0.42, r * 0.42, null, cream, 2);
      } else star(c, 0, 0, r, red, ink, 1.6, 4, 0.55);
      c.restore();
      return;
    }
    // Fill and outline the same world-space geometry used by collision, including safe centres.
    const color = h.slow ? '#956091' : '#c34931';
    const fading = warning ? Math.max(0, 1 + h.age / h.delay) : 1;
    c.fillStyle = warning ? 'rgba(212,85,43,' + (0.06 + 0.13 * fading) + ')' :
      (h.slow ? '#b475a66b' : '#f1854da8');
    c.strokeStyle = warning ? color : '#823e32';
    c.lineWidth = warning ? 2 : 3;
    if (warning) c.setLineDash(h.age < -0.95 ? [2, 7] : [7, 4]);
    c.beginPath();
    if (h.kind === 'beam' || (h.kind === 'shot' && h.trace)) {
      c.rotate(h.angle);
      c.roundRect(-h.r, -h.r, (h.length || h.trace) + 2 * h.r, h.r * 2, h.r);
    } else if (h.kind === 'tile') {
      c.roundRect(-h.r, -h.r, h.r * 2, h.r * 2, 4);
    } else {
      c.arc(0, 0, h.r, 0, tau);
      if (h.band) {
        c.moveTo(h.r - h.band, 0);
        c.arc(0, 0, h.r - h.band, 0, tau, true);
      }
    }
    c.fill('evenodd');
    c.stroke();
    c.setLineDash([]);
    if (h.kind === 'beam' && h.turn && warning) {
      line(c, 'M' + (h.length - 12) + ' 3q1 9 -2 16l-4 -6m4 6l6 -3', color, 2.5);
    } else if (h.buoy) {
      oval(c, 0, 0, 9, 5, '#de8d53', ink, 1.5);
      line(c, 'M0 0V-12l7 3l-7 2', '#79442d', 2);
    } else if (h.kind === 'summon') {
      box(c, -5, -10, 10, 19, 2, cream, ink, 1.4);
      line(c, 'M-4 0H4', ink, 1);
    } else if (h.kind === 'tile') {
      Art.suit(c, 0, 0, 0.43, 'heart');
    } else if (h.mirror) {
      oval(c, 0, -8, 10, 15, '#a4c0c0', ink, 1.5);
    }
    c.restore();
  }
  return { patterns, cast, aimCharge, advance, draw };
})();
