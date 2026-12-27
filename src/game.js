'use strict';
window.Game = (() => {
  const canvas = document.getElementById('field'),
    ctx = canvas.getContext('2d', { alpha: false }),
    viewport = document.getElementById('viewport');
  const { W, H, ox, oy } = World,
    { line, poly, oval, star, box, label, local, ink, cream } = Art;
  const cfg = Catalog,
    testMode = cfg.modes[cfg.active.mode],
    character = cfg.characters[cfg.active.character];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const tempHpColors = ['#70e4dc', '#ffcd58', '#c49cfa', '#abdf79'];
  const victoryRules = {
    surviveAndClear: (state) => state.time >= mode.duration && state.bossCount >= mode.bosses.length,
  };
  const keys = new Set(),
    held = { x: 0, y: 0 },
    listeners = new Set(),
    gpu = new PrintRenderer(canvas);
  let s, mode = testMode, started = false,
    clock = 0,
    previous = 0,
    acc = 0,
    cam = { x: 0, y: 0 },
    logicalWidth = 980,
    logicalHeight = 594,
    uiTimer = 0,
    hudDirty = false,
    serial = 0,
    frameTimes = [],
    frameCost = [];
  let renderScale = 1,
    qualityCheck = 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    limit = (n, l, h) => Math.max(l, Math.min(h, n)),
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  function notify(type, data) {
    for (const fn of listeners) fn(type, data, s);
  }
  function nearest(x, y, exclude) {
    let closest = null,
      best = Infinity;
    for (const e of s.enemies) {
      if (e.dead || e.rewindUntil || exclude?.has(e.id)) continue;
      const d = (x - e.x) ** 2 + (y - e.y) ** 2;
      if (d < best) {
        best = d;
        closest = e;
      }
    }
    return closest;
  }
  function makeEnemy(type, x, y, list = s.enemies) {
    const recipe = cfg.enemies[type],
      boss = !!recipe.relic,
      diff = s.difficulty,
      scale = boss ? 1.38 : 1;
    const spawnWave = Progression.waveAt(mode, s.time);
    const stats = Progression.enemy(recipe, spawnWave, mode, diff);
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
    if (list === s.enemies) World.confine(e, e.r * 0.55);
    list.push(e);
    return e;
  }
  function spawn(type, boss = false) {
    const a = Math.random() * Math.PI * 2,
      rx = logicalWidth * 0.59,
      ry = logicalHeight * 0.64;
    let x = limit(s.player.x + Math.cos(a) * rx, 35, W - 35),
      y = limit(s.player.y + Math.sin(a) * ry, 40, H - 35);
    if (Math.hypot(x - s.player.x, y - s.player.y) < 190) {
      x = limit(s.player.x + (s.player.x > W / 2 ? -1 : 1) * 300, 35, W - 35);
      y = limit(s.player.y + (Math.random() - 0.5) * 230, 40, H - 35);
    }
    const e = makeEnemy(type, x, y);
    if (boss) {
      Sound.play('boss');
      notify('toast', cfg.enemies[type].name + ' 登场！');
      kickCamera(0, 1, 3);
    }
    return e;
  }
  function reset(difficulty = cfg.active.difficulty, stageId = 'midway') {
    const diff = cfg.difficulties[difficulty] || cfg.difficulties.normal;
    const stage = ParkStages[stageId];
    const story = stageId === 'lucky7' ? StoryRun.create() : null;
    mode = story ? { ...testMode, duration: StoryPark.duration,
      waveSeconds: StoryPark.duration / testMode.waves.length, bosses: StoryPark.patrols } : testMode;
    World.setStoryArea?.(story ? 'plaza' : null);
    const spawnX = ox + stage.offset[0], spawnY = oy + stage.offset[1];
    s = {
      stageId,
      story,
      phase: 'ready',
      resumeTo: 'ready',
      pauseKind: null,
      time: 0,
      wave: 1,
      kills: 0,
      totalCoins: 0,
      coins: 0,
      level: 1,
      xp: 0,
      need: 5,
      bossCount: 0,
      bossIndex: 0,
      encounters: mode.bosses.map((slot, i) => ({
        at: slot.at,
        type: stage.bosses?.[i] ?? (slot.pool ? pick(slot.pool) : slot.type),
      })),
      spins: 0,
      spinUntil: 0,
      lastSpin: null,
      spawnIn: 1.8,
      shake: 0,
      kickX: 0, kickY: 0, kickAge: 0,
      stopFrames: 0, lastStop: -1,
      coinRun: 0, lastCoin: -1,
      light: 0,
      lightX: spawnX, lightY: spawnY - 22,
      enemies: [],
      shots: [],
      hazards: [],
      bossImpact: null,
      drops: [],
      fx: [],
      floaters: [],
      ghosts: [],
      relics: [],
      souvenirs: [],
      difficulty: diff,
      difficultyId: difficulty,
      player: {
        x: spawnX,
        y: spawnY,
        dx: 0,
        dy: 0,
        face: 1,
        lastX: 1,
        lastY: 0,
        speed: character.speed,
        hp: character.health,
        maxHp: character.health,
        tempHp: 0,
        power: 1,
        haste: 1,
        attackRange: 0,
        bonus: BossLoot.bonuses(),
        slow: false,
        magnet: character.magnet,
        invul: 0,
        flinchX: 0, flinchY: 0,
        dash: 0,
        dashCd: 0,
        dashHit: new Set(),
        dashBuffer: 0,
        recoil: 0, recoilX: 0, recoilY: 0,
        hurtFlash: 0,
        step: 0,
      },
      weapons: { [character.weapon]: 1 },
      cooldowns: {},
      best: 0,
    };
    RewardStrategy.init(s);
    try {
      s.best = Number(localStorage.getItem(story ? 'jackpot.story.best' : 'jackpot.best') || 0);
    } catch (e) {}
    for (const [type, x, y] of World.map.openingEnemies) {
      const enemy = makeEnemy(type, spawnX + x, spawnY + y);
      if (story) StoryCombat.decorate(s, enemy, 'mob');
    }
    for (const [dx, dy] of World.map.openingCoins) drop('coin', spawnX + dx, spawnY + dy);
    keys.clear();
    held.x = held.y = 0;
    fit();
    hudDirty = false;
    uiTimer = 0;
    acc = 0;
    Sound.setScene(s);
    notify('reset');
    notify('hud');
    return s;
  }
  function resolution() {
    const w = Math.round(logicalWidth * renderScale),
      h = Math.round(logicalHeight * renderScale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(w / logicalWidth, 0, 0, h / logicalHeight, 0, 0);
  }
  function fit() {
    const rect = viewport.getBoundingClientRect();
    logicalWidth = rect.width < 550 ? 720 : 980;
    logicalHeight = Math.round(logicalWidth * Math.max(0.36, rect.height / Math.max(1, rect.width)));
    logicalHeight = limit(logicalHeight, 350, 760);
    resolution();
    cam.x = limit(s.player.x - logicalWidth * 0.5, 0, W - logicalWidth);
    cam.y = limit(s.player.y - logicalHeight * 0.52, 0, H - logicalHeight);
  }
  function begin() {
    if (s.phase === 'ready') {
      s.phase = 'playing';
      Sound.wake();
      Sound.setScene(s);
      notify('start');
      notify('hud');
    }
  }
  function pause(kind = 'pause') {
    if (['over', 'won'].includes(s.phase)) return;
    if (s.phase === 'paused' && s.pauseKind === 'reward-choice' && kind !== 'reward-choice') return;
    if (s.phase !== 'paused') s.resumeTo = s.phase;
    s.phase = 'paused';
    s.pauseKind = kind;
    s.player.dashBuffer = 0;
    Sound.setScene(s);
    keys.clear();
    held.x = held.y = 0;
    acc = 0;
    notify('dialog', kind);
    notify('hud');
  }
  function resume() {
    if (s.phase !== 'paused') return;
    if (s.pauseKind === 'reward-choice' && s.rewardStrategy.pending.length) return;
    s.phase = s.resumeTo;
    s.pauseKind = null;
    Sound.setScene(s);
    notify('close');
    notify('hud');
    Sound.wake();
  }
  function finish(win) {
    if (s.phase !== 'playing') return;
    if (win)
      for (const d of s.drops) {
        if (d.type === 'relic' && !d.dead) pickup(d);
      }
    s.phase = win ? 'won' : 'over';
    Sound.setScene(s);
    keys.clear();
    held.x = held.y = 0;
    s.best = Math.max(s.best, Math.floor(s.time));
    try {
      localStorage.setItem(s.story ? 'jackpot.story.best' : 'jackpot.best', String(s.best));
    } catch (e) {}
    Sound.play(win ? 'reward' : 'defeat');
    notify('hud');
    notify('result', win);
  }
  function burst(x, y, color, n = 8, force = 1) {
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
  const numbers = new Map();
  const paperShape = new Path2D('M-1 -.25 L0 -1 L1 0 L0 .55 Z');
  function numberTile(text, color) {
    const key = color + text;
    if (!numbers.has(key)) {
      const tile = document.createElement('canvas');
      tile.width = 60;
      tile.height = 24;
      label(tile.getContext('2d'), text, 30, 12, 14, color, ink, 'Arial Black,Arial');
      numbers.set(key, tile);
    }
    return numbers.get(key);
  }
  function float(x, y, text, color, weight = 1, dx = 0) {
    if (s.floaters.length >= 45) s.floaters.shift();
    const f = { x, y, tile: numberTile(text, color), life: 0.73, weight, dx };
    s.floaters.push(f);
    return f;
  }
  function drop(type, x, y, extra = null) {
    s.drops.push({ id: serial++, type, x, y, extra, phase: Math.random() * 6,
      age: 0, fresh: s.phase === 'playing', pull: 0, angle: 0 });
  }
  function kickCamera(dx, dy, strength) {
    if (strength < s.shake * Math.exp(-22 * s.kickAge)) return;
    const length = Math.hypot(dx, dy) || 1;
    s.kickX = dx / length;
    s.kickY = dy / length;
    s.shake = strength;
    s.kickAge = 0;
  }
  function hitStop(frames) {
    // A crowd struck together shares one stop. Separate automatic hits keep moving.
    if (s.time !== s.lastStop && s.time - s.lastStop < 0.32 && frames < 4) return;
    s.lastStop = s.time;
    s.stopFrames = Math.max(s.stopFrames, frames);
  }
  function pulseAt(x, y, strength) {
    if (s.light > strength) return;
    s.light = strength;
    s.lightX = x;
    s.lightY = y;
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
    e.hitPose = Math.floor(clock * 4 + e.phase) % 8;
    const resistance = e.boss ? 0.32 : 1;
    e.kx = limit(e.kx + kx * resistance, -280, 280);
    e.ky = limit(e.ky + ky * resistance, -280, 280);
    if (!e.boss) e.stun = Math.max(e.stun, heavy ? 0.12 : 0.045);
    const fatal = e.hp <= 0;
    const duration = heavy || fatal ? 0.19 : 0.14;
    s.fx.push({ kind: 'contact', style, x: e.x - dx * e.r * 0.5, y: e.y - (e.boss ? 37 : 22) - dy * 4,
      angle, duration, life: duration, size: hit.size * (fatal ? 1.12 : 1), color });
    pulseAt(e.x, e.y - 22, fatal ? 0.45 : 0.22);
    if (e.x >= cam.x && e.x <= cam.x + logicalWidth && e.y >= cam.y && e.y <= cam.y + logicalHeight) {
      const falloff = limit(1.15 - dist(e, p) / 720, 0.45, 1);
      kickCamera(dx, dy, (fatal && e.boss ? 8 : heavy ? 5 : fatal ? 3.5 : 2.2) * falloff);
      if (fatal && e.boss) hitStop(4);
      else if (heavy || fatal) hitStop(heavy ? 3 : 1);
    }
    burst(e.x, e.y - 23, '#ffe4a0', 3);
    float(e.x + dx * 7, e.y - (e.boss ? 81 : 46), Math.round(n), opening ? '#9ff1ce' : heavy ? '#ffcf84' : '#fff2bd',
      heavy || opening ? 1.45 : 1, dx * 16);
    Sound.playAt(hit.sound, e.x, e.y, p, style === 'recall' ? 1.2 : 1);
    if (style !== 'relic' && style !== 'dash') BossLoot.trigger(s, 'hit', nearest, e);
    if (!fatal) return;
    if (e.grade === 'pursuer') {
      StoryRun.stall(s, e);
      float(e.x, e.y - 98, '发条停转', '#ffdf8b');
      hudDirty = true;
      return;
    }
    e.dead = true;
    if (style !== 'relic') BossLoot.trigger(s, 'kill', nearest, e);
    const fade = e.boss ? 0.37 : 0.22;
    s.fx.push({ kind: 'tear', x: e.x, y: e.y, skin: e.skin, boss: e.boss, dx, dy,
      face: e.x > p.x ? -1 : 1, pose: Math.floor(clock * 4 + e.phase) % 8, duration: fade, life: fade });
    s.kills++;
    Sound.playAt(e.boss ? 'bossBreak' : 'pop', e.x, e.y, s.player);
    burst(e.x, e.y - 19, e.type === 'chip' ? '#7eaa89' : '#df8d64', e.boss ? 26 : 10);
    if (s.story && StoryRun.defeated(s, e, storyHooks)) {
      hudDirty = true;
      return;
    }
    if (e.boss) {
      s.bossCount++;
      drop('relic', e.x, e.y, e.type);
      for (let i = 0; i < 5; i++)
        drop('coin', e.x + (Math.random() - 0.5) * 48, e.y + (Math.random() - 0.5) * 35);
      notify('toast', cfg.enemies[e.type].name + '已击破 · ' + cfg.enemies[e.type].relic);
    } else if (Math.random() < RewardStrategy.coinChance(s)) drop('coin', e.x, e.y);
    hudDirty = true;
  }
  function relicStrike(e, h) {
    const a = h.kind === 'shot' ? h.angle + (h.returning ? Math.PI : 0) :
      Math.atan2(e.y - h.y, e.x - h.x);
    damage(e, h.damage, Math.cos(a) * 45, Math.sin(a) * 45, 'relic');
  }
  function hurt(n, source) {
    const p = s.player;
    if (p.invul > 0 || p.dash > 0) return;
    n = Math.max(1, (n - p.bonus.armor) * (1 - RewardStrategy.bonus(s, 'armor')));
    const healthBefore = p.hp, tempBefore = p.tempHp;
    Progression.takeDamage(p, n);
    p.invul = 0.85 + p.bonus.grace;
    p.hurtFlash = 0.26;
    p.hurtAngle = source.kind === 'shot' ? source.angle + (source.returning ? 0 : Math.PI) :
      Math.atan2(source.y - p.y, source.x - p.x);
    if (source.boss || source.owner) {
      p.flinchX = -Math.cos(p.hurtAngle) * 110;
      p.flinchY = -Math.sin(p.hurtAngle) * 110;
    }
    kickCamera(p.x - source.x || 0.01, p.y - source.y, 6);
    hitStop(3);
    if (p.hp > 0) Sound.play('hurt');
    burst(p.x, p.y - 31, '#ef8369', 7);
    const absorbed = tempBefore - p.tempHp, lost = healthBefore - p.hp;
    if (absorbed > 0) float(p.x - (lost ? 16 : 0), p.y - 73, '−' + Math.round(absorbed * 10) / 10, tempHpColors[0]);
    if (lost > 0) float(p.x + (absorbed ? 16 : 0), p.y - 73, '−' + Math.round(lost * 10) / 10, '#ffac88');
    if (p.hp <= 0) finish(false);
    else {
      BossLoot.trigger(s, 'hurt', nearest);
      hudDirty = true;
    }
  }
  function announceLevelUp() {
    Sound.play('level');
    if (!s.fx.some((f) => f.kind === 'prize' && f.relic))
      s.fx.push({ kind: 'prize', duration: 0.78, life: 0.78 });
    burst(s.player.x, s.player.y - 30, '#fff0aa', 15);
    notify('toast', '等级 ' + s.level + ' · 生命与攻击提升');
  }
  function pickup(d) {
    if (d.dead) return;
    const p = s.player;
    if (s.story && (d.type === 'seven' || d.type === 'chest')) {
      StoryRun.collect(s, d, storyHooks);
    } else if (d.type === 'relic') {
      const recipe = cfg.enemies[d.extra];
      s.relics.push(recipe.relic);
      BossLoot.apply(s, recipe, d.extra);
      Sound.play('relic');
      notify('relic', recipe.relic + ' · ' + BossLoot.describe(recipe));
      s.fx.push({ kind: 'prize', relic: d.extra, duration: 1.05, life: 1.05 });
      burst(p.x, p.y - 30, '#ffe398', 14);
    } else {
      s.coins++;
      s.totalCoins++;
      BossLoot.trigger(s, 'coin', nearest);
      Progression.restoreHealth(p, p.bonus.coinHeal);
      const chained = s.time - s.lastCoin < 0.42;
      s.coinRun = chained ? s.coinRun + 1 : 1;
      s.lastCoin = s.time;
      Sound.playAt('coin', d.x, d.y, p, [1, 1.122, 1.26, 1.498, 1.682, 2][Math.min(5, s.coinRun - 1)]);
      const existing = chained && s.floaters.findLast((f) => f.coin);
      if (existing) {
        existing.tile = numberTile('+' + s.coinRun, '#ffe475');
        Object.assign(existing, { x: p.x + 19, y: p.y - 37, life: 0.73 });
      } else float(p.x + 19, p.y - 37, '+' + s.coinRun, '#ffe475').coin = true;
      if (Progression.gainExperience(s, 1 + p.bonus.coinXp)) announceLevelUp();
      else if (s.coins === RewardStrategy.cost(s)) notify('toast', '硬币已集满 · 按 B 摇奖');
    }
    d.dead = true;
    hudDirty = true;
  }
  function prizePool() {
    const config = RewardOdds.load(s.story ? 'story' : 'test');
    const available = Object.keys(RewardStrategy.weaponWeights(s, config));
    return { newWeapons: available.filter(id => !s.weapons[id]), upgrades: available.filter(id => s.weapons[id]) };
  }
  function buySpin() {
    if (s.rewardStrategy.pending.length) return null;
    const reward = RewardStrategy.draw(s, RewardOdds.load(s.story ? 'story' : 'test'));
    if (reward) {
      s.lastSpin = reward;
      Sound.play('spin');
      if (reward.levelsGained) announceLevelUp();
    }
    return reward;
  }
  function spin() {
    if (s?.phase !== 'playing' || s.time < s.spinUntil) return null;
    const reward = buySpin();
    if (!reward) return null;
    s.spinUntil = s.time + reward.duration;
    notify('spin', reward);
    notify('hud');
    return reward;
  }
  function drawPrize() {
    if (s?.phase !== 'paused' || s.pauseKind !== 'bag' || s.time < s.spinUntil) return null;
    const reward = buySpin();
    if (reward) notify('hud');
    return reward;
  }
  function openRewardChest() {
    const inBag = s?.phase === 'paused' && s.pauseKind === 'bag';
    if ((!inBag && s?.phase !== 'playing') || s.time < s.spinUntil || !RewardStrategy.offer(s)) return false;
    s.returnRewardToBag = inBag;
    pause('reward-choice');
    return true;
  }
  function chooseReward(id, replaceId) {
    if (s?.phase !== 'paused' || s.pauseKind !== 'reward-choice') return false;
    const level = s.level;
    if (!RewardStrategy.choose(s, id, replaceId)) return false;
    if (s.level > level) announceLevelUp();
    Sound.play('reward');
    if (s.rewardStrategy.pending.length) notify('dialog', 'reward-choice');
    else if (s.returnRewardToBag) {
      s.returnRewardToBag = false;
      s.pauseKind = 'bag';
      notify('dialog', 'bag');
    } else resume();
    notify('hud');
    return true;
  }
  function removeRewardWeapon(id) {
    if (s?.phase !== 'paused' || s.pauseKind !== 'bag' || !RewardStrategy.remove(s, id)) return false;
    notify('dialog', 'bag');
    notify('hud');
    return true;
  }
  function direction() {
    let x =
        (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
        held.x,
      y =
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
        (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) +
        held.y;
    const length = Math.hypot(x, y);
    return length > 0.01 ? [x / Math.max(1, length), y / Math.max(1, length)] : [0, 0];
  }
  function dash() {
    if (s.phase === 'ready') begin();
    if (s.phase !== 'playing') return;
    const p = s.player;
    if (p.dashCd > 0 || s.stopFrames > 0) {
      if (p.dashCd <= 0.13) p.dashBuffer = 0.14;
      return;
    }
    let [x, y] = direction();
    if (!x && !y) {
      x = p.lastX;
      y = p.lastY;
    }
    const d = Math.hypot(x, y) || 1;
    p.dx = x / d;
    p.dy = y / d;
    if (Math.abs(p.dx) > 0.08) p.face = p.dx < 0 ? -1 : 1;
    p.dash = 0.185;
    p.flinchX = p.flinchY = 0;
    BossLoot.trigger(s, 'dash', nearest);
    p.dashBuffer = 0;
    p.invul = Math.max(p.invul, 0.23);
    p.dashCd = Math.max(0.5, 2.8 - p.bonus.dashCut);
    p.dashHit.clear();
    Sound.play('dash', p.dx * 0.28);
    pulseAt(p.x, p.y - 22, 0.8);
    notify('hud');
  }
  function attackPower() {
    return s.player.power * (1 + RewardStrategy.bonus(s, 'power'));
  }
  function attackSpeed() {
    return s.player.haste * (1 + RewardStrategy.bonus(s, 'haste'));
  }
  function rangeScale() {
    return 1 + RewardStrategy.bonus(s, 'range');
  }
  function weaponStats(id, level) {
    const base = Progression.weapon(id, level);
    const multiplier = s.rewardStrategy?.weaponMultipliers[id] ?? 1;
    return multiplier === 1 ? base : { ...base, damage: base.damage * multiplier };
  }
  function projectile(id, stats, e, offset = 0) {
    const p = s.player,
      a = Math.atan2(e.y - p.y, e.x - p.x) + offset,
      lob = stats.style === 'blast',
      speed = stats.speed,
      range = rangeScale(),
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
      power: stats.damage * attackPower(),
      pierce: (stats.pierce ?? 1) + (id === 'cards' ? p.bonus.pierce : 0),
      hit: new Set(),
    });
  }
  function impact(x, y, r, n, col, level, sound = 'blast') {
    s.fx.push({ kind: 'ring', style: sound, x, y, r, life: 0.32, color: col, level });
    burst(x, y, col, 15);
    for (const e of s.enemies) {
      const dx = e.x - x,
        dy = e.y - 17 - y,
        d = Math.hypot(dx, dy);
      if (d < r + e.r) damage(e, n, (dx / (d || 1)) * 115, (dy / (d || 1)) * 115, sound, col);
    }
    Sound.playAt(sound, x, y, s.player);
    pulseAt(x, y, 0.6);
  }
  function orbs() {
    const p = s.player,
      orbits = [];
    for (const [id, level] of Object.entries(s.weapons)) {
      const stats = weaponStats(id, level);
      if (stats.style !== 'orbit') continue;
      const count = stats.count, radius = (stats.radius + p.attackRange) * rangeScale();
      for (let i = 0; i < count; i++) {
        const angle = s.time * stats.rate + (i * Math.PI * 2) / count;
        orbits.push({
          id,
          level, cooldown: stats.cooldown, power: stats.damage * attackPower(),
          tangent: Math.atan2(Math.cos(angle) * (radius - 14) * stats.rate, -Math.sin(angle) * radius * stats.rate),
          x: p.x + Math.cos(angle) * radius,
          y: p.y - 14 + Math.sin(angle) * (radius - 14),
        });
      }
    }
    for (let i = 0; i < p.bonus.orbit; i++) {
      const angle = -s.time * 2.7 + i * Math.PI * 2 / p.bonus.orbit;
      orbits.push({ id: 'orbit', level: 1, cooldown: cfg.weapons.orbit.cooldown, power: cfg.weapons.orbit.damage * attackPower(),
        tangent: Math.atan2(-Math.cos(angle) * 68, Math.sin(angle) * 88),
        x: p.x + Math.cos(angle) * 88, y: p.y - 14 + Math.sin(angle) * 68 });
    }
    return orbits;
  }
  function chain(stats, color, target) {
    const visited = new Set();
    let origin = s.player;
    const hits = stats.targets;
    for (let i = 0; target && i < hits; i++) {
      if (i && dist(origin, target) > (stats.jump + s.player.attackRange) * rangeScale()) break;
      visited.add(target.id);
      s.fx.push({ kind: 'arc', x: origin.x, y: origin.y - 20, toX: target.x,
        toY: target.y - 20, life: 0.24, color, level: stats.level, hop: i });
      const length = dist(origin, target) || 1;
      damage(target, stats.damage * attackPower(),
        (target.x - origin.x) / length * 45, (target.y - origin.y) / length * 45, 'chain', color);
      origin = target;
      target = nearest(origin.x, origin.y, visited);
    }
    Sound.play('chain');
  }
  function weapons(dt) {
    const p = s.player;
    for (const [id, l] of Object.entries(s.weapons)) {
      const def = cfg.weapons[id];
      if (def.style === 'orbit') continue;
      const previousCd = s.cooldowns[id] || 0;
      const remaining = previousCd - dt;
      s.cooldowns[id] = remaining;
      if (remaining > 0) {
        const showWindup = previousCd > 0.11 && remaining <= 0.11;
        if (!showWindup || def.style === 'chain' || def.style === 'nova') continue;
      }
      const stats = weaponStats(id, l);
      const target = nearest(p.x, p.y);
      if (!target || dist(target, p) > (stats.range + p.attackRange) * rangeScale()) continue;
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
        impact(p.x, p.y - 14, (stats.radius + p.bonus.area + p.attackRange) * rangeScale(), stats.damage * attackPower(), def.color ?? '#edc15d', l, 'nova');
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
      s.cooldowns[id] = stats.cooldown / attackSpeed();
    }
    const orbit = orbs();
    if (orbit.length)
      for (const e of s.enemies) {
        if (e.dead) continue;
        for (const o of orbit) {
          if (e.dead || e.rewindUntil || (e.orbitHits?.[o.id] ?? 0) > s.time) continue;
          if (Math.hypot(e.x - o.x, e.y - 17 - o.y) < e.r + 12) {
            damage(e, o.power, Math.cos(o.tangent) * 70, Math.sin(o.tangent) * 70, 'orbit');
            e.orbitHits ??= {};
            e.orbitHits[o.id] = s.time + o.cooldown / attackSpeed();
          }
        }
      }
    for (const b of s.shots) {
      b.life -= dt;
      b.age += dt;
      const def = cfg.weapons[b.id];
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
          const radius = (Progression.weapon(b.id, b.level).radius + p.bonus.area + p.attackRange) * rangeScale();
          impact(b.x, b.y, radius, b.power, def.color ?? '#e8a56c', b.level);
        }
        continue;
      }
      for (const e of s.enemies) {
        if (e.dead || e.rewindUntil || b.hit.has(e.id)) continue;
        if (Math.hypot(e.x - b.x, e.y - 20 - b.y) < e.r + (b.hitRadius ?? 8)) {
          b.hit.add(e.id);
          damage(e, b.power, b.vx * 0.24, b.vy * 0.24, b.returning ? 'recall' : def.style);
          if (!b.turnAt && --b.pierce <= 0) {
            b.life = 0;
            break;
          }
        }
      }
    }
    s.shots = s.shots.filter((b) => b.life > 0);
  }
  function step(dt) {
    if (s.phase !== 'playing') return;
    const p = s.player;
    s.time += dt;
    RewardStrategy.tick(s, dt);
    if (s.story && s.time >= mode.duration) {
      s.time = mode.duration;
      finish(false);
      return;
    }
    s.wave = Progression.waveAt(mode, s.time);
    const wave = mode.waves[s.wave - 1];
    s.light = Math.max(0, s.light - dt * 3);
    s.kickAge += dt;
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.recoil = Math.max(0, p.recoil - dt);
    p.invul = Math.max(0, p.invul - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.dashBuffer > 0) {
      if (p.dashCd === 0) dash();
      p.dashBuffer = Math.max(0, p.dashBuffer - dt);
    }
    const [dx, dy] = direction();
    if (dx || dy) {
      p.lastX = dx;
      p.lastY = dy;
      if (!p.dash && Math.abs(dx) > 0.08) p.face = dx < 0 ? -1 : 1;
    }
    const oldX = p.x,
      oldY = p.y;
    const isDash = p.dash > 0;
    if (isDash) {
      p.dash = Math.max(0, p.dash - dt);
      p.x += p.dx * 760 * dt;
      p.y += p.dy * 760 * dt;
      if (s.ghosts.length === 0 || s.ghosts.at(-1).life < 0.16)
        s.ghosts.push({ x: oldX, y: oldY, face: p.face, life: 0.21 });
      p.step += dt * 15;
    } else {
      const speed = p.speed * (1 + RewardStrategy.bonus(s, 'speed')) * (p.slow ? 0.6 : 1);
      p.x += dx * speed * dt;
      p.y += dy * speed * dt;
      p.step += dt * (dx || dy ? 12 : 2);
    }
    p.x += p.flinchX * dt;
    p.y += p.flinchY * dt;
    p.flinchX *= Math.exp(-12 * dt);
    p.flinchY *= Math.exp(-12 * dt);
    World.confine(p, 9);
    if (isDash)
      for (const e of s.enemies) {
        if (e.dead || e.rewindUntil || p.dashHit.has(e.id)) continue;
        const lx = p.x - oldX,
          ly = p.y - oldY,
          ratio = limit(((e.x - oldX) * lx + (e.y - oldY) * ly) / (lx * lx + ly * ly || 1), 0, 1);
        if (Math.hypot(e.x - oldX - lx * ratio, e.y - oldY - ly * ratio) < e.r + 19) {
          p.dashHit.add(e.id);
          damage(e, (42 + p.bonus.dashDamage) * attackPower(), p.dx * 195, p.dy * 195, 'dash');
        }
      }
    if (s.phase !== 'playing') return;
    if (s.story) StoryRun.tick(s, storyHooks);
    if (s.time < mode.duration && (!s.story || s.story.area === 'plaza')) {
      s.spawnIn -= dt;
      if (s.spawnIn <= 0 && s.enemies.length < wave.cap) {
        const count = Math.min(wave.count, wave.cap - s.enemies.length);
        for (let j = 0; j < count; j++) {
          const enemy = spawn(pick(World.map.inhabitants));
          if (s.story) StoryCombat.decorate(s, enemy, 'mob');
        }
        s.spawnIn = wave.interval / s.difficulty.population;
      }
    }
    if (!s.story && s.bossIndex < s.encounters.length && s.time >= s.encounters[s.bossIndex].at) {
      spawn(s.encounters[s.bossIndex].type, true);
      s.bossIndex++;
    }
    weapons(dt);
    if (s.phase !== 'playing') return;
    for (const e of s.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.stun = Math.max(0, e.stun - dt);
      e.atk = Math.max(0, e.atk - dt);
      const ex = p.x - e.x,
        ey = p.y - e.y,
        d = Math.hypot(ex, ey) || 1;
      e.syrup = Math.max(0, (e.syrup || 0) - dt);
      if (e.rewindUntil && StoryRun.rewinding(s, e)) continue;
      if (e.entryDelay > 0) {
        e.entryDelay = Math.max(0, e.entryDelay - dt);
        continue;
      }
      const scripted = s.story && StoryCombat.step(s, e, dt, hurt);
      if (!scripted && e.boss) BossAttacks.stepBoss(s, e, dt, hurt);
      else if (!scripted) {
        const vx = ex / d,
          vy = ey / d;
        const walk = e.stun > 0 ? 0 : e.speed * (e.syrup > 0 ? .6 : 1);
        e.x += (vx * walk + e.kx) * dt;
        e.y += (vy * walk + e.ky) * dt;
        // A light tangent steering term lets enemies walk around the attraction footprint.
        const tx = e.x,
          ty = e.y;
        World.confine(e, e.r * 0.48);
        if (Math.abs(tx - e.x) + Math.abs(ty - e.y) > 0.15) {
          const side = e.id % 2 ? 1 : -1;
          e.x += -vy * side * walk * dt;
          e.y += vx * side * walk * dt;
          World.confine(e, e.r * 0.48);
        }
      }
      e.kx *= Math.exp(-8 * dt);
      e.ky *= Math.exp(-8 * dt);
      if (s.phase !== 'playing') return;
      if (!e.boss && d < e.r + 12 && e.atk <= 0 && e.stun <= 0) {
        e.atk = 0.72;
        hurt(e.damage, e);
        if (s.phase !== 'playing') return;
      }
    }
    // Adjacent buckets keep crowd separation local during late waves.
    const grid = new Map();
    const columns = Math.ceil(W / 45) + 2;
    for (const e of s.enemies) {
      if (e.dead) continue;
      const ix = Math.floor(e.x / 45),
        iy = Math.floor(e.y / 45);
      for (let x = ix - 1; x <= ix + 1; x++)
        for (let y = iy - 1; y <= iy + 1; y++) {
          const bucket = grid.get(x + y * columns);
          if (!bucket) continue;
          for (const n of bucket) {
            const ex = e.x - n.x,
              ey = e.y - n.y,
              squared = ex * ex + ey * ey,
              target = (e.r + n.r) * 0.68;
            if (squared < target * target) {
              const d = Math.sqrt(squared) || 0.01;
              const f = (target - d) * Math.min(0.35, dt * 9);
              e.x += (ex / d) * f;
              e.y += (ey / d) * f;
              n.x -= (ex / d) * f;
              n.y -= (ey / d) * f;
            }
          }
        }
      const k = ix + iy * columns;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(e);
    }
    p.slow = false;
    BossLoot.trigger(s, 'time', nearest);
    for (const h of s.hazards) {
      if (h.owner.rewindUntil) { h.done = true; continue; }
      h.done = !BossAttacks.advance(s, h, dt, hurt, makeEnemy, wave.cap, relicStrike);
      if (s.phase !== 'playing') return;
    }
    s.hazards = s.hazards.filter((h) => !h.done);
    if (s.bossImpact) {
      const { x, y, power } = s.bossImpact;
      kickCamera(p.x - x, p.y - y || .01, power);
      pulseAt(x, y, power * .15);
      s.bossImpact = null;
    }
    for (const d of s.drops) {
      d.age += dt;
      if (d.type === 'seven' || d.type === 'chest') {
        if (d.age >= 0.45 && dist(d, p) < 25) pickup(d);
        continue;
      }
      const dd = dist(d, p),
        r = d.type === 'relic' ? 104 : p.magnet;
      if (dd < r || d.pull > 0) {
        d.pull += dt;
        d.angle = Math.atan2(p.y - d.y, p.x - d.x);
        const travel = Math.min(dd, (150 + Math.min(550, d.pull * 1450)) * dt);
        d.x += Math.cos(d.angle) * travel;
        d.y += Math.sin(d.angle) * travel;
        if (dd - travel < 17) pickup(d);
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
    if (!s.story && victoryRules[mode.victory](s)) finish(true);
    const follow = 1 - Math.exp(-dt * 8);
    cam.x += (limit(p.x - logicalWidth * 0.5, 0, W - logicalWidth) - cam.x) * follow;
    cam.y += (limit(p.y - logicalHeight * 0.52, 0, H - logicalHeight) - cam.y) * follow;
    uiTimer += dt;
    if (hudDirty || uiTimer >= 0.12) {
      hudDirty = false;
      notify('hud');
      uiTimer = 0;
    }
  }
  function actor(e, t, player = false) {
    const pose = !player && e.flash > 0.095 ? e.hitPose : Math.floor(player ? e.step : t * 4 + e.phase) % 8,
      scale = player ? 0.92 : e.boss ? 1.38 : 0.8,
      flip = player ? e.face : e.x > s.player.x ? -1 : 1;
    World.shadow(ctx, e.x, e.y + 1, (player ? 27 : e.boss ? 42 : 20) * scale, 0.29);
    if (player) {
      if (e.invul > 0 && Math.floor(t * 13) % 2 === 0 && !e.dash) ctx.globalAlpha = 0.6;
      const recoil = 5 * (e.recoil / 0.12) ** 2;
      const lean = e.dash ? e.dx * 0.17 : -e.recoilX * recoil * 0.023;
      ctx.save();
      ctx.translate(e.x - e.recoilX * recoil, e.y - e.recoilY * recoil);
      ctx.rotate(lean);
      Art.actor(ctx, character.skin, 0, 0, scale, pose, flip, e.hurtFlash * 2.6);
      ctx.restore();
      ctx.globalAlpha = 1;
      const my = e.y - 95;
      box(ctx, e.x - 12, my - 12, 24, 13, 3, '#3a4136', '#fce7a4', 1.4);
      label(ctx, 'P1', e.x, my - 5, 9, '#ffe99e', null, 'Arial');
      poly(
        ctx,
        [
          [e.x - 3, my + 2],
          [e.x + 3, my + 2],
          [e.x, my + 5],
        ],
        '#3a4136',
        null,
      );
      box(ctx, e.x - 16, e.y + 9, 32, 5, 2, '#42483a', '#fff0bf', 1);
      if (e.hp > 0) box(ctx, e.x - 14.5, e.y + 10.2, (29 * e.hp) / e.maxHp, 2.4, 1, '#9ad092', null);
      if (e.tempHp > 0) {
        const layers = Math.ceil(e.tempHp / e.maxHp);
        const top = (e.tempHp - (layers - 1) * e.maxHp) / e.maxHp;
        const color = tempHpColors[(layers - 1) % tempHpColors.length];
        if (layers > 1) {
          box(ctx, e.x - 14.5, e.y + 10.2, 29, 2.4, 1, tempHpColors[(layers - 2) % tempHpColors.length], null);
        }
        box(ctx, e.x - 14.5, e.y + 10.2, 29 * top, 2.4, 1, color, null);
        label(ctx, '×' + layers, e.x + 27, e.y + 11.4, 9, color, ink, 'Arial');
      }
    } else {
      const recoil = (e.flash / 0.16) ** 2;
      ctx.save();
      ctx.translate(e.x + (e.hitX || 0) * recoil * 3, e.y + (e.hitY || 0) * recoil * 3);
      if (e.rewindUntil) {
        const progress = limit(1 - (e.rewindUntil - s.time) / 3, 0, 1);
        label(ctx, '上发条', 0, -97, 12, '#ffe1a3', ink);
        box(ctx, -22, -86, 44, 5, 2, '#503e37', cream, 1);
        if (progress > 0) box(ctx, -21, -85, 42 * progress, 3, 1, '#efb65d', null);
        ctx.rotate(-.11);
      }
      if (e.entryDelay > 0) {
        oval(ctx, 0, 1, e.r + 7, 7, '#efd37966', '#ffe6a2', 2);
        ctx.globalAlpha *= .45;
      }
      if (e.boss) {
        const load = e.wind > 0 ? 1 - e.wind / e.windTotal : 0;
        const snap = (e.release || 0) / .20;
        ctx.rotate((e.aimX || 0) * (.16 * snap - .11 * load));
        ctx.scale(1 + load * .14 - snap * .07, 1 - load * .16 + snap * .10);
      }
      ctx.rotate((e.hitX || 0) * recoil * (e.boss ? 0.065 : 0.20));
      ctx.scale(1 + recoil * 0.12, 1 - recoil * 0.11);
      if (e.grade) StoryCombat.pose(ctx, s, e);
      Art.actor(ctx, e.skin, 0, 0, scale, pose, flip, recoil * 0.93);
      ctx.restore();
      if (e.grade) StoryCombat.drawActor(ctx, e, flip);
      if (e.boss && BossAttacks.exposed(e)) {
        oval(ctx, e.x, e.y + 1, e.r, 8, null, '#a7f3d1', 2);
      }
      if (e.hp < e.maxHp && !e.boss) {
        const x = Math.round(e.x) - 12,
          y = Math.round(e.y) + 6;
        ctx.fillStyle = '#514b3d';
        ctx.fillRect(x, y, 24, 3);
        ctx.fillStyle = '#df8a62';
        ctx.fillRect(x, y, (24 * e.hp) / e.maxHp, 2);
      }
    }
  }
  function render(t) {
    const w = logicalWidth,
      h = logicalHeight,
      shake = reducedMotion.matches ? 0 : s.shake * Math.exp(-22 * s.kickAge) * Math.cos(s.kickAge * 56),
      l = Math.round(limit(cam.x - s.kickX * shake, 0, W - w)),
      top = Math.round(limit(cam.y - s.kickY * shake, 0, H - h));
    ctx.imageSmoothingEnabled = true;
    World.ground(ctx, l, top, w, h);
    ctx.save();
    ctx.translate(-l, -top);
    const visible = (o, pad = 55) =>
      o.x > l - pad && o.x < l + w + pad && o.y > top - pad && o.y < top + h + pad;
    for (const d of s.drops) {
      if (!visible(d)) continue;
      if (d.type === 'coin') {
        if (d.pull) CombatArt.trail(ctx, d.x, d.y - 11, d.angle, Math.min(33, d.pull * 150), 6, '#fff0a9ca');
        const bounce = d.fresh && d.age < 0.30 ? 16 * Math.sin(Math.PI * d.age / 0.30) : 0;
        World.token(ctx, d.x, d.y, t + d.phase, 1, bounce);
      } else if (d.type === 'seven' || d.type === 'chest') StoryPrizes.draw(ctx, d, t);
      else CombatArt.beacon(ctx, d, t);
    }
    for (const e of s.enemies) {
      if (e.wind > 0) {
        ctx.save();
        ctx.globalAlpha = 0.68 + 0.2 * Math.sin(t * 20) ** 2;
        oval(ctx, e.x, e.y, 52, 25, '#e2624260', '#ffba7c', 2.3);
        if (e.pattern === 'charge' || e.pattern === 'bumper') {
          const track = 'M' + e.x + ' ' + e.y + 'l' + e.aimX * 182 + ' ' + e.aimY * 182;
          line(ctx, track, '#e262426e', 30);
          ctx.setLineDash([8, 5]);
          line(ctx, track, '#ffc386', 2.2);
        }
        ctx.restore();
      }
    }
    for (const h of s.hazards) if (h.kind !== 'shot' || h.age < 0) BossAttacks.draw(ctx, h);
    const layers = World.props.filter(
      (p) => p.x > l - 150 && p.x < l + w + 150 && p.y > top - 24 && p.y < top + h + 210,
    );
    for (const e of s.enemies) if (visible(e, 105)) layers.push(e);
    for (const f of s.fx) if (f.kind === 'tear' && visible(f, 105)) layers.push(f);
    layers.push(s.player);
    layers.sort((a, b) => a.y - b.y);
    for (const g of s.ghosts) {
      ctx.globalAlpha = g.life * 1.8;
      Art.actor(ctx, character.skin, g.x, g.y, 0.91, 0, g.face, 0.7);
    }
    ctx.globalAlpha = 1;
    for (const o of layers) {
      if (o.prop) World.drawProp(ctx, o, s.player, t);
      else if (o.kind === 'tear') CombatArt.tear(ctx, o);
      else actor(o, t, o === s.player);
    }
    if (s.player.hurtFlash > 0) CombatArt.hurt(ctx, s.player);
    for (const o of orbs()) {
      CombatArt.trail(ctx, o.x, o.y, o.tangent, 23, 4, '#d2e5acbf');
      local(ctx, o.x, o.y, 0.48, t * 2, () => {
        ctx.drawImage(Art.symbolTile(o.id, o.level), -40, -40, 80, 80);
      });
    }
    for (const b of s.shots) {
      ctx.save();
      const lift = b.lob ? Math.sin(Math.PI * b.age / b.flight) * Math.min(50, b.flight * 80) : 0;
      if (b.lob) World.shadow(ctx, b.x, b.y + 3, 9 - lift * 0.055, 0.25);
      ctx.translate(b.x, b.y - lift);
      if (!b.lob) CombatArt.trail(ctx, 0, 0, Math.atan2(b.vy, b.vx),
        Math.min(32 + 3 * (b.level - 1), b.age * 360), 5 + (b.level - 1) * .4, b.returning ? '#c9ebd9bf' : '#fff1b6c9');
      ctx.rotate(b.rot);
      const size = (b.lob || b.turnAt ? 44 : 34) + b.level - 1;
      ctx.drawImage(Art.symbolTile(b.id, b.level), -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    for (const h of s.hazards) if (h.kind === 'shot' && h.age >= 0) BossAttacks.draw(ctx, h);
    for (const f of s.fx) {
      if (f.kind === 'tear') continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 3.3);
      if (f.kind === 'contact') CombatArt.contact(ctx, f);
      else if (f.kind === 'bossBeat') BossAttacks.drawBeat(ctx, f);
      else if (f.kind === 'release') CombatArt.release(ctx, f);
      else if (f.kind === 'windup') {
        const drawBack = 1 - f.life / 0.11;
        ctx.globalAlpha = Math.min(1, drawBack * 3);
        ctx.translate(s.player.x, s.player.y - 24);
        ctx.rotate(f.angle);
        ctx.translate(24 - drawBack * 8, -3);
        ctx.rotate(-drawBack * 0.65);
        ctx.drawImage(Art.symbolTile(f.weapon, f.level), -17, -17, 34, 34);
      }
      else if (f.kind === 'prize') CombatArt.prize(ctx, f, s.player);
      else if (f.kind === 'cast') {
        const recoil = Math.sin(Math.PI * f.life / 0.42);
        const row = Math.floor(f.slot / 2);
        ctx.translate(s.player.x + f.facing * (28 + recoil * 4 + row * 10), s.player.y - 38 - recoil * 4 + row * 23);
        ctx.rotate(f.facing * (0.14 - recoil * 0.31));
        ctx.drawImage(Art.symbolTile(f.weapon, f.level), -23, -23, 46, 46);
      } else if (f.kind === 'arc') {
        const dx = f.toX - f.x, dy = f.toY - f.y;
        const spark = Math.max(0, Math.min(1, (0.24 - f.life - f.hop * 0.016) / 0.085));
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + dx * 0.44 - dy * 0.08, f.y + dy * 0.44 + dx * 0.08);
        ctx.lineTo(f.x + dx * 0.57 + dy * 0.06, f.y + dy * 0.57 - dx * 0.06);
        ctx.lineTo(f.toX, f.toY);
        ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.stroke();
        star(ctx, f.x + dx * spark, f.y + dy * spark, 5, cream, f.color, 1.2);
        if (f.level >= 4) {
          ctx.strokeStyle = cream; ctx.lineWidth = 1.1; ctx.stroke();
          star(ctx, f.toX, f.toY, f.level + 1, f.color, ink, 1);
        }
      } else if (f.kind === 'ring') {
        CombatArt.wave(ctx, f);
      } else {
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.scale(f.size, f.size);
        ctx.fillStyle = f.color;
        ctx.fill(paperShape);
      }
      ctx.restore();
    }
    for (const f of s.floaters) {
      ctx.globalAlpha = Math.min(1, f.life * 3);
      const size = f.weight * (1 + 0.30 * (f.life / 0.73) ** 6);
      ctx.drawImage(f.tile, Math.round(f.x - 30 * size), Math.round(f.y - 12 * size), 60 * size, 24 * size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Paper confetti drifts across the field in different depth planes.
    for (let i = 0; i < 24; i++) {
      const x = (((i * 149.75 + Math.sin(t * 0.3 + i) * 9 + t * (2 + (i % 3)) - l * 0.09) % w) + w) % w;
      const y = (((i * 79.7 + Math.cos(t * 0.4 + i) * 7 + t * (1 + (i % 4)) - top * 0.11) % h) + h) % h;
      ctx.save();
      ctx.globalAlpha = 0.38 + (Math.sin(t + i) + 1) * 0.12;
      ctx.translate(x, y);
      ctx.rotate(i + t * 0.19);
      ctx.fillStyle = ['#fff1b5', '#d28565', '#ebc268', '#73a29a'][i % 4];
      ctx.fillRect(-2, -1, 3.8, 1.5);
      ctx.restore();
    }
    gpu.draw(t, s.light, (s.lightX - l) / w, (s.lightY - top) / h);
  }

  function adapt(now) {
    if (s.phase !== 'playing' || now < qualityCheck || frameTimes.length < 60) return;
    qualityCheck = now + 1500;
    const windowed = frameTimes.slice(-60).sort((a, b) => a - b);
    const median = windowed[30];
    if (median > 23 && renderScale > 0.65) {
      renderScale = Math.max(0.64, renderScale - 0.12);
      resolution();
    } else if (median < 18 && renderScale < 1 && s.enemies.length < 24) {
      renderScale = Math.min(1, renderScale + 0.08);
      resolution();
      qualityCheck = now + 4500;
    }
  }
  function loop(now) {
    const delta = previous ? (now - previous) / 1000 : 1 / 60;
    previous = now;
    frameTimes.push(delta * 1000);
    if (frameTimes.length > 180) frameTimes.shift();
    const start = performance.now();
    adapt(now);
    if (s.phase === 'playing' || s.phase === 'ready') {
      acc += Math.min(delta, 0.12);
      let steps = 0;
      while (acc >= 1 / 60 && steps++ < 8) {
        if (s.stopFrames > 0 && s.phase === 'playing') s.stopFrames--;
        else {
          clock += 1 / 60;
          step(1 / 60);
        }
        acc -= 1 / 60;
      }
      render(clock);
    }
    frameCost.push(performance.now() - start);
    if (frameCost.length > 180) frameCost.shift();
    requestAnimationFrame(loop);
  }
  function setKey(code, down) {
    if (down) {
      if (s.phase === 'ready') begin();
      if (s.phase === 'playing') keys.add(code);
    } else keys.delete(code);
  }
  function start(difficulty, stageId) {
    reset(difficulty, stageId);
    if (started) return;
    started = true;
    new ResizeObserver(() => {
      if (!viewport.clientWidth) return;
      fit();
      render(clock);
    }).observe(viewport);
    requestAnimationFrame(loop);
  }
  function stats() {
    const sorted = [...frameTimes].sort((a, b) => a - b),
      cost = [...frameCost].sort((a, b) => a - b);
    return {
      backend: gpu.name,
      frameSamples: sorted.length,
      medianFrameMs: sorted[Math.floor(sorted.length * 0.5)],
      p95FrameMs: sorted[Math.floor(sorted.length * 0.95)],
      p95DrawAndSimMs: cost[Math.floor(cost.length * 0.95)],
      width: logicalWidth,
      height: logicalHeight,
      backingWidth: canvas.width,
      backingHeight: canvas.height,
      renderScale,
      enemies: s.enemies.length,
    };
  }
  const storyHooks = { makeEnemy, drop, pickup, finish, notify, fit };
  return {
    victoryRules,
    start,
    reset,
    begin,
    pause,
    resume,
    dash,
    prizePool,
    spin,
    drawPrize,
    openRewardChest,
    chooseReward,
    removeRewardWeapon,
    storyAction: () => !!s?.story && StoryRun.action(s, storyHooks),
    storyPrompt: () => s?.story ? StoryRun.prompt(s) : '',
    setKey,
    held,
    keys,
    on: (fn) => listeners.add(fn),
    stats,
    get state() {
      return s;
    },
    get mode() {
      return mode;
    },
  };
})();
