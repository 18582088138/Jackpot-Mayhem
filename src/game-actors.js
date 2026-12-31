'use strict';
// 敌人生成、粒子/浮字特效与伤害结算。game.js 注入运行时上下文（init），
// 本模块不持有游戏状态：每次调用经 env 取当前 state，reset 后自动看到新对象。
window.GameActors = (() => {
  const { W, H } = World;
  const limit = (n, l, h) => Math.max(l, Math.min(h, n));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const tempHpColors = ['#70e4dc', '#ffcd58', '#c49cfa', '#abdf79'];
  let S = null;
  let serial = 0;
  const numbers = new Map();

  function init(env) {
    S = env;
  }
  function hooks() {
    // StoryRun 回调所需的钩子集：生成/掉落/拾取由本模块提供，其余来自 game.js。
    return {
      makeEnemy, drop, pickup,
      finish: (win) => S.finish(win),
      notify: S.notify,
      fit: () => S.fit(),
    };
  }

  function makeEnemy(type, x, y, list) {
    const s = S.s();
    const recipe = S.cfg.enemies[type],
      boss = !!recipe.relic,
      diff = s.difficulty,
      scale = boss ? 1.38 : 1;
    const spawnWave = Progression.waveAt(S.mode(), s.time);
    const stats = Progression.enemy(recipe, spawnWave, S.mode(), diff);
    const e = {
      id: serial++,
      type,
      skin: recipe.skin || type,
      pattern: recipe.pattern,
      x,
      y,
      ...stats,
      maxHp: stats.hp,
      spawnWave,
      r: stats.radius ?? recipe.radius,
      scale,
      boss,
      phase: Math.random() * 6.28,
      stun: 0,
      flash: 0,
      atk: 0,
      special: boss ? 1.1 : 100,
      wind: 0,
      charge: 0,
      aimX: 0,
      aimY: 0,
      kx: 0,
      ky: 0,
      dead: false,
    };
    if (!list || list === s.enemies) World.confine(e, e.r * 0.55);
    (list || s.enemies).push(e);
    return e;
  }
  function spawn(type, boss = false) {
    const s = S.s();
    const T = S.T.spawn;
    const a = Math.random() * Math.PI * 2,
      { w: logicalWidth, h: logicalHeight } = S.size(),
      rx = logicalWidth * T.rangeX,
      ry = logicalHeight * T.rangeY;
    let x = limit(s.player.x + Math.cos(a) * rx, T.edgeX, W - T.edgeX),
      y = limit(s.player.y + Math.sin(a) * ry, T.edgeTop, H - T.edgeBottom);
    if (Math.hypot(x - s.player.x, y - s.player.y) < T.minDistance) {
      x = limit(s.player.x + (s.player.x > W / 2 ? -1 : 1) * T.fallbackX, T.edgeX, W - T.edgeX);
      y = limit(s.player.y + (Math.random() - 0.5) * T.fallbackY, T.edgeTop, H - T.edgeBottom);
    }
    const e = makeEnemy(type, x, y);
    if (boss) {
      Sound.play('boss');
      S.notify('toast', S.cfg.enemies[type].name + ' 登场！');
      GameRender.kickCamera(0, 1, 3);
    }
    return e;
  }
  function burst(x, y, color, n = 8, force = 1) {
    const s = S.s();
    for (let i = 0; i < n; i++) {
      if (s.fx.length > 180) break;
      const a = Math.random() * Math.PI * 2,
        v = (30 + Math.random() * 83) * force;
      s.fx.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 18,
        life: 0.2 + Math.random() * 0.28,
        color,
        size: 2 + Math.random() * 3,
        angle: a,
        kind: 'paper',
      });
    }
  }
  function numberTile(text, color) {
    const key = color + text;
    if (!numbers.has(key)) {
      const tile = document.createElement('canvas');
      tile.width = 60;
      tile.height = 24;
      Art.label(tile.getContext('2d'), text, 30, 12, 14, color, Art.ink, 'Arial Black,Arial');
      numbers.set(key, tile);
    }
    return numbers.get(key);
  }
  function float(x, y, text, color, weight = 1, dx = 0) {
    const s = S.s();
    if (s.floaters.length >= 45) s.floaters.shift();
    const f = { x, y, tile: numberTile(text, color), life: 0.73, weight, dx };
    s.floaters.push(f);
    return f;
  }
  function drop(type, x, y, extra = null) {
    const s = S.s();
    s.drops.push({ id: serial++, type, x, y, extra, phase: Math.random() * 6,
      age: 0, fresh: s.phase === 'playing', pull: 0, angle: 0 });
  }
  const impacts = {
    projectile: { size: 1.15, color: '#ffd076', sound: 'hit' },
    return: { size: 1.14, color: '#a3d8c7', sound: 'rim' },
    recall: { size: 1.30, color: '#c3f0dd', sound: 'rim' },
    orbit: { size: 0.98, color: '#a5dbad', sound: 'orbit' },
    chain: { size: 1.03, color: '#a6e4d6', sound: 'arcHit' },
    blast: { size: 1.50, color: '#ffa65c', sound: 'heavy' },
    nova: { size: 1.34, color: '#ffce72', sound: 'waveHit' },
    dash: { size: 1.38, color: '#ffae58', sound: 'heavy' },
    relic: { size: 1.10, color: '#9be2bd', sound: 'orbit' },
  };
  function damage(e, n, kx, ky, style, color = impacts[style].color) {
    const s = S.s();
    if (e.dead || e.rewindUntil || s.phase !== 'playing') return;
    const p = s.player, hit = impacts[style];
    const heavy = style === 'blast' || style === 'nova' || style === 'dash';
    const angle = kx || ky ? Math.atan2(ky, kx) : Math.atan2(e.y - p.y, e.x - p.x);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const opening = e.boss && BossAttacks.exposed(e);
    if (opening) n *= 1.25;
    if (e.encoreFloor > 0) {
      n = Math.min(n, Math.max(0, e.hp - e.encoreFloor));
      if (n === 0) {
        if (s.time >= (e.nextDeflect || 0)) {
          e.nextDeflect = s.time + .24;
          s.fx.push({ kind: 'contact', style: 'return', x: e.x - dx * e.r * .55, y: e.y - 38,
            angle, duration: .12, life: .12, size: .88, color: '#b5cce3' });
          Sound.playAt('rim', e.x, e.y, p, .73);
        }
        return;
      }
    }
    e.hp -= n;
    e.flash = 0.16;
    e.hitX = dx;
    e.hitY = dy;
    e.hitPose = Math.floor(S.clock() * 4 + e.phase) % 8;
    const resistance = e.boss ? S.T.contact.bossResistance : 1;
    e.kx = limit(e.kx + kx * resistance, -S.T.contact.enemyKnockbackMax, S.T.contact.enemyKnockbackMax);
    e.ky = limit(e.ky + ky * resistance, -S.T.contact.enemyKnockbackMax, S.T.contact.enemyKnockbackMax);
    if (!e.boss) e.stun = Math.max(e.stun, heavy ? S.T.contact.stunHeavy : S.T.contact.stunLight);
    const fatal = e.hp <= 0;
    const duration = heavy || fatal ? 0.19 : 0.14;
    s.fx.push({ kind: 'contact', style, x: e.x - dx * e.r * 0.5, y: e.y - (e.boss ? 37 : 22) - dy * 4,
      angle, duration, life: duration, size: hit.size * (fatal ? 1.12 : 1), color });
    GameRender.pulseAt(e.x, e.y - 22, fatal ? 0.45 : 0.22);
    const { w, h } = S.size(), cam = S.cam;
    if (e.x >= cam.x && e.x <= cam.x + w && e.y >= cam.y && e.y <= cam.y + h) {
      const falloff = limit(1.15 - dist(e, p) / 720, 0.45, 1);
      GameRender.kickCamera(dx, dy, (fatal && e.boss ? 8 : heavy ? 5 : fatal ? 3.5 : 2.2) * falloff);
      if (fatal && e.boss) GameRender.hitStop(4);
      else if (heavy || fatal) GameRender.hitStop(heavy ? 3 : 1);
    }
    burst(e.x, e.y - 23, '#ffe4a0', 3);
    float(e.x + dx * 7, e.y - (e.boss ? 81 : 46), Math.round(n), opening ? '#9ff1ce' : heavy ? '#ffcf84' : '#fff2bd',
      heavy || opening ? 1.45 : 1, dx * 16);
    Sound.playAt(hit.sound, e.x, e.y, p, style === 'recall' ? 1.2 : 1);
    if (style !== 'relic' && style !== 'dash') BossLoot.trigger(s, 'hit', S.nearest, e);
    if (!fatal) return;
    if (e.grade === 'pursuer') {
      StoryRun.stall(s, e);
      float(e.x, e.y - 98, '发条停转', '#ffdf8b');
      S.markHud();
      return;
    }
    e.dead = true;
    if (style !== 'relic') BossLoot.trigger(s, 'kill', S.nearest, e);
    const fade = e.boss ? 0.37 : 0.22;
    s.fx.push({ kind: 'tear', x: e.x, y: e.y, skin: e.skin, boss: e.boss, dx, dy,
      face: e.x > p.x ? -1 : 1, pose: Math.floor(S.clock() * 4 + e.phase) % 8, duration: fade, life: fade });
    s.kills++;
    Sound.playAt(e.boss ? 'bossBreak' : 'pop', e.x, e.y, s.player);
    burst(e.x, e.y - 19, e.type === 'chip' ? '#7eaa89' : '#df8d64', e.boss ? 26 : 10);
    if (s.story && StoryRun.defeated(s, e, hooks())) {
      S.markHud();
      return;
    }
    if (e.boss) {
      s.bossCount++;
      drop('relic', e.x, e.y, e.type);
      for (let i = 0; i < 5; i++)
        drop('coin', e.x + (Math.random() - 0.5) * 48, e.y + (Math.random() - 0.5) * 35);
      S.notify('toast', S.cfg.enemies[e.type].name + '已击破 · ' + S.cfg.enemies[e.type].relic);
    } else if (Math.random() < S.mode().coinChance + s.player.bonus.coinChance) drop('coin', e.x, e.y);
    S.markHud();
  }
  function relicStrike(e, h) {
    const a = h.kind === 'shot' ? h.angle + (h.returning ? Math.PI : 0) :
      Math.atan2(e.y - h.y, e.x - h.x);
    damage(e, h.damage, Math.cos(a) * 45, Math.sin(a) * 45, 'relic');
  }
  function hurt(n, source) {
    const s = S.s();
    const p = s.player;
    if (p.invul > 0 || p.dash > 0) return;
    n = Math.max(1, n - p.bonus.armor);
    const healthBefore = p.hp, tempBefore = p.tempHp;
    Progression.takeDamage(p, n);
    p.invul = S.T.player.hurtInvul + p.bonus.grace;
    p.hurtFlash = S.T.player.hurtFlash;
    p.hurtAngle = source.kind === 'shot' ? source.angle + (source.returning ? 0 : Math.PI) :
      Math.atan2(source.y - p.y, source.x - p.x);
    if (source.boss || source.owner) {
      p.flinchX = -Math.cos(p.hurtAngle) * S.T.player.hurtKnockback;
      p.flinchY = -Math.sin(p.hurtAngle) * S.T.player.hurtKnockback;
    }
    GameRender.kickCamera(p.x - source.x || 0.01, p.y - source.y, 6);
    GameRender.hitStop(3);
    if (p.hp > 0) Sound.play('hurt');
    burst(p.x, p.y - 31, '#ef8369', 7);
    const absorbed = tempBefore - p.tempHp, lost = healthBefore - p.hp;
    if (absorbed > 0) float(p.x - (lost ? 16 : 0), p.y - 73, '−' + Math.round(absorbed * 10) / 10, tempHpColors[0]);
    if (lost > 0) float(p.x + (absorbed ? 16 : 0), p.y - 73, '−' + Math.round(lost * 10) / 10, '#ffac88');
    if (p.hp <= 0) S.finish(false);
    else {
      BossLoot.trigger(s, 'hurt', S.nearest);
      S.markHud();
    }
  }
  function announceLevelUp() {
    const s = S.s();
    Sound.play('level');
    if (!s.fx.some((f) => f.kind === 'prize' && f.relic))
      s.fx.push({ kind: 'prize', duration: 0.78, life: 0.78 });
    burst(s.player.x, s.player.y - 30, '#fff0aa', 15);
    S.notify('toast', '等级 ' + s.level + ' · 生命与攻击提升');
  }
  function pickup(d) {
    if (d.dead) return;
    const s = S.s();
    const p = s.player;
    if (s.story && (d.type === 'seven' || d.type === 'chest')) {
      StoryRun.collect(s, d, hooks());
    } else if (d.type === 'relic') {
      const recipe = S.cfg.enemies[d.extra];
      s.relics.push(recipe.relic);
      BossLoot.apply(s, recipe, d.extra);
      Sound.play('relic');
      S.notify('relic', recipe.relic + ' · ' + BossLoot.describe(recipe));
      s.fx.push({ kind: 'prize', relic: d.extra, duration: 1.05, life: 1.05 });
      burst(p.x, p.y - 30, '#ffe398', 14);
    } else {
      s.coins++;
      s.totalCoins++;
      BossLoot.trigger(s, 'coin', S.nearest);
      Progression.restoreHealth(p, p.bonus.coinHeal);
      const chained = s.time - s.lastCoin < S.T.pickup.coinChainWindow;
      s.coinRun = chained ? s.coinRun + 1 : 1;
      s.lastCoin = s.time;
      Sound.playAt('coin', d.x, d.y, p, S.T.pickup.pitch[Math.min(5, s.coinRun - 1)]);
      const existing = chained && s.floaters.findLast((f) => f.coin);
      if (existing) {
        existing.tile = numberTile('+' + s.coinRun, '#ffe475');
        Object.assign(existing, { x: p.x + 19, y: p.y - 37, life: 0.73 });
      } else float(p.x + 19, p.y - 37, '+' + s.coinRun, '#ffe475').coin = true;
      if (Progression.gainExperience(s, 1 + p.bonus.coinXp)) announceLevelUp();
      else if (s.coins === (s.story ? StoryJackpot.cost(s) : S.mode().spinCost)) S.notify('toast', '硬币已集满 · 按 B 摇奖');
    }
    d.dead = true;
    S.markHud();
  }
  // 掉落物磁吸、粒子/浮字/残影推进。返回前不改 phase；结算胜负仍是 step 的职责。
  function stepField(dt, p) {
    const s = S.s();
    for (const d of s.drops) {
      d.age += dt;
      if (d.type === 'seven' || d.type === 'chest') {
        if (d.age >= S.T.pickup.relicDelay && dist(d, p) < S.T.pickup.relicCollect) pickup(d);
        continue;
      }
      const dd = dist(d, p),
        r = d.type === 'relic' ? S.T.pickup.relicAttract : p.magnet;
      if (dd < r || d.pull > 0) {
        d.pull += dt;
        d.angle = Math.atan2(p.y - d.y, p.x - d.x);
        const travel = Math.min(dd, (S.T.pickup.chaseBase + Math.min(S.T.pickup.chaseMax, d.pull * S.T.pickup.chaseGain)) * dt);
        d.x += Math.cos(d.angle) * travel;
        d.y += Math.sin(d.angle) * travel;
        if (dd - travel < S.T.pickup.collectGap) pickup(d);
      }
    }
    s.drops = s.drops.filter((d) => !d.dead);
    s.enemies = s.enemies.filter((e) => !e.dead);
    for (const v of s.fx) {
      v.life -= dt;
      if (v.kind === 'paper') {
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.vy += 150 * dt;
        v.angle += dt * 7;
      }
    }
    s.fx = s.fx.filter((v) => v.life > 0);
    for (const f of s.floaters) {
      f.y -= dt * (18 + 56 * (f.life / 0.73) ** 3);
      f.x += dt * f.dx;
      f.life -= dt;
    }
    s.floaters = s.floaters.filter((f) => f.life > 0);
    for (const g of s.ghosts) g.life -= dt;
    s.ghosts = s.ghosts.filter((g) => g.life > 0);
  }

  return { init, stepField, makeEnemy, spawn, burst, numberTile, float, drop, damage, relicStrike, hurt, announceLevelUp, pickup };
})();
