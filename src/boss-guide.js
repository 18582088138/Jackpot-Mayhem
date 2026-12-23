'use strict';
// A facility can play different roles on the plaza, inside a venue, and in the test courses.
window.BossGuide = (() => {
  const sections = {
    venue: '场馆馆主', patrol: '广场巡场', finale: '最终谢幕', test: '测试局设施',
  };
  const stories = {
    film: '员工合照的正中间总空着一把椅子。放映师守在镜头后，每照完一张，就把底片倒回那把空椅子出现的瞬间。',
    popcorn: '伯爵记得每个夜班员工的口味。最后一桶爆米花早已装好，纸签上写着「广播亭，少放盐」。',
    puppet: '观众席空了，座椅下面的拍手器还在响。剧团长只好多举一会儿十字架，让木偶再鞠一次躬。',
    duck: '船长留了一艘从不售票的小黄船。等灯塔熄去最后一盏灯，他还要送夜班员工回岸。',
    roulette: '盘底压着历年的头奖合影。轮盘转过千百圈，照片上的得主始终望着镜头外那个替他们报名字的人。',
    conductor: '他把连号票一张张对齐，剪票钳咔哒两响，广场中央便多出三道临时闸门。',
    hammer: '最后一位挑战者已经离场，裁判还在等钟顶回音。他举起木槌，打算亲自试试。',
    bumper: '车棚落了锁，碰碰车还剩最后一点电。它最拿手的节目，是在同一张车票上留下两道刹车印。',
    bossSlot: '王冠下面的三根滚轴还在走。它听见报幕铃，总要先给自己转出一条入场的路。',
    bossTent: '白天它载着乐队绕场。到了闭园时间，三座礼炮架依然整整齐齐地朝向巡游队伍的末尾。',
    claw: '橱窗里的最后一只布偶总抓不上来。机长索性推开玻璃，把整个游园步道当成了夹爪的滑轨。',
    teacup: '杯沿缺了一小角，转台却一点也不偏。每晚收摊前，它都要把杯底最后一圈茶旋干。',
    kite: '剪断尾线那天恰好没有风。纸鸢记住了两次剪刀交错的声音，此后每次登场都依样重演。',
    mirror: '镜匠替每一面镜子擦亮边角，唯独对面的那位一直学他抬手。他们约好在铃响时同时开场。',
    organ: '风箱漏了两拍。风琴师把曲谱照旧摊开，耳朵灵的游客能从漏掉的音符之间走过去。',
    carousel: '旋台停下那晚，木马终于挣开了固定杆。它绕着老轴心倒走，把垂下的缰绳带成一道半圆。',
    floss: '女巫曾用细竹签替孩子们收住糖丝。今夜摊前无人，刚拉好的糖网一直垂到石板路上。',
    yoyo: '双子练收线总比放线认真。只要线还绷着，就算球已从身旁掠过，他们也没演完这一招。',
    balloon: '补丁一道挨着一道，鲸腹里还装着上一班巡游的彩气球。慢吞吞浮出来的那只，往往最先裂开。',
    train: '末班车照着旧时刻表出库。车头走过后还有两节车厢，站台上的职工都习惯再多等一拍。',
    tarot: '占卜师在九张牌背上画了座舞池。红桃一亮，她便请客人换个位置，再把余下几张翻开。',
    clock: '钟王把闭园铃拆成单数和双数两拨。等最后一枚钟钉收回，时间才肯朝前走一格。',
    eclipse: '卷起的天幕背后藏着第二盏灯。第一圈月影消失时，补光师才会把灯打向圆心。',
  };
  const chase = {
    film: ['银幕落下，放映师却把灯扳向走廊。老轮座再次转动，沿途每一张相片里都多出领队的背影。',
      '追光放映车会把刚走过的路线曝光成一串相框。看到地上出现齿孔边框就改走新路线。'],
    popcorn: ['纸桶刚递到领队手里，锅底的轮子就落了地。伯爵想伸手压住炉盖，糖汽已经把车推过货梯门。',
      '沸糖机车先沿锁定方向冲锋，再把爆点铺成一串。排汽时横切，绕开车辙。'],
    puppet: ['吊架从天花板落到团长背上。台前的木偶收了工，护送头奖得主的两副旧牵线却绷紧了。',
      '满座提线台连续两次从两侧合拢牌九。等第一组越过，再看第二组手套影的角度换边。'],
    duck: ['从来没上过岸的鸭船伸出了车轮。船长朝你吹了声靠岸哨，船首的护送发条却带着它一直往前。',
      '旱地汽轮鸭切向你的侧面，沿旧路线留下浮标。汽笛响时绕向船尾，另找一条栈桥。'],
    roulette: ['头奖字片离开托盘，盘面立起来，黄铜外圈第一次触到地砖。编号色格一路从内环滚向检修门。',
      '脱轴飞轮斜着滚出第一段，变向后甩出两拨错位铜珠。先避开轮沿，再横移一个珠道。'],
  };
  const acts = [
    ['兑奖通道', '两排长票分别留有缺口。穿过第一排后马上横移，第二排的缺口在另一侧。'],
    ['各馆加演', '胸前依次亮起本局送出字片的三馆徽记，顺序就是你拾取字片的顺序。认出徽记，再用对应馆主的走位应对。'],
    ['最后一次报时', '三下棘轮声之后会扩出一道声浪。穿过声浪，在扩音喇叭垂下、齿轮露出的空档收尾。'],
  ];
  const pages = new Map();
  function add(section, id, data) {
    const key = section + '-' + id;
    pages.set(key, { key, section, listed: true, ...data });
  }
  const venues = Object.values(StoryPark.venues);
  const slots = Catalog.modes[Catalog.active.mode].bosses;
  const time = at => Math.floor(at / 60) + ':' + String(at % 60).padStart(2, '0');
  for (const v of venues) {
    const boss = Catalog.enemies[v.boss];
    const base = { id: v.boss, venueId: v.id, place: v.name, skin: boss.skin, name: boss.name, intro: stories[v.boss] || boss.description };
    const [chaseIntro, chaseTip] = chase[v.id] || [v.pursuerName + '从馆内一路护送头奖得主。', '利用场馆门隔开追兵。'];
    add('venue', v.id, { ...base, form: '守馆形态', other: 'chase-' + v.id,
      encounter: '从' + v.entrance + '入馆，依次清退' + StoryPark.batchSizes.join('、') + '只怪客。第三批清完，馆主在地图的「主」处登场。',
      moves: [[boss.attack, boss.tip || boss.description]],
      reward: '击败后打开出奖匣。拿到幸运 7 会唤醒追逐形态。若开出宝箱，则取得' + boss.relic + '和五枚硬币。',
      links: [['场馆路线', 'prop-area-' + v.id], [boss.relic, 'item-' + v.boss], ['幸运 7 字片', 'item-luckyToken']],
    });
    add('chase', v.id, { ...base, key: 'chase-' + v.id, section: 'venue', listed: false, id: v.pursuerSkin,
      name: v.pursuerName, skin: v.pursuerSkin, intro: chaseIntro, form: '追逐形态', other: 'venue-' + v.id,
      encounter: '拿起' + v.name + '掉出的幸运 7，它会在馆内上紧护送发条，一路追到广场。进入下一座场馆时，它在门外等候。',
      moves: [['护送发条', chaseTip]], reward: '打空生命可争取三秒绕行时间。发条重新拧紧后，它会接着追赶。',
      links: [['场馆路线', 'prop-area-' + v.id], ['幸运 7 字片', 'item-luckyToken']],
    });
  }
  StoryPark.patrols.forEach((slot, i) => {
    const boss = Catalog.enemies[slot.type], gate = venues[i % venues.length];
    add('patrol', slot.type, { id: slot.type, name: boss.name, skin: boss.skin, place: time(slot.at) + ' · ' + gate.name + '门外',
      intro: stories[slot.type] || boss.description, encounter: '正式巡游计时到 ' + time(slot.at) + ' 时，它抵达' + gate.name + '门外。人在馆内也会听见广场广播，出馆后即可迎战。',
      moves: [[boss.attack, boss.tip || boss.description]], reward: '击败获得' + boss.relic + '和五枚硬币。' + BossLoot.describe(boss) + '。',
      links: [[boss.relic, 'item-' + slot.type]], });
  });
  add('finale', 'encore', { id: 'encore', name: '安可先生', skin: 'encore', place: '中央谢幕台',
    intro: '闭园清点的最后一位是报幕员自己。他念过每一位头奖得主的名字，今夜，领队要替他报一次幕。',
    encounter: '集齐三枚幸运 7，回到广场中央报幕亭，按 E 拉杆。升降舞台会带你入场，追兵留在检票线外。',
    moves: acts, reward: '在三十分钟场钟走完前完成三幕演出，击败安可，领取本局通关票根。',
    links: [['中央谢幕台', 'prop-area-finale'], ['幸运 7 字片', 'item-luckyToken']],
  });
  for (const [i, slot] of slots.entries()) {
    for (const id of slot.pool || [slot.type]) {
      const boss = Catalog.enemies[id], at = time(slot.at);
      const fixed = Object.values(ParkStages).flatMap(stage => (stage.bosses || []).flatMap((type, n) =>
        type === id ? [stage.name + '在 ' + time(slots[n].at) + ' 固定登场。'] : []));
      add('test', id, { id, name: boss.name, skin: boss.skin, place: ['开场', '中场', '压轴'][i] + ' · ' + at,
        intro: stories[id] || boss.description, encounter: '嘉年华广场三分钟测试局在 ' + at + ' 从本时段的设施中抽选一座。' + fixed.join(''),
        moves: [[boss.attack, boss.tip || boss.description]], reward: '击破掉落五枚硬币和' + boss.relic + '。' + BossLoot.describe(boss) + '。',
        links: [[boss.relic, 'item-' + id], ['战斗数值与难度', 'boss-' + id]], });
    }
  }
  function forActor(id) { return [...pages.values()].find(page => page.id === id); }
  return { pages, sections, forActor };
})();
