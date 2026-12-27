'use strict';
window.BossAttacks = (() => {
  const tau = Math.PI * 2;
  const point = (origin, angle, distance) => ({
    x: origin.x + Math.cos(angle) * distance,
    y: origin.y + Math.sin(angle) * distance,
  });
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  // Distance and lateral speed govern the approach. The last beat leaves a punish window.
  function stance(range, strafe, recovery, sound, pitch, color) {
    return { range, strafe, recovery, sound, pitch, color };
  }
  const stances = {
    wheel: stance(136, .80, .90, 'ratchet', 1.12, '#efb34f'),
    popcorn: stance(178, .32, .72, 'kernel', 1.18, '#f5c361'),
    claw: stance(146, .18, .86, 'ratchet', .78, '#eab778'),
    teacup: stance(164, .98, .74, 'glass', 1.28, '#86d2bd'),
    duck: stance(142, .60, .78, 'whistle', 1.22, '#efbe69'),
    hammer: stance(95, .05, 1.10, 'bellStrike', .72, '#efa752'),
    kite: stance(174, 1.15, .68, 'stringSnap', 1.36, '#d58f8b'),
    conductor: stance(154, .40, .84, 'ratchet', 1.34, '#f0a67a'),
    charge: stance(156, .15, 1.04, 'motor', .78, '#edb956'),
    mirror: stance(188, .74, .82, 'glass', .92, '#a5cce1'),
    organ: stance(164, .24, .78, 'reed', .90, '#d6a0a9'),
    carousel: stance(117, .76, .98, 'stringSnap', .77, '#e5ac83'),
    floss: stance(157, .56, .76, 'kernel', .72, '#e2a5cc'),
    bumper: stance(137, .93, .94, 'motor', 1.22, '#ed8d68'),
    yoyo: stance(150, .87, .81, 'stringSnap', 1.04, '#e8a95c'),
    balloon: stance(203, .35, .88, 'kernel', .90, '#d1a6d8'),
    barrage: stance(182, .20, 1.08, 'firework', .96, '#f9b55b'),
    train: stance(175, .46, .98, 'whistle', .74, '#b2c9c0'),
    film: stance(184, .47, .87, 'ratchet', 1.60, '#e5c993'),
    tarot: stance(168, .61, .82, 'stringSnap', 1.62, '#ea9092'),
    puppet: stance(191, .33, .94, 'reed', 1.28, '#c7a2ca'),
    clock: stance(171, .63, .98, 'bellStrike', 1.15, '#e9c174'),
    eclipse: stance(151, .44, 1.12, 'bellStrike', .56, '#c5b7e8'),
  };
  function hazard(c, kind, pos, delay, life, options) {
    c.s.hazards.push({
      kind, owner: c.e, x: pos.x, y: pos.y, age: -delay, delay, life,
      damage: c.e.skillDamage, hits: c.e.friendly ? new Set() : null, ...options,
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
    e.wind = e.windTotal = 0.78;
  }
  const patterns = {
    wheel(c) {
      for (let beat = 0; beat < 2; beat++)
        for (let i = 0; i < 8; i++)
          shot(c, c.e, c.aim + (i + beat / 2) * tau / 8, 131, 0.78 + beat * .62,
            { glyph: 'pearl', trace: 54, life: 2.5 });
    },
    charge(c) {
      if (c.e.friendly) shot(c, c.e, c.aim, 335, .26, { r: 17, life: 1.03, glyph: 'reel' });
      else aimCharge(c.e, c.p);
    },
    barrage(c) {
      for (const i of [-1, 0, 1]) {
        const pos = point(c.p, c.side, i * 79);
        disc(c, pos, 28, .88 + (i + 1) * .34, .22, { firework: true, angle: c.aim + i * .31 });
      }
    },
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
      for (const i of (c.e.friendly ? [-1, 0, 1] : [-1.5, -0.5, 0.5, 1.5]))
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
      for (const offset of [0, 103]) {
        const patch = point(c.p, c.travel, offset);
        disc(c, patch, 51, 0.85, 3.0, { slow: true });
        disc(c, patch, 28, 2.12, .25, { caramel: true });
      }
    },
    bumper(c) {
      if (c.e.friendly) {
        shot(c, c.e, c.aim, 225, .22, { r: 13, life: 2.4, reverseAt: 1.2, glyph: 'reel' });
        return;
      }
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
          { trace: 445, life: 1.86, r: 17, glyph: 'carriage', engine: i === 0 });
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
        const next = point(c.p, c.aim + (i + 1) * tau / 3, 105);
        World.confine(next, 15);
        const middle = { x: (pos.x + next.x) / 2, y: (pos.y + next.y) / 2 };
        stripe(c, middle, bearing(pos, next), Math.hypot(next.x - pos.x, next.y - pos.y), 14, 1.72);
      }
    },
    clock(c) {
      for (let i = 0; i < 12; i++) {
        const a = i * tau / 12;
        shot(c, point(c.p, a, 153), a + Math.PI, 156, 0.8 + (i % 2) * 0.68,
          { glyph: 'hand', life: 1.13 });
      }
    },
    eclipse(c) {
      disc(c, c.p, 119, 0.86, 0.8, { band: 57 });
      disc(c, c.p, 59, 2.16, 0.42);
    },
  };
  function cast(s, e, p = s.player) {
    const aim = bearing(e, p), start = s.hazards.length;
    e.aimX = Math.cos(aim);
    e.aimY = Math.sin(aim);
    const travel = e.friendly ? bearing(p, s.player) : Math.atan2(p.lastY, p.lastX);
    const pattern = patterns[e.pattern] || patterns.wheel;
    pattern({ s, e, p, aim, side: aim + Math.PI / 2, travel });
    if (e.friendly || s.hazards.length === start) return;
    const planned = s.hazards.slice(start);
    e.wind = e.windTotal = Math.min(...planned.map(h => h.delay));
    const lastBeat = Math.max(...planned.map(h => h.delay + (h.kind === 'beam' && h.turn ? h.life : 0)));
    e.followThrough = lastBeat - e.wind;
  }
  function echo(s, item, strength, target) {
    const owner = { type: item.id, pattern: item.pattern, x: s.player.x, y: s.player.y,
      skillDamage: strength * s.player.power * (1 + RewardStrategy.bonus(s, 'power')), friendly: true, target };
    cast(s, owner, target);
  }
  function beat(s, e, pos) {
    if (s.time < (e.nextBeat || 0)) return;
    e.nextBeat = s.time + .12;
    e.release = .20;
    const style = stances[e.pattern] || stances.wheel;
    const voice = pos.voice || style.sound;
    Sound.playAt(e.friendly ? 'relicBeat' : voice, pos.x, pos.y, s.player, style.pitch);
    if (e.grade && !e.boss) return;
    if (!e.friendly) {
      const weight = beatWeight[voice] || (e.grade === 'pursuer' ? 1.25 : 0);
      const power = weight * Math.max(0, 1 - Math.hypot(pos.x - s.player.x, pos.y - s.player.y) / 280);
      if (power > (s.bossImpact?.power || 0)) s.bossImpact = { power, x: pos.x, y: pos.y };
    }
    s.fx.push({ kind: 'bossBeat', x: pos.x, y: pos.y, id: e.showVenue || e.type, color: e.friendly ? '#92e5be' : style.color,
      life: .30, friendly: e.friendly });
  }
  const beatWeight = { bellStrike: 3.4, motor: 3.1, firework: 2.8, whistle: 1.9, kernel: 1.4 };
  function stepBoss(s, e, dt, hurt) {
    const p = s.player, style = stances[e.pattern] || stances.wheel;
    e.special -= dt;
    e.release = Math.max(0, (e.release || 0) - dt);
    if (e.wind > 0) {
      e.wind = Math.max(0, e.wind - dt);
      if (!e.wind && (e.pattern === 'bumper' || e.pattern === 'charge')) {
        e.charge = .52;
        e.chargeHit = false;
        beat(s, e, e);
      }
      return;
    }
    if (e.charge > 0) {
      const ox = e.x, oy = e.y, stride = 350 * Math.min(dt, e.charge);
      e.x += e.aimX * stride; e.y += e.aimY * stride;
      World.confine(e, e.r * .48);
      const dx = e.x - ox, dy = e.y - oy;
      const along = Math.max(0, Math.min(1, ((p.x - ox) * dx + (p.y - oy) * dy) / (dx * dx + dy * dy || 1)));
      if (!e.chargeHit && Math.hypot(p.x - ox - dx * along, p.y - oy - dy * along) <= e.r + 10) {
        hurt(e.damage, e);
        e.chargeHit = true;
      }
      e.charge = Math.max(0, e.charge - dt);
      if (!e.charge) {
        beat(s, e, e);
        if (e.again) {
          e.again = false;
          aimCharge(e, p);
          Sound.playAt('warning', e.x, e.y, p, style.pitch);
        } else if (e.pattern === 'charge') {
          const a = Math.atan2(e.aimY, e.aimX);
          for (const side of [-1, 1]) shot({ s, e }, e, a + side * Math.PI / 2, 146, .44,
            { trace: 77, life: 1.25, glyph: 'reel' });
          e.followThrough = .44;
        }
      }
      return;
    }
    if (e.followThrough > 0) { e.followThrough -= dt; return; }
    if (e.recovery > 0) { e.recovery = Math.max(0, e.recovery - dt); return; }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
    if (e.special <= 0 && d <= 355) {
      cast(s, e);
      e.recovery = style.recovery;
      e.special = e.skillInterval;
      e.circleSide = -(e.circleSide || (e.id % 2 ? 1 : -1));
      Sound.playAt('warning', e.x, e.y, p, style.pitch);
      return;
    }
    const x = d ? dx / d : 1, y = d ? dy / d : 0;
    const forward = Math.max(-.88, Math.min(1.8, (d - style.range) / 48));
    const lateral = (e.circleSide || 1) * style.strafe * Math.min(1, 175 / (d || 1));
    const speed = e.speed * (e.syrup > 0 ? .6 : 1);
    const ox = e.x, oy = e.y;
    e.x += ((x * forward - y * lateral) * speed + e.kx) * dt;
    e.y += ((y * forward + x * lateral) * speed + e.ky) * dt;
    World.confine(e, e.r * .48);
    if (d > style.range + 30 && Math.hypot(e.x - ox, e.y - oy) < speed * dt * .4) {
      e.x -= y * (e.circleSide || 1) * speed * dt;
      e.y += x * (e.circleSide || 1) * speed * dt;
      World.confine(e, e.r * .48);
    }
  }
  function intersects(h, p) {
    const dx = p.x - h.x, dy = p.y - h.y;
    const pad = p.r ? p.r * .75 : 7;
    if (h.kind === 'beam') {
      const x = Math.cos(h.angle), y = Math.sin(h.angle);
      const along = Math.max(0, Math.min(h.length, dx * x + dy * y));
      return Math.hypot(dx - along * x, dy - along * y) < h.r + pad;
    }
    if (h.kind === 'tile') return Math.abs(dx) < h.r + pad - 2 && Math.abs(dy) < h.r + pad - 2;
    const distance = Math.hypot(dx, dy);
    return distance < h.r + pad && (!h.band || distance > h.r - h.band - pad);
  }
  function advance(s, h, dt, hurt, makeEnemy, cap, strike) {
    if (h.owner.dead) return false;
    if (h.kind === 'beam' && h.turn) {
      h.x = h.owner.x;
      h.y = h.owner.y;
    }
    const starting = h.age <= 0;
    h.age += dt;
    if (h.age < 0) return true;
    const friendly = h.owner.friendly, p = friendly ? h.owner.target : s.player, c = { s, e: h.owner };
    if (starting && !h.fired) {
      h.fired = true;
      beat(s, h.owner, h);
      if (h.firework) {
        for (let i = 0; i < 5; i++)
          shot(c, h, h.angle + i * tau / 5, 118, .18, { glyph: 'ember', life: .86 });
      }
    }
    if (h.kind === 'exposure') {
      disc(c, p, 38, h.fuse);
      return false;
    }
    if (h.kind === 'summon') {
      if (friendly) shot(c, h, bearing(h, p), 172, .12, { glyph: 'domino', r: 11, life: 1.1 });
      else if (s.enemies.length < cap) makeEnemy('domino', h.x, h.y);
      return false;
    }
    if (h.turn) h.angle += h.turn * dt;
    if (h.expand) h.r += h.expand * dt;
    if (h.driftX !== undefined) {
      h.x += h.driftX * dt;
      h.y += h.driftY * dt;
    }
    if (h.kind === 'shot') {
      const returning = h.reverseAt && h.age >= h.reverseAt;
      if (returning && !h.returning) {
        h.returning = true;
        h.hits?.clear();
      }
      const step = dt * (returning ? -h.speed : h.speed);
      h.x += Math.cos(h.angle) * step;
      h.y += Math.sin(h.angle) * step;
      const splitHit = h.split && (friendly ? s.enemies.some(e => !e.dead && !e.rewindUntil && intersects(h, e)) : intersects(h, p));
      if (h.split && (h.age >= h.life || splitHit)) {
        beat(s, h.owner, h);
        for (let i = 0; i < 6; i++) shot(c, h, h.angle + i * tau / 6, 140, 0.24, { life: 1.85 });
        h.life = h.age;
      }
    }
    if (friendly && !h.mirror) {
      for (const e of s.enemies) {
        if (e.dead || e.rewindUntil || h.hits.has(e.id) || !intersects(h, e)) continue;
        if (h.slow) e.syrup = .12;
        else {
          h.hits.add(e.id);
          strike(e, h);
        }
      }
    } else if (!friendly && !h.hit && !h.mirror && intersects(h, p)) {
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
    const warning = h.age < 0, friendly = h.owner.friendly;
    const signature = (stances[h.owner.pattern] || stances.wheel).color;
    const { oval, path, line, box, star, ink, cream } = Art;
    c.save();
    c.translate(h.x, h.y);
    if (friendly && h.kind === 'shot' && !warning)
      oval(c, 0, 0, h.r + 2.5, h.r + 2.5, '#407c72b0', '#b9ffe4', 1.8);
    if (h.kind === 'shot' && !warning) {
      if (h.glyph === 'spool') {
        c.beginPath();
        c.moveTo(h.owner.x - h.x, h.owner.y - h.y);
        c.quadraticCurveTo((h.owner.x - h.x) * .45, (h.owner.y - h.y) * .45 + 11, 0, 0);
        c.strokeStyle = friendly ? '#9ef5c9aa' : '#e5ac8299'; c.lineWidth = 1.4; c.stroke();
      }
      c.rotate(h.angle);
      const r = h.r, red = friendly ? '#80d4ae' : '#dc6047';
      if (h.glyph === 'carriage') {
        box(c, -17, -10, 34, 19, 4, h.engine ? '#426666' : '#79604c', ink, 2);
        if (h.engine) {
          box(c, -14, -16, 12, 17, 2, '#658083', ink, 1.6);
          box(c, -12, -13, 7, 7, 1, cream, ink, 1);
          box(c, 5, -17, 6, 9, 1, '#a78a61', ink, 1.4);
          oval(c, 15, -3, 4, 4, '#ffe096', ink, 1);
        } else for (const x of [-12, -2, 8]) box(c, x, -6, 7, 7, 1, cream, ink, 1.1);
        for (const x of [-10, 9]) {
          oval(c, x, 9, 5, 5, '#554d46', ink, 1.4);
          oval(c, x + Math.cos(h.age * 25) * 2, 9 + Math.sin(h.age * 25) * 2, 1.6, 1.6, cream, null);
        }
      } else if (h.glyph === 'pearl' || h.glyph === 'reel') {
        oval(c, 0, 0, r, r * .85, signature, ink, 1.8);
        if (h.glyph === 'pearl') oval(c, -2, -2, 2.6, 2.3, cream, null);
        else Art.label(c, '7', 0, 0, r * 1.5, ink);
      } else if (h.glyph === 'hand') {
        path(c, 'M-10 -3L5 -2L11 0L5 2L-10 3L-7 0Z', signature, ink, 1.3);
        oval(c, -5, 0, 2, 2, cream, ink, 1);
      } else if (h.glyph === 'domino') {
        box(c, -7, -10, 14, 20, 2, cream, ink, 1.8);
        line(c, 'M-6 0H6M-2 -6h2m0 12h2', ink, 2);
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
    const color = friendly ? '#a9f4d2' : signature;
    const fading = warning ? Math.max(0, 1 + h.age / h.delay) : 1;
    c.fillStyle = friendly ? (warning ? '#62bd9b20' : '#66bf9f48') :
      warning ? 'rgba(225,85,56,' + (0.1 + 0.18 * fading) + ')' : signature + '90';
    c.strokeStyle = friendly || warning ? color : '#823e32';
    c.lineWidth = warning ? 2.5 : 3;
    if (warning && !friendly) c.setLineDash(h.age < -0.95 ? [2, 7] : [7, 4]);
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
    if (h.mark) {
      StoryCombat.drawMark(c, h, warning);
    } else if (h.glyph === 'carriage' && warning) {
      const length = h.trace;
      for (let x = 6; x < length; x += 24)
        box(c, x, -h.r * .70, 4, h.r * 1.40, 1, '#74594980', null);
      line(c, 'M0 -8H' + length + 'M0 8H' + length, color, 1.6);
    } else if (h.kind === 'shot' && warning && !h.trace) {
      c.rotate(h.angle);
      path(c, 'M7 -2L19 0L7 2Z', color, ink, .8);
    } else if (h.kind === 'beam' && h.turn && warning) {
      line(c, 'M' + (h.length - 12) + ' 3q1 9 -2 16l-4 -6m4 6l6 -3', color, 2.5);
    } else if (h.kind === 'beam') {
      line(c, 'M0 0H' + h.length, color, warning ? 1 : 3);
      for (const x of [0, h.length]) star(c, x, 0, warning ? 4 : 7, color, ink, 1.2);
    } else if (h.owner.pattern === 'hammer' && !h.band) {
      const lift = warning ? 57 * (1 - fading ** 4) : 0;
      Art.local(c, 0, -5 - lift, 1, -.18 + (1 - lift / 57) * .40, () => {
        box(c, -3, -29, 6, 26, 2, '#ba8156', ink, 2);
        box(c, -14, -6, 28, 13, 2, '#edbc6c', ink, 2.2);
        line(c, 'M-10 -3H10', cream, 2);
      });
    } else if (h.owner.pattern === 'film') {
      const r = h.r * .64;
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
        Art.local(c, 0, 0, 1, a, () => line(c, 'M' + (-r) + ' -7V' + (-r) + 'H-7', color, 2));
    } else if (h.kind === 'area' && !h.band && !h.buoy && !h.mirror) {
      Art.local(c, 0, 0, warning ? .42 + .22 * fading : .74, 0, () => BossArt.relic(c, h.owner.type));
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
  function exposed(e) {
    return e.recovery > 0 && !(e.wind > 0 || e.charge > 0 || e.followThrough > 0);
  }
  function drawBeat(c, f) {
    const t = 1 - f.life / .30, r = 11 + 24 * t;
    c.globalAlpha = Math.min(1, f.life * 6);
    Art.oval(c, f.x, f.y, r, r * .52, null, f.color, 3.5 - 2.4 * t);
    Art.local(c, f.x, f.y - 16 - 8 * t, (f.friendly ? .52 : .72) * (1 - t * .30), 0,
      () => BossArt.relic(c, f.id));
  }
  return { patterns, cast, aimCharge, stepBoss, echo, exposed, advance, draw, drawBeat,
    hazard, shot, disc, stripe };
})();
