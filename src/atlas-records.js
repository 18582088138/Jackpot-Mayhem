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
    if (w.style === 'return') stats.push(['折返距离', w.reach], ['去程速度', w.speed], ['掠过判定半径', w.hitRadius ?? 8]);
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
      e.relic ? ['招式伤害', stats.skillDamage] : ['接触伤害', stats.damage],
    ];
    if (e.relic) {
      if (e.pattern === 'charge' || e.pattern === 'bumper') rows.push(['冲撞伤害', stats.damage]);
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
      ['巡游摇奖费用', '1 / 2 / 3 / 4 枚，随幸运 7 数量变化'],
      ['测试局摇奖费用', mode.spinCost + ' 枚'],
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
      description: BossLoot.describe(e) + '。拾取时另治疗 20 点，溢出部分叠入临时血条。',
      stats: [
        ['来源', e.name],
        ['生效范围', '当前游园'],
      ],
      related: 'boss-' + id,
      relation: '掉落来源',
    });
  }
  add('item', 'heart', bossIds.length + 2, {
    name: '红心补给', english: 'HEART REFILL', art: 'heart', kind: '摇奖奖励',
    description: '每条红心线立即治疗 30 点。集齐三枚幸运 7 后，每条治疗 45 点。溢出的治疗存入临时血条，受伤先扣临时生命。',
    stats: [['来源', '口袋摇奖机'], ['命中条件', '同线三颗红心']],
  });
  function addSlotBuff(buff, id, offset, english) {
    const info = SlotOdds.buffs[buff];
    add('item', id, bossIds.length + offset, {
      name: info.name, english, kind: '摇奖增益', art: 'buff:' + buff,
      description: '每次获得升一级，每级增幅 10%，最高五级。剩余时间刷新为等级乘以 10 秒，到期移除。集齐三枚幸运 7 后取得或刷新的增益每级为 15%。',
      stats: [['来源', '口袋摇奖机'], ['命中条件', '同线三个相同增益图标'], ['持续时间', '10 至 50 秒']],
    });
  }
  // Keep the original attack and movement entry links and accession numbers.
  addSlotBuff('power', 'seven', 3, 'ATTACK POWER');
  addSlotBuff('speed', 'coinBoost', 4, 'MOVEMENT SPEED');
  const fieldNotes = {
    lensCap: '镜头盖成列滚来，短时间内只认准一个方向。等它对准你再换道。',
    filmWorm: '尺蠖一伸一缩地追人，近身时会把胶片绷成直线。',
    flashBulb: '快门先在脚下框出一小格，再闪光。快门响起前走出那一格。',
    kernelKid: '豆丁贴近时原地弹跳。留意它落脚的地方，爆开的玉米会扫过周围。',
    paperPorter: '搬运工把纸桶扛在肩上，成排并进，队伍两端落在传送带的不同车道。',
    sugarSpool: '卷工把一截黏糖丝拉过路面，踩中后步子会变慢。',
    threadRunner: '线轴跑着跑着就会侧滑，跟近后才甩出一截牵线。',
    stageGlove: '手套印先落在两侧，再向站位拍拢。从前后离开合掌线。',
    dominoDouble: '三张牌九替身依次从升降板上翻起，后翻的地板能多走一拍。',
    ringSailor: '泳圈水手沿弯岸摆动着滚来，身子倾向哪边，下一步就会向那边拐。',
    paddleFish: '一线白色船迹先划过去，桨叶鱼才沿这条线跃上岸。',
    ticketCrab: '螃蟹先奔向你的侧面，到了身侧便突然横穿栈桥。',
    chipRunner: '成队的筹码朝同一侧拐弯。从队尾绕出，径向过道最宽。',
    diePage: '方骰先找与你同一条横道，再从侧面逼近。换行会让它重新对齐。',
    rakeSteward: '刮板侍者先放低长柄，再横扫前方。从长柄两端绕开。',
  };
  let mobNumber = mobIds.length, bossNumber = bossIds.length;
  for (const v of Object.values(StoryPark.venues)) {
    for (const m of v.mobs) add('mob', m.skin, ++mobNumber, {
      name: m.name, english: v.name, skin: m.skin, kind: '巡游场馆小怪', storyOnly: true,
      description: fieldNotes[m.skin], stats: [['出没场馆', v.name], ['入馆地标', v.entrance],
        ['精英领队', '第 ' + (v.mobs.indexOf(m) + 1) + ' 批的领队佩戴夜班袖章，可召集两列怪客']],
      related: 'boss-' + v.boss, relation: '本馆馆主',
    });
    add('boss', v.pursuerSkin, ++bossNumber, {
      name: v.pursuerName, english: v.name, skin: v.pursuerSkin, kind: '馆主第二形态', storyOnly: true,
      description: '从' + v.name + '拾起幸运 7 时，护送发条会在馆内启动。换馆时它守在新馆门外，打空生命可令它停转三秒。',
      stats: [['第一形态', Catalog.enemies[v.boss].name], ['活动范围', '本馆与开放广场']],
      related: 'boss-' + v.boss, relation: '第一形态',
    });
  }
  add('boss', 'encore', ++bossNumber, {
    name: '头奖报幕机 · 安可先生', english: 'MISTER ENCORE', skin: 'encore', kind: '巡游最终 Boss', storyOnly: true,
    description: '报幕员会送出开了缺口的长票，重演本局送出幸运 7 的馆主招式。最后一次拨针时，喇叭后的齿轮会露出来。',
    stats: [['登场地点', '中央报幕亭'], ['开场条件', '三枚幸运 7，主动拉杆']], related: 'item-luckyToken', relation: '启动字片',
  });
  add('item', 'luckyToken', bossIds.length + 5, {
    name: '幸运 7 字片', english: 'ENAMEL SEVEN', kind: '巡游任务道具', art: 'storySeven',
    description: '领队机台自带上横线。前两枚字片依次开启下、中横线，第三枚使新获得的摇奖奖励效果增加 50%。每枚还提高普通怪掉币率 10 个百分点，同时唤醒馆主的护送发条。',
    stats: [['每局可得', '3 枚'], ['来源', '五馆馆主出奖匣']], related: 'boss-encore', relation: '头奖谢幕',
  });
  add('item', 'lockerChest', bossIds.length + 6, {
    name: '行李房宝箱', english: 'CLOAKROOM CHEST', kind: '巡游馆主掉落', art: 'chest',
    description: '出奖匣吐出提货签，升降机便送来一只木箱。开箱可领取该馆的专属纪念品和五枚普通硬币。',
    stats: [['每局可得', '2 只'], ['护送发条', '不启动']],
  });
  addSlotBuff('haste', 'hasteBoost', 7, 'ATTACK SPEED');
  addSlotBuff('range', 'rangeBoost', 8, 'ATTACK RANGE');
  addSlotBuff('armor', 'armorBoost', 9, 'DEFENSE');
  add('mob', 'chipForeman', ++mobNumber, {
    name: '叠筹领班', english: 'CHIP FOREMAN', skin: Catalog.enemies.chip.skin, elite: true,
    kind: '广场精英怪', storyOnly: true,
    description: '认准筹码手边的红袖章。两下敲击会把附近的筹码排成两列，转向时可以从队列外侧绕过。',
    stats: [['出没地点', '幸运 7 巡游 · 广场馆门外'], ['首次巡场', '第 25 秒起'], ['带队人数', '最多 6 只']],
    related: 'mob-chip', relation: '普通怪客',
  });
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
  let sceneNumber = sceneryIds.length;
  const furnishings = new Map();
  const sceneryNotes = {
    cutout: ['合影人像立牌', '游客曾在两排立牌之间站好，等着天台上最后一道闪光。'],
    dryRack: ['暗房晾片架', '两道细绳悬着刚洗出的底片。从架子两端可以绕到下一排。'],
    projector: ['放映机', '放映台边还架着老机器，镜头对着馆主身后的大银幕。'],
    screen: ['露天银幕', '走到银幕前，就是倒片放映师压轴登场的位置。'],
    hopper: ['卸豆料斗', '货梯把原料送到这里。刚出袋的豆丁会从料斗旁边蹦出来。'],
    packer: ['纸桶打包台', '一摞摞纸桶从卸豆间排进糖衣车间，留给搬运工一条狭窄的走道。'],
    kettle: ['焦糖铜锅', '锅沿高过领队的帽檐。绕到铜锅另一侧，可以甩开一整列搬运工。'],
    pressureGauge: ['锅炉压力表', '这只立式仪表竖在检修台边，糖浆还热着，工人就得留岗。'],
    stageCase: ['剧团道具箱', '从侧门进场最先碰到的几只箱子，装的是下一场的替身木偶。'],
    seats: ['观众排椅', '观众走后，椅背仍朝着舞台。绕过每列的端头就能换到相邻过道。'],
    flyTower: ['吊景绞盘', '两只滑轮吊着下一场的布景。沿吊索望上去，就能认出馆主所在的舞台。'],
    curtain: ['剧场幕布', '幕布垂在舞台边，给后台留着一线可以穿过的缝。'],
    jackets: ['救生衣寄存架', '一排救生衣还挂在船坞入口，值夜的水手正沿着栈桥巡岸。'],
    buoy: ['船坞浮标', '船棚旁固定的浮标标出岸线。船长抛出的攻击浮标会另外亮旗预警。'],
    lighthouse: ['汽笛灯塔', '从两条弯栈桥都能望见塔顶。沿塔身走上去就是船长的调度平台。'],
    bank: ['存筹柜', '沿一圈存筹柜走便是盘宫外环，穿过柜间空档可以切进内环。'],
    bowl: ['落珠碗', '铜珠沿编号格滚向碗底。最大的一只坐落在旋风轮盘的馆主场。'],
  };
  const areas = [
    { id: 'plaza', name: '中央报幕亭', landmark: 'lever', kind: '终战入口',
      description: '每找回一枚幸运 7，亭上的计数窗就亮一格。三扇窗都亮起后，在亭前按 E 拉杆。',
      related: 'boss-encore', relation: '最终 Boss' },
    ...Object.values(StoryPark.venues).map(v => ({
      id: v.id, name: v.name, landmark: 'portal', kind: '巡游场馆',
      description: '从「' + v.entrance + '」入馆。清完三批怪客，' + Catalog.enemies[v.boss].name + '在地图「主」处登场。',
      stats: [['馆内路线', v.zones.map(z => z.name).join(' → ')], ['值班怪客', v.mobs.map(m => m.name).join('、')]],
      related: 'boss-' + v.boss, relation: '本馆馆主',
    })),
    { id: 'finale', name: '中央谢幕台', landmark: 'marquee', kind: '终战场景',
      description: '中央报幕亭下方的升降舞台。安可在这里演完最后三幕，馆主追兵被检票线挡在台外。',
      related: 'boss-encore', relation: '最终 Boss' },
  ];
  for (const area of areas) {
    const set = StoryScenery.create(area.id, StoryPark, ...map.spawn);
    const sample = set.props.find(p => p.type === area.landmark);
    add('prop', 'area-' + area.id, ++sceneNumber, {
      name: area.name, english: 'LUCKY SEVEN PARADE', kind: area.kind, description: area.description,
      storyProp: { type: sample.type, theme: area.id === 'plaza' ? sample.theme : area.id },
      stats: area.stats || [['所在路线', '幸运 7 巡游']], related: area.related, relation: area.relation,
    });
    for (const prop of set.props) {
      if (['lever', 'marquee', 'portal'].includes(prop.type)) continue;
      if (!furnishings.has(prop.type)) furnishings.set(prop.type, { theme: prop.theme, areas: new Map() });
      const counts = furnishings.get(prop.type).areas;
      counts.set(area, (counts.get(area) || 0) + 1);
    }
  }
  for (const [type, furnishing] of furnishings) {
    const locations = [...furnishing.areas.keys()];
    const [name, description] = sceneryNotes[type] || [type, locations[0].name + '的场馆布景。'];
    add('prop', type, ++sceneNumber, {
      name, english: locations[0].name, kind: '馆内布景',
      storyProp: { type, theme: furnishing.theme },
      description,
      stats: [...furnishing.areas].map(([area, count]) => [area.name, count, ' 处']),
      related: 'prop-area-' + locations[0].id, relation: '查看场地',
    });
  }
  return { entries, groups, styles, weaponStats, enemyStats };
})();
