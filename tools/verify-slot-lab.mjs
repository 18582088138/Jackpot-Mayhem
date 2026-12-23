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
    await lab('sevens').selectOption('3');
    await lab('wallet').fill('30');
    await lab('cost').fill('6');
    await rate('weapon').fill('0');
    assert.ok(await lab('spin').isDisabled());
    await rate('buff').fill('0');
    await rate('heal').fill('0');
    await rate('miss').fill('100');
    await page.keyboard.press('b');
    await page.keyboard.press('b');
    assert.equal(await lab('wallet').inputValue(), '24', 'One spin should charge once');
    assert.equal(await lab('cost').inputValue(), '7');
    await page.evaluate(() => advance(120, 20));
    assert.match(await lab('summary').innerText(), /经验\s*\+30/);
    assert.deepEqual(await lab('xp').evaluate(bar => [bar.value, bar.max]), [7, 12]);
    assert.equal(await lab('board').getAttribute('data-lit-lines'), '0');
    assert.equal(await page.evaluate(() => SlotOdds.load('story').rates.miss), 10, 'Trial modified saved odds');

    await rate('miss').fill('0');
    await rate('heal').fill('100');
    await lab('wallet').fill('100');
    for (let tier = 1; tier <= 5; tier++) {
      await lab('tier').selectOption(String(tier));
      if (mobile) await lab('spin').tap();
      else await lab('spin').click();
      const timeline = await page.evaluate(() => {
        const board = document.getElementById('lab-board');
        const stops = new Set(), lights = new Set();
        for (let i = 0; i < 120; i++) {
          advance(1, 20);
          stops.add(Number(board.dataset.stopped));
          lights.add(Number(board.dataset.litLines));
        }
        return [[...stops], [...lights]];
      });
      assert.deepEqual(timeline[0], [0, 1, 2, 3]);
      assert.deepEqual(timeline[1], Array.from({ length: tier + 1 }, (_, n) => n));
      assert.match(await lab('summary').innerText(), /指定预览/);
      assert.equal(await lab('results').getByText(/红心补给/).count(), tier);
    }
    await lab('apply').click();
    assert.equal(await page.evaluate(() => SlotOdds.load('story').rates.heal), 100);
    await lab('wallet').fill('0');
    assert.ok(await lab('spin').isDisabled());
    await lab('mode').selectOption('test');
    assert.equal(await lab('cost').inputValue(), '5');
    assert.equal(await lab('sevens').inputValue(), '0');
    assert.equal(await rate('heal').inputValue(), '20');
    await lab('mode').selectOption('story');
    assert.equal(await lab('wallet').inputValue(), '0');
    await lab('reset').click();
    assert.equal(await lab('cost').inputValue(), '1');
    assert.match(await lab('level').innerText(), /Lv\.1/);
    assert.deepEqual(errors, []);
    console.log('Isolated slot lab: wallet, escalating cost, draft odds, every reveal tier, payline awards, save and reset.');
  } finally {
    await context.close();
  }
}
