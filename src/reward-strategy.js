'use strict';
window.RewardStrategy = (() => {
  const maxWeapons = 9, maxBuffLevel = 5;
  const weaponIds = Object.keys(Catalog.weapons);
  const buffIds = Object.keys(SlotOdds.buffs);
  const kinds = ['weapon', 'buff', 'heal', 'xp'];
  const weaponSeconds = level => level * 30;
  const buffSeconds = level => level * 10;
  const sevens = state => Math.max(0, Math.min(3, state.story?.sevens ?? state.rewardStrategy?.sevens ?? 0));
  const enabledLines = count => [0, 2, 1].slice(0, Math.min(3, count + 1));
  const cost = state => 1 + sevens(state);
  function coinChance(state) {
    const mode = Catalog.modes[Catalog.active.mode];
    return Math.min(1, mode.coinChance + sevens(state) * mode.coinChancePerSeven + (state.player.bonus?.coinChance ?? 0));
  }

  function init(state) {
    const strategy = state.rewardStrategy ??= {};
    strategy.primary ??= Catalog.characters[Catalog.active.character].weapon;
    state.weapons[strategy.primary] ||= 1;
    state.cooldowns ??= {};
    if (!strategy.weaponTimers) {
      strategy.weaponTimers = {};
      for (const [id, level] of Object.entries(state.weapons)) {
        if (id !== strategy.primary) strategy.weaponTimers[id] = weaponSeconds(level);
      }
    }
    strategy.weaponMultipliers ??= {};
    strategy.buffs ??= {};
    strategy.pending ??= [];
    strategy.sevens ??= 0;
    return strategy;
  }
  function weighted(ids, weights, random) {
    // Scaling by the largest weight also handles very large finite tuning values.
    let largest = 0;
    for (const id of ids) largest = Math.max(largest, weights[id]);
    if (!largest) return null;
    let total = 0;
    for (const id of ids) total += weights[id] / largest;
    let threshold = random() * total;
    for (const id of ids) {
      threshold -= weights[id] / largest;
      if (threshold < 0) return id;
    }
    return ids.findLast(id => weights[id] > 0);
  }
  const sampleKind = (config, random = Math.random) => weighted(kinds, config.rates, random);
  function weaponWeights(state, config) {
    const weights = {};
    for (const id of weaponIds) {
      const level = state.weapons[id] || 0;
      const base = config.weapons[id];
      if (base > 0 && level < Progression.maxLevel) weights[id] = base + level;
    }
    return weights;
  }
  function weaponChoices(state, config, random = Math.random) {
    const weights = weaponWeights(state, config);
    const remaining = Object.keys(weights), choices = [];
    while (remaining.length && choices.length < 3) {
      const id = weighted(remaining, weights, random);
      choices.push(id);
      remaining.splice(remaining.indexOf(id), 1);
    }
    return choices;
  }
  function remove(state, id) {
    const strategy = state.rewardStrategy;
    if (!strategy || strategy.primary === id || !Object.hasOwn(state.weapons, id)) return false;
    delete state.weapons[id];
    delete state.cooldowns[id];
    delete strategy.weaponTimers[id];
    delete strategy.weaponMultipliers[id];
    return true;
  }
  function tick(state, dt) {
    const strategy = state.rewardStrategy;
    if (!strategy || !Number.isFinite(dt) || dt <= 0) return false;
    let changed = false;
    for (const [id, buff] of Object.entries(strategy.buffs)) {
      buff.remaining -= dt;
      if (buff.remaining <= 1e-7) {
        delete strategy.buffs[id];
        changed = true;
      }
    }
    for (const [id, remaining] of Object.entries(strategy.weaponTimers)) {
      let left = remaining - dt;
      while (left <= 1e-7 && state.weapons[id] > 0) {
        changed = true;
        if (state.weapons[id] === 1) {
          remove(state, id);
          break;
        }
        state.weapons[id]--;
        left += weaponSeconds(1);
      }
      if (Object.hasOwn(state.weapons, id)) strategy.weaponTimers[id] = left;
    }
    return changed;
  }
  function bonus(state, kind) {
    const buff = state.rewardStrategy?.buffs?.[kind];
    return buff ? .1 * buff.level * buff.multiplier : 0;
  }
  function xpReward(state, result, lineId, multiplier) {
    const xp = 2 * multiplier;
    const levelsGained = Progression.gainExperience(state, xp);
    result.xp += xp;
    result.levelsGained += levelsGained;
    return { lineId, kind: 'xp', icon: 'xpTicket', name: '经验 +' + xp, detail: '获得 ' + xp + ' 点角色经验。', xp, levelsGained };
  }
  function healReward(state, lineId, multiplier) {
    const amount = 30 * multiplier;
    const overflow = Progression.restoreHealth(state.player, amount);
    return { lineId, kind: 'heal', icon: 'heart', name: '红心补给', amount, overflow,
      detail: '回复 ' + Number((amount - overflow).toFixed(2)) + ' 点生命' +
        (overflow ? '，临时生命 +' + Number(overflow.toFixed(2)) : '') + '。' };
  }
  function buffReward(strategy, lineId, multiplier, config, random) {
    const id = weighted(buffIds, config.buffs, random);
    const level = Math.min(maxBuffLevel, (strategy.buffs[id]?.level || 0) + 1);
    const remaining = buffSeconds(level);
    strategy.buffs[id] = { level, remaining, multiplier };
    return { lineId, kind: 'buff', icon: 'buff:' + id, id, level, name: SlotOdds.buffs[id].name + ' Lv.' + level,
      detail: '本项加成 ' + Math.round(level * multiplier * 10) + '%，持续 ' + remaining + ' 秒。' };
  }
  function summary(result) {
    const names = result.rewards.map(reward => reward.name);
    result.kind = result.rewards.length > 1 ? 'multi' : result.rewards[0].kind;
    result.icon = result.rewards[0].icon;
    result.name = names.join('、');
    result.detail = result.rewards.map(reward => reward.detail).join(' ');
  }
  function prepareOffer(state, random) {
    const strategy = state.rewardStrategy;
    while (strategy.pending.length) {
      const entry = strategy.pending[0];
      entry.choices = weaponChoices(state, strategy.choiceConfig, random);
      if (entry.choices.length) return;
      const result = strategy.choiceResult;
      const reward = result.rewards.find(r => r.lineId === entry.lineId);
      Object.assign(reward, xpReward(state, result, entry.lineId, entry.multiplier), { convertedFrom: 'weapon' });
      result.board.fill(reward.icon, entry.lineId * 3, entry.lineId * 3 + 3);
      reward.detail = '当前没有可选武器，' + reward.detail;
      strategy.pending.shift();
      summary(result);
    }
    delete strategy.choiceConfig;
    delete strategy.choiceResult;
  }
  const offer = state => state.rewardStrategy?.pending?.[0] ?? null;
  function choose(state, id, replaceId, random = Math.random) {
    const entry = offer(state);
    if (!entry || !entry.choices.includes(id)) return false;
    const strategy = state.rewardStrategy;
    const from = state.weapons[id] || 0;
    if (from >= Progression.maxLevel) return false;
    if (!from && Object.keys(state.weapons).length >= maxWeapons && !remove(state, replaceId)) return false;
    const to = from + 1;
    state.weapons[id] = to;
    if (!from) state.cooldowns[id] = .2;
    if (id !== strategy.primary) strategy.weaponTimers[id] = weaponSeconds(to);
    strategy.weaponMultipliers[id] = entry.multiplier;
    const result = strategy.choiceResult;
    const reward = result.rewards.find(r => r.lineId === entry.lineId);
    Object.assign(reward, { id, fromLevel: from, toLevel: to, name: Catalog.weapons[id].name + ' Lv.' + to,
      detail: id === strategy.primary ? '主武器常驻。' : '剩余 ' + weaponSeconds(to) + ' 秒。' });
    strategy.pending.shift();
    summary(result);
    prepareOffer(state, random);
    return true;
  }
  function draw(state, config, random = Math.random) {
    const price = cost(state);
    const inBag = state.phase === 'paused' && state.pauseKind === 'bag';
    if ((state.phase !== 'playing' && !inBag) || state.coins < price || offer(state)) return null;
    const error = RewardOdds.validate(config);
    if (error) throw RangeError(error);
    const strategy = init(state);
    const count = sevens(state), activeLines = enabledLines(count);
    const multiplier = count === 3 ? 1.5 : 1;
    const result = { sevens: count, openRows: activeLines.length, activeLines, winningLines: [...activeLines],
      board: ['chest', 'heart', 'xpTicket', 'heart', 'xpTicket', 'chest', 'xpTicket', 'chest', 'heart'],
      rewards: [], xp: 0, levelsGained: 0, cost: price, duration: 1.04 + .15 * (activeLines.length - 1) };
    const outcomes = activeLines.map(() => sampleKind(config, random));
    for (const [i, lineId] of activeLines.entries()) {
      const kind = outcomes[i];
      let reward;
      if (kind === 'xp') reward = xpReward(state, result, lineId, multiplier);
      if (kind === 'heal') reward = healReward(state, lineId, multiplier);
      if (kind === 'buff') reward = buffReward(strategy, lineId, multiplier, config, random);
      if (kind === 'weapon') {
        strategy.pending.push({ kind, lineId, multiplier });
        reward = { kind, lineId, icon: 'chest', name: '武器宝箱', detail: '从本箱的武器中选择一件。' };
      }
      result.rewards.push(reward);
      result.board.fill(reward.icon, lineId * 3, lineId * 3 + 3);
    }
    strategy.choiceResult = result;
    strategy.choiceConfig = { weapons: { ...config.weapons } };
    summary(result);
    prepareOffer(state, random);
    state.spins++;
    state.coins -= price;
    return result;
  }
  return { maxWeapons, maxBuffLevel, weaponSeconds, buffSeconds, enabledLines, cost, coinChance, init, tick,
    bonus, sampleKind, weaponWeights, weaponChoices, draw, offer, choose, remove };
})();
