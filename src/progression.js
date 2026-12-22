'use strict';
window.Progression = (() => {
  const maxLevel = 6;
  const round = (n) => Math.round(n * 100) / 100;

  // These are the weapon's own stats. Character, difficulty and souvenir bonuses are applied separately.
  function weaponLevel(base, level) {
    const steps = level - 1;
    const w = {
      level,
      style: base.style,
      damage: round(base.damage * (1 + 0.3 * steps)),
      cooldown: round(base.cooldown / (1 + 0.065 * steps)),
      range: 460,
    };
    switch (base.style) {
      case 'projectile':
        w.count = (base.count ?? 1) + Number(level >= 3) + Number(level >= 5);
        w.pierce = (base.pierce ?? 1) + Math.floor(level / 3);
        w.speed = Math.round((base.speed ?? 360) * (1 + 0.035 * steps));
        break;
      case 'blast':
        w.count = base.count ?? 1;
        w.radius = (base.radius ?? 76) + 7 * steps;
        w.speed = Math.round((base.speed ?? 235) * (1 + 0.05 * steps));
        break;
      case 'return':
        w.count = 1;
        w.reach = Math.round(base.reach * (1 + 0.06 * steps));
        w.speed = Math.round(base.speed * (1 + 0.045 * steps));
        break;
      case 'orbit':
        w.count = Math.min(5, (base.count ?? 2) + steps);
        w.damage = round(base.damage * (1 + 0.25 * steps));
        w.radius = (base.radius ?? 71) + 4 * steps;
        w.rate = round((base.rate ?? 2.7) * (1 + 0.035 * steps));
        break;
      case 'chain':
        w.targets = base.targets + Math.floor(level / 3);
        w.jump = Math.round(base.jump * (1 + 0.055 * steps));
        w.range = 280 + 8 * steps;
        break;
      case 'nova':
        w.radius = (base.radius ?? 130) + 15 * steps;
        w.damage = round(base.damage * (1 + 0.24 * level));
        break;
    }
    return w;
  }
  // Each new body is a larger step than the previous one. The end values and the
  // exact unlock levels belong to the individual toy, including signed orbit rates.
  const growth = [0, 0.14, 0.31, 0.5, 0.73, 1];
  const whole = new Set(['speed', 'range', 'jump', 'reach', 'radius', 'hp']);
  function formStats(base, route, level) {
    const stats = { ...base };
    for (const [key, end] of Object.entries(route.final)) {
      const value = base[key] + (end - base[key]) * growth[level - 1];
      stats[key] = whole.has(key) ? Math.round(value) : round(value);
    }
    for (const [key, values] of Object.entries(route.tracks)) stats[key] = values[level - 1];
    return stats;
  }
  function evolvedWeapon(id, base, level) {
    if (!Evolution.weapons[id]) return weaponLevel(base, level);
    const start = weaponLevel(base, 1);
    if (base.style === 'return') start.hitRadius = 8;
    return { ...formStats(start, Evolution.weapons[id], level), level };
  }
  const weapons = Object.fromEntries(
    Object.entries(Catalog.weapons).map(([id, base]) => [
      id,
      Array.from({ length: maxLevel }, (_, i) => evolvedWeapon(id, base, i + 1)),
    ]),
  );
  function weapon(id, level = 1) {
    return weapons[id][Math.min(maxLevel, Math.max(1, Math.trunc(level))) - 1];
  }
  function waveAt(mode, time) {
    return Math.max(1, Math.min(mode.waves.length, 1 + Math.floor(time / mode.waveSeconds)));
  }
  function restoreHealth(player, amount) {
    const restored = Math.min(amount, Math.max(0, player.maxHp - player.hp));
    const overflow = amount - restored;
    player.hp += restored;
    player.tempHp = (player.tempHp ?? 0) + overflow;
    return overflow;
  }
  function takeDamage(player, amount) {
    const cushion = player.tempHp ?? 0;
    const absorbed = Math.min(amount, cushion);
    player.tempHp = cushion - absorbed;
    player.hp = Math.max(0, player.hp - (amount - absorbed));
  }
  function gainExperience(state, amount) {
    const levelBefore = state.level;
    const player = state.player;
    state.xp += amount;
    while (state.xp >= state.need) {
      state.xp -= state.need;
      state.level++;
      state.need = 4 + state.level * 2;
      player.maxHp += 8;
      restoreHealth(player, 23);
      player.power += 0.08;
    }
    return state.level - levelBefore;
  }
  function enemy(base, wave, mode, difficulty) {
    const progress = Math.min(1, Math.max(0, (wave - 1) / Math.max(1, mode.waves.length - 1)));
    const boss = !!base.relic;
    const lineage = Evolution.mobs[base.skin];
    if (!boss && lineage) {
      const level = Math.min(maxLevel, Math.max(1, wave));
      const stats = formStats(base, lineage, level);
      return {
        hp: stats.hp,
        radius: stats.radius,
        speed: round(stats.speed * difficulty.speed),
        damage: round(stats.damage * difficulty.damage),
        skin: Evolution.skin(base.skin, level),
      };
    }
    const attackScale = difficulty.damage * (1 + (boss ? 0.15 : 0.2) * progress);
    const damage = round(base.damage * attackScale);
    return {
      hp: Math.round(base.hp * (1 + (boss ? 0.2 : 0.55) * progress)),
      speed: round(base.speed * difficulty.speed * (1 + (boss ? 0.08 : 0.14) * progress)),
      damage,
      // The original wheel and tent fire lighter pellets than their contact hits.
      skillDamage: ['wheel', 'barrage'].includes(base.pattern) ? round(12 * attackScale) : Math.round(damage * 0.68),
      skillInterval: round((base.pattern === 'barrage' ? 3.8 : 4.9) * (1 - 0.1 * progress)),
    };
  }
  return { maxLevel, weapon, waveAt, enemy, restoreHealth, takeDamage, gainExperience };
})();
