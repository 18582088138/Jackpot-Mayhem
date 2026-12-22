'use strict';
window.Archive = (() => {
  const mode = Catalog.modes[Catalog.active.mode],
    map = Catalog.maps[Catalog.active.map];
  const groups = {
    all: '全部',
    weapon: '武器',
    boss: 'Boss',
    mob: '小怪',
    hero: '角色',
    item: '道具',
    prop: '场景',
  };
  const styles = {
    projectile: '直射',
    blast: '抛掷',
    return: '回旋',
    chain: '连锁',
    orbit: '环绕',
    nova: '震荡',
  };
  const prefixes = { weapon: 'W', boss: 'B', mob: 'M', hero: 'C', item: 'I', prop: 'S' };
  const entries = [];
  function add(group, id, number, data) {
    entries.push({
      group,
      id,
      key: group + '-' + id,
      code: prefixes[group] + '–' + String(number).padStart(3, '0'),
      ...data,
    });
  }
  function weaponStats(id, level) {
    const w = Progression.weapon(id, level);
    const stats = [
      ['单次伤害', w.damage],
      [w.style === 'orbit' ? '同目标命中间隔' : '攻击间隔', w.cooldown, ' 秒'],
    ];
    if (w.style === 'chain') stats.push(['目标上限', w.targets], ['传递距离', w.jump], ['起始射程', w.range]);
    if (w.style === 'orbit')
      stats.push(['环绕数量', w.count], ['环绕半径', w.radius], ['转速', Math.abs(w.rate), ' rad/s']);
    if (w.style === 'return') stats.push(['折返距离', w.reach], ['去程速度', w.speed]);
    if (w.style === 'nova' || w.style === 'blast') stats.push(['爆发半径', w.radius]);
    if (w.style === 'projectile' || w.style === 'blast')
      stats.push(['每轮数量', w.count], ['飞行速度', w.speed]);
    if (w.style === 'projectile') stats.push(['单发命中上限', w.pierce ?? 1]);
    stats.push(['获取方式', Catalog.weapons[id].number === 1 ? '开局携带' : '口袋摇奖机']);
    return stats;
  }
  function enemyStats(id, wave, difficulty) {
    const e = Catalog.enemies[id],
      stats = Progression.enemy(e, wave, mode, Catalog.difficulties[difficulty]);
    const rows = [
      ['登场生命', stats.hp],
      ['移动速度', stats.speed],
      ['接触伤害', stats.damage],
    ];
    if (e.relic) {
      rows.push(['招式冷却', stats.skillInterval, ' 秒']);
    } else {
      rows.push(['出没地点', map.name], ['基础掉币率', Math.round(mode.coinChance * 100) + '%']);
    }
    return rows;
  }
  for (const [id, w] of Object.entries(Catalog.weapons).sort((a, b) => a[1].number - b[1].number)) {
    add('weapon', id, w.number, {
      name: w.name,
      english: w.english,
      description: w.description,
      kind: styles[w.style],
      style: w.style,
      isNew: w.number >= 5 && w.number <= 34,
      stats: weaponStats(id, 1),
    });
  }
  const mobIds = [...new Set(map.inhabitants)];
  for (const [i, id] of mobIds.entries()) {
    const e = Catalog.enemies[id];
    add('mob', id, i + 1, {
      name: e.displayName || e.name,
      english: e.english,
      description: e.description,
      skin: e.skin,
      kind: '普通怪客',
      stats: enemyStats(id, 1, Catalog.active.difficulty),
    });
  }
  for (const [i, [id, hero]] of Object.entries(Catalog.characters).entries()) {
    add('hero', id, i + 1, {
      name: hero.name,
      english: hero.english,
      description: hero.description,
      skin: hero.skin,
      kind: '游园角色',
      stats: [
        ['初始生命', hero.health],
        ['移动速度', hero.speed],
        ['吸附半径', hero.magnet],
      ],
      related: 'weapon-' + hero.weapon,
      relation: '起始武器',
    });
  }
  const english = {
    popcorn: 'KERNEL COUNT',
    claw: 'CLAW CAPTAIN',
    teacup: 'CHIPPED CHINA',
    duck: 'CLOCKWORK SKIPPER',
    hammer: 'HIGH STRIKER',
    kite: 'RUNAWAY KITE',
    conductor: 'TICKET INSPECTOR',
    mirror: 'HALL OF MIRRORS',
    organ: 'BARREL ORGAN',
    carousel: 'REVERSE CAROUSEL',
    floss: 'CANDY WITCH',
    bumper: 'BUMPER BANDIT',
    yoyo: 'YO-YO ACE',
    balloon: 'BALLOON PARADE',
    train: 'MIDNIGHT EXPRESS',
    film: 'PICTURE SHOW',
    tarot: 'TAROT READER',
    puppet: 'PUPPET MASTER',
    clock: 'CLOCK TOWER',
    eclipse: 'TOTAL ECLIPSE',
  };
  add('item', 'coin', 1, {
    name: '游园硬币',
    english: 'MIDWAY TOKEN',
    kind: '掉落物',
    art: 'token',
    description: '靠近硬币即可吸附。拾取会同时累积经验与摇奖余额，花掉余额仍保留已获得的经验。',
    stats: [
      ['每枚经验', 1],
      ['每枚余额', 1],
      ['摇奖费用', mode.spinCost + ' 枚'],
    ],
  });
  const bossIds = [...new Set(mode.bosses.flatMap((slot) => slot.pool || [slot.type]))];
  for (const [i, id] of bossIds.entries()) {
    const e = Catalog.enemies[id],
      slot = mode.bosses.find((s) => (s.pool || [s.type]).includes(id));
    const time = Math.floor(slot.at / 60) + ':' + String(slot.at % 60).padStart(2, '0');
    const spawnWave = Progression.waveAt(mode, slot.at);
    add('boss', id, i + 1, {
      name: e.name,
      english: e.english || english[id],
      description: e.tip || e.description,
      skin: e.skin,
      kind: e.attack,
      spawnWave,
      time,
      stats: [...enemyStats(id, spawnWave, Catalog.active.difficulty), ['登场时间', time]],
      related: 'item-' + id,
      relation: '专属掉落',
    });
    add('item', id, i + 2, {
      name: e.relic,
      english: 'SOUVENIR PIN',
      kind: 'Boss 纪念品',
      art: 'relic',
      description: BossLoot.describe(e) + '。拾取时另恢复 20 点生命，恢复量受生命上限限制。',
      stats: [
        ['来源', e.name],
        ['生效范围', '当前游园'],
      ],
      related: 'boss-' + id,
      relation: '掉落来源',
    });
  }
  [
    ['heart', '红心补给', 'HEART REFILL', '生命上限提高 20，并立即恢复 50 点生命。'],
    ['seven', '幸运火力', 'LUCKY SEVEN', '本局的基础攻击倍率增加 20 个百分点。'],
    ['coinBoost', '招财发条', 'COIN MAGNET', '移动速度增加 12，硬币吸附半径增加 15。'],
  ].forEach(([id, name, en, description], i) =>
    add('item', id, bossIds.length + 2 + i, {
      name,
      english: en,
      description,
      kind: '摇奖奖励',
      art: id === 'coinBoost' ? 'coin' : id,
      stats: [
        ['来源', '口袋摇奖机'],
        ['生效范围', '当前游园'],
      ],
    }),
  );
  const props = {
    wheel: ['嘉年华摩天轮', 'FERRIS WHEEL', '沿轮缘排列的小吊舱跟随轮轴转动。', true],
    tent: ['红顶马戏篷', 'BIG TOP', '红白篷布和门楣上的灯泡标出马戏团的入口。', true],
    ticket: ['游园售票亭', 'TICKET BOOTH', '纸票从小窗口递出，亭身在路口留下遮挡。', true],
    roulette: ['露天轮盘台', 'ROULETTE TABLE', '广场上的轮盘台带着木制底座和编号色格。', true],
    bunting: ['三角彩旗', 'PENNANT LINE', '两根旗杆之间拉起一串红黄相间的三角旗。'],
    tree: ['广场乔木', 'PARK TREE', '层叠的树冠在草地上投下阴影，树干会挡住去路。', true],
    fence: ['游园木栅', 'PICKET FENCE', '矮木栅沿设施边缘排列，划出一段段看台边界。'],
    shrub: ['圆叶灌木', 'LEAFY SHRUB', '成团的矮树丛散布在步道与摊位之间。'],
    balloons: ['氢气球束', 'BALLOON BUNCH', '一束彩色气球用细绳拴在广场边。'],
    lamp: ['复古路灯', 'PARK LAMP', '黄铜灯罩立在草地与步道交界处。'],
    sign: ['木制路牌', 'WAYFINDER', '刷了漆的木牌为经过路口的游客指路。'],
    pond: ['鸭船池塘', 'DUCK POND', '小船和倒影分在水线两侧，经过时须沿岸绕行。', true],
    popcorn: ['爆米花推车', 'POPCORN CART', '带轮摊车停在游园步道旁，玻璃柜里堆着爆米花。', true],
  };
  const sceneryIds = [...new Set(map.landmarks.map((p) => p[0]))];
  for (const [i, id] of sceneryIds.entries()) {
    const [name, en, description, solid] = props[id];
    add('prop', id, i + 1, {
      name,
      english: en,
      kind: '场景设施',
      description,
      stats: [
        ['所属地图', map.name],
        ['地图数量', map.landmarks.filter((p) => p[0] === id).length],
        ['通行', solid ? '需要绕行' : '可穿过'],
      ],
    });
  }
  return { entries, groups, styles, weaponStats, enemyStats };
})();
