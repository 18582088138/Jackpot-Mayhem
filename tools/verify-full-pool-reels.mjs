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

const zero = { weapon: 0, buff: 0, heal: 0 };
const pity = FullPoolReels.pityDefaults();
const { pityThreshold, validatePity, spinPity } = FullPoolReels;
assert.deepEqual(pity, { weapon: 10, buff: 10, heal: 10 });
assert.equal(validatePity({ weapon: 100, buff: 100, heal: 100 }), '');
for (const [rate, expected] of [[0, Infinity], [100, 1], [10, 10], [25, 4], [12.5, 8], [8, 13], [.5, 200]]) {
  assert.equal(pityThreshold(rate), expected);
}
for (const rate of [-1, 101, NaN, Infinity, '10', undefined, Number.MIN_VALUE]) {
  assert.throws(() => pityThreshold(rate), RangeError);
  assert.ok(validatePity({ ...pity, heal: rate }));
}
for (const bad of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, null]) {
  assert.throws(() => spinPity(pity, { ...zero, buff: bad }, 0), RangeError);
}
for (const badSevens of [-1, .5, 4]) assert.throws(() => spinPity(pity, zero, badSevens), RangeError);

// Nine genuinely empty natural stops bring each 10% counter to 9. A single
// paid tenth spin then gives every due category a physical performance.
let misses = zero;
for (let spin = 1; spin < 10; spin++) {
  const result = spinPity(pity, misses, 3, sequence([0, 0, 0]));
  assert.deepEqual(result.due, []);
  assert.equal(result.rounds.length, 1);
  assert.equal(result.rounds[0].branch, 'natural');
  assert.deepEqual(result.misses, { weapon: spin, buff: spin, heal: spin });
  misses = result.misses;
}
const three = spinPity(pity, misses, 3, () => .1);
assert.deepEqual(three.due, ['weapon', 'buff', 'heal']);
assert.deepEqual(three.rounds.map(round => round.branch), three.due);
three.rounds.forEach(checkBoard);
assert.deepEqual(three.misses, zero);
assert.deepEqual(misses, { weapon: 9, buff: 9, heal: 9 });
assert.deepEqual(zero, { weapon: 0, buff: 0, heal: 0 });

// A natural weapon on spin 4 moves only the weapon's guarantee from 10 to 14.
const cardStops = strips.map(strip => roll(strip.indexOf('cards'), strip.length));
let staggered = zero;
for (let spin = 1; spin <= 14; spin++) {
  const result = spinPity(pity, staggered, 0, spin === 4 ? sequence(cardStops) : () => 0);
  staggered = result.misses;
  assert.deepEqual(result.due, spin === 10 ? ['buff', 'heal'] : spin === 14 ? ['weapon'] : []);
  if (spin === 4) {
    assert.equal(result.rounds[0].branch, 'natural');
    assert.deepEqual(result.rounds[0].winningLines, [0]);
    assert.equal(result.rounds[0].board[0], 'cards');
    assert.deepEqual(staggered, { weapon: 0, buff: 4, heal: 4 });
  }
  if (spin === 10) assert.deepEqual(staggered, { weapon: 6, buff: 0, heal: 0 });
}
assert.deepEqual(staggered, { weapon: 0, buff: 4, heal: 4 });

// On this legal stop triple, the guaranteed bottom-row nova comes with a
// natural top-row speed buff. It resets buff misses even with its guarantee off.
const mixedStops = strips.map(strip => strip.findIndex((face, i) =>
  face === 'buff:speed' && strip[(i + 2) % strip.length] === 'nova'));
assert.ok(mixedStops.every(stop => stop >= 0));
const novaDraw = [roll(1, 5), .4, ...strips.map((strip, col) => {
  const positions = strip.flatMap((id, i) => id === 'nova' ? [i] : []);
  return roll(positions.indexOf((mixedStops[col] + 2) % strip.length), positions.length);
})];
const mixedSpin = spinPity({ ...zero, weapon: 100 }, { weapon: 1, buff: 16, heal: 20 },
  3, sequence(novaDraw), ['nova']);
