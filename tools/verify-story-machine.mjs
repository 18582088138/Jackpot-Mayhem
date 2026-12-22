import assert from 'node:assert/strict';
import { verifyDirectSpin } from './verify-spin.mjs';

function verifyStops() {
  const s = Game.state, strips = StoryJackpot.strips;
  const lines = [[0,1,2], [3,4,5], [6,7,8], [0,4,8], [6,4,2]];
  const observedLines = new Set(), byTier = Array.from({ length: 4 }, () => new Set());
  let sameSymbol = 0, mixedSymbols = 0, boards = 0;
  for (let a = 0; a < strips[0].length; a++) {
    for (let b = 0; b < strips[1].length; b++) {
      for (let c = 0; c < strips[2].length; c++) {
        const stops = [a,b,c];
        const board = Array.from({ length: 9 }, (_, i) => {
          const col = i % 3, strip = strips[col];
          return strip[(stops[col] + Math.floor(i / 3)) % strip.length];
        });
        boards++;
        for (let sevens = 0; sevens <= 3; sevens++) {
          const rows = Math.min(3, sevens + 1);
          const state = { ...s, coins: 3, spins: 2, story: { ...s.story, sevens },
            player: { ...s.player, hp: 1 }, weapons: { cards: 1 }, cooldowns: {} };
          const draws = stops.map((stop, col) => (stop + 0.5) / strips[col].length);
          const result = StoryJackpot.draw(state, () => draws.shift() ?? 0.1);
          const check = (ok, why) => { if (!ok) throw Error(why + ' at stops ' + stops + ', rows ' + rows); };
          check(String(result.stopIndexes) === String(stops), 'Independent reel stops');
          check(String(result.board) === String(board) && result.openRows === rows && result.sevens === sevens, 'Adjacent strip symbols');
          const active = [0,1,2,3,4].slice(0, sevens === 3 ? 5 : rows);
          const wins = active.filter(i => {
            const [u,v,w] = lines[i];
            return board[u] === board[v] && board[v] === board[w];
          });
          check(String(active) === String(result.activeLines) && String(wins) === String(result.winningLines), 'Paylines');
          check(result.paidLine === (wins[0] ?? null), 'First matching line is paid');
          const symbol = wins.length && board[lines[wins[0]][0]];
          const kind = !wins.length ? 'xp' : { heart: 'heal', bell: 'buff', cards: 'weapon' }[symbol];
          check(result.kind === kind, 'Reward type');
          check(state.coins === 0 && state.spins === 3 && result.cost === 3, 'Charged price');
          check(state.xp === s.xp + (kind === 'xp' ? 1 : 0) && state.level === s.level, 'Wager XP');
          if (kind === 'xp') check(result.xp === 1 && result.levelsGained === 0, 'XP receipt');
          check(state.totalCoins === s.totalCoins && state.coinRun === s.coinRun && state.lastCoin === s.lastCoin, 'Wager counted as a pickup');
          const levels = Object.values(state.weapons).reduce((a,b) => a + b, 0);
          check(levels === (kind === 'weapon' ? 2 : 1), 'Weapon settlement count');
          check(state.player.hp === (kind === 'heal' ? 31 : 1), 'Heal settlement count');
          check(Math.abs(state.player.power - s.player.power - (kind === 'buff' ? 0.2 : 0)) < 1e-8,
            'Buff settlement count');
          check(state.player.magnet === s.player.magnet && state.player.speed === s.player.speed, 'Extra buff paid');
          byTier[sevens].add(kind);
          if (sevens === 3) {
            wins.forEach(i => observedLines.add(i));
            if (wins.length > 1) {
              if (new Set(wins.map(i => board[lines[i][0]])).size > 1) mixedSymbols++;
              else sameSymbol++;
            }
          }
        }
      }
    }
  }
  return { boards, sameSymbol, mixedSymbols, lines: observedLines.size, kindsByTier: byTier.map(kinds => [...kinds].sort()) };
}

