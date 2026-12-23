'use strict';
(() => {
  const get = id => document.getElementById(id);
  const kinds = { weapon: '武器', buff: '增益', heal: '红心', miss: '未中' };
  const lineNames = ['上排', '中排', '下排', '斜线 ↘', '斜线 ↗'];
  const fields = [];
  const states = {};
  const sampleSize = 10000;
  let mode = 'story';
  let active = false;
  let simulation = null;

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function percent(value) {
    if (!Number.isFinite(value)) return '—';
    if (value > 0 && value < .01) return '<0.01%';
    return Number(value.toFixed(2)) + '%';
  }
  function rowHeading(text) {
    const cell = element('th', text);
    cell.scope = 'row';
    return cell;
  }
  function addField(body, section, key, name) {
    const row = element('tr');
    const title = rowHeading(name);
    const applied = element('td');
    const editor = element('td');
    const input = element('input');
    input.type = 'number';
    input.min = 0;
    input.step = 'any';
    input.required = true;
    input.dataset.section = section;
    input.dataset.key = key;
    input.setAttribute('aria-label', name + (section === 'rates' ? '草稿概率（%）' : '草稿权重'));
    editor.append(input);
    row.append(title, applied, editor);
    let target;
    if (section === 'rates') {
      input.max = 100;
      editor.append(' %');
      const mark = element('span');
      mark.className = 'odds-mark';
      mark.dataset.rateColor = key;
      title.prepend(mark);
    } else {
      target = element('td');
      row.append(target);
    }
    body.append(row);
    fields.push({ section, key, input, applied, target });
  }
  function buildPool(section, title, items) {
    const details = element('details');
    details.className = 'odds-pool';
    const summary = element('summary', title + ' · ' + items.length + ' 项');
    const info = element('p', section === 'weapons'
      ? '单线目标按完整武器池计算。实战会按背包中可装备或可升级的武器重新分配权重。'
      : '单线目标 = 增益概率 × 该项在池内的权重占比。');
    const table = element('table');
    table.className = 'odds-table';
    const header = table.createTHead().insertRow();
    for (const label of ['奖项', '生效权重', '草稿权重', '单线目标']) {
      const th = element('th', label);
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    for (const [id, name] of items) addField(body, section, id, name);
    details.append(summary, info, table);
    get('odds-pools').append(details);
  }
  function buildFields() {
    for (const [key, name] of Object.entries(kinds)) {
      addField(get('odds-rates'), 'rates', key, name);
      const segment = element('span');
      segment.dataset.rateColor = key;
      get('odds-bar').append(segment);
    }
    buildPool('weapons', '武器权重', Object.entries(Catalog.weapons)
      .sort(([, a], [, b]) => a.number - b.number)
      .map(([id, w]) => [id, w.name]));
    buildPool('buffs', '增益权重', Object.entries(SlotOdds.buffs).map(([id, b]) => [id, b.name]));
  }
  function isDirty() {
    const { saved, draft } = states[mode];
    return fields.some(({ section, key }) => saved[section][key] !== draft[section][key]);
  }
  function syncInputs() {
    const { draft } = states[mode];
    for (const { section, key, input } of fields) {
      const number = draft[section][key];
      input.value = Number.isFinite(number) ? number : '';
    }
  }
  function sum(values) {
    return Object.values(values).reduce((a, b) => a + b, 0);
  }
  function update(message = '') {
    const { draft, saved } = states[mode];
    const error = SlotOdds.validate(draft);
    const total = sum(draft.rates);
    const weightTotals = { weapons: sum(draft.weapons), buffs: sum(draft.buffs) };
    for (const { section, key, applied, target } of fields) {
      if (section === 'rates') {
        applied.textContent = percent(saved.rates[key]);
      } else {
        applied.textContent = saved[section][key];
        const rate = draft.rates[section === 'weapons' ? 'weapon' : 'buff'];
        const weight = draft[section][key];
        target.textContent = error ? '—' : percent(weightTotals[section] ? rate * (weight / weightTotals[section]) : 0);
      }
    }
    for (const segment of get('odds-bar').children) {
      const rate = draft.rates[segment.dataset.rateColor];
      segment.style.width = Math.max(0, Number.isFinite(rate) ? rate : 0) + '%';
    }
    const difference = 100 - total;
    const gap = Number.isFinite(total) && Math.abs(difference) > 1e-8
      ? (difference > 0 ? '，还差 ' : '，超出 ') + percent(Math.abs(difference)) : '';
    const totalOutput = get('odds-total');
    totalOutput.textContent = '草稿合计 ' + percent(total) + gap;
    totalOutput.dataset.invalid = String(Boolean(error));
    get('odds-status').textContent = error || message || (isDirty() ? '草稿尚未应用。' : '当前配置已生效。');
    get('odds-apply').disabled = Boolean(error) || !isDirty();
    get('odds-simulate').disabled = Boolean(error) || Boolean(simulation);
    const lab = get('odds-lab');
    lab.setAttribute('aria-disabled', String(Boolean(error)));
    lab.title = error || (mode === 'story' ? '在新标签页用当前草稿与所选线数试摇' : '用测试局草稿试摇，按实战开放上排');
    if (error) lab.removeAttribute('href');
    else {
      const options = new URLSearchParams({
        model: 'live', mode, sevens: mode === 'story' ? get('odds-sevens').value : 0, config: JSON.stringify(draft),
      });
      lab.href = 'slot-lab.html#' + options;
    }
  }
  function clearSimulation() {
    if (simulation) cancelAnimationFrame(simulation.frame);
    simulation = null;
    get('odds-sim-results').hidden = true;
    get('odds-sim-status').textContent = '';
  }
  function selectMode(next) {
    clearSimulation();
    mode = next;
    const saved = SlotOdds.load(mode);
    if (!states[mode] || !isDirty()) states[mode] = { saved, draft: structuredClone(saved) };
    else states[mode].saved = saved;
    for (const button of document.querySelectorAll('[data-odds-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.oddsMode === mode));
    }
    get('odds-sim-note').textContent = mode === 'test'
      ? '测试局试机台和实战都使用上排。批量模拟可比较测试奖池在不同开线数下的表现。'
      : '以草稿参数模拟完整盘面，观察各条线的实际命中率。';
    syncInputs();
    update();
  }
  function refreshSaved() {
    if (!active) return;
    const saved = SlotOdds.load(mode);
    if (fields.every(({ section, key }) => states[mode].saved[section][key] === saved[section][key])) return;
    const dirty = isDirty();
    states[mode].saved = saved;
    if (!dirty) {
      clearSimulation();
      states[mode].draft = structuredClone(saved);
      syncInputs();
    }
    update(dirty ? '生效配置已更新，你的草稿仍可编辑。' : '已载入最新生效配置。');
  }
  function showResults(job) {
    const { counts, ids, wins, hitCounts } = job;
    get('odds-blank-rate').textContent = percent(hitCounts[0] * 100 / sampleSize);
    get('odds-mean-lines').textContent = (wins / sampleSize).toFixed(2);
    const { rates } = states[mode].draft;
    const target = element('tr');
    target.append(rowHeading('草稿目标'), ...Object.keys(kinds).map(key => element('td', percent(rates[key]))));
    const rows = ids.map(id => {
      const row = element('tr');
      row.append(rowHeading(lineNames[id]), ...Object.keys(kinds).map(key =>
        element('td', percent(100 * counts[id][key] / sampleSize))));
      return row;
    });
    get('odds-measured').replaceChildren(target, ...rows);
    const distribution = get('odds-hit-distribution');
    distribution.replaceChildren();
    for (const [hits, count] of hitCounts.entries()) {
      const label = element('dt', hits === 0 ? '0 线 · 全空' : hits + ' 线');
      const rate = 100 * count / sampleSize;
      const value = element('dd');
      value.title = count.toLocaleString('zh-CN') + ' 次 / 10,000 次';
      const track = element('span');
      track.className = 'track';
      track.setAttribute('aria-hidden', 'true');
      const bar = element('span');
      bar.style.width = rate + '%';
      track.append(bar);
      value.append(track, percent(rate));
      distribution.append(label, value);
    }
    get('odds-sim-results').hidden = false;
  }
  function simulate() {
    const config = states[mode].draft;
    if (simulation || SlotOdds.validate(config)) return;
    const sevens = Number(get('odds-sevens').value);
    const ids = SlotOdds.enabledLines(sevens);
    const counts = Object.fromEntries(ids.map(id => [id, { weapon: 0, buff: 0, heal: 0, miss: 0 }]));
    const job = { counts, ids, drawn: 0, wins: 0, hitCounts: Array(ids.length + 1).fill(0), frame: 0 };
    simulation = job;
    get('odds-simulate').disabled = true;
    get('odds-sim-results').hidden = true;
    get('odds-sim-status').textContent = '正在模拟 10,000 次摇奖…';
    function batch() {
      const until = performance.now() + 12;
      do {
        const { board, winningLines } = SlotOdds.sample(config, sevens);
        job.drawn++;
        job.wins += winningLines.length;
        job.hitCounts[winningLines.length]++;
        for (const id of ids) {
          const key = winningLines.includes(id) ? SlotOdds.kind(board[SlotOdds.lines[id][0]]) : 'miss';
          counts[id][key]++;
        }
      } while (job.drawn < sampleSize && performance.now() < until);
      if (job.drawn < sampleSize) {
        job.frame = requestAnimationFrame(batch);
      } else {
        simulation = null;
        showResults(job);
        get('odds-sim-status').textContent = '已模拟 10,000 次摇奖，共判定 ' + (sampleSize * ids.length).toLocaleString('zh-CN') + ' 条线。';
        update();
      }
    }
    job.frame = requestAnimationFrame(batch);
  }

  function navigate() {
    const show = location.hash === '#odds';
    if (show === active) return;
    active = show;
    get('odds').hidden = !show;
    for (const section of document.querySelectorAll('main > .cover, main > .night-guide, #collection')) section.hidden = show;
    const link = get('odds-link');
    link.href = show ? '#collection' : '#odds';
    link.textContent = show ? '馆藏目录' : '摇奖赔率';
    document.title = (show ? '摇奖赔率 · ' : '') + '游园图鉴 · Jackpot Mayhem';
    if (show) {
      if (!fields.length) buildFields();
      selectMode(mode);
      window.scrollTo(0, 0);
      get('odds-title').focus({ preventScroll: true });
    } else {
      clearSimulation();
      if (location.hash === '#collection') get('collection').scrollIntoView();
    }
  }
  get('odds').addEventListener('input', event => {
    const { section, key } = event.target.dataset;
    if (!section) return;
    states[mode].draft[section][key] = event.target.valueAsNumber;
    clearSimulation();
    update();
  });
  for (const button of document.querySelectorAll('[data-odds-mode]')) {
    button.onclick = () => { if (mode !== button.dataset.oddsMode) selectMode(button.dataset.oddsMode); };
  }
  get('odds-apply').onclick = () => {
    const state = states[mode];
    try {
      SlotOdds.save(mode, state.draft);
      state.saved = structuredClone(state.draft);
      update('已保存到本机，下一次摇奖生效。');
    } catch (error) {
      update('保存失败：' + error.message);
    }
  };
  get('odds-reset').onclick = () => {
    clearSimulation();
    states[mode].draft = SlotOdds.defaults(mode);
    syncInputs();
    update(isDirty() ? '已将默认值填入草稿，点击「应用到游戏」保存。' : '当前已使用默认值。');
  };
  get('odds-sevens').onchange = () => { clearSimulation(); update(); };
  get('odds-simulate').onclick = simulate;
  window.addEventListener('hashchange', navigate);
  window.addEventListener('focus', refreshSaved);
  window.addEventListener('storage', refreshSaved);
  navigate();
})();
