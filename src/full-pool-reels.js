'use strict';
window.FullPoolReels = (() => {
  const weapons = Object.keys(Catalog.weapons).sort((a, b) => Catalog.weapons[a].number - Catalog.weapons[b].number);
  const buffs = Object.keys(SlotOdds.buffs).map(id => 'buff:' + id);
  const faces = [...weapons, ...buffs, 'heart'];
  const branches = ['natural', 'buff', 'heal', 'weapon'];
  const pick = (items, random) => items[Math.floor(random() * items.length)];
  const defaults = () => ({ natural: 70, buff: 10, heal: 10, weapon: 10 });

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
    const activeLines = SlotOdds.enabledLines(sevens);
    let roll = random() * 100;
    const branch = branches.find(key => (roll -= rates[key]) < 0) ?? branches.findLast(key => rates[key] > 0);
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
  return { defaults, validate, strips, boardAt, sample };
})();