assert.deepEqual(mixedSpin.due, ['weapon']);
assert.deepEqual(mixedSpin.rounds[0].stops, mixedStops);
assert.deepEqual(mixedSpin.misses, { weapon: 0, buff: 0, heal: 21 });
const two = spinPity({ ...zero, weapon: 100, buff: 100 }, zero, 3,
  sequence([...novaDraw, 0, 0, 0, 0, 0]), ['nova']);
assert.deepEqual(two.rounds.map(round => round.branch), ['weapon', 'buff']);
assert.ok(two.rounds[0].winningLines.includes(0));
assert.deepEqual(two.misses, { weapon: 0, buff: 0, heal: 1 });

const naturalHeart = spinPity(pity, { weapon: 2, buff: 3, heal: 6 }, 3, sequence(stops.map(i => roll(i, 120))));
assert.deepEqual(naturalHeart.misses, { weapon: 3, buff: 4, heal: 0 });
assert.equal(naturalHeart.rounds[0].winningLines.length, 5);
const saturated = { weapon: Number.MAX_SAFE_INTEGER, buff: 31, heal: 42 };
const disabled = spinPity(zero, saturated, 0, sequence([0, 0, 0]));
assert.deepEqual(disabled.due, []);
assert.deepEqual(disabled.misses, { weapon: Number.MAX_SAFE_INTEGER, buff: 32, heal: 43 });
assert.deepEqual(spinPity({ ...zero, heal: 5 }, disabled.misses, 0, () => 0).due, ['heal']);

const paidRole = { ...role, coins: 6, spins: 5, story: { sevens: 0 }, xp: 0, level: 1, need: 5,
  player: { ...role.player, hp: 80, maxHp: 100, tempHp: 0, power: 1, haste: 1, bonus: { armor: 0 } } };
const paid = StoryJackpot.drawPity(paidRole, pity, misses, () => 0);
assert.deepEqual([paid.cost, paid.xp, paid.levelsGained, paidRole.coins, paidRole.spins], [6, 0, 0, 0, 6]);
assert.deepEqual(paid.rounds.map(round => round.cost), [6, 0, 0]);
assert.deepEqual(paid.rounds.map(round => round.rewards.length), [1, 1, 1]);
assert.ok(paid.rounds.every(round => round.duration > 0 && round.xp === 0));
assert.ok(paid.rounds[0].rewards[0].convertedFrom);
assert.deepEqual([paidRole.player.power, paidRole.player.haste, paidRole.player.hp, paidRole.player.tempHp], [1.2, 1.1, 100, 10]);
// A converted weapon still resets the weapon counter according to the symbols.
const convertedRole = { ...paidRole, coins: 7 };
const onlyWeapon = StoryJackpot.drawPity(convertedRole, { ...zero, weapon: 100 }, { ...zero, buff: 7, heal: 8 }, () => 0);
assert.deepEqual(onlyWeapon.misses, { weapon: 0, buff: 8, heal: 9 });
assert.equal(StoryJackpot.drawPity(paidRole, pity, zero, () => { throw Error('Unaffordable trial sampled'); }), null);
paidRole.coins = 20;
assert.throws(() => StoryJackpot.drawPity(paidRole, { ...pity, heal: -1 }, zero), RangeError);
assert.deepEqual([paidRole.coins, paidRole.spins], [20, 6]);
paidRole.story.sevens = 3;
const emptyPity = StoryJackpot.drawPity(paidRole, pity, zero, sequence([0, 0, 0]));
assert.deepEqual([emptyPity.xp, emptyPity.rounds[0].xp, paidRole.spins, paidRole.coins], [35, 35, 7, 13]);
assert.ok(emptyPity.levelsGained > 0);
assert.equal(emptyPity.levelsGained, paidRole.level - 1);

console.log('Full-pool reels: all faces, legal stops, natural independence, explicit guarantees and incidental wins.');
console.log('Legacy branch sampler, five open lines, 0–5 wins (%)', mixed.map(p => p.toFixed(4)).join(', '));
console.log('Hard pity: due dates, natural resets, two/three physical rounds, one wager, overflow and all-empty XP.');
