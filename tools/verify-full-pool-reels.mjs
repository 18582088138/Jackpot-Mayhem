import assert from 'node:assert/strict';

globalThis.window = globalThis;
await import('../data/catalog.js');
await import('../src/slot-odds.js');
await import('../src/full-pool-reels.js');

const { defaults, strips, sample, boardAt, validate } = FullPoolReels;
const weapons = Object.keys(Catalog.weapons);
const buffs = Object.keys(SlotOdds.buffs).map(id => 'buff:' + id);
const faces = [...weapons, ...buffs, 'heart'];
const branches = Object.keys(defaults());
const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2]];
const openByTier = [[0], [0, 2], [0, 2, 1], [0, 2, 1, 3, 4]];
const force = branch => Object.fromEntries(branches.map(key => [key, key === branch ? 100 : 0]));
const roll = (index, count) => (index + .5) / count;
function sequence(values) {
  let next = 0;
  return () => {
    assert.ok(next < values.length, 'A spin attempted a retry or another branch draw');
    return values[next++];
  };
}
function checkBoard(result) {
  assert.ok(result.stops.every((i, col) => Number.isInteger(i) && i >= 0 && i < strips[col].length));
  const board = [];
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      board.push(strips[col][(result.stops[col] + row) % strips[col].length]);
  assert.deepEqual(result.board, board);
  const active = openByTier[result.sevens];
  assert.deepEqual(result.activeLines, active);
  assert.deepEqual(result.winningLines, active.filter(id => {
    const [a, b, c] = lines[id];
    return board[a] === board[b] && board[b] === board[c];
  }));
}
assert.deepEqual(defaults(), { natural: 70, buff: 10, heal: 10, weapon: 10 });
assert.equal(validate(defaults()), '');
for (const bad of [null, { ...defaults(), natural: -1 }, { ...defaults(), buff: NaN }, { ...defaults(), heal: 0 }]) {
  assert.ok(validate(bad));
  assert.throws(() => sample(bad, 0), RangeError);
}
assert.equal(faces.length, 40);
for (const strip of strips) {
  assert.equal(strip.length, 120);
  assert.deepEqual(new Set(strip), new Set(faces));
  for (const id of faces) assert.equal(strip.filter(face => face === id).length, 3);
}
assert.notDeepEqual(strips[0], strips[1]);
assert.notDeepEqual(strips[1], strips[2]);
const stops = [17, 52, 91];
const natural = force('natural');
for (const indexes of [stops, [119, 118, 117], [19, 111, 4]]) {
  for (const eligible of [[], ['cards'], weapons]) {
    const result = sample(natural, 3, sequence([.5, ...indexes.map(i => roll(i, 120))]), eligible);
    checkBoard(result);
    assert.deepEqual(result.stops, indexes);
    assert.equal(result.targetLine, null);
    assert.equal(result.targetSymbol, null);
  }
}
assert.deepEqual(boardAt(stops), Array(9).fill('heart'));

// Count all 1,728,000 equiprobable natural stop triples, independently of the sampler.
const naturalTiers = Array(6).fill(0);
const winsByLine = Array(5).fill(0);
for (let a = 0; a < 120; a++) {
  for (let b = 0; b < 120; b++) {
    for (let c = 0; c < 120; c++) {
      let wins = 0;
      for (const [id, cells] of lines.entries()) {
        const first = strips[0][(a + Math.floor(cells[0] / 3)) % 120];
        if (first === strips[1][(b + Math.floor(cells[1] / 3)) % 120] &&
            first === strips[2][(c + Math.floor(cells[2] / 3)) % 120]) {
          wins++;
          winsByLine[id]++;
        }
      }
      naturalTiers[wins]++;
    }
  }
}
assert.deepEqual(winsByLine, Array(5).fill(120 ** 3 / 40 ** 2));
assert.ok(naturalTiers.every(count => count > 0), 'Every award tier must have a real set of stops');
assert.equal(naturalTiers[5], 1);

