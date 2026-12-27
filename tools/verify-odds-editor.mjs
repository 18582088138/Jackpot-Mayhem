import assert from 'node:assert/strict';

export async function verifyOddsEditor(atlas, url) {
  const game = await atlas.context().newPage();
  try {
    await game.goto(new URL('index.html?renderer=canvas', url).href);
    await game.locator('#choose-stage').click();
    await game.locator('#enter-stage').click();
    await game.evaluate(() => {
      const s = Game.state;
      Object.assign(s, { coins: 4, spins: 5, enemies: [], drops: [], spawnIn: 999 });
      s.story.sevens = 3;
    });
    await atlas.goto(url);
    await atlas.locator('#odds-link').click();
    const rate = key => atlas.locator('#odds-rates input[data-key="' + key + '"]');
    const apply = atlas.locator('#odds-apply');
    await rate('weapon').fill('0');
    assert.ok(await apply.isDisabled());
    assert.ok(await atlas.locator('#odds-simulate').isDisabled());
    assert.ok(await atlas.locator('#odds-lab').isDisabled());
    for (const [key, value] of [['buff', '0'], ['heal', '0'], ['xp', '100']]) await rate(key).fill(value);
    assert.equal(await game.evaluate(() => RewardOdds.load().rates.xp), 10, 'Draft changed an open game');
    await atlas.locator('#odds-sevens').selectOption('3');
    const [lab] = await Promise.all([
      atlas.waitForEvent('popup'),
      atlas.locator('#odds-lab').click(),
    ]);
    try {
      const xp = lab.locator('#lab-rates [data-rate="xp"]');
      await xp.waitFor();
      assert.equal(await xp.inputValue(), '100');
      assert.equal(await lab.locator('#lab-sevens').inputValue(), '3');
      assert.equal(await lab.evaluate(() => typeof window.Game), 'undefined');
      assert.equal(await game.evaluate(() => RewardOdds.load().rates.xp), 10);
    } finally {
      await lab.close();
    }
    await atlas.locator('#odds-simulate').click();
    await atlas.locator('#odds-sim-results').waitFor({ state: 'visible' });
    assert.equal(Number(await atlas.locator('#odds-chest-count').innerText()), 0);
    assert.equal(Number(await atlas.locator('#odds-converted').innerText()), 0);
    assert.deepEqual(await atlas.locator('#odds-measured tr td:last-child').allTextContents(),
      ['100%', '100%', '100%', '100%']);
    await atlas.locator('[data-odds-mode="test"]').click();
    assert.equal(await rate('weapon').inputValue(), '50');
    await atlas.locator('[data-odds-mode="story"]').click();
    assert.equal(await rate('xp').inputValue(), '100');
    await apply.click();
    await game.evaluate(() => {
      if (Game.state.phase === 'paused') Game.resume();
      Game.begin();
    });
    await game.keyboard.press('b');
    const result = await game.evaluate(() => Game.state.lastSpin);
    assert.deepEqual([result.xp, result.cost, result.activeLines], [9, 4, [0, 2, 1]]);
    assert.deepEqual(result.rewards.map(reward => [reward.kind, reward.xp]), [['xp', 3], ['xp', 3], ['xp', 3]]);
    assert.equal(await game.evaluate(() => RewardOdds.load('test').rates.xp), 10);
    await atlas.reload();
    assert.equal(await rate('xp').inputValue(), '100');
    await atlas.locator('#odds-reset').click();
    assert.equal(await rate('xp').inputValue(), '10');
    assert.equal(await game.evaluate(() => RewardOdds.load().rates.xp), 100);
    await apply.click();
    assert.equal(await game.evaluate(() => RewardOdds.load().rates.xp), 10);
    assert.equal(await atlas.evaluate(() => document.documentElement.scrollWidth), 390);
  } finally {
    await game.close();
  }
}
