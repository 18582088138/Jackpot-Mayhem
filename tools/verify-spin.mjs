import assert from 'node:assert/strict';

// The game clock is advanced by installGameClock, including while the native B key is held.
export async function verifyDirectSpin(page, firstCost, secondCost) {
  const initialSpins = await page.evaluate(balance => {
    const s = Game.state;
    s.enemies = [];
    s.drops = [];
    s.spawnIn = 999;
    s.coins = balance;
    return s.spins;
  }, firstCost + secondCost);
  const snapshot = () => page.evaluate(() => {
    const s = Game.state;
    return [s.spins, s.coins, s.phase, document.querySelector('dialog').open];
  });
  await page.keyboard.press('p');
  await page.keyboard.press('b');
  assert.deepEqual(await snapshot(), [initialSpins, firstCost + secondCost, 'paused', true], 'Paused B spent coins or closed the menu');
  await page.keyboard.press('Escape');
  const start = await page.evaluate(() => ({ time: Game.state.time, x: Game.state.player.x }));
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('b');
  await page.keyboard.down('b');
  await page.keyboard.up('b');
  await page.keyboard.down('b'); // A new press while the reels are still moving.
  assert.deepEqual(await snapshot(), [initialSpins + 1, secondCost, 'playing', false]);
  await page.evaluate(() => advance(20));
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('b'); // Still held after the reels stop.
  await page.keyboard.up('b');
  assert.deepEqual(await snapshot(), [initialSpins + 1, secondCost, 'playing', false], 'Held key repeated the wager');
  assert.ok(await page.evaluate(() => Game.state.time) > start.time + 1, 'Spin froze the simulation');
  assert.ok(await page.evaluate(() => Game.state.player.x) > start.x + 5, 'Spin interrupted movement');
  await page.keyboard.press('b');
  assert.deepEqual(await snapshot(), [initialSpins + 2, 0, 'playing', false], 'Fresh press did not buy exactly one spin');
  await page.evaluate(() => advance(20));
  await page.keyboard.press('b');
  assert.deepEqual(await snapshot(), [initialSpins + 2, 0, 'playing', false], 'Unaffordable spin changed state');
}