// Exercise every directed symbol, active line and combination of its three occurrences.
const directedHistograms = {};
for (const [branch, category] of Object.entries({ heal: ['heart'], buff: buffs, weapon: weapons })) {
  const histogram = Array(6).fill(0);
  for (const [sevens, active] of openByTier.entries()) {
    for (const [lineIndex, targetLine] of active.entries()) {
      for (const [symbolIndex, symbol] of category.entries()) {
        for (let combo = 0; combo < 27; combo++) {
          const occurrences = [Math.floor(combo / 9), Math.floor(combo / 3) % 3, combo % 3];
          const values = [.5, roll(lineIndex, active.length)];
          if (branch !== 'heal') values.push(roll(symbolIndex, category.length));
          values.push(...occurrences.map(i => roll(i, 3)));
          const result = sample(force(branch), sevens, sequence(values), category);
          checkBoard(result);
          assert.equal(result.branch, branch);
          assert.equal(result.targetLine, targetLine);
          assert.equal(result.targetSymbol, symbol);
          assert.ok(result.winningLines.includes(targetLine));
          assert.ok(lines[targetLine].every(cell => result.board[cell] === symbol));
          if (sevens === 3) histogram[result.winningLines.length]++;
        }
      }
    }
  }
  assert.ok(histogram.slice(2).some(Boolean), 'Additional visible lines remain payable on the ' + branch + ' branch');
  directedHistograms[branch] = histogram;
}
assert.equal(sample(force('weapon'), 3, () => .3, ['cards']).targetSymbol, 'cards');
assert.ok(weapons.includes(sample(force('weapon'), 3, () => .3, []).targetSymbol));

// The branch picker runs once for a whole spin, at the same thresholds on every unlock level.
for (const sevens of [0, 1, 2, 3]) {
  for (const [probability, expected] of [[0, 'natural'], [.69999, 'natural'], [.70001, 'buff'],
    [.79999, 'buff'], [.80001, 'heal'], [.89999, 'heal'], [.90001, 'weapon'], [.99999, 'weapon']]) {
    const result = sample(defaults(), sevens, sequence([probability, .2, .3, .1, .7, .9]));
    assert.equal(result.branch, expected);
  }
}
const mixed = naturalTiers.map(count => 70 * count / 120 ** 3);
for (const counts of Object.values(directedHistograms)) {
  const total = counts.reduce((sum, count) => sum + count);
  counts.forEach((count, i) => { mixed[i] += 10 * count / total; });
}

await import('../src/evolution.js');
await import('../src/progression.js');
await import('../src/story-jackpot.js');
const role = { story: { sevens: 3 }, phase: 'playing', coins: 10, spins: 0, level: 1, xp: 0, need: 5,
  cooldowns: {}, weapons: Object.fromEntries(weapons.slice(0, 4).map(id => [id, 6])),
  player: { hp: 90, maxHp: 100, tempHp: 0, power: 1 } };
const heartStops = () => sequence([.1, ...stops.map(i => roll(i, 120))]);
const hearts = StoryJackpot.drawBoard(role, (sevens, eligible) => sample(natural, sevens, heartStops(), eligible));
assert.deepEqual([hearts.cost, hearts.rewards.length, role.player.hp, role.player.tempHp], [1, 5, 100, 140]);
const before = role.player.power;
const converted = StoryJackpot.drawBoard(role, (sevens, eligible) => {
  assert.deepEqual(eligible, []);
  return sample(force('weapon'), sevens, () => .5, eligible);
});
assert.ok(converted.rewards.some(reward => reward.convertedFrom === converted.targetSymbol));
assert.ok(role.player.power > before);
const blank = StoryJackpot.drawBoard(role, sevens => sample(natural, sevens, () => 0));
assert.deepEqual([blank.cost, blank.xp, blank.rewards.length, role.coins], [3, 15, 0, 4]);
role.coins = 0;
assert.equal(StoryJackpot.drawBoard(role, () => { throw Error('Unaffordable draw was sampled'); }), null);

console.log('Full-pool reels: all faces, legal stops, natural independence, explicit guarantees and incidental wins.');
console.log('Five open lines, default branch mix, 0–5 wins (%)', mixed.map(p => p.toFixed(4)).join(', '));
