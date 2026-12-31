'use strict';
window.SlotOdds = (() => {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2]];
  const openingOrder = [0, 2, 1, 3, 4];
  const buffs = {
    haste: { name: '攻速加成', detail: '攻速倍率 +10 个百分点' },
    range: { name: '攻击范围加成', detail: '武器攻击范围 +12' },
    speed: { name: '移速加成', detail: '移动速度 +12' },
    power: { name: '攻击加成', detail: '基础攻击倍率 +20 个百分点' },
    armor: { name: '防御加成', detail: '每次受伤减免 +1' },
  };
  const weaponIds = Object.keys(Catalog.weapons);
  const buffIds = Object.keys(buffs);
  const symbols = [...weaponIds, 'heart', ...buffIds.map(id => 'buff:' + id)];
  const pick = (items, random) => items[Math.floor(random() * items.length)];
  const enabledLines = sevens => openingOrder.slice(0, [1, 2, 3, 5][sevens]);
  const kind = symbol => symbol === 'heart' ? 'heal' : symbol.startsWith('buff:') ? 'buff' : 'weapon';
  const uniform = ids => Object.fromEntries(ids.map(id => [id, 1]));
  function defaults() {
    return { rates: { weapon: 50, buff: 20, heal: 20, miss: 10 },
      weapons: uniform(weaponIds), buffs: uniform(buffIds) };
  }
  function validate(config) {
    const rates = ['weapon', 'buff', 'heal', 'miss'].map(key => config?.rates?.[key]);
    if (!rates.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return '每项概率应为 0 到 100 的数值。';
    if (Math.abs(rates.reduce((sum, n) => sum + n, 0) - 100) > 1e-8) return '四类概率的合计须为 100%。';
    for (const [group, ids, rate, label] of [
      ['weapons', weaponIds, rates[0], '武器'], ['buffs', buffIds, rates[1], 'Buff'],
    ]) {
      const weights = ids.map(id => config[group]?.[id]);
      if (!weights.every(n => Number.isFinite(n) && n >= 0)) return label + '权重应为非负数。';
      const total = weights.reduce((sum, n) => sum + n, 0);
      if (!Number.isFinite(total)) return label + '权重总和过大。';
      if (rate > 0 && !total) return '请至少启用一个' + label + '。';
    }
    return '';
  }
  function storageKey(mode) {
    if (mode !== 'story' && mode !== 'test') throw Error('请选择正式局或测试局。');
    return 'jackpot.slot-odds.v1.' + mode;
  }
  // Older saves can miss weapons or buffs added later. Fill such gaps from the
  // defaults instead of discarding the whole save, and surface a one-line notice.
  function loadWithNotice(mode) {
    const key = storageKey(mode);
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {}
    if (!saved || typeof saved !== 'object') return [defaults(), ''];
    const base = defaults();
    const repaired = { rates: {}, weapons: {}, buffs: {} };
    let changed = false;
    for (const key2 of ['weapon', 'buff', 'heal', 'miss']) {
      const rate = saved.rates?.[key2];
      if (Number.isFinite(rate) && rate >= 0 && rate <= 100) repaired.rates[key2] = rate;
      else { repaired.rates[key2] = base.rates[key2]; changed = true; }
    }
    for (const [group, ids] of [['weapons', weaponIds], ['buffs', buffIds]]) {
      for (const id of ids) {
        const weight = saved[group]?.[id];
        if (Number.isFinite(weight) && weight >= 0) repaired[group][id] = weight;
        else { repaired[group][id] = base[group][id]; changed = true; }
      }
    }
    if (validate(repaired)) return [defaults(), '本机保存的赔率无法使用，已恢复默认值。'];
    return [repaired, changed ? '本机保存的赔率缺少新内容，已按默认补齐缺失项。' : ''];
  }
  function load(mode) {
    return loadWithNotice(mode)[0];
  }
  function save(mode, config) {
    const error = validate(config);
    if (error) throw Error(error);
    localStorage.setItem(storageKey(mode), JSON.stringify(config));
  }
  function weighted(ids, weights, random) {
    const total = ids.reduce((sum, id) => sum + weights[id], 0);
    if (!total) return null;
    let roll = random() * total;
    for (const id of ids) {
      roll -= weights[id];
      if (roll < 0) return id;
    }
    return ids.findLast(id => weights[id] > 0);
  }
  function prizeSymbol(config, eligible, random) {
    const { rates } = config;
    const roll = random() * (rates.weapon + rates.buff + rates.heal);
    if (roll < rates.weapon) {
      // A full rack still rolls the configured weapon. Settlement identifies its overflow reward.
      return weighted(eligible, config.weapons, random) || weighted(weaponIds, config.weapons, random);
    }
    if (roll < rates.weapon + rates.buff) return 'buff:' + weighted(buffIds, config.buffs, random);
    return 'heart';
  }
  function judge(board, sevens) {
    return enabledLines(sevens).filter(id => {
      const [a, b, c] = lines[id];
      return board[a] === board[b] && board[b] === board[c];
    });
  }

  // In each partition every line occurs in ONE missing group. Removing a random group
  // gives every line a 2/3 chance, and leaves a free cell on every losing line even
  // if every prize in the entire pool is the same symbol.
  const missingGroups = [
    [[0], [2], [1, 3, 4]],
    [[1], [0, 3], [2, 4]],
    [[1], [0, 4], [2, 3]],
  ];
  function chooseWins(active, miss, random) {
    const hits = active.filter(() => random() >= miss / 100);
    if (active.length < 5 || hits.length < 3 || hits.length === 5) return hits;
    // Three/four independent requests can contradict each other at the shared cells.
    // Preserve their conditional marginal (3/5 or 4/5) with realizable boards.
    // Empty boards retain exactly the probability (miss/100)^active.length.
    if (hits.length === 4 && random() < 0.4) return active;
    if (hits.length === 3 && random() < 0.25) {
      const first = pick(active, random);
      const second = pick(active.filter(id => id !== first), random);
      return active.filter(id => id === first || id === second);
    }
    const missing = pick(pick(missingGroups, random), random);
    return active.filter(id => !missing.includes(id));
  }
  function buildBoard(config, sevens, hits, random, eligible) {
    const activeLines = enabledLines(sevens);
    const board = new Array(9);
    // Lines touching at a cell share a prize; disjoint groups can pay different prizes.
    let groups = [];
    for (const id of hits) {
      const cells = new Set(lines[id]);
      const separate = [];
      for (const group of groups) {
        if (lines[id].some(cell => group.has(cell))) group.forEach(cell => cells.add(cell));
        else separate.push(group);
      }
      groups = [...separate, cells];
    }
    for (const cells of groups) {
      const symbol = prizeSymbol(config, eligible, random);
      cells.forEach(cell => board[cell] = symbol);
    }
    for (let cell = 0; cell < board.length; cell++) {
      if (board[cell]) continue;
      const taken = new Set();
      for (const id of activeLines) {
        if (lines[id].includes(cell)) lines[id].forEach(neighbour => taken.add(board[neighbour]));
      }
      board[cell] = pick(symbols.filter(symbol => !taken.has(symbol)), random);
    }
    return { board, sevens, openRows: Math.min(3, 1 + sevens), activeLines, winningLines: judge(board, sevens) };
  }
  function sample(config, sevens, random = Math.random, eligible = weaponIds) {
    return buildBoard(config, sevens, chooseWins(enabledLines(sevens), config.rates.miss, random), random, eligible);
  }
  function preview(config, sevens, count, random = Math.random, eligible = weaponIds) {
    const active = enabledLines(sevens);
    if (!Number.isInteger(count) || count < 0 || count > active.length) throw RangeError('指定中奖线数超出当前开线数。');
    // At most 32 subsets. Keep only layouts where each losing line has a free
    // cell, so the preview also works with a single enabled prize symbol.
    const layouts = [];
    for (let mask = 0; mask < 2 ** active.length; mask++) {
      const hits = active.filter((id, i) => mask & (1 << i));
      if (hits.length !== count) continue;
      const occupied = new Set(hits.flatMap(id => lines[id]));
      if (active.every(id => hits.includes(id) || lines[id].some(cell => !occupied.has(cell)))) layouts.push(hits);
    }
    // When a user explicitly previews a win on an all-miss configuration, show hearts.
    const odds = count && config.rates.miss === 100 ? { ...config, rates: { weapon: 0, buff: 0, heal: 100, miss: 0 } } : config;
    return buildBoard(odds, sevens, pick(layouts, random), random, eligible);
  }
  return { lines, buffs, defaults, load, loadWithNotice, save, validate, enabledLines, judge, kind, sample, preview };
})();
