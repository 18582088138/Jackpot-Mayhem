'use strict';
// Both test courses use the same park and follow the active mode's three encounter times.
window.ParkStages = {
  lucky7: {
    name: '幸运 7 巡游',
    english: 'LUCKY SEVEN PARADE',
    description: '探访五座场馆，找回三枚幸运 7，回到中央亭拉杆挑战安可先生。',
    offset: [0, 0],
  },
  midway: {
    name: Catalog.maps[Catalog.active.map].name,
    english: Catalog.maps[Catalog.active.map].district,
    description: '从广场中央出发，每次巡游随机抽取三座设施。',
    offset: [0, 0],
  },
  roulette: {
    name: '星灯轮盘场',
    english: 'STARLIGHT ROULETTE',
    description: '从东北轮盘出发，依次挑战旋风轮盘、金冠老虎机和红桃占卜师。',
    offset: [680, -365],
    bosses: ['roulette', 'bossSlot', 'tarot'],
  },
};
