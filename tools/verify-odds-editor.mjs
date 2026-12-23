import assert from 'node:assert/strict';

export async function verifyOddsEditor(atlas, url) {
  const game = await atlas.context().newPage();
  try {
    await game.goto(new URL('index.html?renderer=canvas', url).href);
    await game.locator('#choose-stage').click();
    await game.locator('#enter-stage').click();
    await game.evaluate(() => {
      const s = Game.state;
      Object.assign(s, { coins: 6, spins: 5, enemies: [], drops: [], spawnIn: 999 });
      s.story.sevens = 3;
    });
    await atlas.goto(url);
    await atlas.locator('#odds-link').click();
    const rate = key => atlas.locator('#odds-rates input[data-key="' + key + '"]');
    const apply = atlas.locator('#odds-apply');
    await rate('weapon').fill('0');
    assert.ok(await apply.isDisabled());
    assert.ok(await atlas.locator('#odds-simulate').isDisabled());
    const [trial] = await Promise.all([
      atlas.waitForEvent('popup'),
      atlas.locator('#odds-weapon-lab').click(),
    ]);
    try {
      await trial.waitForFunction(() => document.querySelector('#lab-branch-total')?.textContent.includes('100%'));
      assert.equal(await trial.locator('#lab-model').inputValue(), 'full');
      assert.equal(await trial.locator('[data-branch="natural"]').inputValue(), '70');
      await trial.locator('#lab-full-simulate').click();
      assert.equal(await trial.locator('#lab-full-sim-result').getAttribute('data-total'), '10000');
    } finally {
      await trial.close();
    }
    for (const [key, value] of [['buff', '0'], ['heal', '0'], ['miss', '100']]) await rate(key).fill(value);
    assert.equal(await game.evaluate(() => SlotOdds.load('story').rates.miss), 10, 'Draft changed an open game');
    await atlas.locator('#odds-sevens').selectOption('3');
    const [lab] = await Promise.all([
      atlas.waitForEvent('popup'),
      atlas.locator('#odds-lab').click(),
    ]);
    try {
      const miss = lab.locator('#lab-rates [data-rate="miss"]');
      await miss.waitFor();
      assert.equal(await lab.locator('#lab-model').inputValue(), 'live');
      assert.equal(await miss.inputValue(), '100');
      assert.equal(await lab.locator('#lab-sevens').inputValue(), '3');
      assert.equal(await lab.evaluate(() => typeof window.Game), 'undefined');
      await lab.locator('#lab-spin').click();
      await lab.waitForFunction(() => document.querySelector('#lab-summary').textContent.includes('经验 +5'));
      assert.equal(await game.evaluate(() => SlotOdds.load('story').rates.miss), 10);
    } finally {
      await lab.close();
    }
    await atlas.locator('#odds-simulate').click();
    await atlas.locator('#odds-sim-results').waitFor({ state: 'visible' });
    assert.equal(await atlas.locator('#odds-blank-rate').innerText(), '100%');
    assert.equal(Number(await atlas.locator('#odds-mean-lines').innerText()), 0);
    assert.equal(await atlas.locator('#odds-measured tr').count(), 6);
    await atlas.locator('[data-odds-mode="test"]').click();
    assert.equal(await rate('weapon').inputValue(), '50');
    await atlas.locator('[data-odds-mode="story"]').click();
    assert.equal(await rate('miss').inputValue(), '100');
    await apply.click();
    await game.keyboard.press('b');
    const result = await game.evaluate(() => Game.state.lastSpin);
    assert.deepEqual([result.xp, result.cost, result.winningLines.length], [30, 6, 0]);
    await atlas.reload();
    assert.equal(await rate('miss').inputValue(), '100');
    await atlas.locator('#odds-reset').click();
    assert.equal(await rate('miss').inputValue(), '10');
    assert.equal(await game.evaluate(() => SlotOdds.load('story').rates.miss), 100);
    await apply.click();
    assert.equal(await game.evaluate(() => SlotOdds.load('story').rates.miss), 10);
    assert.equal(await atlas.evaluate(() => document.documentElement.scrollWidth), 390);
  } finally {
    await game.close();
  }
}
