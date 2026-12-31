'use strict';
window.AtlasOdds = (() => {
  const get = id => document.getElementById(id);
  const kinds = { weapon: '武器宝箱', buff: '增益', heal: '红心', xp: '经验' };
  const lineNames = ['上排', '中排', '下排'];
  const primary = Catalog.characters[Catalog.active.character].weapon;
  const preview = { weapons: { [primary]: 1 } };
  const fields = [];
  const states = {};
  const sampleSize = 10000;
  let mode = 'story';
  let active = false;
  let simulation = null;
  let storySevens = '0';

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
    let target, observed;
    if (section === 'rates') {
      input.max = 100;
      editor.append(' %');
      const mark = element('span');
      mark.className = 'odds-mark';
      mark.dataset.rateColor = key;
      title.prepend(mark);
    } else if (section === 'weapons') {
      const cell = element('td');
      const levels = element('select');
      levels.dataset.weapon = key;
      levels.setAttribute('aria-label', name + '预览等级');
      for (let rank = key === primary ? 1 : 0; rank <= 6; rank++) {
        levels.add(new Option(rank ? 'Lv.' + rank : '未装备', rank));
      }
      cell.append(levels);
      target = element('td');
      observed = element('td', '—');
      row.append(cell, target, observed);
    } else {
      target = element('td');
      row.append(target);
    }
    body.append(row);
    fields.push({ section, key, input, applied, target, observed });
  }
  function buildPool(section, title, items) {
    const details = element('details');
    details.className = 'odds-pool';
    const summary = element('summary', title + ' · ' + items.length + ' 项');
    const info = element('p', section === 'weapons'
      ? '每箱最多选出三件不同武器。候选权重为基础权重加当前等级，零权重和满级武器跳过。可改预览等级后模拟，查看该武器在已发宝箱中出现的比例。'
      : '单线目标 = 增益概率 × 该项在池内的权重占比。');
    const table = element('table');
    table.className = 'odds-table';
    const header = table.createTHead().insertRow();
    const headings = section === 'weapons'
      ? ['武器', '生效权重', '草稿权重', '预览等级', '候选权重', '实测入箱率']
      : ['奖项', '生效权重', '草稿权重', '单线目标'];
    for (const label of headings) {
      const th = element('th', label);
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    for (const [id, name] of items) addField(body, section, id, name);
    const scroller = element('div');
    scroller.className = 'odds-pool-scroll';
    scroller.append(table);
    details.append(summary, info, scroller);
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
    const error = RewardOdds.validate(draft);
    const total = sum(draft.rates);
    const buffWeight = sum(draft.buffs);
    const weaponWeights = error ? {} : RewardStrategy.weaponWeights(preview, draft);
    for (const { section, key, applied, target } of fields) {
      if (section === 'rates') {
        applied.textContent = percent(saved.rates[key]);
      } else {
        applied.textContent = saved[section][key];
        if (section === 'weapons') target.textContent = error ? '—' : String(weaponWeights[key] || 0);
        else target.textContent = error ? '—' : percent(buffWeight ? draft.rates.buff * draft.buffs[key] / buffWeight : 0);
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
    get('odds-status').textContent = error || message || (isDirty() ? '草稿尚未应用。' : states[mode].notice || '当前配置已生效。');
    get('odds-apply').disabled = Boolean(error) || (!isDirty() && !states[mode].notice);
    get('odds-simulate').disabled = Boolean(error) || Boolean(simulation);
    const lab = get('odds-lab');
    lab.setAttribute('aria-disabled', String(Boolean(error)));
    lab.title = error || '在新标签页用当前奖池草稿试摇';
    if (error) lab.removeAttribute('href');
    else {
      const options = new URLSearchParams({
        mode, sevens: get('odds-sevens').value, config: JSON.stringify(draft),
      });
      lab.href = 'slot-lab.html#' + options;
    }
  }
  function clearSimulation() {
    if (simulation) cancelAnimationFrame(simulation.frame);
    simulation = null;
    get('odds-sim-results').hidden = true;
    get('odds-sim-status').textContent = '';
    for (const { observed } of fields) if (observed) observed.textContent = '—';
  }
  function selectMode(next) {
    clearSimulation();
    mode = next;
    const [saved, notice] = RewardOdds.loadWithNotice(mode);
    if (!states[mode] || !isDirty()) states[mode] = { saved, draft: structuredClone(saved), notice };
    else Object.assign(states[mode], { saved, notice });
    for (const button of document.querySelectorAll('[data-odds-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.oddsMode === mode));
    }
    get('odds-sevens').disabled = mode === 'test';
    get('odds-sevens').value = mode === 'test' ? '0' : storySevens;
    get('odds-sim-note').textContent = mode === 'test'
      ? '三分钟测试局固定一条上排。模拟固定武器预览等级，逐箱抽候选，计入无候选转经验。'
      : '选好开线数后模拟。武器预览等级固定，每个宝箱都重新抽候选，计入无候选转经验。';
    syncInputs();
    update();
  }
  function refreshSaved() {
    if (!active) return;
    const [saved, notice] = RewardOdds.loadWithNotice(mode);
    if (notice === states[mode].notice && fields.every(({ section, key }) => states[mode].saved[section][key] === saved[section][key])) return;
    const dirty = isDirty();
    Object.assign(states[mode], { saved, notice });
    if (!dirty) {
      clearSimulation();
      states[mode].draft = structuredClone(saved);
      syncInputs();
    }
    update(dirty ? '生效配置已更新，你的草稿仍可编辑。' : notice || '已载入最新生效配置。');
  }
  function showResults(job) {
    const { counts, ids, chests, conversions, chestCounts, candidates } = job;
    get('odds-chest-count').textContent = chests.toLocaleString('zh-CN');
    get('odds-converted').textContent = conversions.toLocaleString('zh-CN');
    for (const { key, observed } of fields) {
      if (observed) observed.textContent = chests ? percent((candidates[key] || 0) * 100 / chests) : '—';
    }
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
    for (const [boxes, count] of chestCounts.entries()) {
      const label = element('dt', boxes + ' 箱');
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
    if (simulation || RewardOdds.validate(config)) return;
    const sevens = Number(get('odds-sevens').value);
    const ids = RewardStrategy.enabledLines(sevens);
    const counts = Object.fromEntries(ids.map(id => [id, { weapon: 0, buff: 0, heal: 0, xp: 0 }]));
    const job = { counts, ids, drawn: 0, chests: 0, conversions: 0, candidates: {},
      chestCounts: Array(ids.length + 1).fill(0), frame: 0 };
    simulation = job;
    get('odds-simulate').disabled = true;
    get('odds-sim-results').hidden = true;
    get('odds-sim-status').textContent = '正在模拟 10,000 次摇奖…';
    function batch() {
      const until = performance.now() + 12;
      do {
        let chests = 0;
        job.drawn++;
        for (const id of ids) {
          let kind = RewardStrategy.sampleKind(config);
          if (kind === 'weapon') {
            const choices = RewardStrategy.weaponChoices(preview, config);
            if (choices.length) {
              chests++;
              for (const key of choices) job.candidates[key] = (job.candidates[key] || 0) + 1;
            } else {
              kind = 'xp';
              job.conversions++;
            }
          }
          counts[id][kind]++;
        }
        job.chests += chests;
        job.chestCounts[chests]++;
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

  function setActive(show) {
    if (show === active) return;
    active = show;
    if (show) {
      if (!fields.length) buildFields();
      selectMode(mode);
    } else clearSimulation();
  }
  get('odds').addEventListener('input', event => {
    const { section, key } = event.target.dataset;
    if (!section) return;
    states[mode].draft[section][key] = event.target.valueAsNumber;
    clearSimulation();
    update();
  });
  get('odds-pools').addEventListener('change', event => {
    const key = event.target.dataset.weapon;
    if (!key) return;
    const level = Number(event.target.value);
    if (level && !preview.weapons[key] && Object.keys(preview.weapons).length >= 9) {
      event.target.value = 0;
      update('预览装备已满 9 件，先将一件副武器设为未装备。');
      return;
    }
    if (level) preview.weapons[key] = level;
    else delete preview.weapons[key];
    clearSimulation();
    update();
  });
  for (const button of document.querySelectorAll('[data-odds-mode]')) {
    button.onclick = () => { if (mode !== button.dataset.oddsMode) selectMode(button.dataset.oddsMode); };
  }
  get('odds-apply').onclick = () => {
    const state = states[mode];
    try {
      RewardOdds.save(mode, state.draft);
      state.saved = structuredClone(state.draft);
      state.notice = '';
      update('已保存' + (mode === 'story' ? '正式局' : '三分钟测试局') + '赔率到本机，下一次摇奖生效。');
    } catch (error) {
      update('保存失败：' + error.message);
    }
  };
  get('odds-reset').onclick = () => {
    clearSimulation();
    states[mode].draft = RewardOdds.defaults();
    syncInputs();
    update(isDirty() ? '已将默认值填入草稿，点击「应用到游戏」保存。' : '当前已使用默认值。');
  };
  get('odds-sevens').onchange = () => {
    if (mode === 'story') storySevens = get('odds-sevens').value;
    clearSimulation();
    update();
  };
  get('odds-simulate').onclick = simulate;
  get('odds-scope').textContent = RewardOdds.storageScope();
  window.addEventListener('focus', refreshSaved);
  window.addEventListener('storage', refreshSaved);
  return { setActive };
})();
