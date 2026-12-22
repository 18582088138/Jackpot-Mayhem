'use strict';
// decorate(s, makeEnemy(...), grade, venueId) runs once at spawn. grade is
// mob, elite, mini, boss, pursuer or final. step returns true when it runs the AI.
// The final encounter reads the three claimed seven venues from s.story.
window.StoryCombat = (() => {
  const halfPi = Math.PI / 2;
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const point = (p, a, d) => ({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d });
  const sign = e => e.id % 2 ? 1 : -1;
  const { hazard, shot, disc, stripe } = BossAttacks;

  function decorate(s, e, grade, venueId) {
    e.grade = grade;
    e.venueId = venueId;
    const v = StoryPark.venues[venueId];
    if (grade === 'pursuer') {
      e.skin = v.pursuerSkin;
      e.special = 1.3;
      e.trail = [];
      e.sampleIn = 0;
      e.turnSide = sign(e);
    } else if (grade === 'final') {
      e.skin = 'encore';
      e.act = 1;
      e.special = .9;
      e.salvos = 0;
      e.replayIndex = 0;
      // Picking up a seven appends its escort. Waiting and rewinding keep its
      // place in the roster, so the three windows light in pickup order.
      e.replayVenues = s.story.pursuers.map(escort => escort.venueId);
      e.encoreFloor = Math.ceil(e.maxHp * 2 / 3);
    } else if (!e.boss) {
      const mob = v?.mobs.find(m => m.base === e.type);
      if (mob) {
        e.skin = mob.skin;
        e.pattern = Catalog.enemies[venueId].pattern;
      }
      e.skillDamage = Math.max(1, Math.round(e.damage * .8));
      e.special = .75 + (e.id * 17 % 31) * .075;
      if (grade === 'elite') {
        e.hp = e.maxHp = Math.ceil(e.maxHp * 2.2 + 18);
        e.commandIn = 2.0;
      }
    }
    return e;
  }

  function walk(e, a, speed, dt) {
    if (e.syrup > 0) speed *= .6;
    if (e.stun > 0) speed = 0;
    const dx = Math.cos(a) * speed, dy = Math.sin(a) * speed;
    const x = e.x, y = e.y;
    e.x += (dx + e.kx) * dt;
    e.y += (dy + e.ky) * dt;
    World.confine(e, e.r * .48);
    if (speed > 0 && Math.hypot(e.x - x, e.y - y) < speed * dt * .45) {
      e.x -= dy * sign(e) * dt;
      e.y += dx * sign(e) * dt;
      World.confine(e, e.r * .48);
    }
  }

  // The passage between the two lines turns with the foreman. Followers retain
  // their seats until the whistle ends. At most six bodies can answer one call.
  function muster(s, e) {
    const c = {s, e}, a = angle(e, s.player);
    for (let i = 0; i < 2; i++)
      disc(c, e, 14 + i * 6, .18 + i * .33, .16,
        { mirror: true, mark: 'knock', voice: 'ratchet' });
    const crew = s.enemies.filter(n => n !== e && !n.dead && !n.boss && n.grade !== 'elite' &&
      !n.formation && distance(e, n) < 225 && n.venueId === e.venueId && (e.venueId || n.type === 'chip'));
    crew.sort((a, b) => distance(e, a) - distance(e, b));
    crew.slice(0, 6).forEach((n, i) => {
      n.formation = { leader: e, side: i % 2 ? -1 : 1, rank: Math.floor(i / 2), until: s.time + 3.5 };
    });
    for (const side of [-1, 1]) {
      shot(c, point(e, a + halfPi, side * 48), a, 146, .94,
        { r: 9, life: 1.65, trace: 185, glyph: 'pearl' });
    }
    e.commandIn = 6.8;
  }

  function march(s, e, dt) {
    const f = e.formation, leader = f.leader;
    if (leader.dead || s.time >= f.until || !s.enemies.includes(leader)) {
      e.formation = null;
      return false;
    }
    const heading = angle(leader, s.player);
    const pos = point(point(leader, heading, 32 - f.rank * 31), heading + halfPi, f.side * 49);
    walk(e, angle(e, pos), Math.min(1.9 * e.speed, distance(e, pos) * 4), dt);
    return true;
  }

  // Rolling, carrying and flanking enemies apply pressure with their bodies.
  // The prop specialists commit to short, locked attacks with room to sidestep.
  function crowdAttack(s, e, a) {
    const c = {s, e}, p = s.player;
    switch (e.skin) {
      case 'filmWorm':
        stripe(c, point(e, a, 53), a, 106, 13, .69, .32, { mark: 'film', voice: 'ratchet' });
        break;
      case 'flashBulb':
        hazard(c, 'tile', p, .83, .18, { r: 24, mark: 'flash', voice: 'glass' });
        break;
      case 'kernelKid':
        e.hopStart = s.time;
        disc(c, e, 37, .92, .24, { mark: 'kernel', voice: 'kernel' });
        break;
      case 'sugarSpool':
        stripe(c, point(e, a, 46), a, 92, 16, .69, 1.55, { slow: true, mark: 'sugar' });
        break;
      case 'threadRunner':
        stripe(c, point(e, a, 38), a, 76, 10, .72, .7, { mark: 'thread', voice: 'stringSnap' });
        break;
      case 'stageGlove':
        for (const side of [-1, 1]) {
          const from = point(p, a + side * halfPi, 78);
          shot(c, from, a - side * halfPi, 118, .84, { r: 9, life: .64, trace: 70, glyph: 'claw', mark: 'glove' });
        }
        break;
      case 'dominoDouble':
        for (const i of [-1, 0, 1]) {
          hazard(c, 'tile', point(p, a + halfPi, i * 36), .72 + (i + 1) * .14, .22,
            { r: 14, mark: 'domino', voice: 'stringSnap' });
        }
        break;
      case 'paddleFish':
        startRun(c, a, Math.min(distance(e, p) + 28, 148), 215, .72, 'wake');
        break;
      case 'rakeSteward':
        stripe(c, point(e, a, 64), a + halfPi, 122, 18, .83, .28, { mark: 'rake', voice: 'ratchet' });
        break;
      default:
        return false;
    }
    e.hold = e.skin === 'kernelKid' ? .94 : .46;
    e.atk = Math.max(e.atk, e.hold);
    return true;
  }

  function crowdStep(s, e, dt, hurt) {
    if (e.formation && march(s, e, dt)) return true;
    const p = s.player, d = distance(e, p), a = angle(e, p);
    if (e.grade === 'elite') {
      e.commandIn -= dt;
      if (e.commandIn <= 0 && d < 275 && !e.run && e.stun <= 0) muster(s, e);
    }
    if (e.run) { drive(s, e, dt, hurt); return true; }
    if (e.hold > 0) { e.hold -= dt; walk(e, a, 0, dt); return true; }
    if (e.stun > 0) { walk(e, a, 0, dt); return true; }
    e.special -= dt;
    if (e.special <= 0 && d < (e.skin === 'kernelKid' ? 80 : 150)) {
      e.special = 2.8 + (e.id % 7) * .17;
      // Keep packed waves readable. Movement and elite signals continue while
      // another four specialists are already drawing patterns on this floor.
      const busy = new Set(s.hazards.filter(h => !h.owner.boss && !h.owner.friendly).map(h => h.owner));
      if (busy.size < 4 && crowdAttack(s, e, a)) return true;
    }
    let heading = a, speed = e.speed;
    const slot = Math.floor(e.id / 3) % 3 - 1;
    switch (e.skin) {
      case 'lensCap':
        // Straight rolling columns hold a bearing, including after the hero turns.
        if (!e.lane || s.time >= e.lane.until) {
          e.lane = { a: angle(e, {x: p.x, y: p.y + slot * 34}), until: s.time + .90 };
        }
        heading = e.lane.a;
        speed *= 1.24;
        break;
      case 'paperPorter':
        heading = angle(e, {x: p.x + slot * Math.min(40, d / 2), y: p.y});
        break;
      case 'ticketCrab': {
        if (e.scuttleUntil > s.time) {
          heading = e.scuttleAngle;
          speed *= 1.48;
        } else {
          const flank = { x: p.x + sign(e) * 72, y: p.y };
          heading = angle(e, flank);
          if (distance(e, flank) < 26) {
            e.scuttleAngle = e.x > p.x ? Math.PI : 0;
            e.scuttleUntil = s.time + 1.35;
          }
        }
        break;
      }
      case 'diePage':
        heading = Math.abs(e.y - p.y) > 21 ? Math.sign(p.y - e.y) * halfPi : e.x > p.x ? Math.PI : 0;
        break;
      case 'ringSailor': case 'chipRunner': case 'threadRunner':
        heading += Math.sin(s.time * 1.65 + (e.skin === 'chipRunner' ? 0 : e.phase)) * .76;
        break;
      case 'stageGlove':
        heading += sign(e) * Math.min(.70, d / 125);
        break;
      case 'filmWorm':
        speed *= .4 + .9 * Math.sin(s.time * 4 + e.phase) ** 2;
        break;
    }
    walk(e, heading, speed, dt);
    return true;
  }

  // Lock both the printed lane and the body to the same endpoints. A wall stops
  // the vehicle instead of letting obstacle steering turn its charge into the hero.
  function startRun(c, a, length, speed, delay, mark) {
    const e = c.e;
    e.aimX = Math.cos(a); e.aimY = Math.sin(a);
    e.wind = e.windTotal = delay;
    e.run = { a, speed, left: length, hit: false };
    e.atk = Math.max(e.atk, delay + length / speed + .18);
    hazard(c, 'beam', e, delay, .09, { angle: a, length, r: e.r, mirror: true, mark,
      voice: mark === 'wake' ? 'whistle' : 'motor' });
  }

  function drive(s, e, dt, hurt) {
    const run = e.run;
    if (e.wind > 0) { e.wind = Math.max(0, e.wind - dt); return; }
    const stride = Math.min(run.left, run.speed * dt);
    const x = e.x, y = e.y, target = point(e, run.a, stride);
    e.x = target.x; e.y = target.y;
    World.confine(e, e.r * .48);
    const blocked = distance(e, target) > 1;
    const dx = e.x - x, dy = e.y - y, p = s.player;
    const t = Math.max(0, Math.min(1, ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy || 1)));
    if (!run.hit && Math.hypot(p.x - x - t * dx, p.y - y - t * dy) < e.r + 7) {
      hurt(e.damage, e);
      run.hit = true;
    }
    run.left -= stride;
    if (blocked || run.left <= .01) e.run = null;
  }

  function track(s, e, dt) {
    e.sampleIn -= dt;
    if (e.sampleIn > 0) return;
    e.sampleIn = .29;
    e.trail.unshift({ x: s.player.x, y: s.player.y });
    if (e.trail.length > 6) e.trail.pop();
  }

  function chaseCast(s, e, a) {
    const c = {s, e}, p = s.player, side = a + halfPi;
    e.turnSide *= -1;
    e.aimX = Math.cos(a);
    e.aimY = Math.sin(a);
    Sound.playAt('warning', e.x, e.y, p, 1.10);
    switch (e.venueId) {
      case 'film':
        e.trail.forEach((pos, i) => {
          hazard(c, 'tile', pos, .80 + i * .22, .19, { r: 30, mark: 'frame', frame: e.trail.length - i,
            voice: 'ratchet' });
        });
        e.special = 2.95;
        break;
      case 'popcorn': {
        const length = Math.min(312, distance(e, p) + 88);
        startRun(c, a, length, 326, .85, 'steam');
        for (let i = 1; i <= 6; i++) {
          const pos = point(point(e, a, length * i / 6), side, (i % 2 ? 1 : -1) * 18);
          disc(c, pos, 28, 1.09 + i * .20, .24, { mark: 'kernel', voice: 'kernel' });
        }
        e.special = 3.12;
        break;
      }
      case 'puppet':
        for (const beat of [0, 1]) {
          const center = point(p, a, beat * 62);
          const clampAngle = side + beat * e.turnSide * .55;
          for (const flank of [-1, 1]) {
            const from = point(center, clampAngle, flank * 101);
            shot(c, from, angle(from, center), 151, .84 + beat * .82,
              { r: 12, trace: 92, life: .69, glyph: 'domino', mark: 'glove', voice: 'stringSnap' });
          }
        }
        e.special = 3.04;
        break;
      case 'duck': {
        const flank = point(p, side, e.turnSide * 83);
        startRun(c, angle(e, flank), Math.min(265, distance(e, flank)), 238, .78, 'wake');
        let last;
        for (const pos of e.trail) {
          if (last && distance(pos, last) < 36) continue;
          disc(c, pos, 19, .91, 1.78, { buoy: true, voice: 'whistle' });
          last = pos;
        }
        e.special = 2.92;
        break;
      }
      case 'roulette':
        startRun(c, a - e.turnSide * .29, Math.min(180, distance(e, p) + 25), 275, .70, 'bank');
        e.nextBank = true;
        e.special = 3.76;
        break;
    }
  }

  function chaseStep(s, e, dt, hurt) {
    const p = s.player, a = angle(e, p), d = distance(e, p);
    if (!e.trail.length) e.nextBank = false;
    track(s, e, dt);
    e.special -= dt;
    e.release = Math.max(0, (e.release || 0) - dt);
    if (e.run) { drive(s, e, dt, hurt); return true; }
    if (e.nextBank) {
      e.nextBank = false;
      const c = {s, e};
      startRun(c, a, Math.min(205, d + 47), 294, .64, 'bank');
      for (let beat = 0; beat < 2; beat++) {
        for (let lane = -2; lane <= 2; lane++) {
          shot(c, e, a + (lane + beat * .5) * .32, 157, .74 + beat * .59,
            { r: 7, trace: 58, life: 1.72, glyph: 'pearl', voice: 'ratchet' });
        }
      }
      return true;
    }
    if (e.special <= 0 && d <= 310) {
      chaseCast(s, e, a);
      return true;
    }
    const offset = (e.venueId === 'duck' ? .73 : e.venueId === 'puppet' ? .38 : .17) * e.turnSide;
    // Swing past at close range. Only the locked charge or a released hazard hits.
    const heading = a + (d < 58 ? e.turnSide * 1.82 : offset);
    walk(e, heading, e.speed * (d > 280 ? 2.15 : 1.35), dt);
    return true;
  }

  function ticketRows(s, e) {
    const c = {s, e}, p = s.player, a = angle(e, p);
    // Leave 100px of paper punched out. Row two arrives 1.25s after row one,
    // enough to cross to its offset opening at ordinary walking speed.
    const sign = e.salvos % 2 ? 1 : -1;
    for (const row of [0, 1]) {
      const center = point(p, a, -156 - row * 84);
      const gap = (row ? -1 : 1) * sign * 48;
      for (const [low, high] of [[-284, gap - 60], [gap + 60, 284]]) {
        const from = point(center, a + halfPi, low);
        hazard(c, 'beam', from, .89 + row * .60, 2.72 + row * .65, {
          angle: a + halfPi, length: high - low, r: 10, driftX: Math.cos(a) * 130, driftY: Math.sin(a) * 130,
          mark: 'ticket', voice: 'ratchet',
        });
      }
    }
    e.salvos++;
    e.special = 4.98;
  }

  function replay(s, e) {
    const id = e.replayVenues[e.replayIndex % e.replayVenues.length];
    e.showVenue = id;
    e.pattern = Catalog.enemies[id].pattern;
    Sound.playAt('warning', e.x, e.y, s.player, 1 + .1 * (e.replayIndex % 3));
    const start = s.hazards.length;
    BossAttacks.cast(s, e);
    for (const h of s.hazards.slice(start)) {
      // Actors on the encore stage are scenery doubles: the same three marks
      // land and the strings close exactly as they did in the theatre.
      if (h.kind === 'summon') Object.assign(h, { kind: 'tile', life: .46, mark: 'domino' });
    }
    e.replayIndex++;
    e.special = 1.0;
  }

  function ratchet(s, e) {
    const c = {s, e};
    for (let i = 0; i < 3; i++)
      disc(c, e, 21 + i * 8, .35 + i * .38, .17,
        { mirror: true, mark: 'knock', voice: 'ratchet' });
    disc(c, e, 34, 1.57, 2.1, { band: 13, expand: 148, mark: 'wave', voice: 'bellStrike' });
    e.wind = e.windTotal = 1.57;
    e.special = 4.66;
    e.openIn = 2.20;
  }

  function finaleStep(s, e, dt) {
    e.special -= dt;
    e.wind = Math.max(0, (e.wind || 0) - dt);
    e.release = Math.max(0, (e.release || 0) - dt);
    e.followThrough = 0;
    e.recovery = Math.max(0, (e.recovery || 0) - dt);
    if (e.openIn > 0) {
      e.openIn -= dt;
      if (e.openIn <= 0) {
        e.encoreFloor = 0;
        e.recovery = 1.5;
      }
    }
    if (e.special > 0) return true;
    if (e.act === 1 && e.salvos && e.hp <= e.encoreFloor) {
      e.act = 2;
      e.encoreFloor = Math.ceil(e.maxHp / 3);
    }
    if (e.act === 2) {
      // Film records live positions and duck leaves buoys. Let all issued
      // hazards finish before another venue window lights up.
      if (s.hazards.some(h => h.owner === e && !h.done)) return true;
      if (e.replayIndex >= e.replayVenues.length && e.hp <= e.encoreFloor) {
        e.act = 3;
        e.pattern = 'clock';
        e.showVenue = null;
        e.encoreFloor = 1;
      } else {
        replay(s, e);
        return true;
      }
    }
    if (e.act === 3) ratchet(s, e);
    else ticketRows(s, e);
    return true;
  }

  function step(s, e, dt, hurt) {
    if (e.grade === 'final') return finaleStep(s, e, dt);
    if (e.grade === 'pursuer') return chaseStep(s, e, dt, hurt);
    if (!e.boss && (e.grade === 'elite' || e.formation || StoryPark.venues[e.venueId]))
      return crowdStep(s, e, dt, hurt);
    return false;
  }

  // BossAttacks draws the exact hit shape first, then calls this in its local
  // coordinate system. Beams and traced shot warnings already face +X here.
  function drawMark(c, h, warning) {
    const { line, path, box, oval, label, star, ink, cream } = Art;
    const light = warning ? cream : '#fff9d9';
    const edge = '#603e38', r = h.r;
    switch (h.mark) {
      case 'ticket':
        box(c, 0, -r + 1, h.length, r * 2 - 2, 3, warning ? '#eac77a80' : '#e8b764', edge, 1.6);
        for (let x = 12; x < h.length - 6; x += 31) {
          line(c, 'M' + x + ' -8v3m0 10v3', edge, 1.6);
          line(c, 'M' + (x + 6) + ' 3l4 -5 4 5', light, 1.9);
        }
        break;
      case 'frame':
        if (!warning)
          box(c, -r + 3, -r + 3, r * 2 - 6, r * 2 - 6, 2, '#fff0cda3', null);
        for (const side of [-1, 1])
          for (let x = -r + 5; x < r - 4; x += 10)
            box(c, x, side * (r - 6) - 2, 5, 4, .8, light, edge, .7);
        label(c, h.frame, 0, 0, 15, light, edge);
        break;
      case 'glove':
        path(c, 'M-6 5l-4-4q-2-4 1-4l4 3-3-8q1-3 3-1l3 6-1-9q2-2 3 0l2 8 1-7q2-2 3 1l-1 7 3-3q3-1 2 2l-5 9Z',
          warning ? '#f2ddc3b0' : cream, edge, 1.3);
        break;
      case 'steam': case 'bank': case 'wake':
        for (let x = 16; x < h.length - 9; x += 37) {
          line(c, 'M' + x + ' -5l8 5-8 5', light, 2.2);
        }
        if (h.mark === 'wake') line(c, 'M0 -3Q24 -8 38 -3T74 -3', '#d6faff', 2);
        else if (h.mark === 'steam') line(c, 'M0 -6q-7-5 0-10t0-10M7 -5q-6-4 0-8', light, 2.4);
        else line(c, 'M1 -10L12 0 1 10', '#ffc554', 3);
        break;
      case 'film': case 'thread': case 'sugar': case 'rake': {
        const tint = h.mark === 'sugar' ? '#ffc1ca' : light;
        line(c, 'M0 0H' + h.length, tint, 2.2);
        for (let x = 4; x < h.length; x += 14)
          line(c, 'M' + x + ' -4l3 7', tint, 1.5);
        break;
      }
      case 'flash':
        star(c, 0, 0, warning ? 8 : 16, light, edge, 1.3);
        break;
      case 'kernel':
        for (const [x, y] of [[-4, 2], [1, -3], [5, 3]])
          oval(c, x, y, 4.6, 5.5, '#ffdf9c', edge, 1.2);
        break;
      case 'domino':
        box(c, -6, -10, 12, 20, 2, cream, edge, 1.3);
        line(c, 'M-4 0h8M-1 -5h2m-2 10h2', edge, 1.8);
        break;
      case 'knock':
        if (!warning) star(c, 0, 0, 9, light, edge, 1.6);
        break;
      case 'wave':
        if (!warning)
          for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            Art.local(c, Math.cos(a) * (r - 6), Math.sin(a) * (r - 6), 1, a,
              () => line(c, 'M-2 -4l4 4-4 4', light, 1.6));
          }
        break;
    }
  }

  function pose(c, s, e) {
    if (e.entryDelay > 0) c.translate(0, -e.entryDelay * 14);
    if (e.rewindUntil) c.scale(1.04, .87);
    if (e.hopStart !== undefined) {
      const age = s.time - e.hopStart;
      if (age < .92) c.translate(0, -10 * Math.abs(Math.sin(age * Math.PI * 2 / .92)));
    }
    if (e.grade === 'final' && e.recovery > 0) {
      c.rotate(-.13 * Math.min(1, e.recovery * 4));
      c.scale(1.07, .86);
    }
  }

  function drawActor(c, e, flip) {
    const { local, box, line, oval, label, ink, cream } = Art;
    if (e.grade === 'elite') {
      local(c, e.x + 11 * flip, e.y - 25, 1, -.28 * flip, () => {
        box(c, -8, -5, 16, 10, 3, '#902f44', cream, 1.4);
        line(c, 'M-5 2l3-4 3 4m0 0 3-4 2 4', '#ffd267', 1.8);
      });
    }
    if (e.grade !== 'final') return;
    local(c, e.x, e.y - 103, 1, 0, () => {
      box(c, -36, -9, 72, 18, 5, '#493638', '#f3c577', 1.6);
      if (e.act === 2) {
        e.replayVenues.forEach((id, i) => {
          const x = (i - 1) * 22;
          if (e.showVenue === id) box(c, x - 10, -8, 20, 16, 4, '#ffdc88', null);
          c.save();
          c.globalAlpha = e.showVenue === id ? 1 : .46;
          local(c, x, 0, .53, 0, () => BossArt.relic(c, id));
          c.restore();
        });
      } else if (e.act === 3) {
        label(c, '1', 0, 0, 15, '#ffd388', ink);
        const beats = Math.floor((1.57 - e.wind - .35 + .001) / .38) + 1;
        for (let i = 0; i < 3; i++)
          oval(c, -22 + i * 22, 13, 3, 2.6, i < beats ? '#ffde87' : '#705756', ink, 1);
      } else label(c, '兑奖通道', 0, 0, 11, cream);
    });
    if (e.recovery > 0) {
      local(c, e.x + 3, e.y - 38, 1, e.recovery * 4, () => {
        oval(c, 0, 0, 10, 10, '#ac8651', '#baf1bc', 2);
        for (let i = 0; i < 6; i++)
          local(c, 0, 0, 1, i * Math.PI / 3, () => box(c, 7, -2.6, 6, 5.2, 1, '#ebbd66', ink, .8));
        oval(c, 0, 0, 3, 3, cream, ink, 1);
      });
    }
  }

  return { decorate, step, drawMark, pose, drawActor };
})();
