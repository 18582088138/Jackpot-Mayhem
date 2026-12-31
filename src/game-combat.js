'use strict';
// 敌人空间索引与自动武器系统。game.js 注入运行时上下文（init），
// 伤害结算经 GameActors，镜头反馈经 GameRender；本模块不持有游戏状态。
window.GameCombat = (() => {
  let S = null;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function init(env) {
    S = env;
  }

  // Enemy buckets rebuilt twice per step keep weapon, orbit and souvenir
  // searches local instead of scanning the whole roster every time.
  const gridCell = 96,
    gridColumns = Math.ceil(World.W / gridCell) + 1;
  const enemyGrid = new Map();
  function rebuildEnemyGrid() {
    enemyGrid.clear();
    for (const e of S.s().enemies) {
      if (e.dead) continue;
      const key = Math.floor(e.x / gridCell) + Math.floor(e.y / gridCell) * gridColumns;
      const bucket = enemyGrid.get(key);
      if (bucket) bucket.push(e);
      else enemyGrid.set(key, [e]);
    }
  }
  function forNearby(x, y, radius, fn) {
    if (radius >= 3072) {
      for (const e of S.s().enemies) if (!e.dead) fn(e);
      return;
    }
    const reach = Math.ceil((radius + 40) / gridCell),
      cx = Math.floor(x / gridCell),
      cy = Math.floor(y / gridCell);
    for (let gy = cy - reach; gy <= cy + reach; gy++)
      for (let gx = cx - reach; gx <= cx + reach; gx++) {
        const bucket = enemyGrid.get(gx + gy * gridColumns);
        if (bucket) for (const e of bucket) if (!e.dead) fn(e);
      }
  }
  function nearest(x, y, radius, exclude) {
    let closest = null,
      best = Infinity;
    forNearby(x, y, Number.isFinite(radius) ? radius : 3072, (e) => {
      if (e.rewindUntil || exclude?.has(e.id)) return;
      const d = (x - e.x) ** 2 + (y - e.y) ** 2;
      if (d < best) {
        best = d;
        closest = e;
      }
    });
    return closest;
  }

  function attackPower(s = S.s()) {
    return s.player.power * (1 + RewardStrategy.bonus(s, 'power'));
  }
  function attackSpeed(s) {
    return s.player.haste * (1 + RewardStrategy.bonus(s, 'haste'));
  }
  function rangeScale(s) {
    return 1 + RewardStrategy.bonus(s, 'range');
  }
  function weaponStats(s, id, level) {
    const base = Progression.weapon(id, level);
    const multiplier = s.rewardStrategy?.weaponMultipliers[id] ?? 1;
    return multiplier === 1 ? base : { ...base, damage: base.damage * multiplier };
  }
  function projectile(id, stats, e, offset = 0) {
    const s = S.s();
    const p = s.player,
      a = Math.atan2(e.y - p.y, e.x - p.x) + offset,
      lob = stats.style === 'blast',
      speed = stats.speed,
      range = rangeScale(s),
      flight = lob ? Math.min((0.92 + p.attackRange / speed) * range, dist(p, e) / speed) : (1.65 + p.attackRange / speed) * range;
    s.shots.push({
      id,
      level: stats.level,
      x: p.x,
      y: p.y - 22,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      lob,
      turnAt: stats.style === 'return' ? (stats.reach + p.attackRange) * range / speed : 0,
      returning: false,
      hitRadius: stats.hitRadius ?? 8,
      flight,
      life: flight,
      age: 0,
      rot: a,
      power: stats.damage * attackPower(s),
      pierce: (stats.pierce ?? 1) + (id === 'cards' ? p.bonus.pierce : 0),
      hit: new Set(),
    });
  }
  function impact(x, y, r, n, col, level, sound = 'blast') {
    const s = S.s();
    s.fx.push({ kind: 'ring', style: sound, x, y, r, life: 0.32, color: col, level });
    GameActors.burst(x, y, col, 15);
    forNearby(x, y, r + 17, (e) => {
      const dx = e.x - x,
        dy = e.y - 17 - y,
        d = Math.hypot(dx, dy);
      if (d < r + e.r) GameActors.damage(e, n, (dx / (d || 1)) * 115, (dy / (d || 1)) * 115, sound, col);
    });
    Sound.playAt(sound, x, y, s.player);
    GameRender.pulseAt(x, y, 0.6);
  }
  function orbs() {
    const s = S.s();
    const p = s.player,
      orbits = [];
    for (const [id, level] of Object.entries(s.weapons)) {
      const stats = weaponStats(s, id, level);
      if (stats.style !== 'orbit') continue;
      const count = stats.count, radius = (stats.radius + p.attackRange) * rangeScale(s);
      for (let i = 0; i < count; i++) {
        const angle = s.time * stats.rate + (i * Math.PI * 2) / count;
        orbits.push({
          id,
          level, cooldown: stats.cooldown, power: stats.damage * attackPower(s),
          tangent: Math.atan2(Math.cos(angle) * (radius - 14) * stats.rate, -Math.sin(angle) * radius * stats.rate),
          x: p.x + Math.cos(angle) * radius,
          y: p.y - 14 + Math.sin(angle) * (radius - 14),
        });
      }
    }
    for (let i = 0; i < p.bonus.orbit; i++) {
      const angle = -s.time * 2.7 + i * Math.PI * 2 / p.bonus.orbit;
      orbits.push({ id: 'orbit', level: 1, cooldown: S.cfg.weapons.orbit.cooldown, power: S.cfg.weapons.orbit.damage * attackPower(s),
        tangent: Math.atan2(-Math.cos(angle) * 68, Math.sin(angle) * 88),
        x: p.x + Math.cos(angle) * 88, y: p.y - 14 + Math.sin(angle) * 68 });
    }
    return orbits;
  }
  function chain(stats, color, target) {
    const s = S.s();
    const visited = new Set();
    let origin = s.player;
    const hits = stats.targets;
    const jumpRange = (stats.jump + s.player.attackRange) * rangeScale(s);
    for (let i = 0; target && i < hits; i++) {
      if (i && dist(origin, target) > jumpRange) break;
      visited.add(target.id);
      s.fx.push({ kind: 'arc', x: origin.x, y: origin.y - 20, toX: target.x,
        toY: target.y - 20, life: 0.24, color, level: stats.level, hop: i });
      const length = dist(origin, target) || 1;
      GameActors.damage(target, stats.damage * attackPower(s),
        (target.x - origin.x) / length * 45, (target.y - origin.y) / length * 45, 'chain', color);
      origin = target;
      target = nearest(origin.x, origin.y, jumpRange, visited);
    }
    Sound.play('chain');
  }
  function weapons(dt) {
    const s = S.s();
    const p = s.player;
    for (const [id, l] of Object.entries(s.weapons)) {
      const def = S.cfg.weapons[id];
      if (def.style === 'orbit') continue;
      const previousCd = s.cooldowns[id] || 0;
      const remaining = previousCd - dt;
      s.cooldowns[id] = remaining;
      if (remaining > 0) {
        const showWindup = previousCd > 0.11 && remaining <= 0.11;
        if (!showWindup || def.style === 'chain' || def.style === 'nova') continue;
      }
      const stats = weaponStats(s, id, l);
      const range = ((stats.range ?? Infinity) + p.attackRange) * rangeScale(s);
      const target = nearest(p.x, p.y, range);
      if (!target || dist(target, p) > range) continue;
      const aim = Math.atan2(target.y - p.y, target.x - p.x);
      if (remaining > 0) {
        s.fx.push({ kind: 'windup', weapon: id, level: l, angle: aim, life: remaining });
        continue;
      }
      p.recoil = 0.12;
      p.recoilX = Math.cos(aim);
      p.recoilY = Math.sin(aim);
      if (def.style === 'chain' || def.style === 'nova') {
        const occupied = s.fx.filter((effect) => effect.kind === 'cast').map((effect) => effect.slot);
        let slot = 0;
        while (occupied.includes(slot)) slot++;
        s.fx.push({ kind: 'cast', weapon: id, level: l, slot, facing: slot % 2 ? -p.face : p.face, life: 0.42 });
      }
      if (def.style === 'nova') {
        impact(p.x, p.y - 14, (stats.radius + p.bonus.area + p.attackRange) * rangeScale(s), stats.damage * attackPower(s), def.color ?? '#edc15d', l, 'nova');
      } else if (def.style === 'chain') {
        chain(stats, def.color, target);
      } else {
        const launchSound = def.style === 'blast' ? 'lob' : def.style === 'return' ? 'return' : 'shot';
        s.fx.push({ kind: 'release', x: p.x, y: p.y - 22, angle: aim, style: def.style, life: 0.13 });
        Sound.play(launchSound, (target.x - p.x) / 500);
        const baseCount = def.count ?? 1, spread = def.spread ?? 0.14;
        for (let i = 0; i < baseCount; i++) projectile(id, stats, target, (i - (baseCount - 1) / 2) * spread);
        for (let i = 0; i < stats.count - baseCount; i++) {
          const side = i % 2 === 0 ? 1 : -1;
          projectile(id, stats, target, side * ((baseCount + 1) / 2 + Math.floor(i / 2)) * spread);
        }
        if (id === 'cards' && p.bonus.extraCard) projectile(id, stats, target, l >= 5 ? 0.27 : -0.14);
      }
      s.cooldowns[id] = stats.cooldown / attackSpeed(s);
    }
    const orbit = orbs();
    if (orbit.length) {
      let reach = 0;
      for (const o of orbit) reach = Math.max(reach, Math.hypot(o.x - p.x, o.y - p.y));
      forNearby(p.x, p.y, reach + 52, (e) => {
        if (e.rewindUntil) return;
        for (const o of orbit) {
          if ((e.orbitHits?.[o.id] ?? 0) > s.time) continue;
          if (Math.hypot(e.x - o.x, e.y - 17 - o.y) < e.r + 12) {
            GameActors.damage(e, o.power, Math.cos(o.tangent) * 70, Math.sin(o.tangent) * 70, 'orbit');
            e.orbitHits ??= {};
            e.orbitHits[o.id] = s.time + o.cooldown / attackSpeed(s);
          }
        }
      });
    }
    for (const b of s.shots) {
      b.life -= dt;
      b.age += dt;
      const def = S.cfg.weapons[b.id];
      if (b.turnAt && b.age >= b.turnAt) {
        if (!b.returning) {
          b.returning = true;
          b.hit.clear();
          b.life = 3;
        }
        const dx = p.x - b.x, dy = p.y - 22 - b.y, d = Math.hypot(dx, dy);
        const speed = Progression.weapon(b.id, b.level).speed + p.speed * (1 + RewardStrategy.bonus(s, 'speed'));
        if (d <= speed * dt) {
          b.life = 0;
          continue;
        }
        b.vx = dx / d * speed;
        b.vy = dy / d * speed;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += dt * 8;
      if (b.lob) {
        if (b.life <= 0) {
          const radius = (Progression.weapon(b.id, b.level).radius + p.bonus.area + p.attackRange) * rangeScale(s);
          impact(b.x, b.y, radius, b.power, def.color ?? '#e8a56c', b.level);
        }
        continue;
      }
      forNearby(b.x, b.y, (b.hitRadius ?? 8) + 20, (e) => {
        if ((!b.turnAt && b.pierce <= 0) || e.rewindUntil || b.hit.has(e.id)) return;
        if (Math.hypot(e.x - b.x, e.y - 20 - b.y) < e.r + (b.hitRadius ?? 8)) {
          b.hit.add(e.id);
          GameActors.damage(e, b.power, b.vx * 0.24, b.vy * 0.24, b.returning ? 'recall' : def.style);
          if (!b.turnAt && --b.pierce <= 0) {
            b.life = 0;
            return;
          }
        }
      });
    }
    s.shots = s.shots.filter((b) => b.life > 0);
  }
  return { init, rebuildEnemyGrid, forNearby, nearest, attackPower, projectile, impact, orbs, chain, weapons };
})();
