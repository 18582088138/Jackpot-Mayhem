'use strict';
window.RewardOdds = (() => {
  const weaponIds = Object.keys(Catalog.weapons);
  const buffIds = ['haste', 'range', 'speed', 'power', 'armor'];
  const rateKeys = ['weapon', 'buff', 'heal', 'xp'];
  const unitWeights = ids => Object.fromEntries(ids.map(id => [id, 1]));

  function defaults() {
    return { rates: { weapon: 50, buff: 20, heal: 20, xp: 10 }, weapons: unitWeights(weaponIds), buffs: unitWeights(buffIds) };
  }
  function validate(config) {
    const rates = rateKeys.map(key => config?.rates?.[key]);
    if (!rates.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return '每类奖项概率须为 0 到 100 的数值。';
    if (Math.abs(rates.reduce((sum, n) => sum + n, 0) - 100) > 1e-8) return '四类奖项概率的合计须为 100%。';
    for (const [group, ids, rate, name] of [
      ['weapons', weaponIds, rates[0], '武器'], ['buffs', buffIds, rates[1], '增益'],
    ]) {
      const weights = ids.map(id => config[group]?.[id]);
      if (!weights.every(n => Number.isFinite(n) && n >= 0)) return name + '权重须为非负数。';
      const total = weights.reduce((sum, n) => sum + n, 0);
      if (!Number.isFinite(total)) return name + '权重总和过大。';
      if (group === 'buffs' && rate > 0 && !total) return '请至少启用一个增益。';
    }
    return '';
  }
  function storageKey(mode) {
    if (mode !== 'story' && mode !== 'test') throw Error('请选择正式局或三分钟测试局。');
    return 'jackpot.reward-odds.v1.' + mode;
  }
  function load(mode = 'story') {
    const key = storageKey(mode);
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (!validate(data)) return data;
    } catch {}
    return defaults();
  }
  function save(mode, config) {
    const error = validate(config);
    if (error) throw Error(error);
    localStorage.setItem(storageKey(mode), JSON.stringify(config));
  }
  return { defaults, validate, load, save };
})();
