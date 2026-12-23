// Pure board sampling. Compare against the visible symbols, independently of the game's judge.
import assert from 'node:assert/strict';

globalThis.window = globalThis;
await import('../data/catalog.js');
await import('../src/slot-odds.js');
const config = SlotOdds.defaults();
const paths = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2]];
const axes = [[0], [0, 2], [0, 2, 1], [0, 2, 1, 3, 4]];
const kinds = ['weapon', 'buff', 'heal', 'miss'];
let seed = 20261223;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function visibleKind(board, line) {
  const [a, b, c] = paths[line].map(index => board[index]);
  if (a !== b || b !== c) return 'miss';
  if (a === 'heart') return 'heal';
  if (Object.hasOwn(Catalog.weapons, a)) return 'weapon';
  assert.ok(a.startsWith('buff:') && Object.hasOwn(config.buffs, a.slice(5)), 'Unknown winning symbol ' + a);
  return 'buff';
}

const counts = 50000;
let previousEmpty = counts + 1;
for (const [sevens, open] of axes.entries()) {
  const observed = paths.map(() => ({ weapon: 0, buff: 0, heal: 0, miss: 0 }));
  let empty = 0;
  for (let i = 0; i < counts; i++) {
    const spin = SlotOdds.sample(config, sevens, random);
    assert.equal(spin.board.length, 9);
    assert.deepEqual(new Set(spin.activeLines), new Set(open));
    const wins = [];
    for (const line of open) {
      const kind = visibleKind(spin.board, line);
      observed[line][kind]++;
      if (kind !== 'miss') wins.push(line);
    }
    assert.deepEqual(new Set(spin.winningLines), new Set(wins));
    if (!wins.length) empty++;
  }
  for (const line of open) {
    for (const kind of kinds) {
      const percent = 100 * observed[line][kind] / counts;
      assert.ok(Math.abs(percent - config.rates[kind]) < 1, 'Line ' + line + ', ' + kind + ': ' + percent + '%');
    }
  }
  assert.ok(empty < previousEmpty, 'More lines should reduce the default all-miss chance');
  previousEmpty = empty;
  console.log(open.length + ' lines, ' + counts + ' boards, all-miss ' + (empty * 100 / counts).toFixed(3) + '%');
}

for (const kind of kinds) {
  const draft = SlotOdds.defaults();
  for (const id of kinds) draft.rates[id] = id === kind ? 100 : 0;
  for (const id of Object.keys(draft.weapons)) draft.weapons[id] = Number(id === 'cards');
  for (const id of Object.keys(draft.buffs)) draft.buffs[id] = Number(id === 'range');
  for (let i = 0; i < 80; i++) {
    const spin = SlotOdds.sample(draft, i % 4, random);
    for (const line of spin.activeLines) {
      assert.equal(visibleKind(spin.board, line), kind);
      const symbol = spin.board[paths[line][0]];
      if (kind === 'weapon') assert.equal(symbol, 'cards');
      if (kind === 'buff') assert.equal(symbol, 'buff:range');
    }
  }
}

// The lab can audition every attainable tier even if the normal configuration
// makes it impossible. Recount triples from the actual nine visible symbols.
for (const [sevens, open] of axes.entries()) {
  for (let tier = 0; tier <= open.length; tier++) {
    for (const miss of [0, 10, 100]) {
      const draft = SlotOdds.defaults();
      draft.rates = { weapon: 0, buff: 0, heal: 100 - miss, miss };
      for (let n = 0; n < 32; n++) {
        const spin = SlotOdds.preview(draft, sevens, tier, random);
        const wins = open.filter(line => visibleKind(spin.board, line) !== 'miss');
        assert.equal(wins.length, tier);
        assert.deepEqual(new Set(spin.winningLines), new Set(wins));
      }
      assert.equal(draft.rates.miss, miss);
    }
  }
  assert.throws(() => SlotOdds.preview(config, sevens, open.length + 1), RangeError);
}
