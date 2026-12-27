import assert from 'node:assert/strict';
import { installGameClock } from './verify-clock.mjs';

export async function verifySlotLab(browser, url, mobile = false) {
  const context = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(installGameClock);
  try {
    await page.goto(url);
    const lab = id => page.locator('#lab-' + id);
    const rate = id => lab('rates').locator('[data-rate="' + id + '"]');
    assert.equal(await page.evaluate(() => typeof window.Game), 'undefined', 'Lab loaded the combat runtime');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const categories = ['weapon', 'buff', 'heal', 'xp'];
    const force = async kind => {
      for (const key of categories) await rate(key).fill(key === kind ? '100' : '0');
    };
    const finishReels = () => page.evaluate(() => advance(100, 20));
    const pull = async () => {
      if (mobile) await lab('spin').tap();
      else await page.keyboard.press('b');
      await finishReels();
    };
    assert.deepEqual(await Promise.all(categories.map(key => rate(key).inputValue())), ['50', '20', '20', '10']);
    for (const count of [0, 1, 2, 3]) {
      await lab('sevens').selectOption(String(count));
      assert.equal(await lab('cost').inputValue(), String(count + 1));
    }
    await rate('weapon').fill('40');
    assert.ok(await lab('spin').isDisabled());
    await force('xp');
    await lab('wallet').fill('30');
    await page.keyboard.press('b');
    await page.keyboard.press('b');
    assert.equal(await lab('wallet').inputValue(), '26', 'Two presses during one spin only pay once');
    await finishReels();
    assert.equal(await lab('board').getAttribute('data-lit-lines'), '3');
    assert.equal(await lab('results').locator('li').count(), 3);
    assert.match(await lab('level').innerText(), /Lv\.2/);
    assert.equal(await page.evaluate(() => RewardOdds.load('story').rates.xp), 10);
    await force('weapon');
    await pull();
    await lab('open-chest').click();
    const cards = lab('choice').locator('[data-choice]');
    const first = await cards.evaluateAll(nodes => nodes.map(n => n.dataset.choice));
    assert.equal(new Set(first).size, 3);
    const primary = await page.evaluate(() => Catalog.characters[Catalog.active.character].weapon);
    const chosen = first.find(id => id !== primary);
    await lab('choice').locator('[data-choice="' + chosen + '"]').click();
    const equipped = lab('equipment').locator('[data-equipment="' + chosen + '"]');
    assert.ok(await lab('reward-dialog').isVisible(), 'Second box stays in the choice dialog');
    await page.evaluate(() => advance(1600, 20));
    await cards.first().click();
    await cards.first().click();
    assert.ok(await lab('reward-dialog').isHidden());
    assert.ok(await equipped.isVisible(), 'Equipment time did not elapse during selection');
    assert.equal(await lab('wallet').inputValue(), '22');
    assert.equal(await lab('equipment').locator('[data-equipment="' + primary + '"] button').count(), 0);
    await equipped.getByRole('button').click();
    assert.equal(await equipped.count(), 0);
    await force('heal');
    const tempHp = async () => Number((await lab('health').innerText()).match(/临时生命\s*([\d.]+)/)[1]);
    const beforeHealing = await tempHp();
    await pull();
    assert.equal(await tempHp() - beforeHealing, 135);
    await lab('apply').click();
    assert.equal(await page.evaluate(() => RewardOdds.load('story').rates.heal), 100);
    await lab('wallet').fill('0');
    assert.ok(await lab('spin').isDisabled());
    await lab('mode').selectOption('test');
    assert.equal(await lab('cost').inputValue(), '1');
    assert.equal(await rate('heal').inputValue(), '20');
    assert.deepEqual(errors, []);
    console.log('Shared slot strategy: pricing, XP tickets, three paused weapon picks, locked primary and empowered healing.');
  } finally {
    await context.close();
  }
}
