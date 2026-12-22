'use strict';
window.BossLoot = (() => {
  const legacy = { power: { power: 0.30 }, haste: { haste: 0.22 }, heart: { health: 35, heal: 60 } };
  const effects = {
    power: (n) => '基础攻击倍率 +' + Math.round(n * 100) + ' 个百分点',
    haste: (n) => '攻速 +' + Math.round(n * 100) + '%',
    health: (n) => '生命上限 +' + n,
    heal: (n) => '额外恢复 ' + n + ' 点生命',
    speed: (n) => '移速 +' + n,
    magnet: (n) => '硬币吸附半径 +' + n,
    grace: (n) => '受伤无敌时间 +' + n + ' 秒',
    coinHeal: (n) => '每拾一枚硬币恢复 ' + n + ' 点生命',
    coinXp: (n) => '每枚硬币额外提供 ' + n + ' 点经验',
    dashDamage: (n) => '冲刺基础伤害 +' + n,
    dashCut: (n) => '冲刺冷却缩短 ' + n + ' 秒',
    pierce: (n) => '每张扑克牌可额外穿透 ' + n + ' 个敌人',
    area: (n) => '投掷爆炸和近身爆发的半径 +' + n,
    armor: (n) => '每次受伤减免 ' + n + ' 点，最低承受 1 点',
    orbit: (n) => '获得 ' + n + ' 枚反向环绕的护身筹码',
    wallet: (n) => '立即获得 ' + n + ' 枚摇奖代币',
    extraCard: (n) => '每轮额外发射 ' + n + ' 张扑克牌',
    coinChance: (n) => '普通敌人掉币率 +' + Math.round(n * 100) + ' 个百分点',
  };
  function reward(recipe) {
    return recipe.reward || legacy[recipe.buff] || legacy.heart;
  }
  function describe(recipe) {
    return Object.entries(reward(recipe)).map(([id, n]) => effects[id](n)).join('，');
  }
  function apply(s, recipe) {
    const p = s.player, r = reward(recipe);
    p.power += r.power || 0;
    p.haste *= 1 + (r.haste || 0);
    p.speed += r.speed || 0;
    p.magnet += r.magnet || 0;
    p.maxHp += r.health || 0;
    p.hp = Math.min(p.maxHp, p.hp + 20 + (r.heal || 0));
    s.coins += r.wallet || 0;
    for (const id of Object.keys(p.bonus)) p.bonus[id] += r[id] || 0;
  }
  function bonuses() {
    return { grace: 0, coinHeal: 0, coinXp: 0, dashDamage: 0, dashCut: 0, pierce: 0,
      area: 0, armor: 0, orbit: 0, extraCard: 0, coinChance: 0 };
  }
  return { describe, apply, bonuses };
})();
