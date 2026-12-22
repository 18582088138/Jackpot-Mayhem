'use strict';
window.StoryJackpot = (() => {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2]];
  const strips = [
    ['cards','heart','bell','cards','bell','heart','cards','cards','heart','bell','cards','heart'],
    ['bell','cards','heart','cards','heart','bell','cards','heart','cards','bell','heart','cards'],
    ['heart','cards','cards','bell','heart','cards','heart','bell','cards','bell','heart','cards'],
  ];
  const cost = state => state.spins + 1;
  const pick = (choices, random) => choices[Math.floor(random() * choices.length)];

  function pool(state) {
    const held = Object.keys(state.weapons);
    const slots = Catalog.modes[Catalog.active.mode].weaponSlots;
    return {
      newWeapons: held.length < slots ? Object.keys(Catalog.weapons).filter(id => !state.weapons[id]) : [],
      upgrades: held.filter(id => state.weapons[id] < Progression.maxLevel),
      boosts: ['heart', 'seven', 'coin'],
    };
  }
  function visibleRows(sevens) {
    return Math.min(3, 1 + sevens);
  }
  function enabledLines(sevens) {
    return sevens >= 3 ? [0, 1, 2, 3, 4] : [0, 1, 2].slice(0, visibleRows(sevens));
  }
  function judge(board, sevens) {
    return enabledLines(sevens).filter(i => {
      const [a, b, c] = lines[i];
      return board[a] === board[b] && board[b] === board[c];
    });
  }
  // A stop is the index at the top of its reel. Rows below it are physically adjacent.
  function face(stopIndexes) {
    return Array.from({ length: 9 }, (_, i) => {
      const col = i % 3, strip = strips[col];
      return strip[(stopIndexes[col] + Math.floor(i / 3)) % strip.length];
    });
  }
  function heal(player) {
    const overflow = Progression.restoreHealth(player, 30);
    const restored = 30 - overflow;
    const details = [];
    if (restored) details.push('回复 ' + Math.round(restored * 10) / 10 + ' 点生命');
    if (overflow) details.push('临时生命 +' + Math.round(overflow * 10) / 10);
    return { kind: 'heal', icon: 'heart', name: '红心补给', detail: details.join('，') + '。' };
  }
  function rewardWeapon(state, eligible, random) {
    const id = pick(eligible, random);
    const from = state.weapons[id] || 0;
    const to = from + 1;
    state.weapons[id] = to;
    if (!from) state.cooldowns[id] = 0.2;
    return {
      kind: 'weapon', icon: id, name: Catalog.weapons[id].name + (from ? ' Lv.' + to : ''),
      detail: from ? Art.weaponFinish(id, from) + ' → ' + Art.weaponFinish(id, to) : Catalog.weapons[id].description,
      ...(from ? { fromLevel: from, toLevel: to } : {}),
    };
  }
  function rewardBuff(player, random) {
    if (random() < 0.5) {
      player.power += 0.2;
      return { kind: 'buff', icon: 'seven', name: '幸运火力', detail: '本局基础攻击倍率增加 20 个百分点。' };
    }
    player.speed += 12;
    player.magnet += 15;
    return { kind: 'buff', icon: 'coin', name: '招财发条', detail: '本局移动速度 +12，拾取半径 +15。' };
  }
  function draw(state, random = Math.random) {
    const price = cost(state);
    const inBag = state.phase === 'paused' && state.pauseKind === 'bag';
    if (!state.story || (state.phase !== 'playing' && !inBag) || state.coins < price) return null;
    const sevens = state.story.sevens;
    const openRows = visibleRows(sevens);
    const stopIndexes = strips.map(strip => Math.floor(random() * strip.length));
    const board = face(stopIndexes);
    const activeLines = enabledLines(sevens);
    const winningLines = judge(board, sevens);
    const paidLine = winningLines[0] ?? null;
    const symbol = paidLine === null ? null : board[lines[paidLine][0]];
    let reward;
    if (symbol === null) {
      const levelsGained = Progression.gainExperience(state, 1);
      reward = { kind: 'xp', icon: 'ticketRoll', xp: 1, levelsGained, name: '经验 +1',
        detail: levelsGained ? '本次未连线，升至 Lv.' + state.level + '。' : '本次未连线，获得 1 点角色经验。' };
    } else if (symbol === 'heart') {
      reward = heal(state.player);
    } else if (symbol === 'cards') {
      const { newWeapons, upgrades } = pool(state);
      const eligible = [...newWeapons, ...upgrades];
      reward = eligible.length ? rewardWeapon(state, eligible, random) : rewardBuff(state.player, random);
      if (!eligible.length) reward.detail = '四件装备均已满级，武器奖折为增益。' + reward.detail;
    } else {
      reward = rewardBuff(state.player, random);
    }
    state.spins++;
    state.coins -= price;
    return { ...reward, board, stopIndexes, sevens, openRows, activeLines, winningLines, paidLine, cost: price };
  }
  return { lines, strips, visibleRows, enabledLines, face, cost, pool, judge, draw };
})();
