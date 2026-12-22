'use strict';
(() => {
  const get = (id) => document.getElementById(id),
    dialog = get('dialog'),
    body = get('dialog-content');
  const icons = {
    map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
    sound: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15 8q5 4 0 8m3-11q8 7 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9a2.5 2.5 0 0 1 4.8.6c0 2-2.5 2-2.5 4"/><circle cx="12" cy="16.6" r=".85" fill="currentColor" stroke="none"/>',
    full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
    pause: '<path d="M7 5h3v14H7zm7 0h3v14h-3z" fill="currentColor" stroke="none"/>',
    play: '<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2m-6-13h6m-3 0v3"/>',
    skull:
      '<path d="M5 15q-3-2-2-6 1-6 9-6t9 7q0 3-3 5v3h-3v3H9v-3H6z" fill="currentColor" stroke="none"/><path d="M7 10h3v3H7zm7 0h3v3h-3zm-3 4h2v2h-2z" fill="#343335" stroke="none"/>',
    heart: '<path d="M12 21C-7 7 5-3 12 5c7-8 19 2 0 16Z" fill="currentColor" stroke="none"/>',
    bolt: '<path d="m13 1-10 13h7l-1 9 12-15h-8l3-7Z" fill="currentColor" stroke="none"/>',
    coin: '<ellipse cx="12" cy="12" rx="8" ry="9"/><ellipse cx="12" cy="12" rx="5.7" ry="7"/><path d="m12 8 2.5 4-2.5 4-2.5-4Z" fill="currentColor" stroke="none"/>',
    lever: '<path d="m11 15 6-9M5 16h10l3 4H3z"/><circle cx="18" cy="4" r="2" fill="currentColor"/>',
    cards:
      '<path d="m3 6 7-3 3 3M5 17l-3-9 4-1"/><rect x="8" y="5" width="12" height="16" rx="2"/><path d="m14 9 2.5 4-2.5 4-2.5-4z" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3m-4 4v2"/>',
    book: '<path d="M3 5q5-2 9 1 5-3 9-1v14q-5-2-9 1-4-3-9-1zm9 1v14"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
  };
  function icon(name) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
      icons[name] +
      '</svg>'
    );
  }
  function paintIcons(root = document) {
    for (const el of root.querySelectorAll('i[data-icon]')) el.innerHTML = icon(el.dataset.icon);
  }
  function drawCanvas(el, fn) {
    if (!el) return;
    const c = el.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, el.width, el.height);
    fn(c, el);
  }
  let symbols = ['cherry', 'seven', 'star'],
    dialogType = '',
    spinAnimation = 0,
    prize = null,
    toastTimer,
    relicToastUntil = 0,
    inventorySignature = '',
    lastDash = '',
    spinning = false;
  let reelFaces = [];
  function reel(canvas, id, offset = 0) {
    drawCanvas(canvas, (c, a) => {
      const w = a.width,
        h = a.height;
      const sy = h / 2 + offset;
      for (const dy of [-h, h])
        Art.local(c, w / 2, sy + dy * 0.67, 0.78, 0, () => {
          c.globalAlpha = 0.14;
          Art.symbol(c, id === 'cherry' ? 'star' : 'cherry', 0, 0);
          c.globalAlpha = 1;
        });
      const level = Game.state?.weapons[id] ?? 1;
      Art.local(c, w / 2, sy, Math.min(w / 61, h / 70), -0.055, () =>
        c.drawImage(Art.symbolTile(id, level), -40, -40, 80, 80));
      c.fillStyle = '#81684b';
      c.globalAlpha = 0.07;
      c.fillRect(0, 0, w, 5);
      c.fillRect(0, h - 4, w, 4);
      c.globalAlpha = 1;
    });
  }
  const reelStops = [0.58, 0.71, 0.84];
  function updateReels(animation = 0) {
    for (const elements of [document.querySelectorAll('.reel'), document.querySelectorAll('.dialog-reel')])
      elements.forEach((a, i) => {
        const moving = animation > 0 && animation < reelStops[i];
        reel(
          a,
          moving
            ? reelFaces[(Math.floor(animation * 21) + Game.state.spins * 7 +
                i * Math.ceil(reelFaces.length / 3)) % reelFaces.length]
            : symbols[i],
          moving ? Math.sin(animation * 40 + i) * 7 : 0,
        );
      });
  }
  function artIcon(el, id, level = 1) {
    drawCanvas(el, (c, a) => {
      const size = (a.width * 80) / 67;
      c.drawImage(Art.symbolTile(id, level), (a.width - size) / 2, a.height * 0.52 - size / 2, size, size);
    });
  }
  function bossPortrait(el, skin) {
    drawCanvas(el, (c, a) => Art.portrait(c, skin, a.width, a.height));
  }
  function staticArt() {
    drawCanvas(get('brand-art'), Art.badge);
    drawCanvas(get('portrait'), (c) => {
      Art.local(c, 43, 97, 1.25, 0, () => Art.hero(c, 0));
    });
    updateReels();
    paintIcons();
    soundIcon();
  }
  function soundIcon() {
    const b = get('audio');
    b.firstElementChild.innerHTML = icon(Sound.enabled ? 'sound' : 'mute');
    b.setAttribute('aria-pressed', String(Sound.enabled));
    b.title = (Sound.enabled ? '关闭声音' : '开启声音') + ' [M]';
  }
  function fmt(seconds) {
    const i = Math.max(0, Math.floor(seconds));
    return String(Math.floor(i / 60)).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0');
  }
  let mapBase;
  function mapHud(s) {
    const map = get('map-art'),
      mw = map.width,
      mh = map.height,
      scaleX = mw / World.W,
      scaleY = mh / World.H;
    if (!mapBase) {
      mapBase = document.createElement('canvas');
      mapBase.width = mw;
      mapBase.height = mh;
      const g = mapBase.getContext('2d');
      g.save();
      g.scale(scaleX, scaleY);
      World.ground(g, 0, 0, World.W, World.H);
      g.restore();
      g.fillStyle = '#e7d7a450';
      g.fillRect(0, 0, mw, mh);
      for (const p of World.props) {
        const x = p.x * scaleX,
          y = p.y * scaleY;
        if (['tree', 'shrub'].includes(p.type)) {
          Art.oval(g, x, y, 2.9, 1.8, '#789573', null);
        } else if (['tent', 'wheel', 'ticket', 'roulette'].includes(p.type)) {
          Art.local(g, x, y, 0.13, 0, () => Scenery[p.type](g));
        }
      }
      for (let i = 1; i < 4; i++) {
        let x = (mw * i) / 4;
        Art.line(g, 'M' + x + ' 0v' + mh, '#826d4238', 2.8);
        Art.line(g, 'M' + (x + 2) + ' 0v' + mh, '#ffedbe88', 1.6);
      }
    }
    const g = map.getContext('2d');
    g.drawImage(mapBase, 0, 0);
    const x = s.player.x * scaleX,
      y = s.player.y * scaleY;
    Art.oval(g, x, y, 9, 4, '#71644e88', null);
    Art.path(g, 'M' + x + ' ' + y + 'q-15 -14 -8 -20q8 -9 16 0q7 6 -8 20Z', '#c7543f', '#463c30', 1.8);
    Art.oval(g, x, y - 15, 3.3, 3.3, '#ffdc8f', null);
    for (const e of s.enemies)
      if (e.boss && !e.dead) {
        Art.star(g, e.x * scaleX, e.y * scaleY, 7, '#805c73', '#42372e', 1.5, 5, 0.5);
      }
    const next = s.encounters[s.bossIndex];
    const active = s.enemies.find((enemy) => enemy.boss && !enemy.dead);
    const id = active?.type ?? next?.type;
    const portrait = get('ride-portrait');
    if (portrait.dataset.boss !== (id ?? '')) {
      portrait.dataset.boss = id ?? '';
      portrait.hidden = !id;
      const recipe = Catalog.enemies[id];
      get('next-ride').textContent = recipe?.name ?? '终场巡游';
      get('ride-loot').textContent = recipe ? '掉落 · ' + recipe.relic : '';
      if (recipe) bossPortrait(portrait, recipe.skin);
    }
    get('ride-status').textContent = active ? '正在迎战' : next ? '下一设施' : '设施已击破';
    get('next-time').textContent = active
      ? Math.ceil(100 * active.hp / active.maxHp) + '%'
      : fmt(Math.ceil(Math.max(0, (next?.at ?? Game.mode.duration) - s.time)));
  }
  const relicIds = new Map(Object.entries(Catalog.enemies)
    .filter(([, recipe]) => recipe.relic)
    .map(([id, recipe]) => [recipe.relic, id]));
  function collectedPins(s) {
    if (!s.relics.length) return '';
    return '<div class="relic-strip" aria-label="已获得的纪念品">' + s.relics.map((name) => {
      const id = relicIds.get(name);
      return '<span class="relic-pin" title="' + BossLoot.describe(Catalog.enemies[id]) + '">' +
        '<canvas data-relic="' + id + '" width="36" height="36" aria-hidden="true"></canvas>' + name + '</span>';
    }).join('') + '</div>';
  }
  function paintPins(root) {
    for (const el of root.querySelectorAll('[data-relic]')) {
      drawCanvas(el, (c, a) => Art.local(c, a.width / 2, a.height / 2, a.width / 34, 0,
        () => BossArt.relic(c, el.dataset.relic)));
    }
  }
  function toast(text, relic = false) {
    if (!relic && performance.now() < relicToastUntil) return;
    if (relic) relicToastUntil = performance.now() + 2300;
    const el = get('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }
  function hud() {
    const s = Game.state,
      p = s.player;
    mapHud(s);
    get('time').textContent = fmt(s.time);
    get('wave').textContent = String(s.wave).padStart(2, '0');
    get('kills').textContent = s.kills;
    get('coins').textContent = s.coins;
    [...get('lamps').children].forEach((el, i) => el.classList.toggle('on', i < s.coins));
    get('spin').classList.toggle('ready', s.coins >= Game.mode.spinCost);
    get('spin-note').textContent =
      s.coins >= 5 ? '硬币已集满，可以启动摇奖' : '集满 5 枚硬币，摇取武器或属性';
    get('level').textContent = s.level;
    get('hp').textContent = Math.ceil(p.hp) + ' / ' + p.maxHp;
    get('hp-fill').style.width = (p.hp / p.maxHp) * 100 + '%';
    get('xp').textContent = s.xp + ' / ' + s.need;
    get('xp-fill').style.width = (s.xp / s.need) * 100 + '%';
    const dash = p.dashCd > 0.01 ? p.dashCd.toFixed(1) + ' s' : '冲刺就绪';
    if (lastDash !== dash) {
      get('dash-state').textContent = dash;
      lastDash = dash;
    }
    const boss = s.enemies.find((e) => e.boss && !e.dead),
      bar = get('boss-bar');
    bar.hidden = !boss;
    if (boss) {
      const entry = Catalog.enemies[boss.type];
      bar.firstElementChild.textContent = entry.name + (boss.wind > 0 && entry.attack ? ' · ' + entry.attack : '');
      bar.lastElementChild.style.width = (boss.hp / boss.maxHp) * 100 + '%';
    }
    const cap = document.querySelector('.world-caption');
    cap.hidden = s.phase !== 'ready' && !(s.phase === 'paused' && s.resumeTo === 'ready');
    get('scene-text').textContent = matchMedia('(pointer:coarse)').matches ? '拖动开始游园' : '移动开始游园';
    get('live-label').textContent = {
      ready: '游园开放',
      playing: '游园进行中',
      paused: '已暂停',
      over: '游园结束',
      won: '通关',
    }[s.phase];
    get('pause').firstElementChild.innerHTML = icon(s.phase === 'paused' ? 'play' : 'pause');
    const signature = JSON.stringify(s.weapons) + s.relics.join();
    if (signature !== inventorySignature) {
      inventorySignature = signature;
      const ids = Object.keys(s.weapons);
      get('slots').textContent =
        String(ids.length).padStart(2, '0') + ' / ' + String(Game.mode.weaponSlots).padStart(2, '0');
      let out = '';
      for (const id of ids) {
        const row = Catalog.weapons[id];
        out +=
          '<div class="weapon-item"><canvas data-weapon="' +
          id +
          '" class="weapon-art" width="72" height="72"></canvas><div><b>' +
          row.name +
          '</b><small>' +
          row.english +
          '</small></div><em>Lv.' +
          s.weapons[id] +
          '</em></div>';
      }
      if (ids.length < Game.mode.weaponSlots)
        out +=
          '<div class="locked-row">' +
          '<span class="locked" title="摇奖可解锁武器"><i data-icon="lock"></i></span>'.repeat(
            Game.mode.weaponSlots - ids.length,
          ) +
          '</div>';
      out += collectedPins(s);
      get('weapons').innerHTML = out;
      paintIcons(get('weapons'));
      for (const a of document.querySelectorAll('[data-weapon]')) artIcon(a, a.dataset.weapon, s.weapons[a.dataset.weapon]);
      paintPins(get('weapons'));
    }
  }
  function top(eyebrow, title) {
    return (
      '<div class="modal-top"><small class="dialog-eyebrow">' +
      eyebrow +
      '</small><button data-act="close" aria-label="关闭">×</button></div><h2>' +
      title +
      '</h2>'
    );
  }
  function button(action, text, primary = true, disabled = false) {
    return (
      '<button class="' +
      (primary ? 'spin' : 'secondary') +
      '" data-act="' +
      action +
      '" ' +
      (disabled ? 'disabled' : '') +
      '>' +
      text +
      '</button>'
    );
  }
  function roster(tier) {
    const stages = Game.mode.bosses, names = ['开场', '中场', '压轴'];
    const slot = stages[tier];
    const tabs = stages.map((stage, i) =>
      '<button data-act="roster-' + i + '" aria-pressed="' + (i === tier) + '">' +
      (names[i] || '设施') + '<small>' + fmt(stage.at) + '</small></button>').join('');
    const entries = (slot.pool || [slot.type]).map((id) => {
      const boss = Catalog.enemies[id];
      return '<li><canvas class="boss-portrait" data-boss="' + id + '" width="100" height="88"></canvas>' +
        '<div><h3>' + boss.name + '</h3><p><strong>' + (boss.attack || '蓄力攻击') + '</strong> · ' +
        (boss.tip || '留意设施的蓄力预警。') + '</p><p class="boss-reward"><canvas data-relic="' + id +
        '" width="32" height="32"></canvas><b>' + boss.relic + '</b> · ' + BossLoot.describe(boss) +
        '。</p></div></li>';
    }).join('');
    return top('FIELD GUIDE', '设施图鉴') + '<nav class="roster-tabs" aria-label="出场时段">' + tabs +
      '</nav><p>每个时段抽取一座设施。击破掉落 5 枚硬币和专属纪念品，拾取纪念品同时恢复 20 点生命。</p>' +
      '<ul class="boss-roster">' + entries + '</ul>' + button('guide', '返回游园手册', false);
  }
  function prizeList(s) {
    const { newWeapons, upgrades } = Game.prizePool();
    const ids = [...newWeapons, ...upgrades].sort((a, b) => Catalog.weapons[a].number - Catalog.weapons[b].number);
    if (!ids.length) return '<p>本局武器均已满级，可摇取属性加成。</p>';
    const items = ids.map((id) => {
      const weapon = Catalog.weapons[id];
      const level = s.weapons[id] ? '强化至 Lv.' + (s.weapons[id] + 1) : '新武器';
      return '<li title="' + weapon.description + '"><canvas data-prize="' + id +
        '" width="64" height="64" aria-hidden="true"></canvas><span><b>' + weapon.name +
        '</b><small>' + level + '</small></span></li>';
    }).join('');
    return '<details class="prize-pool"><summary>本次可抽武器 <b>' + ids.length +
      '</b></summary><ul tabindex="0" aria-label="可抽武器列表">' + items + '</ul></details>';
  }
  function show(type) {
    dialogType = type;
    const s = Game.state;
    let out;
    if (type === 'bag') {
      out =
        top('POCKET MACHINE', '口袋摇奖机') +
        '<div class="modal-reels">' +
        [0, 1, 2].map(() => '<canvas width="140" height="130" class="dialog-reel"></canvas>').join('') +
        '</div><div class="wallet"><span><i data-icon="coin"></i> 持有硬币</span><strong>' +
        s.coins +
        ' 枚</strong></div>';
      if (prize) {
        out += '<p class="prize-text"><b>' + prize.name + '</b><br>' + prize.detail + '</p>';
      } else out += '<p>每次投入 5 枚硬币，可获得一件武器、武器强化或本局属性加成。</p>';
      out +=
        button(
          'draw',
          spinning ? '摇奖中…' : s.coins >= 5 ? '投入 5 币 · 拉动摇杆' : '还差 ' + (5 - s.coins) + ' 枚硬币',
          true,
          spinning || s.coins < 5,
        ) + (spinning ? '' : prizeList(s)) + button('close', '返回广场', false);
    } else if (type.startsWith('roster-')) {
      out = roster(Number(type.slice(7)));
    } else if (type === 'guide') {
      out =
        top('FIELD MANUAL', '游园手册') +
        '<p>角子小子会自动向附近的怪客发牌。撑过 3 分钟并击败三座失控设施即可通关。</p><ul class="modal-list"><li>移动<b>WASD / 方向键</b></li><li>短暂无敌的伤害冲刺<b>空格 · 冷却 2.8 秒</b></li><li>角子机背包<b>B · 每次 5 枚硬币</b></li><li>暂停 / 继续<b>Esc</b></li></ul><p>靠近掉落物即可拾取。硬币同时积累经验和摇奖余额，花费硬币会保留经验。Boss 的纪念道具可强化本局属性。</p><p>触屏拖动移动，点闪电键冲刺。</p>' +
        button('roster-0', '查看设施图鉴') + button('close', '返回广场', false);
    } else if (type === 'pause') {
      out =
        top('INTERMISSION', '中场休息') +
        '<div class="result-stats"><div><b>' +
        fmt(s.time) +
        '</b><small>生存时间</small></div><div><b>' +
        s.kills +
        '</b><small>击败数</small></div><div><b>' +
        s.totalCoins +
        '</b><small>累计硬币</small></div></div>' +
        button('close', '继续游园') +
        button('guide', '游园手册', false) +
        button('restartMenu', '重新开局', false);
    } else if (type === 'restartMenu') {
      out =
        top('NEW RUN', '重新开局') +
        '<p>选择难度后，将从嘉年华广场重新出发。</p>' +
        button('normal', '标准游园') +
        button('expert', '高压游园', false) +
        button('close', '返回当前游园', false);
    } else {
      const win = s.phase === 'won';
      out =
        '<div class="modal-top"><small class="dialog-eyebrow">' +
        (win ? 'JACKPOT!' : 'RUN COMPLETE') +
        '</small></div><h2>' +
        (win ? '游园大赢家！' : '本次游园结束') +
        '</h2><canvas class="modal-art" id="result-art" width="120" height="102"></canvas><div class="result-stats"><div><b>' +
        fmt(s.time) +
        '</b><small>生存时间</small></div><div><b>' +
        s.kills +
        '</b><small>击败数</small></div><div><b>' +
        s.totalCoins +
        '</b><small>累计硬币</small></div></div><ul class="modal-list"><li>设施击破<b>' +
        s.bossCount +
        ' / ' + s.encounters.length + '</b></li><li>最长生存<b>' +
        fmt(s.best) +
        '</b></li></ul>' + collectedPins(s) +
        button(s.difficultyId, '再来一局') +
        button('restartMenu', '选择难度', false);
    }
    body.innerHTML = out;
    dialog.classList.toggle('roster-dialog', type.startsWith('roster-'));
    dialog.scrollTop = 0;
    for (const el of body.querySelectorAll('[data-boss]')) {
      bossPortrait(el, Catalog.enemies[el.dataset.boss].skin);
    }
    paintPins(body);
    paintIcons(body);
    if (type === 'bag') {
      updateReels();
      const pool = body.querySelector('.prize-pool');
      pool?.addEventListener('toggle', () => {
        if (pool.open) for (const el of pool.querySelectorAll('[data-prize]')) {
          artIcon(el, el.dataset.prize, (s.weapons[el.dataset.prize] ?? 0) + 1);
        }
      }, { once: true });
    }
    if (get('result-art')) artIcon(get('result-art'), s.phase === 'won' ? 'star' : 'seven');
    if (!dialog.open) dialog.showModal();
  }
  function close() {
    if (spinning) return;
    if (['over', 'won'].includes(Game.state.phase)) {
      show('result');
      return;
    }
    Game.resume();
  }
  function draw() {
    if (spinning) return;
    const pool = Game.prizePool();
    reelFaces = [...pool.newWeapons, ...pool.upgrades, ...pool.boosts];
    const result = Game.drawPrize();
    if (!result) return;
    prize = null;
    spinning = true;
    symbols = [result.icon, result.icon, result.icon];
    show('bag');
    const started = performance.now();
    let stopped = 0, lastFace = 0;
    function roll(now) {
      const t = (now - started) / 1000;
      if (t < 0.94) {
        const settled = reelStops.filter((end) => t >= end).length;
        const face = Math.floor(t * 21);
        if (settled > stopped) Sound.play('reelStop', (settled - 2) * 0.32);
        else if (settled < reelStops.length && face !== lastFace) Sound.play('reelTick');
        stopped = settled;
        lastFace = face;
        updateReels(t + 0.001);
        spinAnimation = requestAnimationFrame(roll);
      } else {
        spinning = false;
        prize = result;
        Sound.play('reward');
        show('bag');
        updateReels();
      }
    }
    spinAnimation = requestAnimationFrame(roll);
  }
  function openBag(direct = false) {
    if (spinning || ['over', 'won'].includes(Game.state.phase)) return;
    prize = null;
    Game.pause('bag');
    if (direct && Game.state.coins >= 5) draw();
  }
  function restart(diff) {
    cancelAnimationFrame(spinAnimation);
    spinning = false;
    prize = null;
    symbols = ['cherry', 'seven', 'star'];
    dialog.close();
    dialogType = '';
    Game.reset(diff);
    updateReels();
    Sound.wake();
    get('viewport').focus({ preventScroll: true });
  }
  body.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (!a || spinning) return;
    if (a === 'close') close();
    else if (a === 'draw') draw();
    else if (a === 'normal' || a === 'expert') restart(a);
    else show(a);
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  get('spin').onclick = () => {
    Sound.wake();
    openBag(true);
  };
  get('pause').onclick = () => {
    if (Game.state.phase === 'paused') close();
    else Game.pause();
  };
  get('help').onclick = get('guide').onclick = () => Game.pause('guide');
  get('open-atlas').onclick = () => {
    if (Game.state.phase === 'playing') Game.pause();
  };
  get('audio').onclick = () => {
    Sound.toggle();
    soundIcon();
  };
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) {
      toast('当前窗口未提供全屏模式');
    }
  }
  get('full').onclick = fullscreen;
  const movement = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
  ]);
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const code = e.code;
    if (code === 'KeyM' && !e.repeat) {
      e.preventDefault();
      Sound.toggle();
      soundIcon();
      return;
    }
    if (code === 'KeyF' && !e.repeat) {
      e.preventDefault();
      fullscreen();
      return;
    }
    if (dialog.open) {
      if (code === 'KeyB' && dialogType === 'bag' && !e.repeat) {
        e.preventDefault();
        close();
      }
      return;
    }
    if (movement.has(code)) {
      e.preventDefault();
      Game.setKey(code, true);
    } else if (!e.repeat) {
      if (['Space', 'KeyB', 'Escape', 'KeyP', 'Slash'].includes(code)) e.preventDefault();
      if (code === 'Space') Game.dash();
      else if (code === 'KeyB') openBag();
      else if (code === 'Escape' || code === 'KeyP') Game.pause();
      else if (code === 'Slash') Game.pause('guide');
    }
  });
  document.addEventListener('keyup', (e) => {
    if (movement.has(e.code)) Game.setKey(e.code, false);
  });
  function loseFocus() {
    Game.keys.clear();
    Game.held.x = Game.held.y = 0;
    if (Game.state.phase === 'playing') Game.pause();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) loseFocus();
  });
  window.addEventListener('blur', loseFocus);
  let pointer = null,
    sx = 0,
    sy = 0;
  const field = get('viewport'),
    stick = get('stick');
  field.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || pointer !== null || dialog.open) return;
    Sound.wake();
    Game.begin();
    field.focus({ preventScroll: true });
    pointer = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
    field.setPointerCapture(pointer);
    if (e.pointerType !== 'mouse') {
      const b = field.getBoundingClientRect();
      stick.hidden = false;
      stick.style.left = sx - b.left - 34 + 'px';
      stick.style.top = sy - b.top - 34 + 'px';
      stick.firstElementChild.style.transform = 'translate(0,0)';
    }
  });
  field.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const x = e.clientX - sx,
      y = e.clientY - sy,
      r = Math.max(29, Math.hypot(x, y));
    Game.held.x = x / r;
    Game.held.y = y / r;
    stick.firstElementChild.style.transform =
      'translate(' + Game.held.x * 19 + 'px,' + Game.held.y * 19 + 'px)';
  });
  function release(e) {
    if (e.pointerId === pointer) {
      pointer = null;
      Game.held.x = Game.held.y = 0;
      stick.hidden = true;
    }
  }
  field.addEventListener('pointerup', release);
  field.addEventListener('lostpointercapture', release);
  field.addEventListener('pointercancel', release);
  const dashButton = get('touch-dash');
  dashButton.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Game.dash();
  });
  dashButton.addEventListener('click', (e) => { if (e.detail === 0) Game.dash(); });
  Game.on((type, value) => {
    if (type === 'hud' || type === 'start') hud();
    else if (type === 'dialog') show(value);
    else if (type === 'close') {
      if (dialog.open) dialog.close();
      dialogType = '';
      field.focus({ preventScroll: true });
    } else if (type === 'toast' || type === 'relic') toast(value, type === 'relic');
    else if (type === 'result') show('result');
    else if (type === 'reset') {
      clearTimeout(toastTimer);
      relicToastUntil = 0;
      get('toast').classList.remove('show');
      inventorySignature = '';
    }
  });
  document.querySelector('.stage-name h1').textContent = World.map.name;
  document.querySelector('.stage-name small').textContent = World.map.district;
  document.querySelector('.health-line strong').textContent =
    Catalog.characters[Catalog.active.character].name;
  staticArt();
  Game.start();
})();
