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
    if (config?.rates && Object.hasOwn(config.rates, 'miss')) return '此草稿使用旧版未中奖项，请改用当前四类奖池。';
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
  function complete(saved) {
    const config = defaults();
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) ||
        !Object.keys(config).some(group => Object.hasOwn(saved, group))) return null;
    // Only the current reward schema is compatible. The retired miss category
    // had a different payout and must never supply an experience probability.
    if (saved.rates && Object.hasOwn(saved.rates, 'miss')) return null;
    let missing = false;
    for (const [group, values] of Object.entries(config)) {
      const overrides = saved[group];
      if (overrides !== undefined && (!overrides || typeof overrides !== 'object' || Array.isArray(overrides))) return null;
      for (const id of Object.keys(values)) {
        if (overrides && Object.hasOwn(overrides, id)) values[id] = overrides[id];
        else missing = true;
      }
    }
    return validate(config) ? null : { config, missing };
  }
  function loadWithNotice(mode = 'story') {
    const key = storageKey(mode);
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return [defaults(), ''];
      const restored = complete(JSON.parse(raw));
      if (restored) return [restored.config, restored.missing ? '本机奖池配置缺少的项目已按默认值补齐。' : ''];
    } catch {}
    return [defaults(), '本机奖池配置无法使用，已载入默认值。'];
  }
  function load(mode = 'story') {
    return loadWithNotice(mode)[0];
  }
  function storageScope() {
    return location.protocol === 'file:'
      ? '离线双击时，浏览器可能按文件分别保存赔率。要让游戏、图鉴和试机台共用设置，请从同一地址 http://127.0.0.1:5173 进入。图鉴草稿链接也可用于单独试摇。'
      : '当前保存地址为 ' + location.origin + '。游戏和调参工具需使用相同的协议、主机和端口才能共用赔率。';
  }
  function save(mode, config) {
    const error = validate(config);
    if (error) throw Error(error);
    localStorage.setItem(storageKey(mode), JSON.stringify(config));
  }
  return { defaults, validate, complete, loadWithNotice, load, save, storageScope, storageKey };
})();