function verifyReelRendering() {
  const canvas = document.createElement('canvas');
  canvas.width = 255;
  canvas.height = 150;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const stops = [2, 4, 6], names = { heart: '红心', cards: '扑克牌', bell: '铃铛' };
  const board = StoryJackpot.face(stops);
  const result = { stopIndexes: stops, board, winningLines: [] };
  const pixels = (col, row) => ctx.getImageData(20 + 81 * col, 13 + 46 * row, 53, 31).data;
  for (let sevens = 0; sevens <= 3; sevens++) {
    const rows = Math.min(3, sevens + 1);
    Object.assign(result, { sevens, openRows: rows });
    for (const t of [0.38, 1]) {
      StoryUI.drawBoard(canvas, sevens, result, t);
      for (let col = 0; col < 3; col++) {
        for (let row = 0; row < 3; row++) {
          const block = pixels(col, row);
          let colored = false;
          for (let i = 0; i < block.length && !colored; i += 4)
            colored = Math.max(block[i], block[i+1], block[i+2]) - Math.min(block[i], block[i+1], block[i+2]) > 24;
          if (colored !== (row < rows)) throw Error('Incorrect visible row ' + row + ' at tier ' + sevens);
        }
      }
    }
    const labels = canvas.getAttribute('aria-label').match(/红心|扑克牌|铃铛/g) || [];
    if (String(labels) !== String(board.slice(0, rows * 3).map(id => names[id]))) throw Error('Incorrect visible reel symbols');
  }
}

function observeLiveStops() {
  // Sample the actual HUD on the unmatched B spin so a final win highlight cannot mask the stop order.
  const canvas = document.querySelector('#story-board'), ctx = canvas.getContext('2d');
  const scale = canvas.width / 255;
  let previous = [];
  const movedAt = [-1,-1,-1];
  for (let frame = 0; frame < 65; frame++) {
    advance(1, 20);
    const blocks = [0,1,2].map(col => ctx.getImageData((21 + 81 * col) * scale, 13 * scale,
      52 * scale, 31 * scale).data);
    blocks.forEach((block, i) => {
      if (previous[i] && block.some((value, j) => value !== previous[i][j])) movedAt[i] = frame;
    });
    previous = blocks;
  }
  return movedAt;
}

async function spinWithTopRow(page, top, presses = 1) {
  await page.evaluate(top => {
    const numbers = top.map((symbol, col) => {
      const strip = StoryJackpot.strips[col];
      return (strip.indexOf(symbol) + 0.5) / strip.length;
    });
    window.restoreSpinRng = Math.random;
    Math.random = () => numbers.shift() ?? 0.1;
  }, top);
  try {
    for (let i = 0; i < presses; i++) await page.keyboard.press('b');
  } finally {
    await page.evaluate(() => { Math.random = window.restoreSpinRng; delete window.restoreSpinRng; });
  }
}

async function verifyOpeningRewards(page) {
  await page.evaluate(() => {
    const s = Game.state;
    Object.assign(s, { enemies: [], drops: [], spawnIn: 999, coins: 10 });
    s.player.hp = 1;
  });
  const kinds = ['heal','weapon','buff','xp'];
  const faces = ['heart','cards','bell'];
  const names = { heart: '红心', cards: '扑克牌', bell: '铃铛' };
  for (const [i, kind] of kinds.entries()) {
    const top = kind === 'xp' ? faces : Array(3).fill(faces[i]);
    const before = await page.evaluate(() => {
      const s = Game.state;
      return { coins: s.coins, hp: s.player.hp, power: s.player.power, levels: Object.values(s.weapons).reduce((a,b) => a+b,0) };
    });
    await spinWithTopRow(page, top);
    const after = await page.evaluate(() => {
      const s = Game.state;
      return { phase: s.phase, modal: document.querySelector('dialog').open, spins: s.spins, result: s.lastSpin,
        coins: s.coins, hp: s.player.hp, power: s.player.power, levels: Object.values(s.weapons).reduce((a,b) => a+b,0) };
    });
    assert.deepEqual([after.phase, after.modal, after.spins, after.coins], ['playing', false, i + 1, before.coins - i - 1]);
    assert.deepEqual([after.result.kind, after.result.openRows, after.result.activeLines, after.result.winningLines],
      [kind, 1, [0], kind === 'xp' ? [] : [0]]);
    assert.deepEqual(after.result.board.slice(0,3), top);
    assert.equal(after.hp, before.hp + (kind === 'heal' ? 30 : 0));
    assert.equal(after.levels, before.levels + (kind === 'weapon' ? 1 : 0));
    assert.equal(after.power, before.power + (kind === 'buff' ? 0.2 : 0));
    if (kind === 'xp') {
      const [left,middle,right] = await page.evaluate(observeLiveStops);
      assert.ok(left > 0 && left < middle && middle < right, 'Live HUD reels must stop left to right');
    } else await page.evaluate(() => advance(16));
    const label = await page.locator('#story-board').getAttribute('aria-label');
    assert.deepEqual(label.match(/红心|扑克牌|铃铛/g), top.map(symbol => names[symbol]), 'Settled HUD symbols');
    if (kind === 'xp') {
      assert.equal(await page.evaluate(() => Game.state.xp), 1);
      assert.match(await page.locator('#game-screen').innerText(), /经验\s*[+＋]\s*1|[+＋]?\s*1\s*点?\s*经验/);
    }
  }
}

