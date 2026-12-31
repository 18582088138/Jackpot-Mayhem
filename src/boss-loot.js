'use strict';
window.BossLoot = (() => {
  const legacy = { power: { power: 0.30 }, haste: { haste: 0.22 }, heart: { health: 35, heal: 60 } };
  function echo(event, count, damage, action) { return { event, count, damage, action }; }
  const echoes = {
    wheel: echo('hit', 8, 7, '从身边分两拨甩出错齿铜珠'),
    popcorn: echo('kill', 3, 13, '在击破处连爆三颗玉米'),
    claw: echo('coin', 3, 10, '用四只夹爪夹击近敌'),
    teacup: echo('time', 6, 5, '向近敌泼出两列弯回的茶滴'),
    duck: echo('dash', 1, 13, '在近敌处放下三枚封路浮标'),
    hammer: echo('hit', 10, 14, '在命中处落锤，再向外震出钟浪'),
    kite: echo('dash', 1, 12, '在近敌处先后绷紧两根交叉丝线'),
    conductor: echo('coin', 4, 12, '先剪近敌两侧的票道，再剪中道'),
    charge: echo('hit', 7, 16, '推出一枚直线贯穿的滚轴'),
    mirror: echo('time', 5, 7, '从自身和镜像两侧发射镜片夹击近敌'),
    organ: echo('hit', 9, 8, '向命中处送出两排错拍音符'),
    carousel: echo('time', 6, 16, '从当前位置甩出扫过半圈的长缰'),
    floss: echo('hurt', 1, 18, '在近敌处铺减速糖团，糖心随后爆开'),
    bumper: echo('hurt', 1, 18, '放出护舷直撞近敌，折返时可再撞一次'),
    yoyo: echo('time', 6, 8, '扇射三只溜溜球，收线时再次造成伤害'),
    balloon: echo('kill', 4, 12, '放出追向击破处的气球，碰敌或飞到尽头时裂成六瓣'),
    barrage: echo('kill', 5, 10, '在击破处两侧与中间依次炸开彩焰'),
    train: echo('coin', 5, 12, '让三节列车依次贯穿近敌所在的轨道'),
    film: echo('dash', 1, 10, '给近敌的三个位置留影，再倒序引爆'),
    tarot: echo('hit', 8, 14, '在命中处铺开分两拍翻面的九宫牌阵'),
    puppet: echo('kill', 4, 11, '从三处线轴放出冲向击破处的纸偶，随后收紧三角牵线'),
    clock: echo('time', 7, 5, '让十二枚钟钉从近敌周围分两拨向内合拢'),
    eclipse: echo('time', 7, 18, '在近敌处先点亮外环，再引爆圆心'),
  };
  function triggerText(spec) {
    const n = spec.count;
    return { hit: '自动武器每命中 ' + n + ' 次', kill: '每击破 ' + n + ' 名怪客',
      coin: '每拾取 ' + n + ' 枚硬币', dash: '冲刺时', hurt: '实际受伤时', time: '每 ' + n + ' 秒' }[spec.event];
  }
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
    const spec = echoes[recipe.pattern];
    const stats = Object.entries(reward(recipe)).map(([id, n]) => effects[id](n)).join('，');
    return spec ? triggerText(spec) + '，' + spec.action + '。' + stats : stats;
  }
  function apply(s, recipe, id = recipe.skin) {
    const p = s.player, r = reward(recipe);
    p.power += r.power || 0;
    p.haste *= 1 + (r.haste || 0);
    p.speed += r.speed || 0;
    p.magnet += r.magnet || 0;
    p.maxHp += r.health || 0;
    Progression.restoreHealth(p, 20 + (r.heal || 0));
    s.coins += r.wallet || 0;
    for (const id of Object.keys(p.bonus)) p.bonus[id] += r[id] || 0;
    const spec = echoes[recipe.pattern];
    if (spec) s.souvenirs.push({ id, pattern: recipe.pattern, charges: 0,
      ready: s.time + (spec.event === 'time' ? spec.count : 0) });
  }
  function trigger(s, event, nearest, focus) {
    for (const item of s.souvenirs) {
      const spec = echoes[item.pattern];
      if (event !== 'time') {
        if (spec.event !== event) continue;
        item.charges = Math.min(spec.count, item.charges + 1);
        if (item.charges === spec.count && !item.focus) item.focus = focus;
      }
      if (s.time < item.ready || (spec.event !== 'time' && item.charges < spec.count)) continue;
      const target = item.focus || nearest(s.player.x, s.player.y, 480);
      if (!target || Math.hypot(target.x - s.player.x, target.y - s.player.y) > 480) {
        item.focus = null;
        continue;
      }
      BossAttacks.echo(s, item, spec.damage, target);
      item.charges = 0;
      item.focus = null;
      item.ready = s.time + (spec.event === 'time' ? spec.count : 1.2);
    }
  }
  function bonuses() {
    return { grace: 0, coinHeal: 0, coinXp: 0, dashDamage: 0, dashCut: 0, pierce: 0,
      area: 0, armor: 0, orbit: 0, extraCard: 0, coinChance: 0 };
  }
  return { describe, apply, bonuses, trigger };
})();
