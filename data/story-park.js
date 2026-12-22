'use strict';
window.StoryPark = (() => {
  const [cx, cy] = Catalog.maps.midway.spawn;
  const point = (dx, dy) => ({ x: cx + dx, y: cy + dy });
  const layouts = [
    {
      id: 'film', name: '云顶留影馆', entrance: '摩天轮 · 取相吊舱', door: point(-305, -49),
      pursuerName: '追光放映车', curtain: '放映师翻过相机，第一次给自己拍了张相。', zones: ['合影长廊', '暗房晾片架', '露天放映台'],
      mobs: [['lensCap', 'chip', '镜头盖仔'], ['filmWorm', 'domino', '胶片尺蠖'], ['flashBulb', 'die', '闪光灯童']],
    }, {
      id: 'popcorn', name: '焦糖锅炉房', entrance: '爆米花推车 · 货梯', door: point(50, -247),
      pursuerName: '沸糖机车', curtain: '伯爵把小纸桶挂在你的摇杆上。「给广播亭的，少盐。」', zones: ['卸豆间', '糖衣车间', '铜锅检修台'],
      mobs: [['kernelKid', 'die', '硬壳豆丁'], ['paperPorter', 'domino', '纸桶搬运工'], ['sugarSpool', 'chip', '糖丝卷工']],
    }, {
      id: 'puppet', name: '牵线大戏院', entrance: '马戏篷 · 侧门帘', door: point(400, -80),
      pursuerName: '满座提线台', curtain: '台上的木偶都鞠了躬。角子小子伸手，替剧团长接了一次线。', zones: ['道具仓', '三面观众席', '吊景台'],
      mobs: [['threadRunner', 'chip', '线轴跑腿'], ['stageGlove', 'card', '白手套场务'], ['dominoDouble', 'domino', '牌九替身']],
    }, {
      id: 'duck', name: '纸船夜港', entrance: '鸭船池 · 红白浮桥', door: point(-246, 244),
      pursuerName: '旱地汽轮鸭', curtain: '小黄船调转船头，船尾露出四个字，「夜班接送」。', zones: ['寄存台', '弯栈桥', '汽笛灯塔'],
      mobs: [['ringSailor', 'chip', '泳圈水手'], ['paddleFish', 'card', '桨叶鱼'], ['ticketCrab', 'domino', '票纸螃蟹']],
    }, {
      id: 'roulette', name: '偏心轮盘宫', entrance: '轮盘台 · 黄铜小门', door: point(358, 192),
      pursuerName: '脱轴飞轮', curtain: '轮盘底下压着一叠合影。每位得主都望着镜头外的报幕员。', zones: ['存筹柜', '编号环廊', '落珠碗'],
      mobs: [['chipRunner', 'chip', '筹码跑腿'], ['diePage', 'die', '方骰跟班'], ['rakeSteward', 'domino', '刮板侍者']],
    },
  ];
  const checkpoints = [point(0, 170), point(-230, -25), point(175, -75)];
  const venues = Object.fromEntries(layouts.map(v => [v.id, {
    ...v, boss: v.id, pursuerSkin: v.id + 'Pursuer',
    zones: v.zones.map((name, i) => ({ ...checkpoints[i], name })),
    mobs: v.mobs.map(([skin, base, name]) => ({ skin, base, name })),
  }]));
  return {
    venues,
    opening: '闭园铃响了，出口还亮着「1」。找到三枚幸运 7，带报幕员安可下班。',
    ending: '「今晚换我。安可先生，下班啦。」两半职工票对在一起，闸机终于从 1 跳到 0。末班鸭船的接送单上写着两位乘客。',
    exit: point(0, 310), bossSpot: point(0, -240), lever: point(0, -30),
    duration: 1800, batchSizes: [18, 24, 30],
    patrols: ['conductor', 'hammer', 'bumper', 'bossSlot', 'bossTent'].map((type, i) => ({ at: (i + 1) * 300, type })),
  };
})();
