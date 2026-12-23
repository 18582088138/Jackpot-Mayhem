'use strict';
window.FullPoolReels = (() => {
  const weapons = Object.keys(Catalog.weapons).sort((a, b) => Catalog.weapons[a].number - Catalog.weapons[b].number);
  const buffs = Object.keys(SlotOdds.buffs).map(id => 'buff:' + id);
  const faces = [...weapons, ...buffs, 'heart'];
  const branches = ['natural', 'buff', 'heal', 'weapon'];
  const pityKinds = ['weapon', 'buff', 'heal'];
  const pick = (items, random) => items[Math.floor(random() * items.length)];
  const defaults = () => ({ natural: 70, buff: 10, heal: 10, weapon: 10 });
  const pityDefaults = () => ({ weapon: 10, buff: 10, heal: 10 });

  // The factory shuffle happens only once. Independent spins always see the same
  // neighbours and wrapping seam at a given stop, including on a page reload.
  function makeStrip(seed, column) {
    const loose = [...weapons, ...buffs];
    const strip = [...loose, ...loose, ...loose];
    for (let i = strip.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((seed / 4294967296) * (i + 1));
      [strip[i], strip[j]] = [strip[j], strip[i]];
    }
    // A five-line win requires all nine cells to match. One heart run per reel
    // makes that physical stop possible without adding weight to the heart.
    strip.splice([17, 52, 91][column], 0, 'heart', 'heart', 'heart');
    return Object.freeze(strip);
  }
  const strips = Object.freeze([7103, 24181, 57351].map(makeStrip));
  const occurrences = strips.map(strip => {
    const positions = new Map(faces.map(id => [id, []]));
    strip.forEach((id, i) => positions.get(id).push(i));
    return positions;
  });

  function validate(rates) {
    const values = branches.map(key => rates?.[key]);
    if (!values.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return '每个分支的概率须在 0 到 100 之间。';
    return Math.abs(values.reduce((sum, n) => sum + n, 0) - 100) < 1e-8 ? '' : '四个分支的概率合计须为 100%。';
  }
  function boardAt(stops) {
    return Array.from({ length: 9 }, (_, cell) => {
      const col = cell % 3, row = Math.floor(cell / 3), strip = strips[col];
      return strip[(stops[col] + row) % strip.length];
    });
  }
  function sample(rates, sevens, random = Math.random, eligibleWeapons = weapons) {
    const error = validate(rates);
    if (error) throw RangeError(error);
    let roll = random() * 100;
    const branch = branches.find(key => (roll -= rates[key]) < 0) ?? branches.findLast(key => rates[key] > 0);
    return stopBoard(branch, sevens, random, eligibleWeapons);
  }
  function stopBoard(branch, sevens, random, eligibleWeapons) {
    const activeLines = SlotOdds.enabledLines(sevens);
    let stops, targetLine = null, targetSymbol = null;
    if (branch === 'natural') {
      stops = strips.map(strip => Math.floor(random() * strip.length));
    } else {
      targetLine = pick(activeLines, random);
      if (branch === 'heal') targetSymbol = 'heart';
      if (branch === 'buff') targetSymbol = pick(buffs, random);
      if (branch === 'weapon') targetSymbol = pick(eligibleWeapons.length ? eligibleWeapons : weapons, random);
      // Pick an actual occurrence independently per reel, then move the top stop
      // up by the target cell's row. The other six faces come straight off the strips.
      stops = SlotOdds.lines[targetLine].map((cell, col) => {
        const position = pick(occurrences[col].get(targetSymbol), random);
        return (position - Math.floor(cell / 3) + strips[col].length) % strips[col].length;
      });
    }
    const board = boardAt(stops);
    return { board, stops, branch, targetLine, targetSymbol, sevens, openRows: Math.min(3, 1 + sevens),
      activeLines, winningLines: SlotOdds.judge(board, sevens) };
  }
  function pityThreshold(rate) {
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw RangeError('每类保底率须在 0 到 100 之间。');
    if (rate === 0) return Infinity;
    const threshold = Math.ceil(100 / rate);
    if (!Number.isSafeInteger(threshold)) throw RangeError('保底间隔超过可精确计数的范围。');
    return threshold;
  }
  function validatePity(rates) {
    try {
      for (const kind of pityKinds) pityThreshold(rates?.[kind]);
      return '';
    } catch (error) {
      return error.message;
    }
  }
  function spinPity(rates, misses, sevens, random = Math.random, eligibleWeapons = weapons) {
    if (!Number.isInteger(sevens) || sevens < 0 || sevens > 3) throw RangeError('幸运 7 数量须为 0 至 3 的整数。');
    const due = pityKinds.filter(kind => {
      const count = misses?.[kind];
      if (!Number.isSafeInteger(count) || count < 0) throw RangeError('连续未中次数须为非负安全整数。');
      return count >= pityThreshold(rates?.[kind]) - 1;
    });
    // Determine every owed category before rolling. A bonus line on the first
    // board cannot remove an already-earned second or third performance.
    const rounds = (due.length ? due : ['natural']).map(kind => stopBoard(kind, sevens, random, eligibleWeapons));
    const won = new Set();
    for (const { board, winningLines } of rounds) {
      for (const id of winningLines) won.add(SlotOdds.kind(board[SlotOdds.lines[id][0]]));
    }
    const nextMisses = Object.fromEntries(pityKinds.map(kind => [kind,
      won.has(kind) ? 0 : Math.min(Number.MAX_SAFE_INTEGER, misses[kind] + 1)]));
    return { rounds, due, misses: nextMisses };
  }
  return { defaults, validate, strips, boardAt, sample, pityDefaults, pityThreshold, validatePity, spinPity };
})();
