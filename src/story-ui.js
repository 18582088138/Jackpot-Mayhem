'use strict';
window.StoryUI = (() => {
  const names = { heart: '红心', cards: '扑克牌', bell: '铃铛' };
  const payNames = ['上横栏', '中横栏', '下横栏', '下降斜线', '上升斜线'];
  const payColors = ['#9e3839', '#276b59', '#805792', '#a5542f', '#367894'];
  const stopTimes = [0.58, 0.71, 0.84];
  const cellX = i => 47 + i % 3 * 81;
  const cellY = i => 29 + Math.floor(i / 3) * 46;
  function lineSummary(sevens, result) {
    const rows = result?.openRows ?? StoryJackpot.visibleRows(sevens);
    if (!result) return '已开 ' + rows + ' 栏' + (StoryJackpot.enabledLines(sevens).includes(3) ? ' · 两条斜线生效' : '');
    return result.winningLines.length
      ? '中奖 · ' + result.winningLines.map(i => payNames[i]).join('、') : '未连线 · 经验 +1';
  }
  function drawBoard(canvas, sevens, result, progress = 1, startStops = [0, 0, 0]) {
    const openRows = result?.openRows ?? StoryJackpot.visibleRows(sevens);
    const c = canvas.getContext('2d');
    const stops = result?.stopIndexes ?? startStops;
    const settled = progress >= 1;
    const board = [];
    let teeth = 0;
    c.save();
    c.scale(canvas.width / 255, canvas.height / 150);
    Art.box(c, 1, 1, 253, 148, 8, openRows ? '#5b4841' : '#55575b', '#2a292c', 2);
    const ivory = c.createLinearGradient(0, 0, 0, 150);
    ivory.addColorStop(0, '#bda98e');
    ivory.addColorStop(0.25, '#f8e8bc');
    ivory.addColorStop(0.55, '#fff1cb');
    ivory.addColorStop(1, '#b39c81');
    for (let col = 0; col < 3; col++) {
      const strip = StoryJackpot.strips[col], length = strip.length;
      const x = cellX(col), top = 7;
      const t = Math.min(1, progress / stopTimes[col]);
      const distance = length + (stops[col] - startStops[col] + length) % length;
      const travel = distance * (1 - (1 - t) ** 2);
      teeth += Math.floor(travel);
      const position = t === 1 ? stops[col] : startStops[col] + travel;
      const step = Math.floor(position), fraction = position - step;
      Art.box(c, x - 37, top, 74, 136, 5, '#5e6262', '#24282b', 2);
      if (openRows) {
        c.save();
        c.beginPath();
        c.roundRect(x - 35, top + 1, 70, openRows * 46 - 4, 3);
        c.clip();
        c.fillStyle = ivory;
        c.fillRect(x - 35, top, 70, 138);
        for (let row = 0; row <= openRows; row++) {
          const cell = col + row * 3;
          const symbol = t === 1 && row < openRows && result?.board[cell]
            ? result.board[cell] : strip[(step + row) % length];
          Art.symbol(c, symbol, x, 29 + (row - fraction) * 46, 0.67);
          if (row < openRows) board[cell] = symbol;
        }
        const height = openRows * 46 - 4;
        const gloss = c.createLinearGradient(0, top, 0, top + height);
        gloss.addColorStop(0, '#3c2d3470');
        gloss.addColorStop(.15, '#ffffff00');
        gloss.addColorStop(.32, '#fff9df36');
        gloss.addColorStop(.48, '#ffffff00');
        gloss.addColorStop(.84, '#ffffff00');
        gloss.addColorStop(1, '#3c2d3469');
        c.fillStyle = gloss;
        c.fillRect(x - 35, top, 70, height + 1);
        Art.line(c, 'M' + (x - 33) + ' ' + (top + 3) + 'v' + (height - 6), '#fff5c765', 1);
        c.restore();
      }
      for (let row = openRows; row < 3; row++) {
        const y = cellY(row * 3);
        Art.box(c, x - 35, y - 20, 70, 40, 3, '#626565', '#434749', 1.5);
        for (let dy = -13; dy <= 12; dy += 6) Art.line(c, 'M' + (x - 31) + ' ' + (y + dy) + 'h62', '#484b4e', 1);
      }
    }
    for (let i = 1; i < openRows; i++) Art.line(c, 'M9 ' + (6 + 46 * i) + 'h237', '#745c4a70', 1);
    for (const x of [87.5, 168.5]) {
      const rail = c.createLinearGradient(x - 3, 0, x + 3, 0);
      rail.addColorStop(0, openRows ? '#6b503b' : '#454647');
      rail.addColorStop(.35, openRows ? '#ffe8ae' : '#cdcdcc');
      rail.addColorStop(.62, openRows ? '#c7a16d' : '#929392');
      rail.addColorStop(1, openRows ? '#71543e' : '#505151');
      Art.box(c, x - 3, 5, 6, 140, 2, rail, openRows ? '#563b35' : '#383939', .8);
      for (const y of [9, 141]) {
        Art.oval(c, x, y, 1.8, 1.8, openRows ? '#f0c786' : '#acacad', '#484747', .7);
        Art.line(c, 'M' + (x - 1) + ' ' + (y + .5) + 'l2 -1', '#63605c', .65);
      }
    }
    for (const lineId of settled && result ? result.winningLines : []) {
      const cells = StoryJackpot.lines[lineId];
      const first = cells[0], last = cells[2];
      const d = 'M' + cellX(first) + ' ' + cellY(first) + 'L' + cellX(last) + ' ' + cellY(last);
      Art.line(c, d, '#fff4d3', 4);
      Art.line(c, d, payColors[lineId], 2.3);
      for (const cell of cells)
        Art.box(c, cellX(cell) - 29, cellY(cell) - 17, 58, 34, 4, null, payColors[lineId], 1.6);
    }
    c.restore();
    if (settled) {
      const rows = Array.from({ length: openRows }, (_, r) => board.slice(r * 3, r * 3 + 3).map(id => names[id]).join('、'));
      const status = lineSummary(result?.sevens ?? sevens, result);
      canvas.setAttribute('aria-label', ['三轴摇奖机', ...rows, status].join('。'));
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
  return { drawBoard, lineSummary, navigation, stopTimes, payNames };
})();
