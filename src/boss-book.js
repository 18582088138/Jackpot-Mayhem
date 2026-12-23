'use strict';
(() => {
  const { pages, sections } = BossGuide;
  const fromGame = new URLSearchParams(location.search).get('from') === 'game';
  const atlas = fromGame ? 'atlas.html?from=game' : 'atlas.html';
  document.querySelector('.book-back').href = atlas + (fromGame ? '&' : '?') + 'group=boss';
  document.querySelector('.brand').href = atlas;
  const get = id => document.getElementById(id);
  function link(href, text) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    return a;
  }
  function routes(section) {
    return [...pages.values()].filter(page => page.section === section && page.listed);
  }
  function portrait(canvas, skin) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    Art.portrait(ctx, skin, canvas.width, canvas.height);
  }
  const first = routes('venue')[0];
  for (const [id, title] of Object.entries(sections)) {
    const roster = routes(id);
    const tab = link('#' + roster[0].key, title);
    tab.dataset.section = id;
    const count = document.createElement('small');
    count.textContent = roster.length;
    tab.append(count);
    get('sections').append(tab);
  }
  function rebuildCast(section) {
    get('cast').replaceChildren();
    get('boss-picker').replaceChildren();
    for (const page of routes(section)) {
      const row = link('#' + page.key, '');
      row.dataset.key = page.key;
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 90;
      canvas.setAttribute('aria-hidden', 'true');
      portrait(canvas, page.skin);
      const copy = document.createElement('span'), name = document.createElement('b'), place = document.createElement('small');
      name.textContent = page.name;
      place.textContent = page.place;
      copy.append(name, place);
      row.append(canvas, copy);
      get('cast').append(row);
      get('boss-picker').add(new Option(page.name, page.key));
    }
  }
  function current(el, isCurrent) {
    if (isCurrent) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  }
  let lastSection;
  function show() {
    const page = pages.get(location.hash.slice(1)) || first;
    if (lastSection !== page.section) rebuildCast(page.section);
    lastSection = page.section;
    const cardKey = page.listed ? page.key : page.other;
    get('boss-picker').value = cardKey;
    for (const tab of get('sections').children) current(tab, tab.dataset.section === page.section);
    for (const row of get('cast').children) current(row, row.dataset.key === cardKey);
    get('place').textContent = page.place;
    get('boss-name').textContent = page.name;
    document.title = page.name + ' · Boss 图鉴 · 头奖狂潮';
    get('intro').textContent = page.intro;
    portrait(get('boss-portrait'), page.skin);
    get('boss-portrait').setAttribute('aria-label', page.name + '立绘');
    const forms = get('forms');
    forms.hidden = !page.other;
    forms.replaceChildren();
    if (page.other) {
      for (const key of [cardKey, pages.get(cardKey).other]) {
        const a = link('#' + key, pages.get(key).form);
        current(a, key === page.key);
        forms.append(a);
      }
    }
    get('encounter').textContent = page.encounter;
    get('reward').textContent = page.reward;
    get('moves').replaceChildren();
    for (const [title, text] of page.moves) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = title;
      dd.textContent = text;
      get('moves').append(dt, dd);
    }
    const connections = get('connections');
    connections.replaceChildren();
    for (const [title, key] of page.links) connections.append(link(atlas + '#' + key, title + ' ↗'));
    for (const other of pages.values()) {
      if (other.id === page.id && other.section !== page.section)
        connections.append(link('#' + other.key, sections[other.section] + '场次 →'));
    }
  }
  get('boss-picker').onchange = e => { location.hash = e.target.value; };
  window.addEventListener('hashchange', show);
  if (fromGame) document.addEventListener('keydown', e => {
    if (e.code === 'KeyI' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && e.target.tagName !== 'SELECT') {
      e.preventDefault();
      window.close();
    }
  });
  Art.badge(get('brand-mark').getContext('2d'));
  show();
})();
