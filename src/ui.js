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
  let dialogType = '',
    spinAnimation = 0,
    prize = null,
    toastTimer,
    relicToastUntil = 0,
    inventorySignature = '',
    guideFromPause = false,
    spinning = false;
  let spinInBag = false, previousSevens = -1, reelStrips, spinElapsed = 0, pocketTimer;
  const compactLayout = matchMedia('(max-width: 760px)');
  const storyAvailable = () => typeof Game.storyAction === 'function' && !!window.StoryRun && !!window.RewardStrategy && !!World.setStoryArea;
  const spinCost = s => RewardStrategy.cost(s);
  const sevensHeld = s => s.story?.sevens ?? s.rewardStrategy?.sevens ?? 0;
  let screen = 'title', bookingOrigin = 'title';
  function switchScreen(next) {
    screen = next;
    for (const name of ['title', 'stage', 'game']) get(name + '-screen').hidden = name !== next;
    window.scrollTo(0, 0);
  }
  function populateBooking() {
    for (const [id, stage] of Object.entries(ParkStages)) {
      if (id === 'lucky7' && !storyAvailable()) continue;
      const card = document.createElement('label');
      card.className = 'stage-ticket';
      card.innerHTML = '<input class="choice-input" type="radio" name="stage">' +
        '<span class="stage-picture"><canvas width="780" height="252" aria-hidden="true"></canvas>' +
        '<b class="stage-mark" aria-hidden="true">✓</b></span>' +
        '<span class="stage-info"><small lang="en"></small><strong></strong><span></span></span>';
      const input = card.querySelector('input');
      input.value = id;
      input.checked = id === (storyAvailable() ? 'lucky7' : 'midway');
      card.querySelector('small').textContent = stage.english;
      card.querySelector('strong').textContent = stage.name;
      card.querySelector('.stage-info > span').textContent = (id === 'lucky7' ? '正式局 · 30 分钟' : '测试局 · 3 分钟') + '。' + stage.description;
      AdmissionArt.stage(card.querySelector('canvas'), id);
      get('stage-list').append(card);
    }
    if (storyAvailable()) {
      get('stage-list').classList.add('full-bill');
      get('booking-story').textContent = StoryPark.opening;
      get('ticket-facts').innerHTML = '<div><dt>正式巡游</dt><dd>30 <small>分钟</small></dd></div>' +
        '<div><dt>故事场馆</dt><dd>5 <small>座</small></dd></div><div><dt>测试场次</dt><dd>3 <small>分钟</small></dd></div>';
    }
    for (const id of ['normal', 'expert']) {
      const choice = document.createElement('label');
      choice.className = 'difficulty';
      const input = document.createElement('input');
      input.className = 'choice-input';
      input.type = 'radio';
      input.name = 'difficulty';
      input.value = id;
      input.checked = id === Catalog.active.difficulty;
      choice.append(input, Catalog.difficulties[id].name);
      get('difficulty-list').append(choice);
    }
  }
  function selectStage(origin) {
    bookingOrigin = origin;
    get('enter-stage').firstChild.textContent = origin === 'pause' ? '开始新一局 ' : '检票入场 ';
    if (dialog.open) dialog.close();
    dialogType = '';
    switchScreen('stage');
    updateStoryOpening();
    get('stage-list').querySelector(':checked').focus({ preventScroll: true });
  }
  function updateStoryOpening() {
    get('booking-story').hidden = get('stage-list').querySelector(':checked').value !== 'lucky7';
  }
  function titleScreen() {
    if (dialog.open) dialog.close();
    dialogType = '';
    switchScreen('title');
    get('choose-stage').focus({ preventScroll: true });
  }
  function bookingBack() {
    if (bookingOrigin === 'title') return titleScreen();
    switchScreen('game');
    show(bookingOrigin);
  }
  const reelStops = StoryUI.stopTimes;
  function mountMachine(host, boardId, cost) {
    const machine = get('machine-template').content.firstElementChild.cloneNode(true);
    const board = machine.querySelector('canvas');
    board.id = boardId;
    board.onclick = () => { if (!spinning && RewardUI.pending(Game.state)) Game.openRewardChest(); };
    machine.querySelector('.price-plate b').textContent = cost;
    const lever = machine.querySelector('.story-lever');
    if (boardId === 'bag-board') {
      lever.dataset.act = 'draw';
      const pending = RewardUI.pending(Game.state);
      lever.disabled = spinning || (!pending && Game.state.coins < cost);
      lever.setAttribute('aria-label', pending ? '打开武器宝箱' : '投入 ' + cost + ' 币，拉动摇杆');
      if (pending && !spinning) lever.querySelector('.lever-label').textContent = '开箱';
    } else {
      lever.setAttribute('aria-label', '使用侧栏摇杆');
      lever.onclick = spinDuringPlay;
    }
    host.replaceChildren(machine);
  }
  function updateReels() {
    const side = get('story-board');
    if (!side) return;
    const sevens = sevensHeld(Game.state);
    const result = spinning || prize?.sevens === sevens ? prize : null;
    const elapsed = spinning ? spinElapsed : Infinity;
    const teeth = StoryUI.drawBoard(side, sevens, result, elapsed, spinning ? reelStrips : undefined);
    const count = StoryUI.litCount(result, elapsed);
    const awarded = result && elapsed >= reelStops[2];
    const headline = awarded ? StoryUI.ranks[count] : 'JACKPOT';
    for (const canvas of [side, dialogType === 'bag' ? get('bag-board') : null]) {
      if (!canvas) continue;
      if (canvas !== side) {
        canvas.getContext('2d').drawImage(side, 0, 0);
        canvas.dataset.stopped = side.dataset.stopped;
        canvas.dataset.litLines = side.dataset.litLines;
        if (!spinning) canvas.setAttribute('aria-label', side.getAttribute('aria-label'));
      }
      const cabinet = canvas.closest('.story-machine');
      cabinet.classList.toggle('chest-ready', !spinning && RewardUI.pending(Game.state) > 0);
      cabinet.classList.toggle('turning', spinning && elapsed < reelStops[2]);
      cabinet.dataset.wins = count;
      const crown = cabinet.querySelector('.machine-crown b');
      if (crown.textContent !== headline) crown.textContent = headline;
    }
    const pocket = get('field-machine');
    if (!pocket.hidden && compactLayout.matches) {
      const preview = pocket.querySelector('canvas');
      preview.getContext('2d').drawImage(side, 0, 0, preview.width, preview.height);
      pocket.querySelector('span').textContent = awarded ? (count ? headline : '经验 +' + result.xp) : '摇奖中';
      pocket.dataset.wins = count;
    }
    return teeth;
  }
  function artIcon(el, id, level = 1) {
    drawCanvas(el, (c, a) => {
      const size = Math.min(a.width, a.height) * 1.08;
      c.drawImage(Art.symbolTile(id, level), (a.width - size) / 2, (a.height - size) / 2, size, size);
    });
  }
  function bossPortrait(el, skin) {
    drawCanvas(el, (c, a) => Art.portrait(c, skin, a.width, a.height));
  }
  function staticArt() {
    drawCanvas(get('brand-art'), Art.badge);
    bossPortrait(get('portrait'), Catalog.characters[Catalog.active.character].skin);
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
  const tempHpColors = ['#70e4dc', '#ffcd58', '#c49cfa', '#abdf79'];
  // HUD writes are throttled to ~8 Hz; skip DOM calls when the serialized value
  // has not changed. Reset clears the cache so the next pass rewrites everything.
  const hudText = new Map();
  function setText(el, value) {
    if (hudText.get(el) !== value) {
      hudText.set(el, value);
      el.textContent = value;
    }
  }
  function setWidth(el, value) {
    const text = value + '%';
    if (hudText.get(el) !== text) {
      hudText.set(el, text);
      el.style.width = text;
    }
  }
  function setHidden(el, value) {
    const text = value ? '1' : '';
    if (hudText.get(el) !== text) {
      hudText.set(el, text);
      el.hidden = value;
    }
  }
  const pointerCoarse = matchMedia('(pointer:coarse)').matches;
  function healthHud(p) {
    setText(get('hp'), Math.ceil(p.hp) + ' / ' + p.maxHp);
    setWidth(get('hp-fill'), (p.hp / p.maxHp) * 100);
    const temp = p.tempHp || 0;
    const track = get('temp-hp-track'), label = get('temp-hp-label');
    setHidden(track, temp <= 0);
    setHidden(label, temp <= 0);
    if (track.hidden) return;
    const layer = Math.ceil(temp / p.maxHp);
    const top = temp - (layer - 1) * p.maxHp;
    const color = tempHpColors[(layer - 1) % tempHpColors.length];
    if (hudText.get(track) !== color) {
      hudText.set(track, color);
      track.style.setProperty('--temp-hp-color', color);
      label.style.setProperty('--temp-hp-color', color);
    }
    const under = layer === 1 ? 'transparent' : tempHpColors[(layer - 2) % tempHpColors.length];
    if (hudText.get(label) !== under) {
      hudText.set(label, under);
      track.style.backgroundColor = under;
    }
    setWidth(get('temp-hp-fill'), (top / p.maxHp) * 100);
    setText(label, '临时 +' + Math.ceil(temp) + ' · ' + layer + '层');
  }
  function hud() {
    const s = Game.state,
      p = s.player;
    if (s.story) {
      StoryUI.navigation(s);
      if (s.story.sevens !== previousSevens) {
        previousSevens = s.story.sevens;
        if (!spinning) updateReels();
      }
    }
    else mapHud(s);
    setText(get('time'), fmt(s.time));
    setText(get('wave'), String(s.wave).padStart(2, '0'));
    setText(get('kills'), s.kills);
    setText(get('coins'), s.coins);
    const cost = spinCost(s);
    setText(get('story-case').querySelector('.price-plate b'), cost);
    setText(get('wallet-cost'), s.story ? ' 枚' : ' / ' + cost);
    [...get('lamps').children].forEach((el, i) => el.classList.toggle('on', i < s.coins));
    const pending = RewardUI.pending(s);
    const ready = s.phase === 'playing' && !spinning && (pending > 0 || s.coins >= cost);
    const chest = get('open-reward-chest');
    const hideChest = spinning || !pending;
    if (chest.hidden !== hideChest) chest.hidden = hideChest;
    setText(chest, '打开武器宝箱（' + pending + '）');
    if (chest.disabled !== !ready) chest.disabled = !ready;
    RewardUI.renderEquipment(get('reward-hud'), s);
    get('spin').classList.toggle('ready', ready);
    const touchSpin = get('touch-spin');
    touchSpin.classList.toggle('ready', ready);
    const action = spinning ? '摇奖中…' : pending ? '打开武器宝箱' : '投入 ' + cost + ' 币 · 摇奖';
    setText(get('spin').querySelector('span'), action);
    if (hudText.get(touchSpin) !== action) {
      hudText.set(touchSpin, action);
      touchSpin.setAttribute('aria-label', action);
    }
    setText(get('spin-note'), StoryUI.lineSummary(sevensHeld(s)));
    setText(get('level'), s.level);
    healthHud(p);
    setText(get('xp'), s.xp + ' / ' + s.need);
    setWidth(get('xp-fill'), (s.xp / s.need) * 100);
    setText(get('dash-state'), p.dashCd > 0.01 ? p.dashCd.toFixed(1) + ' s' : '冲刺就绪');
    const boss = s.enemies.find((e) => e.boss && !e.dead),
      bar = get('boss-bar');
    setHidden(bar, !boss);
    if (boss) {
      const entry = Catalog.enemies[boss.type] || boss;
      const beat = BossAttacks.exposed(boss) ? '收招 · 易伤' :
        boss.wind > 0 || boss.charge > 0 || boss.followThrough > 0 ? entry.attack : '';
      const name = boss.grade === 'final' ? '安可先生 · 第 ' + boss.act + ' 幕' :
        boss.grade === 'pursuer' ? StoryPark.venues[boss.venueId].pursuerName : entry.name || boss.type;
      setText(bar.firstElementChild, name + (beat && !['pursuer', 'final'].includes(boss.grade) ? ' · ' + beat : ''));
      setWidth(bar.lastElementChild, (boss.hp / boss.maxHp) * 100);
    }
    const cap = document.querySelector('.world-caption');
    cap.hidden = s.phase !== 'ready' && !(s.phase === 'paused' && s.resumeTo === 'ready');
    setText(get('scene-text'), pointerCoarse ? '拖动开始游园' : '移动开始游园');
    setText(get('live-label'), {
      ready: '游园开放',
      playing: '游园进行中',
      paused: '已暂停',
      over: '游园结束',
      won: '通关',
    }[s.phase]);
    const pauseIcon = s.phase === 'paused' ? 'play' : 'pause';
    if (hudText.get(get('pause')) !== pauseIcon) {
      hudText.set(get('pause'), pauseIcon);
      get('pause').firstElementChild.innerHTML = icon(pauseIcon);
    }
    let signature = '';
    for (const id in s.weapons) signature += id + ':' + s.weapons[id] + ',';
    signature += s.relics.join();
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
          (s.weapons[id] > 1 ? Art.weaponFinish(id,s.weapons[id]) : row.english) +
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
  function bindDialogShortcuts(type) {
    const keys = { draw: 'Space', guide: 'KeyH', stages: 'KeyL', replay: 'KeyR', exitRun: 'KeyQ',
      title: type === 'exitRun' ? 'KeyY' : 'KeyQ', close: type === 'bag' ? 'KeyV' : 'Escape' };
    for (const el of body.querySelectorAll('button, summary')) {
      if (el.closest('.modal-top')) continue;
      const action = el.dataset.act;
      let code = keys[action];
      if (action?.startsWith('roster-')) code = type === 'guide' ? 'KeyV' : 'Digit' + (Number(action.slice(7)) + 1);
      if (el.tagName === 'SUMMARY') code = 'KeyT';
      if (!code) continue;
      const key = code.replace(/^(Key|Digit)/, '');
      const label = { Space: '空格', Escape: 'Esc' }[key] || key;
      el.dataset.shortcut = code;
      el.setAttribute('aria-keyshortcuts', key);
      const hint = document.createElement('kbd');
      hint.setAttribute('aria-hidden', 'true');
      hint.className = 'action-key';
      hint.textContent = label;
      (el.querySelector('.lever-label') || el).append(hint);
    }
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
      '</nav><p>每个时段登场一座设施。击破掉落 5 枚硬币和专属纪念品，拾取纪念品同时恢复 20 点生命。</p>' +
      '<ul class="boss-roster">' + entries + '</ul>' + button('guide', '返回游园手册', false);
  }
  function prizeList(s) {
    const { newWeapons, upgrades } = Game.prizePool();
    const ids = [...newWeapons, ...upgrades].sort((a, b) => Catalog.weapons[a].number - Catalog.weapons[b].number);
    if (!ids.length) return '<p>当前奖池没有可新增或强化的武器。</p>';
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
  function guideControls() {
    return '<ul class="modal-list"><li>移动<b>WASD / 方向键 / 触屏拖动</b></li>' +
      '<li>冲刺<b>战斗中按空格 / 触屏闪电键</b></li><li>打开或收起背包<b>V</b></li>' +
      '<li>摇奖<b>战斗中按 B / 点摇杆键</b></li><li>暂停或继续<b>Esc / P</b></li>' +
      '<li>菜单选择与确认<b>↑ ↓ / Tab，然后按 Enter</b></li>' +
      '<li>手册 / 游园图鉴<b>H / I</b></li><li>声音 / 全屏<b>M / F</b></li></ul>';
  }
  function show(type) {
    if (type === 'guide' && !dialogType.startsWith('roster-')) guideFromPause = dialog.open && dialogType === 'pause';
    dialogType = type;
    const s = Game.state;
    let out;
    if (type === 'bag') {
      const cost = spinCost(s), sevens = sevensHeld(s);
      out = top('POCKET MACHINE', '口袋摇奖机') +
        '<p class="story-line-count">' + (s.story ? '幸运 7　' + sevens + ' / 3' : '三分钟测试机台') +
        '　·　' + StoryUI.lineSummary(sevens) + '</p><div id="bag-case"></div>' +
        '<div class="wallet"><span>持有硬币</span><strong>' + s.coins + ' 枚</strong></div>';
      if (prize && !spinning) {
        const evolution = prize.rewards.find(reward => reward.fromLevel);
        if (evolution) {
          const forms = [evolution.fromLevel, evolution.toLevel].map(level =>
            '<figure><canvas width="120" height="120" data-form-level="' + level + '" data-weapon="' + evolution.id +
            '" aria-hidden="true"></canvas><figcaption>Lv.' + level + ' · ' +
            Art.weaponFinish(evolution.id, level) + '</figcaption></figure>');
          out += '<div class="prize-evolution">' + forms.join('<span aria-hidden="true">→</span>') + '</div>';
        }
        out += '<div class="prize-text" role="status"><b>' + StoryUI.ranks[prize.winningLines.length] + '</b>' +
          '<p>本次投入 ' + prize.cost + ' 币 · ' + StoryUI.lineSummary(prize.sevens, prize) + '</p>' +
          (prize.rewards.length ? '<ul>' + prize.rewards.map(r =>
            '<li>' + StoryUI.payNames[r.lineId] + ' · ' + r.name + '　' + r.detail + '</li>').join('') + '</ul>' :
            '<p>' + prize.detail + '</p>') + '</div>';
      }
      out += (!RewardUI.pending(s) && s.coins < cost ? '<p>还差 ' + (cost - s.coins) + ' 枚硬币</p>' : '') +
        '<h3>武器背包</h3><div id="bag-equipment"></div>' +
        (spinning ? '' : prizeList(s)) + button('close', s.story ? '返回巡游' : '返回广场', false);
    } else if (type === 'reward-choice') {
      out = '<div id="reward-choice"></div>';
    } else if (type.startsWith('roster-')) {
      out = roster(Number(type.slice(7)));
    } else if (type === 'guide' && (screen === 'game' ? s.story : storyAvailable())) {
      out = top('FIELD MANUAL', '游园手册') +
        '<p>幸运 7 巡游限时 30 分钟。到门前按 E 或点互动按钮进馆。清退三批怪客、击败馆主，领取幸运 7 或宝箱。拿到幸运 7 的馆主会追逐你。集齐三枚后，回到广场中央拉杆挑战安可先生。</p>' +
        guideControls() +
        '<p>开局只开上排。第一枚幸运 7 加开下排，第二枚加开中排，第三枚让新获得或强化的奖励效果提高 50%。一次摇奖花费 1 币加上已有幸运 7 数量。每条开启的横线独立发放武器宝箱、限时增益、红心或经验券。</p>' +
        '<p>武器宝箱可在战斗中按 B 或点机台打开，选牌时暂停战斗。主武器永久保留，副武器到期降级，最低级到期后卸下。红心回复 30 点，溢出部分转为临时生命。经验券提供 2 点角色经验。</p>' +
        (screen === 'game' ? '' : '<p>三分钟测试场独立保存试摇赔率，撑到终场并击败三座设施即可通关。</p>') + button('close', guideFromPause ? '返回暂停菜单' : '返回');
    } else if (type === 'guide') {
      out =
        top('FIELD MANUAL', '游园手册') +
        '<p>当前为 3 分钟测试局。角子小子会自动向附近的怪客发牌，撑到终场并击败三座设施即可通关。开局每摇花费 1 币，每个武器宝箱可按 B 打开并选择一件武器。冲刺冷却 2.8 秒。</p>' + guideControls() +
        '<p>靠近掉落物即可拾取。硬币同时积累经验和摇奖余额，花费硬币会保留经验。Boss 收招时脚下亮起青环，此时攻击多造成 25% 伤害。拾取专属纪念品后，武器命中、拾币或其他图鉴注明的动作可触发对应招式。</p>' +
        button('roster-0', '查看设施图鉴') + button('close', guideFromPause ? '返回暂停菜单' : screen === 'game' ? '返回广场' : '返回', false);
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
        button('stages', '重新选关', false) +
        button('exitRun', '返回主菜单', false);
    } else if (type === 'exitRun') {
      out =
        top('PARK EXIT', '结束本局游园？') +
        '<p>离园后，本局的武器、硬币和关卡进度会清空。</p>' +
        button('close', '继续游园') + button('title', '结束本局并返回主菜单', false);
    } else {
      const win = s.phase === 'won';
      out =
        '<div class="modal-top"><small class="dialog-eyebrow">' +
        (win ? 'JACKPOT!' : 'RUN COMPLETE') +
        '</small></div><h2>' +
        (win ? '游园大赢家！' : '本次游园结束') +
        '</h2>' + (win && s.story ? '<p>' + StoryPark.ending + '</p>' : '') +
        '<canvas class="modal-art" id="result-art" width="120" height="102"></canvas><div class="result-stats"><div><b>' +
        fmt(s.time) +
        '</b><small>生存时间</small></div><div><b>' +
        s.kills +
        '</b><small>击败数</small></div><div><b>' +
        s.totalCoins +
        '</b><small>累计硬币</small></div></div><ul class="modal-list"><li>' +
        (s.story ? '幸运 7<b>' + s.story.sevens + ' / 3' : '设施击破<b>' + s.bossCount + ' / ' + s.encounters.length) +
        '</b></li><li>最长生存<b>' +
        fmt(s.best) +
        '</b></li></ul>' + collectedPins(s) +
        button('replay', '再来一局') +
        button('stages', '重新选关', false) + button('title', '返回主菜单', false);
    }
    body.innerHTML = out;
    if (type === 'bag') {
      mountMachine(get('bag-case'), 'bag-board', spinCost(s));
      RewardUI.renderEquipment(get('bag-equipment'), s, id => Game.removeRewardWeapon(id));
    }
    if (type === 'reward-choice') RewardUI.renderChoice(get('reward-choice'), s, (id, replace) => {
      const before = prize?.xp ?? 0;
      if (Game.chooseReward(id, replace)) {
        updateReceipt();
        updateReels();
        if ((prize?.xp ?? 0) > before) experienceFeedback();
      }
    });
    dialog.classList.toggle('reward-dialog', type === 'reward-choice');
    bindDialogShortcuts(type);
    dialog.classList.toggle('roster-dialog', type.startsWith('roster-'));
    dialog.scrollTop = 0;
    for (const el of body.querySelectorAll('[data-boss]')) {
      bossPortrait(el, Catalog.enemies[el.dataset.boss].skin);
    }
    paintPins(body);
    paintIcons(body);
    if (type === 'bag') {
      updateReels();
      for (const canvas of body.querySelectorAll('[data-form-level]')) {
        artIcon(canvas, canvas.dataset.weapon, Number(canvas.dataset.formLevel));
      }
      const pool = body.querySelector('.prize-pool');
      pool?.addEventListener('toggle', () => {
        if (pool.open) for (const el of pool.querySelectorAll('[data-prize]')) {
          artIcon(el, el.dataset.prize, (s.weapons[el.dataset.prize] ?? 0) + 1);
        }
      }, { once: true });
    }
    if (get('result-art')) artIcon(get('result-art'), s.phase === 'won' ? 'star' : 'seven');
    if (!dialog.open) dialog.showModal();
    const selected = body.querySelector('[aria-pressed="true"]') ?? body.querySelector('button[data-shortcut]:enabled');
    selected?.focus({ preventScroll: true });
  }
  function close() {
    if (dialogType === 'reward-choice') return;
    if (spinning && spinInBag) {
      cancelAnimationFrame(spinAnimation);
      settleDraw(false);
    }
    if (dialogType.startsWith('roster-')) return show('guide');
    if (dialogType === 'guide' && guideFromPause) return show('pause');
    if (screen !== 'game') {
      dialog.close();
      dialogType = '';
      return;
    }
    if (['over', 'won'].includes(Game.state.phase)) {
      show('result');
      return;
    }
    Game.resume();
  }
  function experienceFeedback() {
    const track = get('xp-fill').parentElement;
    const pocket = get('field-machine');
    const origin = !pocket.hidden && compactLayout.matches ? pocket : get('story-board');
    StoryUI.experienceFeedback(origin, track);
  }
  function updateReceipt() {
    if (!prize) return;
    const receipt = get('story-effect');
    receipt.textContent = StoryUI.ranks[prize.winningLines.length] + ' · ' + prize.name + ' · 投入 ' + prize.cost + ' 币';
    receipt.hidden = false;
    receipt.title = prize.detail;
  }
  function settleDraw(stayInBag) {
    spinning = false;
    spinInBag = false;
    if (stayInBag) show('bag');
    updateReceipt();
    updateReels();
    hud();
    if (!stayInBag && prize.xp > 0) experienceFeedback();
    if (!get('field-machine').hidden) {
      get('field-machine').querySelector('span').textContent = prize.name;
      pocketTimer = setTimeout(() => { get('field-machine').hidden = true; }, 1600);
    }
  }
  function draw() {
    if (spinning) return;
    if (RewardUI.pending(Game.state)) return Game.openRewardChest();
    const result = Game.drawPrize();
    if (result) animateSpin(result, true);
  }
  function animateSpin(result, inBag) {
    cancelAnimationFrame(spinAnimation);
    clearTimeout(pocketTimer);
    reelStrips = StoryUI.makeStrips(prize?.sevens === result.sevens ? prize.board : StoryUI.idleBoard, result.board, Game.state.spins);
    prize = result;
    spinning = true;
    spinInBag = inBag;
    spinElapsed = 0;
    get('story-effect').hidden = true;
    get('field-machine').hidden = inBag || !compactLayout.matches;
    if (inBag) show('bag');
    else updateReels();
    const playCues = StoryUI.spinCues(result);
    let previous;
    const spinStart = Game.state.time;
    function roll(now) {
      if (!spinning || prize !== result) return;
      const elapsed = inBag ? spinElapsed + Math.min((now - (previous ?? now)) / 1000, .10) : Game.state.time - spinStart;
      previous = now;
      if (elapsed === spinElapsed) {
        spinAnimation = requestAnimationFrame(roll);
        return;
      }
      spinElapsed = elapsed;
      playCues(spinElapsed, updateReels());
      if (spinElapsed < result.duration) spinAnimation = requestAnimationFrame(roll);
      else settleDraw(inBag && dialog.open && dialogType === 'bag');
    }
    spinAnimation = requestAnimationFrame(roll);
  }
  function spinDuringPlay() {
    const s = Game.state;
    if (screen !== 'game' || s?.phase !== 'playing' || dialog.open || spinning || s.time < s.spinUntil) return;
    Sound.wake();
    if (RewardUI.pending(s)) return Game.openRewardChest();
    const cost = spinCost(s);
    if (s.coins < cost) toast('还差 ' + (cost - s.coins) + ' 枚硬币');
    else Game.spin();
  }
  function openBag() {
    const s = Game.state;
    if (screen === 'game' && s?.phase === 'playing' && !spinning && s.time >= s.spinUntil) Game.pause('bag');
  }
  function restart(diff, stageId) {
    cancelAnimationFrame(spinAnimation);
    spinning = false;
    prize = null;
    if (dialog.open) dialog.close();
    dialogType = '';
    switchScreen('game');
    if (Game.state) Game.reset(diff, stageId);
    else Game.start(diff, stageId);
    updateReels();
    Game.begin();
    get('viewport').focus({ preventScroll: true });
  }
  body.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (!a || (spinInBag && a !== 'close')) return;
    if (a === 'close') close();
    else if (a === 'draw') draw();
    else if (a === 'replay') restart(Game.state.difficultyId, Game.state.stageId);
    else if (a === 'stages') {
      get('stage-list').querySelector('[value="' + Game.state.stageId + '"]').checked = true;
      get('difficulty-list').querySelector('[value="' + Game.state.difficultyId + '"]').checked = true;
      selectStage(dialogType);
    }
    else if (a === 'title') titleScreen();
    else show(a);
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  get('spin').onclick = get('touch-spin').onclick = get('open-reward-chest').onclick = spinDuringPlay;
  get('open-bag').onclick = openBag;
  get('pause').onclick = () => {
    if (Game.state.phase === 'paused') close();
    else Game.pause();
  };
  function openGuide() {
    if (screen === 'game') Game.pause('guide');
    else show('guide');
  }
  get('help').onclick = get('guide').onclick = openGuide;
  get('choose-stage').onclick = () => selectStage('title');
  get('stage-list').addEventListener('change', updateStoryOpening);
  get('booking-back').onclick = bookingBack;
  get('enter-stage').onclick = () => restart(get('difficulty-list').querySelector(':checked').value,
    get('stage-list').querySelector(':checked').value);
  get('open-atlas').onclick = () => {
    if (Game.state?.phase === 'playing') Game.pause();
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
  function dialogKey(e) {
    const code = e.code;
    if (code === 'KeyB' && dialogType === 'bag' && RewardUI.pending(Game.state)) {
      e.preventDefault();
      if (!e.repeat) draw();
      return;
    }
    if (code === 'Escape' || (code === 'KeyP' && dialogType === 'pause') ||
        (['KeyH', 'Slash'].includes(code) && dialogType === 'guide')) {
      e.preventDefault();
      if (!e.repeat) close();
      return;
    }
    const controls = [...body.querySelectorAll('[data-shortcut]')];
    const shortcut = controls.find(el => el.dataset.shortcut === code);
    if (shortcut) {
      e.preventDefault();
      if (!e.repeat) shortcut.click();
      return;
    }
    // Long lists retain native arrow-key scrolling. Short menus cycle between their actions.
    const direction = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
    if (direction && ['pause', 'exitRun', 'result'].includes(dialogType)) {
      e.preventDefault();
      const choices = controls.filter(el => !el.disabled);
      const index = choices.indexOf(document.activeElement);
      choices[(Math.max(0, index) + direction + choices.length) % choices.length]?.focus();
    } else if (e.repeat && ['Enter', 'NumpadEnter', 'Space'].includes(code)) e.preventDefault();
  }
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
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
    if (code === 'KeyI') {
      e.preventDefault();
      if (!e.repeat) get('open-atlas').click();
      return;
    }
    if (dialog.open) {
      dialogKey(e);
      return;
    }
    if (screen !== 'game') {
      if (screen === 'stage' && code === 'Escape' && !e.repeat) {
        e.preventDefault();
        bookingBack();
      }
      else if (screen === 'stage' && ['Enter','NumpadEnter'].includes(code) && e.target.matches('input[type="radio"]')) {
        e.preventDefault();
        if (!e.repeat) get('enter-stage').click();
      }
      else if (['Slash', 'KeyH'].includes(code) && !e.repeat) openGuide();
      return;
    }
    if (movement.has(code)) {
      e.preventDefault();
      Game.setKey(code, true);
    } else if (['Space', 'KeyB', 'KeyV', 'KeyE', 'Escape', 'KeyP', 'Slash', 'KeyH'].includes(code)) {
      e.preventDefault();
      if (e.repeat) return;
      if (code === 'Space') Game.dash();
      else if (code === 'KeyB') spinDuringPlay();
      else if (code === 'KeyV') openBag();
      else if (code === 'KeyE' && Game.state.story && Game.state.phase === 'playing') Game.storyAction();
      else if (code === 'Escape' || code === 'KeyP') Game.pause();
      else if (code === 'Slash' || code === 'KeyH') openGuide();
    }
  });
  document.addEventListener('keyup', (e) => {
    if (movement.has(e.code)) Game.setKey(e.code, false);
  });
  function loseFocus() {
    Game.keys.clear();
    Game.held.x = Game.held.y = 0;
    if (Game.state?.phase === 'playing') Game.pause();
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
  get('story-action').onclick = () => {
    if (Game.state?.story && Game.state.phase === 'playing') Game.storyAction();
    field.focus({ preventScroll: true });
  };
  dashButton.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Game.dash();
  });
  dashButton.addEventListener('click', (e) => { if (e.detail === 0) Game.dash(); });
  Game.on((type, value) => {
    if (type === 'hud' || type === 'start') hud();
    else if (type === 'spin') animateSpin(value, false);
    else if (type === 'dialog') show(value);
    else if (type === 'close') {
      if (dialog.open) dialog.close();
      dialogType = '';
      field.focus({ preventScroll: true });
    } else if (type === 'toast' || type === 'relic') toast(value, type === 'relic');
    else if (type === 'result') {
      cancelAnimationFrame(spinAnimation);
      spinning = spinInBag = false;
      updateReels();
      show('result');
    }
    else if (type === 'reset') {
      const story = !!Game.state.story;
      cancelAnimationFrame(spinAnimation);
      spinning = spinInBag = false;
      prize = null;
      clearTimeout(pocketTimer);
      get('field-machine').hidden = true;
      previousSevens = -1;
      reelStrips = null;
      mapBase = null;
      get('map-art').height = story ? 220 : 150;
      get('map-art').setAttribute('aria-label', '广场地图与角色位置');
      get('story-status').hidden = !story;
      get('interact-key').hidden = get('interact-label').hidden = !story;
      get('story-effect').hidden = true;
      get('story-action').hidden = true;
      get('story-route').hidden = !story;
      mountMachine(get('story-case'), 'story-board', spinCost(Game.state));
      get('wallet-label').textContent = story ? '持有硬币' : '投币进度';
      get('lamps').hidden = story;
      document.querySelector('.next-ride').hidden = story;
      updateReels();
      const stage = ParkStages[Game.state.stageId];
      document.querySelector('.stage-name h1').textContent = stage.name;
      document.querySelector('.stage-name small').textContent = stage.english;
      const cards = [...get('stage-list').querySelectorAll('input')];
      document.querySelector('.stage-no').textContent = String(cards.findIndex(el => el.value === Game.state.stageId) + 1).padStart(2, '0');
      field.setAttribute('aria-label', stage.name + '游戏区域');
      clearTimeout(toastTimer);
      relicToastUntil = 0;
      get('toast').classList.remove('show');
      hudText.clear();
      inventorySignature = '';
    }
  });
  document.querySelector('.health-line strong').textContent =
    Catalog.characters[Catalog.active.character].name;
  staticArt();
  AdmissionArt.title(get('title-art'));
  populateBooking();
  get('choose-stage').focus({ preventScroll: true });
})();
