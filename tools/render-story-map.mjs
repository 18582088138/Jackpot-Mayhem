// Redraw the story guide with the same local illustrations used in the plaza.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

function drawGuide() {
  const canvas = document.createElement('canvas');
  const width = 1440, height = 950, density = 1.25;
  canvas.width = width * density;
  canvas.height = Math.round(height * density);
  const g = canvas.getContext('2d');
  g.scale(density, density);
  const sea = '#233f40', cream = '#fff1cb', ink = '#303d38', brass = '#d5aa64';
  const serif = '"STZhongsong", "SimSun", serif', sans = '"Microsoft YaHei", sans-serif';
  const { path, line, box, oval, star, local } = Art;
  function text(value, x, y, font, color, align = 'center') {
    g.save();
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.font = font;
    g.fillStyle = color;
    g.fillText(value, x, y);
    g.restore();
  }
  function stamp(id, x, y, scale = 1) {
    local(g, x, y, scale, 0, () => Scenery[id](g));
  }
  function paperTexture() {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 48;
    const ctx = tile.getContext('2d');
    let state = 777;
    for (let i = 0; i < 32; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      ctx.fillStyle = i % 3 ? '#674e3212' : '#fff2cd20';
      ctx.fillRect((state >>> 16) % 48, (state >>> 8) % 48, i % 4 ? 1 : 2, 1);
    }
    return g.createPattern(tile, 'repeat');
  }
  function compass(x, y) {
    local(g, x, y, 1, 0, () => {
      oval(g, 0, 0, 25, 25, null, '#607c70', 1);
      for (let i = 0; i < 4; i++) {
        local(g, 0, 0, 1, i * Math.PI / 2, () => {
          path(g, 'M0 -33L6 -5L0 0Z', i === 0 ? '#b24e3c' : '#58756b', ink, 0.9);
          path(g, 'M0 -33L-6 -5L0 0Z', cream, ink, 0.9);
        });
      }
      oval(g, 0, 0, 3, 3, brass, ink, 1);
      text('北', 0, -50, 'bold 17px ' + serif, ink);
    });
  }
  function venueLabel(x, y, name, entrance) {
    const width = 194;
    local(g, x, y, 1, 0, () => {
      const sign = 'M-97 -18h194l-6 17 6 18h-194l6-18Z';
      g.save();
      g.translate(2.5, 3);
      path(g, sign, '#5f625e55', null);
      g.restore();
      path(g, sign, cream, '#625b45', 1.6);
      line(g, 'M-88 -14h176M-88 13h176', '#cc9e63', 0.9);
      for (const side of [-1, 1]) star(g, side * (width / 2 - 16), 0, 3.2, '#bd7456', null);
      text(name, 0, 0, 'bold 23px ' + serif, ink);
      const subWidth = 148;
      box(g, -subWidth / 2, 21, subWidth, 25, 12, '#f8ebcfe8', null);
      text(entrance, 0, 34, '600 15px ' + sans, '#44564e');
    });
  }
  function jackpotBooth(x, y) {
    local(g, x, y, 1.12, 0, () => {
      Scenery.ticket(g);
      box(g, -32, -105, 57, 18, 2, '#385853', '#5b4438', 1.1);
      for (const dx of [-23, -6, 11]) {
        box(g, dx - 5, -103, 13, 14, 2, '#fff0bd', '#bb965d', 1);
        text('7', dx + 1, -95, 'italic bold 16px Georgia', '#a34738');
      }
      box(g, -34, -22, 54, 15, 1, '#3e5f59', '#a58250', 1);
      text('ON AIR', -7, -14, 'bold 9px "Courier New"', cream);
      // Wall-mounted announcement horns and the hand-operated brass lever.
      for (const facing of [-1, 1]) {
        g.save();
        g.scale(facing, 1);
        path(g, 'M29 -86Q44 -86 49 -96L54 -92Q47 -78 30 -80Z', '#b9874c', ink, 1.8);
        path(g, 'M45 -91L52 -106L65 -92L52 -85Z', '#efbd70', ink, 1.8);
        oval(g, 58, -99, 3.4, 10.2, '#725d48', ink, 1.2, -0.65);
        g.restore();
      }
      oval(g, 50, -21, 7, 9, '#be9557', ink, 1.8);
      line(g, 'M50 -22l12-22', ink, 5.5);
      line(g, 'M50 -22l12-22', '#e9bd6d', 2.7);
      oval(g, 63, -45, 6.5, 6.5, '#bf5f49', ink, 1.6);
      oval(g, 61, -47, 2, 1.7, '#ffdb99', null);
    });
  }

  box(g, 0, 0, width, height, 0, '#eddfbb', null);
  box(g, 13, 12, 1414, 926, 13, sea, '#203331', 3);
  box(g, 21, 20, 1398, 910, 9, null, brass, 1.5);
  for (const x of [34, 1406]) for (const y of [33, 917]) star(g, x, y, 5, brass, null);

  // Masthead and route key occupy separate bands so all the paths stay visible.
  local(g, 85, 75, 1, 0, () => {
    path(g, 'M-31 -23Q0 -32 31 -23V11Q14 25 0 31Q-14 25 -31 11Z', '#b75442', brass, 2);
    path(g, 'M-25 -19Q0 -26 25 -19V8Q12 21 0 25Q-12 21 -25 8Z', null, '#f3cb8d', 1);
    text('7', 0, 0, 'italic bold 49px Georgia', cream);
  });
  text('幸运 7 巡游图', 139, 75, 'bold 49px ' + serif, cream, 'left');
  line(g, 'M512 50v51', '#d2b98388', 1);
  text('嘉年华广场', 538, 62, 'bold 21px ' + serif, '#ead4a5', 'left');
  text('五座场馆的入口与步道', 539, 91, '15px ' + sans, '#c1d0b7', 'left');
  text('闭园后的游园手记', 1368, 72, 'bold 22px ' + serif, '#eed2a2', 'right');
  text('场馆设定图 · 全程三十分钟', 1368, 100, '14px ' + sans, '#c1d0b7', 'right');

  const field = new Path2D('M28 132H1412V833H28Z');
  g.save();
  g.clip(field);
  const sky = g.createLinearGradient(0, 132, 0, 834);
  sky.addColorStop(0, '#eadfbb');
  sky.addColorStop(0.5, '#eee3c4');
  sky.addColorStop(1, '#dfd7b1');
  g.fillStyle = sky;
  g.fill(field);
  // Fold marks and a fine printed grid on the paper.
  for (let x = 48; x < 1412; x += 38) {
    for (let y = 151; y < 833; y += 38) {
      line(g, 'M' + (x - 2) + ' ' + y + 'h4m-2 -2v4', '#5866592c', 0.8);
    }
  }
  for (const x of [487, 951]) {
    line(g, 'M' + x + ' 132v701', '#8d816b26', 2.5);
    line(g, 'M' + (x + 2) + ' 132v701', '#fff8db8a', 2);
  }
  const greens = ['#bdc8a0', '#cad1aa', '#c3c59e'];
  const lawns = [
    'M40 394Q85 309 195 291Q254 229 360 251Q465 260 478 308Q507 353 444 395Q383 441 294 433Q220 448 138 438Q60 448 40 394Z',
    'M488 256Q526 211 592 217Q665 148 770 156Q864 159 918 214Q979 257 931 287Q867 335 744 327Q653 351 593 320Q511 324 488 256Z',
    'M964 362Q961 314 1044 291Q1123 241 1207 263Q1291 271 1352 322Q1395 364 1352 392Q1300 432 1192 425Q1128 454 1035 428Q978 425 964 362Z',
    'M54 683Q79 621 163 611Q259 557 379 596Q480 606 487 676Q506 732 430 761Q351 798 251 779Q157 790 98 758Q61 741 54 683Z',
    'M954 694Q969 632 1039 626Q1096 575 1188 595Q1308 588 1364 659Q1423 727 1342 759Q1279 798 1178 781Q1099 796 1021 758Q964 754 954 694Z',
  ];
  lawns.forEach((shape, index) => {
    g.save();
    g.translate(1, 5);
    path(g, shape, '#818b7266', null);
    g.restore();
    path(g, shape, greens[index % greens.length], '#929977', 1.3);
    g.save();
    g.clip(new Path2D(shape));
    for (let x = -800; x < 1470; x += 9) line(g, 'M' + x + ' 830l750 -740', '#fff9d821', 1);
    g.restore();
  });

  const walks = [
    'M721 536C585 522 499 470 416 437S335 405 278 397',
    'M721 536C790 469 802 421 747 368Q720 338 719 306',
    'M721 536C868 536 916 482 1022 445Q1098 415 1160 402',
    'M721 536C650 607 567 661 453 686Q375 706 313 695',
    'M721 536C829 588 890 641 984 660Q1083 679 1163 699',
  ];
  for (const [color, weight] of [['#9e8e73', 25], ['#f8e6bc', 22], ['#dfc495', 15]]) {
    for (const d of walks) line(g, d, color, weight);
  }
  g.setLineDash([2, 9]);
  for (const d of walks) line(g, d, '#997348', 2);
  g.setLineDash([]);
  oval(g, 720, 540, 115, 58, '#a49773', '#8d8a6c', 1);
  oval(g, 720, 535, 116, 58, '#f0dcb0', '#8d8a6c', 1.4);
  oval(g, 720, 534, 100, 48, '#e4c997', '#b29b76', 1.5);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    oval(g, 720 + Math.cos(a) * 108, 535 + Math.sin(a) * 53, 2.3, 1.6, '#ab8460', null);
  }

  const groves = [[95, 392], [404, 308], [540, 269], [843, 231], [1029, 351],
    [1286, 376], [113, 685], [422, 647], [1057, 654], [1313, 692]];
  for (const [x, y] of groves) {
    stamp('tree', x, y, 0.39);
    stamp('tree', x + 23, y + 9, 0.5);
    stamp('shrub', x - 16, y + 12, 0.43);
  }
  for (const [x, y] of [[479, 449], [825, 404], [965, 466], [518, 651], [921, 660]]) {
    stamp('lamp', x, y, 0.48);
  }
  stamp('fence', 196, 384, 0.68);
  stamp('fence', 812, 295, 0.65);
  stamp('fence', 1259, 403, 0.7);
  stamp('wheel', 288, 412, 1.19);
  stamp('popcorn', 719, 307, 1.4);
  stamp('tent', 1158, 419, 1.06);
  // A checkerboard landing lets the visitor distinguish the floating bridge from the pier.
  stamp('pond', 294, 689, 1.6);
  local(g, 181, 714, 1, -0.22, () => {
    box(g, -15, -1, 67, 14, 2, '#ac8763', '#6e614d', 1.4);
    for (let i = 0; i < 8; i++) box(g, -14 + i * 8, 0, 7, 10, 1, i % 2 ? '#e8c798' : '#ba6b55', null);
    for (const x of [-14, 47]) line(g, 'M' + x + ' 11v5', '#685b4b', 3);
  });
  stamp('roulette', 1154, 718, 1.72);
  stamp('balloons', 1243, 669, 0.63);
  stamp('bunting', 555, 798, 0.6);
  stamp('bunting', 842, 790, 0.58);
  jackpotBooth(737, 542);
  local(g, 650, 545, 0.75, 0, () => Art.hero(g, 0));
  compass(103, 228);

  venueLabel(286, 447, '云顶留影馆', '摩天轮 · 取相吊舱');
  venueLabel(720, 345, '焦糖锅炉房', '爆米花推车 · 货梯');
  venueLabel(1158, 452, '牵线大戏院', '马戏篷 · 侧门帘');
  venueLabel(299, 759, '纸船夜港', '鸭船池 · 红白浮桥');
  venueLabel(1154, 759, '偏心轮盘宫', '轮盘台 · 黄铜小门');
  box(g, 608, 565, 224, 59, 7, sea, '#a78353', 2.5);
  box(g, 613, 570, 214, 49, 4, null, '#c5ab78', 0.8);
  text('头奖报幕亭', 720, 584, 'bold 24px ' + serif, cream);
  text('嘉年华广场 · 中央摇杆', 720, 609, '14px ' + sans, '#e1cda7');
  g.restore();

  line(g, 'M28 132h1384M28 834h1384', brass, 2.3);
  text('巡游路线', 62, 880, 'bold 24px ' + serif, '#f0cd85', 'left');
  line(g, 'M181 859v42', '#d2b98388', 1);
  const instructions = [['进馆', '迎战怪群与馆主'], ['出奖', '宝箱或一枚幸运 7'], ['终场', '集齐三枚，回中央亭拉杆']];
  for (const [index, [lead, copy]] of instructions.entries()) {
    const x = [223, 606, 996][index];
    text(lead, x, 881, 'bold 19px ' + serif, '#edc074', 'left');
    text(copy, x + 55, 881, '18px ' + sans, cream, 'left');
    if (index < 2) line(g, 'M' + (x + 280) + ' 881h34l-7 -5m7 5-7 5', '#c4a875', 1.2);
  }
  g.fillStyle = paperTexture();
  g.fillRect(0, 0, width, height);
  return canvas.toDataURL('image/png').split(',')[1];
}

const root = new URL('../', import.meta.url);
const executablePath = process.env.CHROME_PATH ||
  (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage();
  for (const source of ['src/art.js', 'src/scenery.js']) {
    await page.addScriptTag({ path: fileURLToPath(new URL(source, root)) });
  }
  const png = await page.evaluate(drawGuide);
  await writeFile(new URL('docs/lucky-seven-map.png', root), Buffer.from(png, 'base64'));
} finally {
  await browser.close();
}
