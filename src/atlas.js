'use strict';
(() => {
  const get = (id) => document.getElementById(id);
  const { entries, groups, styles } = Archive;
  const byKey = new Map(entries.map((e) => [e.key, e]));
  const query = get('query'),
    mechanic = get('mechanic'),
    newOnly = get('new-only'),
    dialog = get('record');
  const params = new URLSearchParams(location.search);
  const catalogueSections = document.querySelectorAll('main > .cover, main > .night-guide, #collection');
  const pageLinks = document.querySelectorAll('.atlas-nav a');
  let activeView, catalogueScroll = 0;
  let group = Object.hasOwn(groups, params.get('group')) ? params.get('group') : 'all';
  let visible = [],
    record = null,
    opener = null;
  // The cover's selection mixes game roles; individual sections retain their catalogue order.
  const coverOrder = [
    'weapon-cards',
    'boss-roulette',
    'weapon-kite',
    'mob-die',
    'weapon-popcornCup',
    'hero-lucky',
    'weapon-crescent',
    'prop-wheel',
    'boss-bossSlot',
    'weapon-chime',
    'item-roulette',
    'mob-chip',
  ];
  const selected = new Set(coverOrder);
  const displayOrder = [
    ...coverOrder.map((k) => byKey.get(k)).filter(Boolean),
    ...entries.filter((e) => !selected.has(e.key)),
  ];
  const normalize = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[–—-]/g, '').trim();
  const searchText = new Map(
    entries.map((e) => [
      e.key,
      normalize(
        [
          e.name,
          e.english,
          e.kind,
          e.code,
          groups[e.group],
          e.description,
          ...(e.group === 'boss' ? [...BossGuide.pages.values()].filter(p => p.id === e.id)
            .map(p => BossGuide.sections[p.section] + ' ' + p.place + ' ' + p.encounter) : []),
          ...(e.stats || []).map((pair) => pair[1]),
        ].join(' '),
      ),
    ]),
  );
  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  function paint(canvas) {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(box.width * ratio));
    canvas.height = Math.max(1, Math.round(box.height * ratio));
    ArchiveArt.plate(canvas, byKey.get(canvas.dataset.key), Number(canvas.dataset.level || 1));
  }
  const onScreen = new IntersectionObserver(
    (items) => {
      for (const item of items)
        if (item.isIntersecting) {
          paint(item.target);
          onScreen.unobserve(item.target);
        }
    },
    { rootMargin: '200px' },
  );
  function makePlate(e, large = false) {
    const plate = element('span', 'plate' + (large ? ' record-plate' : ''));
    plate.style.display = 'block';
    plate.style.setProperty('--mat', ArchiveArt.palette(e));
    const canvas = element('canvas');
    canvas.dataset.key = e.key;
    canvas.setAttribute('aria-hidden', 'true');
    plate.append(canvas, element('span', 'code', e.code));
    if (!large) plate.append(element('span', 'tag', groups[e.group]));
    return plate;
  }
  function makeCard(e) {
    const dossier = e.group === 'boss' && BossGuide.forActor(e.id);
    const card = element(dossier ? 'a' : 'button', 'entry');
    if (dossier) card.href = AtlasBossBook.href(dossier.key);
    card.dataset.key = e.key;
    card.setAttribute('aria-label', e.name + '，' + groups[e.group] + '，查看详情');
    const info = element('span', 'entry-text'),
      text = element('span');
    text.append(element('span', 'entry-name', e.name), element('span', 'english', e.english));
    const arrow = element('span', 'entry-arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    info.append(text, arrow);
    card.append(makePlate(e), info);
    return card;
  }
  function changeFilters() {
    // Local documents permit fragment navigation, but browsers restrict other URL rewrites.
    if (location.protocol === 'file:') {
      render();
      return;
    }
    const url = new URL(location.href);
    for (const [key, value] of [
      ['group', group === 'all' ? '' : group],
      ['q', query.value],
      ['style', group === 'weapon' ? mechanic.value : ''],
      ['new', group === 'weapon' && newOnly.checked ? '1' : ''],
    ]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
    render();
  }
  function render() {
    onScreen.disconnect();
    get('facets').hidden = group !== 'weapon';
    for (const button of get('tabs').children)
      button.setAttribute('aria-pressed', String(button.dataset.group === group));
    const words = normalize(query.value).split(/\s+/).filter(Boolean);
    const pool = group === 'all' ? displayOrder : entries.filter((e) => e.group === group);
    visible = pool.filter((e) => {
      if (
        group === 'weapon' &&
        ((newOnly.checked && !e.isNew) || (mechanic.value && e.style !== mechanic.value))
      )
        return false;
      return words.every((word) => searchText.get(e.key).includes(word));
    });
    get('entries').replaceChildren(...visible.map(makeCard));
    for (const canvas of get('entries').querySelectorAll('canvas')) onScreen.observe(canvas);
    get('empty').hidden = visible.length > 0;
    get('result-count').textContent = '共 ' + visible.length + ' 件藏品';
    get('visible-total').textContent = visible.length + ' 件';
  }
  for (const [id, name] of Object.entries(groups)) {
    const b = element('button', null, name);
    b.dataset.group = id;
    b.append(
      element('small', null, id === 'all' ? entries.length : entries.filter((e) => e.group === id).length),
    );
    b.addEventListener('click', () => {
      group = id;
      changeFilters();
    });
    get('tabs').append(b);
  }
  for (const [id, name] of Object.entries(styles)) mechanic.add(new Option(name, id));
  mechanic.value = Object.hasOwn(styles, params.get('style')) ? params.get('style') : '';
  newOnly.checked = params.get('new') === '1';
  query.value = params.get('q') || '';
  query.addEventListener('input', changeFilters);
  mechanic.addEventListener('change', changeFilters);
  newOnly.addEventListener('change', changeFilters);
  get('clear').onclick = () => {
    group = 'all';
    query.value = '';
    newOnly.checked = false;
    mechanic.value = '';
    changeFilters();
    query.focus();
  };
  get('show-new').onclick = () => {
    group = 'weapon';
    query.value = '';
    mechanic.value = '';
    newOnly.checked = true;
    changeFilters();
    get('collection').scrollIntoView({ block: 'start' });
    get('tabs').querySelector('[data-group="weapon"]').focus({ preventScroll: true });
  };
  function neighbours() {
    return visible.includes(record) ? visible : entries;
  }
  function statGrid(table, rows, baseline = []) {
    const previous = new Map(baseline);
    table.replaceChildren(
      ...rows.map(([name, value, unit = '']) => {
        const pair = element('div'),
          dd = element('dd', null, String(value) + unit);
        const old = previous.get(name);
        if (typeof value === 'number' && typeof old === 'number' && value !== old) {
          const delta = Math.round((value - old) * 100) / 100;
          dd.append(element('small', 'stat-change', (delta > 0 ? '+' : '−') + Math.abs(delta)));
        }
        pair.append(element('dt', null, name), dd);
        return pair;
      }),
    );
  }
  function progressionPanel(e, plate, copy, stats) {
    const weapon = e.group === 'weapon',
      boss = e.group === 'boss';
    const mode = Catalog.modes[Catalog.active.mode],
      canvas = plate.querySelector('canvas');
    const route = weapon ? Evolution.weapons[e.id] : Evolution.mobs[e.skin];
    let rank = e.spawnWave ?? 1,
      difficulty = Catalog.active.difficulty;
    const panel = element('div', 'progress-panel'),
      top = element('div', 'progress-title');
    const note = element('small', 'stat-note');
    top.append(element('b', null, weapon ? '武器等级' : boss ? '测试局 · 第 ' + rank + ' 波登场' : '登场波次'));
    if (!weapon) {
      const select = element('select');
      select.setAttribute('aria-label', '预览难度');
      for (const [id, d] of Object.entries(Catalog.difficulties)) select.add(new Option(d.name, id));
      select.value = difficulty;
      select.onchange = () => {
        difficulty = select.value;
        update();
      };
      top.append(select);
    }
    panel.append(top);
    const buttons = element('div', 'progress-options');
    if (!boss) {
      buttons.setAttribute('role', 'group');
      buttons.setAttribute('aria-label', weapon ? '选择武器等级' : '选择登场波次');
      const count = weapon ? Progression.maxLevel : mode.waves.length;
      for (let i = 1; i <= count; i++) {
        const label = weapon ? 'Lv.' + i : '第 ' + i + ' 波';
        const button = element('button');
        button.setAttribute('aria-label', label);
        button.title = route?.names[i - 1] ?? label;
        const image = element('canvas');
        image.width = image.height = 80;
        image.setAttribute('aria-hidden','true');
        const g = image.getContext('2d');
        if (weapon) g.drawImage(Art.symbolTile(e.id,i),0,0,80,80);
        else Art.portrait(g,Evolution.skin(e.skin,i),80,80);
        button.append(image,element('span',null,label));
        button.dataset.rank = i;
        button.onclick = () => {
          rank = i;
          update();
        };
        buttons.append(button);
      }
      buttons.onkeydown = (event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.stopPropagation();
        event.preventDefault();
        rank = Math.min(count, Math.max(1, rank + (event.key === 'ArrowLeft' ? -1 : 1)));
        update();
        buttons.children[rank - 1].focus();
      };
      panel.append(buttons);
    }
    const finish = element('span', 'record-finish');
    if (!boss) plate.append(finish);
    if (route) panel.append(element('p','lineage-note',route.specialty));
    panel.append(note);
    copy.append(panel);
    function update() {
      for (const b of buttons.children)
        b.setAttribute('aria-pressed', String(Number(b.dataset.rank) === rank));
      if (!boss) {
        canvas.dataset.level = rank;
        finish.textContent = 'Lv.' + rank + ' · ' + (route?.names[rank - 1] ?? e.name);
        if (canvas.isConnected && dialog.open) paint(canvas);
      }
      if (weapon) {
        statGrid(stats, Archive.weaponStats(e.id, rank), rank > 1 ? Archive.weaponStats(e.id, rank - 1) : []);
        note.textContent = rank > 1 ? '武器自身数值 · 标注与上一级的差值' : '武器自身数值';
      } else {
        const rows = Archive.enemyStats(e.id, rank, difficulty);
        if (boss) rows.push(['登场时间', e.time]);
        statGrid(stats, rows, rank > 1 ? Archive.enemyStats(e.id, boss ? 1 : rank - 1, difficulty) : []);
        note.textContent = rank > 1 ? (boss ? '登场强度 · 标注相对首波的差值' : '新登场小怪 · 标注与上一波的差值') : '首波登场数值';
      }
    }
    update();
  }
  function showRecord(e) {
    record = e;
    const body = get('record-body'),
      plate = makePlate(e, true),
      copy = element('div', 'record-copy');
    const title = element('h2', null, e.name);
    title.id = 'record-title';
    copy.append(
      element('div', 'record-eyebrow', groups[e.group] + '  /  ' + e.kind),
      title,
      element('span', 'english', e.english),
      element('p', null, e.description),
    );
    const stats = element('dl', 'stat-list');
    if (!e.storyOnly && ['weapon', 'mob', 'boss'].includes(e.group)) progressionPanel(e, plate, copy, stats);
    else statGrid(stats, e.stats);
    copy.append(stats);
    if (e.group === 'boss') {
      const dossier = BossGuide.forActor(e.id);
      const link = element('a', 'dossier-link', '查看 Boss 图鉴 →');
      link.href = AtlasBossBook.href(dossier.key);
      copy.append(link);
    }
    if (e.related && byKey.has(e.related)) {
      const b = element('button', 'related', e.relation + ' · ' + byKey.get(e.related).name + ' ↗');
      b.onclick = () => open(e.related);
      copy.append(b);
    }
    body.replaceChildren(plate, copy);
    const pool = neighbours(),
      at = pool.indexOf(e);
    get('position').textContent = pad(at + 1) + ' / ' + pad(pool.length);
    get('previous').disabled = at === 0;
    get('next').disabled = at === pool.length - 1;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    paint(plate.querySelector('canvas'));
  }
  function open(key, source = document.activeElement) {
    if (!byKey.has(key)) return;
    const url = new URL(location.href);
    url.hash = key;
    if (!dialog.open) {
      opener = source;
      history.pushState({ atlasDetail: true, atlasFrom: location.hash }, '', url);
    } else history.replaceState(history.state, '', url);
    showRecord(byKey.get(key));
  }
  function navigate() {
    const entry = byKey.get(location.hash.slice(1));
    const route = entry ? history.state?.atlasFrom || '' : location.hash;
    const boss = route === '#bosses' || route.startsWith('#bosses/');
    const view = boss ? 'bosses' : route === '#odds' ? 'odds' : 'collection';
    if (!entry && dialog.open) {
      dialog.close();
      record = null;
      opener?.focus({ preventScroll: true });
      opener = null;
    }
    const previousView = activeView;
    if (view !== previousView) {
      if (previousView === 'collection') catalogueScroll = window.scrollY;
      activeView = view;
      for (const part of catalogueSections) part.hidden = view !== 'collection';
      get('bosses').hidden = !boss;
      get('odds').hidden = view !== 'odds';
      for (const link of pageLinks) {
        if (link.hash === '#' + view) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      AtlasOdds.setActive(view === 'odds');
    }
    const title = boss ? AtlasBossBook.show(route.slice('#bosses/'.length)) + ' · Boss 图鉴' :
      view === 'odds' ? '摇奖赔率' : '';
    document.title = (title ? title + ' · ' : '') + '游园图鉴 · Jackpot Mayhem';
    if (entry) return showRecord(entry);
    if (view !== previousView) {
      if (view === 'collection') {
        if (route === '#collection') get('collection').scrollIntoView();
        else if (previousView) window.scrollTo(0, route === '#top' ? 0 : catalogueScroll);
      } else {
        window.scrollTo(0, 0);
        if (previousView) get(view + '-title').focus({ preventScroll: true });
      }
    }
  }
  function closeRecord() {
    if (history.state?.atlasDetail) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(null, '', url);
    navigate();
  }
  function step(by) {
    const pool = neighbours(),
      target = pool[pool.indexOf(record) + by];
    if (target) open(target.key);
  }
  get('entries').onclick = (evt) => {
    const card = evt.target.closest('.entry');
    if (card && card.tagName !== 'A') open(card.dataset.key);
  };
  get('connections').addEventListener('click', evt => {
    const link = evt.target.closest('a');
    if (!link || evt.button !== 0 || evt.ctrlKey || evt.metaKey || evt.shiftKey || evt.altKey) return;
    const key = link.hash.slice(1);
    if (!byKey.has(key)) return;
    evt.preventDefault();
    open(key, link);
  });
  get('previous').onclick = () => step(-1);
  get('next').onclick = () => step(1);
  get('close-record').onclick = closeRecord;
  dialog.addEventListener('cancel', (evt) => {
    evt.preventDefault();
    closeRecord();
  });
  dialog.addEventListener('click', (evt) => {
    if (evt.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (evt.clientX < r.left || evt.clientX > r.right || evt.clientY < r.top || evt.clientY > r.bottom)
      closeRecord();
  });
  dialog.addEventListener('keydown', (evt) => {
    if (evt.target.tagName === 'SELECT') return;
    if (evt.key === 'ArrowRight' || evt.key === 'ArrowLeft') {
      evt.preventDefault();
      step(evt.key === 'ArrowRight' ? 1 : -1);
    }
  });
  window.addEventListener('hashchange', navigate);
  get('to-top').onclick = (evt) => {
    evt.preventDefault();
    window.scrollTo(0, 0);
  };
  if (params.get('from') === 'game') {
    const back = get('enter-game');
    back.textContent = '← 返回游戏';
    back.title = '返回游戏 [I]';
    back.setAttribute('aria-keyshortcuts', 'I');
    back.onclick = () => {
      window.close();
    };
    document.addEventListener('keydown', e => {
      if (e.code !== 'KeyI' || e.altKey || e.ctrlKey || e.metaKey || e.isComposing ||
          e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      if (!e.repeat) back.click();
    });
  }
  Art.badge(get('brand-mark').getContext('2d'));
  ArchiveArt.cover(get('cover-art'));
  render();
  navigate();
  // Repaint at the new physical size after rotating a phone or resizing a window.
  let lastWidth = window.innerWidth,
    resizeTimer;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      for (const canvas of get('entries').querySelectorAll('canvas')) onScreen.observe(canvas);
      if (dialog.open) paint(dialog.querySelector('canvas'));
    }, 100);
  });
})();
