'use strict';
window.StoryJackpot = (() => {
  const mode = state => state.story ? 'story' : 'test';
  const testMode = Catalog.modes[Catalog.active.mode];
  const cost = state => state.story ? state.spins + 1 : testMode.spinCost;
  const visibleRows = sevens => Math.min(3, 1 + sevens);
  function pool(state, config = SlotOdds.load(mode(state))) {
    const held = Object.keys(state.weapons);
    const enabledWeapon = id => config.rates.weapon > 0 && config.weapons[id] > 0;
    const boosts = Object.keys(SlotOdds.buffs)
      .filter(id => config.rates.buff > 0 && config.buffs[id] > 0)
      .map(id => 'buff:' + id);
    if (config.rates.heal) boosts.unshift('heart');
    return {
      newWeapons: held.length < testMode.weaponSlots
        ? Object.keys(Catalog.weapons).filter(id => !state.weapons[id] && enabledWeapon(id)) : [],
      upgrades: held.filter(id => state.weapons[id] < Progression.maxLevel && enabledWeapon(id)),
      boosts,
    };
  }
  function heal(state) {
    const player = state.player;
    const amount = state.story ? 30 : 50;
    if (!state.story) player.maxHp += 20;
    const overflow = Progression.restoreHealth(player, amount);
    const details = [];
    if (!state.story) details.push('生命上限 +20');
    if (amount > overflow) details.push('回复 ' + Number((amount - overflow).toFixed(1)) + ' 点生命');
    if (overflow) details.push('临时生命 +' + Number(overflow.toFixed(1)));
    return { kind: 'heal', icon: 'heart', name: '红心补给', detail: details.join('，') + '。' };
  }
  const buffEffects = {
    haste(player) { player.haste += 0.1; },
    range(player) { player.attackRange = (player.attackRange || 0) + 12; },
    speed(player) { player.speed += 12; },
    power(player) { player.power += 0.2; },
    armor(player) { player.bonus.armor += 1; },
  };
  function rewardBuff(player, symbol) {
    const id = symbol.slice(5);
    buffEffects[id](player);
    const { name, detail } = SlotOdds.buffs[id];
    return { kind: 'buff', icon: symbol, name, detail: detail + '。' };
  }
  function rewardWeapon(state, id) {
    const from = state.weapons[id] || 0;
    if (from >= Progression.maxLevel || (!from && Object.keys(state.weapons).length >= testMode.weaponSlots)) {
      // Keep the original full-inventory conversion for every line, even if an earlier
      // line filled the last slot or maxed this weapon in the very same draw.
      const reward = rewardBuff(state.player, 'buff:power');
      reward.convertedFrom = id;
      reward.detail = Catalog.weapons[id].name + (from ? '已满级' : '装备位已满') + '，折为' + reward.detail;
      return reward;
    }
    const to = from + 1;
    state.weapons[id] = to;
    if (!from) state.cooldowns[id] = 0.2;
    return {
      kind: 'weapon', icon: id, name: Catalog.weapons[id].name + (from ? ' Lv.' + to : ''),
      detail: from ? Art.weaponFinish(id, from) + ' → ' + Art.weaponFinish(id, to) : Catalog.weapons[id].description,
      ...(from ? { fromLevel: from, toLevel: to } : {}),
    };
  }
  function draw(state, random = Math.random, config, previewCount = null) {
    const [odds, notice] = config ? [config, ''] : SlotOdds.loadWithNotice(mode(state));
    const reward = drawBoard(state, (sevens, eligible) => previewCount === null
      ? SlotOdds.sample(odds, sevens, random, eligible) : SlotOdds.preview(odds, sevens, previewCount, random, eligible), odds);
    // A repaired save only matters once per run; surface it with the first spin.
    if (reward && notice && !state.oddsNotice) {
      state.oddsNotice = true;
      reward.notice = notice;
    }
    return reward;
  }
  function settleBoard(state, result, price, xp) {
    const rewards = result.winningLines.map(lineId => {
      const symbol = result.board[SlotOdds.lines[lineId][0]];
      const kind = SlotOdds.kind(symbol);
      const reward = kind === 'heal' ? heal(state) : kind === 'buff' ? rewardBuff(state.player, symbol) : rewardWeapon(state, symbol);
      return { lineId, symbol, ...reward };
    });
    const levelsGained = xp ? Progression.gainExperience(state, xp) : 0;
    let summary = rewards[0];
    if (rewards.length > 1) {
      const counts = new Map();
      for (const reward of rewards) {
        const name = Catalog.weapons[reward.icon]?.name ?? reward.name;
        counts.set(name, (counts.get(name) || 0) + 1);
      }
      summary = { kind: 'multi', icon: rewards[0].icon, name: rewards.length + ' 线连中',
        detail: Array.from(counts, ([name, count]) => name + (count > 1 ? ' ×' + count : '')).join('、') };
    } else if (!summary) {
      summary = { kind: 'xp', icon: 'ticketRoll', name: '经验 +' + xp,
        detail: price + ' 币 × ' + result.activeLines.length + ' 条有效线' + (levelsGained ? '，升至 Lv.' + state.level : '') + '。' };
    }
    const duration = 1.04 + Math.max(0, rewards.length - 1) * 0.15 + (rewards.length === 5 ? 0.24 : 0);
    return { ...summary, ...result, rewards, xp, levelsGained, cost: price, duration };
  }
  function purchase(state, makeSpin, config) {
    const price = cost(state);
    const inBag = state.phase === 'paused' && state.pauseKind === 'bag';
    if ((state.phase !== 'playing' && !inBag) || state.coins < price) return null;
    const { newWeapons, upgrades } = pool(state, config);
    const spin = makeSpin(state.story?.sevens ?? 0, [...newWeapons, ...upgrades]);
    const won = spin.rounds.some(round => round.winningLines.length);
    const xp = won ? 0 : price * spin.rounds[0].activeLines.length;
    const rounds = spin.rounds.map((round, i) => settleBoard(state, round, i === 0 ? price : 0, i === 0 ? xp : 0));
    state.spins++;
    state.coins -= price;
    return { ...spin, rounds, cost: price, xp, levelsGained: rounds[0].levelsGained };
  }
  function drawBoard(state, makeBoard, config = SlotOdds.defaults()) {
    const spin = purchase(state, (sevens, eligible) => ({ rounds: [makeBoard(sevens, eligible, config)] }), config);
    return spin?.rounds[0] ?? null;
  }
  function drawPity(state, rates, misses, random = Math.random) {
    return purchase(state, (sevens, eligible) => FullPoolReels.spinPity(rates, misses, sevens, random, eligible), SlotOdds.defaults());
  }
  return { lines: SlotOdds.lines, visibleRows, enabledLines: SlotOdds.enabledLines, judge: SlotOdds.judge, cost, pool, draw, drawBoard, drawPity };
})();
