'use strict';
window.StoryUI = (() => {
  const payNames = ['上横线', '中横线', '下横线'];
  const payColors = ['#ad493c', '#387964', '#795192'];
  const stopTimes = [0.52, 0.70, 0.88];
  const beat = 0.15;
  const cellX = cell => 47 + cell % 3 * 81;
  const cellY = cell => 29 + Math.floor(cell / 3) * 46;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const ranks = ['摇奖中', '一线中奖', '双线连中', '三线头奖'];
  const idleBoard = ['chest', 'heart', 'buff:haste', 'buff:power', 'xpTicket', 'heart', 'heart', 'buff:armor', 'chest'];

  const buffBadges = {
    haste: ['#eab750', 'M3 -13L-9 2H-1L-4 13 11 -4H3Z'],
    range: ['#70a9ae', 'M-12 -3H-5V-6L-12 0 -5 6V3H5V6L12 0 5 -6V-3Z'],
    speed: ['#8fbd85', 'M-12 -4H-3L1 -12 11 -7 7 1 13 4 11 9H-12V5L-5 2H-12Z'],
    power: ['#e37d65', 'M-10 7L3 -8 12 -12 9 -3 -5 10 -3 12 -6 15 -13 8 -10 5Z'],
    armor: ['#a196c6', 'M0 -12Q6 -8 11 -8L9 2Q7 8 0 13Q-8 7 -10 1L-11 -8Q-5 -8 0 -12Z'],
  };
  for (const [id, [color, glyph]] of Object.entries(buffBadges)) {
    Art.symbols['buff:' + id] = c => {
      Art.path(c, 'M-14 -20H14L21 -13V12L13 20H-13L-21 12V-13Z', color, Art.ink, 2.4);
      Art.box(c, -17, -16, 34, 32, 6, null, '#fff0c0', 1.2);
      Art.path(c, glyph, '#fff1c8', '#453b43', 1.5);
    };
  }

  Art.symbols.chest = c => c.drawImage(StoryPrizes.tile('chest'), -32, -32, 64, 64);
  Art.symbols.xpTicket = c => {
    Art.path(c, 'M-22 -13H22V-5Q15 0 22 5V13H-22V5Q-15 0 -22 -5Z', '#63b9a0', '#37463c', 2.3);
    Art.box(c, -14, -10, 28, 20, 2, null, '#ffedbc', 1);
    Art.label(c, 'XP', 0, 1, 14, '#fff7db', '#375341');
  };

  function symbolName(id) {
    if (id === 'chest') return '武器宝箱';
    if (id === 'xpTicket') return '经验券';
    if (id === 'heart') return '红心';
    if (id.startsWith('buff:')) return SlotOdds.buffs[id.slice(5)].name;
    return Catalog.weapons[id]?.name ?? id;
  }
  function lineSummary(sevens, result) {
    const active = result?.activeLines ?? RewardStrategy.enabledLines(sevens);
    if (!result) return active.map(id => payNames[id]).join('、') + '开放' + (sevens === 3 ? ' · 新奖励效果 +50%' : '');
    return result.winningLines.map(id => payNames[id]).join('、') + '中奖';
  }
  // The outgoing window, intervening faces and three final cells belong to the same
  // strip, so the pictured reward actually travels into view under braking.
  function makeStrips(previous, board, spin) {
    const faces = [...board, ...idleBoard];
    return Array.from({ length: 3 }, (_, col) => {
      const column = cells => [cells[col], cells[col + 3], cells[col + 6]];
      const filler = Array.from({ length: 6 + col * 2 }, (_, i) => faces[(spin + i * 7 + col * 5) % faces.length]);
      return [faces[col], ...column(previous), ...filler, ...column(board), faces[col + 3]];
    });
  }
  function travel(t) {
    // Integrate a linear acceleration ramp, a cruising speed and a braking ramp.
    const ramp = 0.16, brake = 0.50;
    const distance = 1 - ramp / 2 - (1 - brake) / 2;
    if (t < ramp) return t * t / (2 * ramp * distance);
    if (t <= brake) return (t - ramp / 2) / distance;
    return 1 - (1 - t) ** 2 / (2 * (1 - brake) * distance);
  }
  function litCount(result, elapsed) {
    if (!result || elapsed < stopTimes[2]) return 0;
    return Math.min(result.winningLines.length, 1 + Math.floor((elapsed - stopTimes[2] + 0.00001) / beat));
  }
  function spinCues(result) {
    const pitches = [.80, 1, 1.24];
    let stopped = 0, previousTeeth = 0, lit = 0;
    return (elapsed, teeth) => {
      const settled = stopTimes.filter(end => elapsed >= end).length;
      for (let i = stopped; i < settled; i++) Sound.play('reelStop', (i - 1) * .36, pitches[i]);
      if (settled === stopped && settled < 3 && teeth !== previousTeeth) Sound.play('reelTick', 0, 1 - settled * .10);
      const visible = litCount(result, elapsed);
      for (let n = lit + 1; n <= visible; n++) Sound.reelBeat(n, result.winningLines.length);
      if (lit < 3 && visible === 3 && result.sevens === 3) Sound.play('reelWin');
      stopped = settled;
      previousTeeth = teeth;
      lit = visible;
    };
  }
  function experienceFeedback(origin, track) {
    const from = origin.getBoundingClientRect(), to = track.getBoundingClientRect();
    if (reducedMotion.matches || !from.width || !to.width) return;
    const targetX = to.left + to.width * .5, targetY = to.top + to.height * .5;
    for (let i = 0; i < 3; i++) {
      const spark = document.createElement('i');
      spark.className = 'reel-xp-spark';
      spark.setAttribute('aria-hidden', 'true');
      document.body.append(spark);
      const x = from.left + from.width / 2, y = from.bottom - 5;
      const flight = spark.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(15deg)', opacity: 0 },
        { transform: 'translate(' + (x + (targetX - x) * .18) + 'px,' + (y - 18) + 'px) rotate(70deg)', opacity: 1, offset: .25 },
        { transform: 'translate(' + targetX + 'px,' + targetY + 'px) scale(.6)', opacity: 0 },
      ], { duration: 410, delay: i * 45, easing: 'ease-in-out' });
      flight.onfinish = () => spark.remove();
    }
    track.animate([{ boxShadow: '0 0 9px 2px #97efdb' }, { boxShadow: 'none' }], { delay: 320, duration: 350 });
  }
  function confetti(c, age) {
    if (!Number.isFinite(age) || age < 0 || age > .55 || reducedMotion.matches) return;
    const colors = ['#ffde78', '#ff8c71', '#b0ece2', '#f3acd1'];
    c.save();
    c.globalAlpha = Math.min(1, (.55 - age) * 6);
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? -1 : 1;
      const x = (side > 0 ? 6 : 248) + side * (50 + i % 7 * 28) * age;
      const y = 84 - age * (180 + i % 11 * 19) + 470 * age * age;
      c.save();
      c.translate(x, y);
      c.rotate(i + age * (6 + i % 5));
      c.fillStyle = colors[i % 4];
      c.fillRect(-2, -1, 3 + i % 4, 2.5);
      c.restore();
    }
    c.restore();
  }
  function drawBoard(canvas, sevens, result, elapsed = Infinity, strips, restingBoard = idleBoard) {
    const board = result?.board ?? restingBoard;
    const active = result?.activeLines ?? RewardStrategy.enabledLines(sevens);
    const rows = [0,1,2].filter(id => active.includes(id));
    const lit = litCount(result, elapsed);
    const shown = result?.winningLines.slice(0, lit) ?? [];
    const settled = !Number.isFinite(elapsed);
    const c = canvas.getContext('2d');
    c.save();
    c.scale(canvas.width / 255, canvas.height / 150);
    Art.box(c, 1, 1, 253, 148, 8, '#5b4841', '#2a292c', 2);
    const ivory = c.createLinearGradient(0, 6, 0, 144);
    ivory.addColorStop(0, '#c9af89');
    ivory.addColorStop(.23, '#fae9c4');
    ivory.addColorStop(.48, '#fff4d9');
    ivory.addColorStop(.79, '#f2dbad');
    ivory.addColorStop(1, '#bca180');
    let teeth = 0;
    for (let col = 0; col < 3; col++) {
      const x = cellX(col), strip = strips?.[col];
      const t = Math.min(1, elapsed / stopTimes[col]);
      const landing = elapsed - stopTimes[col];
      const bounce = landing >= 0 && landing < .095 && !reducedMotion.matches ?
        .095 * Math.sin(Math.PI * landing / .095) * (1 - landing / .095) : 0;
      const distance = strip ? strip.length - 5 : 0;
      const position = 1 + distance * travel(t) + bounce;
      const step = Math.floor(position), fraction = position - step;
      teeth += Math.floor(distance * travel(t));
      Art.box(c, x - 37, 6, 74, 138, 5, '#413c3b', '#28292b', 2);
      c.save();
      c.beginPath();
      for (const row of rows) c.roundRect(x - 35, 7 + row * 46, 70, 43, 3);
      c.clip();
      c.fillStyle = ivory;
      c.fillRect(x - 35, 7, 70, 137);
      for (let row = 0; row <= 3; row++) {
        const cell = col + row * 3;
        const id = strip ? strip[step + row] : board[cell];
        if (!id) continue;
        const y = 29 + (row - fraction) * 46;
        const hitIndex = shown.findLastIndex(lineId => SlotOdds.lines[lineId].includes(cell));
        const age = elapsed - (stopTimes[2] + hitIndex * beat);
        const pulse = hitIndex >= 0 && age >= 0 && age < .19 && !reducedMotion.matches ?
          Math.sin(Math.PI * age / .19) : 0;
        if (hitIndex >= 0) Art.box(c, x - 29, y - 18, 58, 36, 5, '#ffcc654f', payColors[shown[hitIndex]], 1.55);
        const scale = .78 + .13 * pulse;
        Art.local(c, x, y - pulse * 2, scale, 0, () => {
          c.drawImage(Art.symbolTile(id), -40, -40, 80, 80);
        });
      }
      c.restore();
      for (let row = 0; row < 3; row++) {
        if (rows.includes(row)) continue;
        const y = cellY(row * 3);
        Art.box(c, x - 35, y - 20, 70, 40, 3, '#626565', '#434749', 1.5);
        for (let dy = -13; dy <= 12; dy += 6) Art.line(c, 'M' + (x - 31) + ' ' + (y + dy) + 'h62', '#484b4e', 1);
      }
    }
    for (const x of [87.5, 168.5]) {
      const rail = c.createLinearGradient(x - 3, 0, x + 3, 0);
      rail.addColorStop(0, '#6b503b');
      rail.addColorStop(.35, '#ffe8ae');
      rail.addColorStop(.62, '#c7a16d');
      rail.addColorStop(1, '#71543e');
      Art.box(c, x - 3, 5, 6, 140, 2, rail, '#563b35', .8);
      for (const y of [9, 141]) Art.oval(c, x, y, 1.8, 1.8, '#f0c786', '#484747', .7);
    }
    // Connect the gaps between the three medallions, keeping the faces legible.
    for (const id of shown) {
      const cells = SlotOdds.lines[id];
      for (let i = 0; i < 2; i++) {
        const a = cells[i], b = cells[i + 1], dx = cellX(b) - cellX(a), dy = cellY(b) - cellY(a);
        const segment = 'M' + (cellX(a) + .30 * dx) + ' ' + (cellY(a) + .30 * dy) +
          'l' + (.4 * dx) + ' ' + (.4 * dy);
        Art.line(c, segment, '#fff4d3', 4.5);
        Art.line(c, segment, payColors[id], 2.3);
      }
    }
    if (lit >= 3) confetti(c, elapsed - stopTimes[2] - 2 * beat);
    c.restore();
    canvas.dataset.stopped = stopTimes.filter(t => elapsed >= t).length;
    canvas.dataset.litLines = lit;
    if (settled) {
      const symbols = rows.map(row => payNames[row] + '：' + board.slice(row * 3, row * 3 + 3).map(symbolName).join('、'));
      canvas.setAttribute('aria-label', ['三轴摇奖机', ...symbols, lineSummary(sevens, result)].join('。'));
    }
    return teeth;
  }
  function venueStatus(state) {
    if (state.status === 'waves') return '第 ' + Math.min(3, state.batch + 1) + ' 批';
    if (state.status === 'pending') return (state.reward === 'seven' ? '幸运 7' : '宝箱') + '待领取';
    return { unvisited: '待入馆', boss: '馆主登场', cleared: '已领取' }[state.status];
  }
  function drawMap(canvas, player, venue, story) {
    const g = canvas.getContext('2d');
    const finale = story.area === 'finale';
    const sites = finale ? [{ ...StoryPark.bossSpot, label: '主' }] : venue
      ? [{ ...StoryPark.exit, label: '出' }, ...venue.zones.map((p, i) => ({ ...p, label: String(i + 1) })),
          { ...StoryPark.bossSpot, label: '主' }]
      : Object.values(StoryPark.venues).map((v, i) => ({ ...v.door, label: String(i + 1), status: story.venues[v.id].status }));
    const center = finale ? StoryPark.exit : venue ? venue.zones[0] : StoryPark.lever;
    const points = sites.concat(player, center);
    const left = Math.min(...points.map(p => p.x)) - 65, top = Math.min(...points.map(p => p.y)) - 55;
    const right = Math.max(...points.map(p => p.x)) + 65, bottom = Math.max(...points.map(p => p.y)) + 55;
    const x = p => 10 + (p.x - left) * (canvas.width - 20) / (right - left);
    const y = p => 7 + (p.y - top) * (canvas.height - 14) / (bottom - top);
    g.fillStyle = '#263e41';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = '#829b852e';
    for (let i = 20; i < canvas.width; i += 32) Art.line(g, 'M' + i + ' 0v' + canvas.height, g.strokeStyle, 1);
    for (let i = 18; i < canvas.height; i += 30) Art.line(g, 'M0 ' + i + 'h' + canvas.width, '#829b852e', 1);
    g.setLineDash([6, 3]);
    sites.forEach((p, i) => {
      const origin = venue && i ? sites[i - 1] : center;
      Art.line(g, 'M' + x(origin) + ' ' + y(origin) + 'L' + x(p) + ' ' + y(p), '#d2b476', 2.4);
    });
    g.setLineDash([]);
    if (!venue && !finale) sites.push({ ...center, label: '亭' });
    for (const site of sites) {
      Art.oval(g, x(site), y(site), 13, 13, site.status === 'pending' ? '#eac171' : '#e2d2a6', '#373342', 2);
      g.fillStyle = '#342d36'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 18px "Microsoft YaHei", sans-serif';
      g.fillText(site.label, x(site), y(site));
    }
    Art.oval(g, x(player), y(player), 7, 7, '#e2624d', '#fff5c9', 2.5);
  }
  function navigation(s) {
    const story = s.story;
    const venue = StoryPark.venues[story.area];
    const entries = Object.values(StoryPark.venues);
    const prompt = Game.storyPrompt();
    const action = document.getElementById('story-action');
    action.hidden = !prompt || s.phase !== 'playing';
    action.textContent = prompt ? 'E · ' + prompt : '';
    const map = document.getElementById('map-art');
    drawMap(map, s.player, venue, story);
    const route = document.getElementById('story-route');
    const room = story.venues[story.area];
    const finale = story.area === 'finale';
    const where = finale ? '中央谢幕台' : venue ? venue.name + ' · ' + venueStatus(room) : '嘉年华广场';
    const keeper = venue && Catalog.enemies[venue.boss].name;
    const batches = StoryPark.batchSizes.length;
    const remaining = room?.status === 'waves' && s.enemies.filter(e => !e.dead && e.batch === room.batch).length;
    const objective = finale ? '击败最终报幕员安可先生。' :
      room?.status === 'waves' ? '第 ' + (room.batch + 1) + '/' + batches + ' 批 · ' + venue.zones[room.batch].name +
        '还剩 ' + remaining + ' 只。清完 ' + batches + ' 批，馆主「' + keeper + '」将在地图「主」处登场。' :
      room?.status === 'boss' ? '挑战馆主「' + keeper + '」！出场点在地图「主」处，击败可得宝箱或幸运 7。' :
      venue ? '出口标为「出」，馆主场地标为「主」。' :
      story.sevens === 3 ? '回中央亭主动拉杆，迎战安可先生。' : '靠近编号馆门进馆，寻找幸运 7。';
    const stops = entries.map((v, i) => '<li><b>' + (i + 1) + '</b>' + v.name + '<em>' +
      venueStatus(story.venues[v.id]) + '</em></li>').join('');
    const pursuers = story.pursuers.filter(p => !p.dead).map(p =>
      StoryPark.venues[p.venueId].pursuerName + (p.waitingAt ? '（候门）' : '（追逐）'));
    document.getElementById('story-status').textContent = '幸运 7　' + story.sevens + '/3　·　' + where;
    const content = '<strong>' + where + '</strong><small>幸运 7　' + story.sevens + ' / 3</small><p>' + objective +
      '</p><ul>' + stops + '</ul><p>追兵 · ' + (pursuers.join('、') || '无') + '</p>';
    if (route.dataset.summary !== content) {
      route.innerHTML = content;
      route.dataset.summary = content;
      map.setAttribute('aria-label', where + '路线图，红点为当前位置。' + objective);
    }
  }
  return { drawBoard, lineSummary, navigation, stopTimes, beat, payNames, ranks, litCount, makeStrips, idleBoard, spinCues, experienceFeedback };
})();
