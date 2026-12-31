'use strict';
window.Game = (() => {
  const canvas = document.getElementById('field'),
    ctx = canvas.getContext('2d', { alpha: false }),
    viewport = document.getElementById('viewport');
  const { W, H, ox, oy } = World;
  const cfg = Catalog,
    T = cfg.tuning,
    testMode = cfg.modes[cfg.active.mode],
    character = cfg.characters[cfg.active.character];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const victoryRules = {
    surviveAndClear: (state) => state.time >= mode.duration && state.bossCount >= mode.bosses.length,
  };
  const keys = new Set(),
    held = { x: 0, y: 0 },
    listeners = new Set(),
    gpu = new PrintRenderer(canvas);
  let s, mode = testMode, started = false,
    clock = 0,
    cam = { x: 0, y: 0 },
    uiTimer = 0,
    hudDirty = false,
    serial = 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    limit = (n, l, h) => Math.max(l, Math.min(h, n)),
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  function notify(type, data) {
    for (const fn of listeners) fn(type, data, s);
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
      oddsNotice: '',
      best: 0,
    };
    RewardStrategy.init(s);
    try {
      s.best = Number(localStorage.getItem(story ? 'jackpot.story.best' : 'jackpot.best') || 0);
    } catch (e) {}
    for (const [type, x, y] of World.map.openingEnemies) {
      const enemy = GameActors.makeEnemy(type, spawnX + x, spawnY + y);
      if (story) StoryCombat.decorate(s, enemy, 'mob');
    }
    for (const [dx, dy] of World.map.openingCoins) GameActors.drop('coin', spawnX + dx, spawnY + dy);
    keys.clear();
    held.x = held.y = 0;
    GameRender.fit();
    hudDirty = false;
    uiTimer = 0;
    Sound.setScene(s);
    notify('reset');
    notify('hud');
    return s;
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
    GameRender.dropAcc();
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
        if (d.type === 'relic' && !d.dead) GameActors.pickup(d);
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
  function prizePool() {
    const config = RewardOdds.load(s.story ? 'story' : 'test');
    const available = Object.keys(RewardStrategy.weaponWeights(s, config));
    return { newWeapons: available.filter(id => !s.weapons[id]), upgrades: available.filter(id => s.weapons[id]) };
  }
  function buySpin() {
    if (s.rewardStrategy.pending.length) return null;
    const [config, notice] = RewardOdds.loadWithNotice(s.story ? 'story' : 'test');
    const reward = RewardStrategy.draw(s, config);
    if (reward) {
      s.lastSpin = reward;
      Sound.play('spin');
      if (reward.levelsGained) GameActors.announceLevelUp();
      if (notice && !s.oddsNotice) {
        s.oddsNotice = true;
        reward.notice = notice;
        notify('toast', notice);
      }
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
    if (s.level > level) GameActors.announceLevelUp();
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
      if (p.dashCd <= T.player.dashBufferCheck) p.dashBuffer = T.player.dashBuffer;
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
    p.dash = T.player.dashTime;
    p.flinchX = p.flinchY = 0;
    BossLoot.trigger(s, 'dash', GameCombat.nearest);
    p.dashBuffer = 0;
    p.invul = Math.max(p.invul, T.player.dashInvul);
    p.dashCd = Math.max(T.player.dashCooldownMin, T.player.dashCooldown - p.bonus.dashCut);
    p.dashHit.clear();
    Sound.play('dash', p.dx * 0.28);
    GameRender.pulseAt(p.x, p.y - 22, 0.8);
    notify('hud');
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
      p.x += p.dx * T.player.dashSpeed * dt;
      p.y += p.dy * T.player.dashSpeed * dt;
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
    p.flinchX *= Math.exp(-T.player.hurtKnockbackDecay * dt);
    p.flinchY *= Math.exp(-T.player.hurtKnockbackDecay * dt);
    World.confine(p, 9);
    if (isDash)
      for (const e of s.enemies) {
        if (e.dead || e.rewindUntil || p.dashHit.has(e.id)) continue;
        const lx = p.x - oldX,
          ly = p.y - oldY,
          ratio = limit(((e.x - oldX) * lx + (e.y - oldY) * ly) / (lx * lx + ly * ly || 1), 0, 1);
        if (Math.hypot(e.x - oldX - lx * ratio, e.y - oldY - ly * ratio) < e.r + 19) {
          p.dashHit.add(e.id);
          GameActors.damage(e, (42 + p.bonus.dashDamage) * GameCombat.attackPower(), p.dx * 195, p.dy * 195, 'dash');
        }
      }
    if (s.phase !== 'playing') return;
    if (s.story) StoryRun.tick(s, storyHooks);
    if (s.time < mode.duration && (!s.story || s.story.area === 'plaza')) {
      s.spawnIn -= dt;
      if (s.spawnIn <= 0 && s.enemies.length < wave.cap) {
        const count = Math.min(wave.count, wave.cap - s.enemies.length);
        for (let j = 0; j < count; j++) {
          const enemy = GameActors.spawn(pick(World.map.inhabitants));
          if (s.story) StoryCombat.decorate(s, enemy, 'mob');
        }
        s.spawnIn = wave.interval / s.difficulty.population;
      }
    }
    if (!s.story && s.bossIndex < s.encounters.length && s.time >= s.encounters[s.bossIndex].at) {
      GameActors.spawn(s.encounters[s.bossIndex].type, true);
      s.bossIndex++;
    }
    GameCombat.rebuildEnemyGrid();
    GameCombat.weapons(dt);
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
      const scripted = s.story && StoryCombat.step(s, e, dt, GameActors.hurt);
      if (!scripted && e.boss) BossAttacks.stepBoss(s, e, dt, GameActors.hurt);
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
      if (!e.boss && d < e.r + T.contact.reach && e.atk <= 0 && e.stun <= 0) {
        e.atk = T.contact.attackCooldown;
        GameActors.hurt(e.damage, e);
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
    GameCombat.rebuildEnemyGrid();
    BossLoot.trigger(s, 'time', GameCombat.nearest);
    for (const h of s.hazards) {
      if (h.owner.rewindUntil) { h.done = true; continue; }
      h.done = !BossAttacks.advance(s, h, dt, GameActors.hurt, GameActors.makeEnemy, wave.cap, GameActors.relicStrike);
      if (s.phase !== 'playing') return;
    }
    s.hazards = s.hazards.filter((h) => !h.done);
    if (s.bossImpact) {
      const { x, y, power } = s.bossImpact;
      GameRender.kickCamera(p.x - x, p.y - y || .01, power);
      GameRender.pulseAt(x, y, power * .15);
      s.bossImpact = null;
    }
    GameActors.stepField(dt, p);

    if (!s.story && victoryRules[mode.victory](s)) finish(true);
    const follow = 1 - Math.exp(-dt * 8);
    const { w: followWidth, h: followHeight } = GameRender.size();
    cam.x += (limit(p.x - followWidth * 0.5, 0, W - followWidth) - cam.x) * follow;
    cam.y += (limit(p.y - followHeight * 0.52, 0, H - followHeight) - cam.y) * follow;
    uiTimer += dt;
    if (hudDirty || uiTimer >= T.quality.hudInterval) {
      hudDirty = false;
      notify('hud');
      uiTimer = 0;
    }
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
      GameRender.fit();
      GameRender.render(clock);
    }).observe(viewport);
    requestAnimationFrame(GameRender.loop);
  }
  const env = {
    s: () => s,
    mode: () => mode,
    clock: () => clock,
    cfg,
    T,
    character,
    reducedMotion,
    ctx,
    cam,
    gpu,
    size: () => GameRender.size(),
    orbs: () => GameCombat.orbs(),
    nearest: (...a) => GameCombat.nearest(...a),
    notify,
    finish,
    fit: () => GameRender.fit(),
    markHud: () => { hudDirty = true; },
    viewport,
    step: (dt) => step(dt),
    tick: () => { clock += 1 / 60; },
  };
  GameRender.init(env);
  GameActors.init(env);
  GameCombat.init(env);
  const storyHooks = {
    makeEnemy: GameActors.makeEnemy, drop: GameActors.drop, pickup: GameActors.pickup,
    finish, notify, fit: GameRender.fit,
  };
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
    stats: GameRender.stats,
    get state() {
      return s;
    },
    get mode() {
      return mode;
    },
  };
})();
