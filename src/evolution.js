'use strict';
window.Evolution = (() => {
  // Endpoints are in combat units. Discrete tracks mark the form where a new projectile,
  // contact or relay actually unlocks. Level one always comes from the game catalogue.
  function route(names, specialty, final, tracks = {}) {
    return { names: names.split(' '), specialty, final, tracks };
  }
  const weapons = {
    cards: route(
      '红心扇牌 燕尾双尖 三扇王牌 方阵牌盾 扑克花轮 皇家牌冠',
      '牌组展开，副牌与贯穿交替增长。',
      { damage: 45, cooldown: 0.63, speed: 455 },
      { count: [1, 1, 2, 2, 3, 3], pierce: [1, 2, 2, 3, 3, 4] },
    ),
    orbit: route(
      '青筹双印 齿缘筹轮 双层轴筹 三瓣筹盘 金库转鼓 王冠筹星',
      '铸币叠成转轮，围身的筹码逐步增至五枚。',
      { damage: 34, cooldown: 0.35, radius: 94, rate: 3.55 },
      { count: [2, 2, 3, 4, 4, 5] },
    ),
    dice: route(
      '六面跳骰 双生骰匣 三棱骰锤 八面震骰 十二面星骰 机关骰核',
      '骰体由方块变为多面重锤，落点威力和覆盖面逐步扩大。',
      { damage: 84, cooldown: 1.56, speed: 283, radius: 117 },
    ),
    nova: route('星芒火种 双星礼花 三叉星束 花篮星簇 日轮花火 冠冕星瀑', '礼花从短束展开为多层花冠，爆发覆盖向外延伸。', {
      damage: 64,
      cooldown: 1.94,
      radius: 222,
    }),
    kite: route(
      '菱形纸鸢 剪尾燕鸢 双翼鱼鸢 箱梁风筝 重翼长鸢 盘空龙鸢',
      '翼骨与长尾引导直线飞行，强化优先增加穿透。',
      { damage: 53, cooldown: 0.84, speed: 552 },
      { count: [1, 1, 1, 2, 2, 2], pierce: [2, 3, 4, 4, 5, 6] },
    ),
    popcornCup: route('条纹纸杯 双瓣花筒 纸船花篮 爆谷提桶 双舱花车 丰收爆谷车', '盛花容器越展越宽，爆谷覆盖相邻的追兵。', {
      damage: 61,
      cooldown: 1.23,
      radius: 126,
      speed: 326,
    }),
    crescent: route(
      '新月单刃 分岔月钩 交错双月 三相月镰 盈月外轮 满月星仪',
      '弯月逐步闭合成轮，去程拉长，两程扫过的宽度随之增加。',
      { damage: 44, cooldown: 1.1, reach: 229, speed: 437, hitRadius: 17 },
    ),
    chime: route(
      '三星垂铃 弓梁双铃 阶梯排铃 环顶星铃 双层钟楼 星桥钟庭',
      '星铃沿横梁和楼层铺开，铃音能接力更多目标。',
      { damage: 36, cooldown: 1.34, jump: 131, range: 338 },
      { targets: [4, 4, 5, 5, 6, 7] },
    ),
    duck: route(
      '发条小鸭 明轮水鸭 双翼竞速鸭 龙骨鸭艇 双体巡游艇 王冠领航鸭',
      '明轮驱动鸭队加速巡游，队伍始终沿较紧的内圈行进。',
      { damage: 31, cooldown: 0.43, radius: 73, rate: 3.75 },
      { count: [3, 3, 4, 4, 5, 5] },
    ),
    drum: route('开场鼓 双面腰鼓 并排双鼓 战车大鼓 三联定音鼓 庆典鼓楼', '鼓腔加深、鼓组扩展，重拍覆盖更远。', {
      damage: 74,
      cooldown: 2.11,
      radius: 214,
    }),
    pinwheel: route(
      '薄荷四叶 双翼风轮 六叶转盘 并轴双轮 三轴风阵 旋风涡轮',
      '叶轮加密并分轴，更多风叶分束飞出。',
      { damage: 25, cooldown: 0.45, speed: 485 },
      { count: [2, 2, 3, 3, 4, 5], pierce: [1, 1, 1, 2, 2, 2] },
    ),
    bottle: route('玻璃汽水 球腹汽瓶 双胆汽瓶 螺旋虹吸瓶 三胆汽架 彗星汽水釜', '气室储压后快速连发，气泡保持紧凑。', {
      damage: 49,
      cooldown: 0.87,
      radius: 78,
      speed: 445,
    }),
    horseshoe: route('幸运蹄铁 展趾蹄钩 对扣双蹄 三蹄回盘 重铸马轮 天马回环', '厚实蹄铁并成重轮，长程掠过整列目标。', {
      damage: 69,
      cooldown: 1.54,
      reach: 274,
      speed: 365,
      hitRadius: 19,
    }),
    plugs: route(
      '红蓝双极 环抱电钳 三极分流器 并列线圈 四极叉架 双塔电桥',
      '接头和线圈延长放电距离，优先跨过稀疏目标之间的空隙。',
      { damage: 61, cooldown: 1.19, jump: 237, range: 355 },
      { targets: [2, 2, 3, 3, 4, 4] },
    ),
    lantern: route(
      '六角纱灯 水滴琉璃灯 飞檐宫灯 双层走马灯 三面连廊灯 宝塔长明灯',
      '灯楼向外展开，沉重的宫灯沿宽外圈迎敌。',
      { damage: 58, cooldown: 0.57, radius: 141, rate: 2.58 },
      { count: [1, 1, 2, 2, 3, 3] },
    ),
    accordion: route('手风琴箱 斜展风箱 双折蝶箱 长桥排簧 双翼键琴 剧院管风琴', '风箱和簧管逐级展开，连续和弦起音更快。', {
      damage: 39,
      cooldown: 1.04,
      radius: 147,
    }),
    ticketRoll: route(
      '连号票卷 展翼长票 双卷联票 三折票桥 票带织盘 无限检票轮',
      '长票接成长带，把命中次数集中在同一列。',
      { damage: 34, cooldown: 0.58, speed: 491 },
      { count: [1, 1, 1, 1, 2, 2], pierce: [3, 4, 5, 6, 6, 7] },
    ),
    apple: route(
      '糖衣苹果 切瓣糖果 双果糖串 花切晶果 星棱糖簇 皇家晶冠果',
      '糖壳从果瓣结晶成整顶晶冠，单次碎裂伤害增长最快。',
      { damage: 112, cooldown: 1.91, radius: 101, speed: 296 },
    ),
    hat: route('魔术礼帽 阔檐飞帽 双沿叠帽 三角翻帽 开屏舞帽 飞天礼冠', '帽檐逐级展开，在短程路线反复回手。', {
      damage: 34,
      cooldown: 0.71,
      reach: 135,
      speed: 475,
      hitRadius: 14,
    }),
    baton: route(
      '独星指挥棒 音符短杖 双头节拍杖 三叉合奏杖 竖琴指挥杖 星冠乐队杖',
      '指挥杖拓展为合奏乐器，让重拍传给更多队员。',
      { damage: 51, cooldown: 1.42, jump: 188, range: 340 },
      { targets: [3, 3, 4, 4, 5, 6] },
    ),
    mirror: route(
      '菱花手镜 双瓣月镜 三棱折镜 蝶翼镜阵 五面镜轮 万花星镜',
      '镜面折成阵列，在逆转的轨道上增加拦截点。',
      { damage: 38, cooldown: 0.37, radius: 105, rate: -4.5 },
      { count: [2, 2, 3, 3, 4, 5] },
    ),
    megaphone: route(
      '黄铜号角 弯颈长号 双口合唱号 三瓣花号 盘管大号 巡游号角台',
      '长管和喇叭口扩成号台，一次长音覆盖广场外围。',
      { damage: 82, cooldown: 2.52, radius: 274 },
    ),
    shuttle: route(
      '三羽花毽 燕尾羽毽 五翎花毽 双层翎扇 开屏毽阵 孔雀羽冠',
      '羽冠向两侧开屏，逐级加宽散射队形。',
      { damage: 23, cooldown: 0.89, speed: 424 },
      { count: [3, 3, 4, 4, 5, 6], pierce: [1, 1, 1, 2, 2, 2] },
    ),
    gift: route(
      '弹簧礼盒 折盖花盒 双层弹箱 四瓣翻箱 双塔礼匣 庆典机关台',
      '盒盖逐瓣展开，多层弹簧把彩纸送向更远的落点边缘。',
      { damage: 88, cooldown: 2.06, radius: 173, speed: 244 },
    ),
    crook: route('牧羊弯杖 盘角卷杖 对钩双角 三叉枝杖 交枝羊角杖 古树牧王杖', '弯钩向两侧分枝，扩大回程扫过的宽度。', {
      damage: 51,
      cooldown: 1.21,
      reach: 176,
      speed: 328,
      hitRadius: 21,
    }),
    bulbs: route(
      '三色串灯 折线彩串 双弧灯帘 三层灯瀑 环绕吊灯 星座大吊灯',
      '灯链向更多分支延伸，接力次数多，跳距较短。',
      { damage: 24, cooldown: 1.59, jump: 107, range: 318 },
      { targets: [6, 7, 7, 8, 8, 9] },
    ),
    carousel: route(
      '木马卫兵 跃蹄骑士 双马战车 华盖马车 旋转骑阵 皇家回旋台',
      '木马装上车轴和转台，哨骑守住更宽的外围。',
      { damage: 47, cooldown: 0.49, radius: 147, rate: 3.59 },
      { count: [2, 2, 3, 3, 4, 4] },
    ),
    fan: route('彩绸折扇 半月双骨 蝶翼双扇 三瓣舞扇 牡丹团扇 盛放花轮', '扇骨展开成花轮，风浪的覆盖半径逐级扩大。', {
      damage: 44,
      cooldown: 1.42,
      radius: 212,
    }),
    glider: route(
      '纸燕飞笺 剪尾纸燕 前掠信翼 双层滑翔翼 分叉疾燕 长空信天翁',
      '纸翼展长，强化集中在飞速和直线穿透。',
      { damage: 60, cooldown: 0.87, speed: 792 },
      { count: [1, 1, 1, 1, 2, 2], pierce: [1, 2, 2, 3, 3, 4] },
    ),
    tea: route(
      '星纹茶杯 薄瓷高脚杯 并蒂双盏 月牙茶壶 三盏茶架 星宴茶台',
      '茶具由双杯扩成茶台，更多茶盏分头抛向落点。',
      { damage: 49, cooldown: 1.49, radius: 69, speed: 305 },
      { count: [2, 2, 2, 3, 3, 4] },
    ),
    ribbon: route(
      '单绸飞梭 分尾燕梭 双缎鱼梭 三叉丝梭 回环织梭 织虹飞鱼',
      '梭尾分成多股长绸，保持最快的去回速度与最长的行程。',
      { damage: 39, cooldown: 1.02, reach: 338, speed: 602, hitRadius: 13 },
    ),
    fork: route(
      '双齿音叉 环首音叉 三齿调音叉 对叉共鸣架 五齿音梳 晶簧共鸣琴',
      '叉齿与共鸣架配合，短促音波能更快再起。',
      { damage: 31, cooldown: 0.62, jump: 138, range: 321 },
      { targets: [2, 2, 3, 3, 4, 4] },
    ),
    bell: route(
      '黄铜卫铃 双口撞铃 三瓣马铃 铜铃串架 双圈铃环 满天铃座',
      '铃口与铃环增多，高转速缩短同一目标的命中间隔。',
      { damage: 25, cooldown: 0.25, radius: 92, rate: 5.3 },
      { count: [3, 3, 4, 4, 5, 5] },
    ),
    umbrella: route(
      '花纹纸伞 垂瓣荷伞 双层拱伞 飞翼蝶伞 三层花盖 百花穹伞',
      '撑杆托起更多层花瓣，伞面的冲击随每次展开延伸。',
      { damage: 61, cooldown: 1.7, radius: 237 },
    ),
  };
  const mobs = {
    die: route(
      '方骰跟班 斜棱斗骰 双骰拳手 三骰力士 四臂重骰 骰塔巨像',
      '叠起的骰块组成拳臂和塔身，接触伤害与生命优先成长。',
      { hp: 54, speed: 41, damage: 12.8, radius: 18 },
    ),
    chip: route('筹码跑腿 单轮滑手 双轮快递 三轮车手 轮架骑手 飞轮领跑者', '筹码从脚轮长成赛车轮组，强化偏向追赶速度。', {
      hp: 30,
      speed: 64,
      damage: 8.7,
      radius: 15,
    }),
    domino: route(
      '牌九门卫 厚盾守卫 双盾门卫 拱门卫士 城垛铁卫 移动牌楼',
      '牌身、双盾和门楼逐层拼成堡垒，四类普通怪中最耐打。',
      { hp: 83, speed: 35.5, damage: 15.2, radius: 21 },
    ),
    card: route(
      '纸牌快客 折翼信使 剪尾纸燕 双翼飞使 风帆快客 皇家翼使',
      '轻薄牌身折出翼面，扩大翼展后仍是场上最快的普通怪。',
      { hp: 31, speed: 77, damage: 9.4, radius: 15 },
    ),
  };
  function skin(id, rank) {
    return mobs[id] && rank > 1 ? id + '-form-' + Math.min(6, rank) : id;
  }
  return { weapons, mobs, skin };
})();
