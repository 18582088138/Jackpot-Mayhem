'use strict';
window.AtlasBossBook = (() => {
  const { pages, sections } = BossGuide;
  const get = id => document.getElementById(id);
  const href = key => '#bosses/' + key;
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
    const tab = link(href(roster[0].key), title);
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
      const row = link(href(page.key), '');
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
  let lastPage;
  function show(key) {
    const page = pages.get(key) || first;
    if (lastPage === page) return page.name;
    if (lastPage?.section !== page.section) rebuildCast(page.section);
    lastPage = page;
    const cardKey = page.listed ? page.key : page.other;
    get('boss-picker').value = cardKey;
    for (const tab of get('sections').children) current(tab, tab.dataset.section === page.section);
    for (const row of get('cast').children) current(row, row.dataset.key === cardKey);
    get('place').textContent = page.place;
    get('boss-name').textContent = page.name;
    get('intro').textContent = page.intro;
    portrait(get('boss-portrait'), page.skin);
    get('boss-portrait').setAttribute('aria-label', page.name + '立绘');
    const forms = get('forms');
    const focusedForm = forms.contains(document.activeElement);
    forms.hidden = !page.other;
    forms.replaceChildren();
    if (page.other) {
      for (const key of [cardKey, pages.get(cardKey).other]) {
        const a = link(href(key), pages.get(key).form);
        current(a, key === page.key);
        forms.append(a);
      }
      if (focusedForm) forms.querySelector('[aria-current]').focus({ preventScroll: true });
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
    for (const [title, key] of page.links) connections.append(link('#' + key, title + ' →'));
    for (const other of pages.values()) {
      if (other.id === page.id && other.section !== page.section)
        connections.append(link(href(other.key), sections[other.section] + '场次 →'));
    }
    return page.name;
  }
  get('boss-picker').onchange = e => { location.hash = href(e.target.value); };
  return { href, show };
})();