async function verifySpinLevelUp(page) {
  const before = await page.evaluate(() => {
    const s = Game.state;
    s.xp = s.need - 1;
    s.coins = 11;
    return { coins: s.coins, level: s.level, totalCoins: s.totalCoins, lastCoin: s.lastCoin, run: s.coinRun,
      maxHp: s.player.maxHp, power: s.player.power, weapons: { ...s.weapons } };
  });
  await spinWithTopRow(page, ['heart','cards','bell'], 2);
  await page.evaluate(() => advance(16));
  const after = await page.evaluate(() => {
    const s = Game.state;
    return { coins: s.coins, level: s.level, totalCoins: s.totalCoins, lastCoin: s.lastCoin, run: s.coinRun,
      maxHp: s.player.maxHp, power: s.player.power, weapons: s.weapons, xp: s.xp, spins: s.spins, result: s.lastSpin };
  });
  assert.deepEqual([after.result.kind, after.result.xp, after.result.levelsGained, after.result.cost],
    ['xp', 1, 1, 5]);
  assert.deepEqual([after.level, after.xp, after.spins, after.coins],
    [before.level + 1, 0, 5, before.coins - 5]);
  assert.deepEqual([after.totalCoins, after.lastCoin, after.run, after.weapons],
    [before.totalCoins, before.lastCoin, before.run, before.weapons]);
  assert.equal(after.maxHp, before.maxHp + 8);
  assert.equal(after.power, before.power + 0.08);
}

export async function verifyTemporaryHealth(page) {
  await page.evaluate(() => {
    const s = Game.state;
    window.contactEnemy = s.enemies.find(e => !e.boss);
    Object.assign(s, { coins: 21, enemies: [], drops: [], weapons: {}, spawnIn: 999 });
  });
  const health = () => page.evaluate(() => {
    const p = Game.state.player;
    return [p.hp, p.maxHp, p.tempHp];
  });
  const heart = async () => {
    await spinWithTopRow(page, ['heart','heart','heart']);
    await page.evaluate(() => advance(16));
  };
  assert.deepEqual(await health(), [100,100,0]);
  for (let n = 1; n <= 4; n++) {
    await heart();
    const temporary = n * 30, layer = Math.ceil(temporary / 100);
    assert.deepEqual(await health(), [100,100,temporary]);
    assert.ok(await page.locator('#temp-hp-track').isVisible());
    const label = await page.locator('#temp-hp-label').innerText();
    assert.match(label, new RegExp('临时.*' + temporary + '.*' + layer + '\\s*层'));
    assert.equal(await page.locator('#temp-hp-fill').evaluate(el => parseFloat(el.style.width)),
      temporary - (layer - 1) * 100);
  }
  const contact = damage => page.evaluate(damage => {
    const s = Game.state, p = s.player, e = window.contactEnemy;
    Object.assign(e, { x: p.x, y: p.y, damage, speed: 0, stun: 0, atk: 0 });
    s.enemies = [e];
    advance(2);
    s.enemies = [];
  }, damage);
  await contact(45);
  assert.deepEqual(await health(), [100,100,75], 'Hit through the second temporary layer');
  await contact(90);
  assert.deepEqual(await health(), [100,100,75], 'Invulnerability protected both bars');
  await page.evaluate(() => advance(15));
  await contact(90);
  assert.deepEqual(await health(), [85,100,0], 'Hit overflow into base HP');
  await page.evaluate(() => advance(15));
  await heart();
  assert.deepEqual(await health(), [100,100,15], 'Heal base HP before applying overflow');
  await page.evaluate(() => { Game.state.time = 1799.9; advance(4); });
  await page.getByRole('button', { name: '再来一局' }).click();
  assert.deepEqual(await health(), [100,100,0]);
  assert.ok(await page.locator('#temp-hp-track').isHidden());
  console.log('Lucky 7: full-health hearts, 120 temporary HP on 100 base HP, layered HUD, shield-first damage, immunity, overflow healing and restart.');
}

export async function verifyMachine(page) {
  const coverage = await page.evaluate(verifyStops);
  assert.ok(coverage.boards > 0 && coverage.sameSymbol > 0 && coverage.mixedSymbols > 0);
  assert.equal(coverage.lines, 5);
  for (const kinds of coverage.kindsByTier) assert.deepEqual(kinds, ['buff','heal','weapon','xp']);
  await page.evaluate(verifyReelRendering);
  await verifyOpeningRewards(page);
  await verifySpinLevelUp(page);
  await verifyDirectSpin(page, 6, 7);
  console.log('Lucky 7: all four opening rewards via B, rising cost, three reel stops and visible rows at all four tiers.', coverage);
}
